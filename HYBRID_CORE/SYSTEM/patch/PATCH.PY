import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from datetime import datetime


# ============================================================
# CONTENT FACTORY - PATCH ENGINE V3
# No disk backups. Automatic patch after validation.
# One optional GitHub push prompt: Y / N.
# ============================================================

PROJECT = Path(__file__).resolve().parents[2]
PATCH_DIR = PROJECT / "PATCHES"
LOG_DIR = PROJECT / "SYSTEM" / "logs"
ENV_PATH = PROJECT / ".env"

EXCLUDED_PARTS = {
    ".git", "__pycache__", "node_modules", ".venv", "venv",
    "dist", "build", "BACKUPS", "PATCHES"
}

SUPPORTED_EXTENSIONS = {
    ".py", ".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx",
    ".html", ".css", ".json", ".txt", ".md", ".bat", ".cmd",
    ".ps1", ".yml", ".yaml", ".xml", ".svg", ".toml", ".ini",
    ".sql", ".sh"
}


# ============================================================
# 1. ENVIRONMENT
# ============================================================

def load_env():
    env = {}

    if not ENV_PATH.is_file():
        return env

    for raw_line in ENV_PATH.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()

        if not line or line.startswith("#") or "=" not in line:
            continue

        key, value = line.split("=", 1)
        key = key.strip()
        value = value.strip()

        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]

        env[key] = value

    return env


# ============================================================
# 2. GIT
# ============================================================

def run_git(args, check=True, extra_env=None):
    environment = os.environ.copy()
    if extra_env:
        environment.update(extra_env)

    result = subprocess.run(
        [shutil.which("git") or "git", *args],
        cwd=str(PROJECT),
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
        shell=False,
        env=environment
    )

    if check and result.returncode != 0:
        message = (result.stderr or result.stdout or "Unknown Git error").strip()
        raise RuntimeError(message)

    return result


def git_push_after_patch(patch_name, affected_files):
    # This is the only Git confirmation prompt in the program.
    answer = input("\nPush this patch to GitHub? (Y/N): ").strip().upper()

    if answer != "Y":
        print("GitHub push skipped. Local patch is complete.")
        return

    env = load_env()
    user = env.get("GITHUB_USER", "").strip()
    repo = env.get("GITHUB_REPO", "").strip()
    token = env.get("GITHUB_TOKEN", "").strip()
    branch = env.get("GITHUB_BRANCH", "").strip()

    if not (user and repo and token):
        print("Git push skipped: set GITHUB_USER, GITHUB_REPO and GITHUB_TOKEN in .env.")
        return

    askpass_path = None

    try:
        inside = run_git(["rev-parse", "--is-inside-work-tree"], check=False)
        if inside.returncode != 0:
            raise RuntimeError("This project is not inside a Git repository.")

        remote = run_git(["remote", "get-url", "origin"], check=False)

        expected_https = f"https://github.com/{user}/{repo}.git"
        expected_ssh = f"git@github.com:{user}/{repo}.git"

        if remote.returncode != 0:
            run_git(["remote", "add", "origin", expected_https])
        else:
            current_remote = remote.stdout.strip().removesuffix("/")
            if current_remote not in (expected_https, expected_ssh,
                                      expected_https.removesuffix(".git"),
                                      expected_ssh.removesuffix(".git")):
                raise RuntimeError(
                    "The existing origin does not match GITHUB_USER/GITHUB_REPO in .env."
                )

        if not branch:
            branch = run_git(["branch", "--show-current"]).stdout.strip()

        if not branch:
            raise RuntimeError("Could not determine the Git branch.")

        relative_files = [
            str(path.relative_to(PROJECT)).replace("\\", "/")
            for path in affected_files
        ]

        if not relative_files:
            print("No changed files to push.")
            return

        # Stage only patched files. --only on commit prevents unrelated
        # previously staged files from entering this patch commit.
        run_git(["add", "--", *relative_files])

        staged_check = run_git(["diff", "--cached", "--quiet", "--", *relative_files],
                               check=False)
        if staged_check.returncode == 0:
            print("No changes in the patched files to commit.")
            return

        commit = run_git(
            ["commit", "--only", "-m", f"PATCH: {patch_name}", "--", *relative_files],
            check=False
        )
        if commit.returncode != 0:
            raise RuntimeError((commit.stderr or commit.stdout).strip())

        # Windows askpass: username prompt receives GitHub username;
        # password prompt receives the personal access token.
        askpass = tempfile.NamedTemporaryFile(
            mode="w",
            suffix=".cmd",
            prefix="factory_git_askpass_",
            delete=False,
            encoding="utf-8",
            newline=""
        )
        askpass.write(
            '@echo off\r\n'
            'echo %~1 | findstr /I "Username" >nul\r\n'
            'if not errorlevel 1 (\r\n'
            '  echo %FACTORY_GIT_USER%\r\n'
            ') else (\r\n'
            '  echo %FACTORY_GIT_TOKEN%\r\n'
            ')\r\n'
        )
        askpass.close()
        askpass_path = askpass.name

        git_env = {
            "GIT_ASKPASS": askpass_path,
            "GIT_TERMINAL_PROMPT": "0",
            "FACTORY_GIT_USER": user,
            "FACTORY_GIT_TOKEN": token
        }

        push = run_git(
            ["push", "-u", "origin", f"HEAD:refs/heads/{branch}"],
            check=False,
            extra_env=git_env
        )

        if push.returncode != 0:
            raise RuntimeError((push.stderr or push.stdout).strip())

        print(f"GitHub push successful: {user}/{repo} ({branch})")

    except Exception as error:
        print(f"GitHub push failed: {error}")
        print("Your local patch remains applied.")

    finally:
        if askpass_path:
            try:
                Path(askpass_path).unlink(missing_ok=True)
            except OSError:
                pass


# ============================================================
# 3. HEADER AND PATCH SELECTION
# ============================================================

def print_header():
    print("=" * 70)
    print("       CONTENT FACTORY - PATCH ENGINE V3")
    print("=" * 70)
    print(f"Project : {PROJECT}")
    print(f"Patches : {PATCH_DIR}")
    print("Mode    : NO DISK BACKUPS | AUTO APPLY | OPTIONAL GIT PUSH")
    print("=" * 70)


def choose_patch_file():
    PATCH_DIR.mkdir(parents=True, exist_ok=True)

    patch_files = sorted(
        path for path in PATCH_DIR.glob("*.txt")
        if path.is_file()
    )

    if not patch_files:
        print("\nNo patch files found.")
        return None

    print("\nAVAILABLE PATCH FILES")
    print("-" * 50)

    for index, path in enumerate(patch_files, start=1):
        print(f"{index}. {path.name}")

    while True:
        choice = input("\nSelect patch number (0 to cancel): ").strip()

        if choice == "0":
            return None

        if choice.isdigit() and 1 <= int(choice) <= len(patch_files):
            return patch_files[int(choice) - 1]

        print("Invalid selection.")


# ============================================================
# 4. LOAD AND VALIDATE PATCH
# ============================================================

def load_patch_file(patch_file):
    try:
        with patch_file.open("r", encoding="utf-8-sig") as file:
            data = json.load(file)

        if not isinstance(data, dict):
            raise ValueError("Patch must be a JSON object.")

        if not isinstance(data.get("patches"), list) or not data["patches"]:
            raise ValueError("Patch must contain a non-empty patches list.")

        return data

    except Exception as error:
        print(f"\nPATCH FILE ERROR: {error}")
        return None


def resolve_target(relative_path):
    if not isinstance(relative_path, str) or not relative_path.strip():
        raise ValueError("Invalid target path.")

    relative = Path(relative_path)

    if relative.is_absolute() or ".." in relative.parts:
        raise ValueError("Absolute paths and path traversal are prohibited.")

    if any(part.lower() in {p.lower() for p in EXCLUDED_PARTS} for part in relative.parts):
        raise ValueError("Target is inside an excluded directory.")

    target = (PROJECT / relative).resolve()

    if not target.is_relative_to(PROJECT):
        raise ValueError("Target is outside the project directory.")

    if not target.is_file():
        raise FileNotFoundError(f"Existing target file not found: {relative_path}")

    if target.suffix.lower() not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"Unsupported file extension: {target.suffix}")

    return target


def validate_patches(data):
    print("\nVALIDATING PATCH OPERATIONS")
    print("-" * 65)

    validated = []
    errors = []
    original_contents = {}
    final_contents = {}
    enabled_count = 0

    for index, patch in enumerate(data["patches"], start=1):
        if not isinstance(patch, dict):
            errors.append((f"Operation {index}", "Operation must be an object."))
            continue

        label = patch.get("label", f"Operation {index}")

        if patch.get("enabled", True) is False:
            print(f"[SKIPPED] {label} (disabled)")
            continue

        enabled_count += 1

        try:
            target = resolve_target(patch.get("file"))

            if target not in original_contents:
                original_contents[target] = target.read_text(
                    encoding="utf-8",
                    errors="strict"
                )
                final_contents[target] = original_contents[target]

            current = final_contents[target]
            operation = str(patch.get("operation", "find_replace")).strip().lower()

            if operation in ("find_replace", "replace"):
                find_text = patch.get("find")
                replace_text = patch.get("replace")
                expected = patch.get("expected_matches", 1)

                if not isinstance(find_text, str) or not find_text:
                    raise ValueError("'find' must be non-empty text.")
                if not isinstance(replace_text, str):
                    raise ValueError("'replace' must be text.")
                if not isinstance(expected, int) or expected < 1:
                    raise ValueError("expected_matches must be a positive integer.")

                occurrences = current.count(find_text)
                if occurrences != expected:
                    raise ValueError(f"Expected {expected} match(es), found {occurrences}.")

                final_contents[target] = current.replace(find_text, replace_text, expected)
                operation = "find_replace"

            elif operation == "replace_file":
                content = patch.get("content")
                if not isinstance(content, str) or not content:
                    raise ValueError("'content' must contain the complete non-empty file.")
                final_contents[target] = content

            else:
                raise ValueError(f"Unsupported operation: {operation}")

            validated.append({
                "file": target,
                "label": label,
                "operation": operation
            })

            print(f"[VALID] {label} | {operation} | {target.relative_to(PROJECT)}")

        except Exception as error:
            errors.append((label, str(error)))
            print(f"[INVALID] {label}: {error}")

    if enabled_count == 0:
        errors.append(("Patch", "No enabled operations were found."))

    if errors:
        print("\nPATCH VALIDATION FAILED")
        for label, error in errors:
            print(f"- {label}: {error}")
        print("\nNo files have been modified.")
        return None

    print("\nALL PATCH OPERATIONS VALIDATED.")

    return {
        "original_contents": original_contents,
        "final_contents": final_contents,
        "validated": validated
    }


# ============================================================
# 5. APPLY PATCHES — NO DISK BACKUP
# Original contents stay in memory only for failure rollback.
# ============================================================

def apply_patches(original_contents, final_contents):
    temporary_files = {}
    written_files = []

    try:
        for target, content in final_contents.items():
            temp_file = target.with_name(target.name + ".patchtmp")

            if temp_file.exists():
                raise FileExistsError(f"Temporary file already exists: {temp_file}")

            with temp_file.open("w", encoding="utf-8", newline="") as file:
                file.write(content)
                file.flush()
                os.fsync(file.fileno())

            shutil.copystat(target, temp_file)
            temporary_files[target] = temp_file

        for target, temp_file in temporary_files.items():
            if not target.is_file():
                raise FileNotFoundError(f"Target disappeared: {target}")

            temp_file.replace(target)
            written_files.append(target)

        for target, expected in final_contents.items():
            actual = target.read_text(encoding="utf-8")
            if actual != expected:
                raise RuntimeError(f"Post-write verification failed: {target}")

        return True

    except Exception as error:
        print(f"\nPATCH WRITE ERROR: {error}")
        print("Restoring original contents from memory...")

        rollback_errors = []

        for target in reversed(written_files):
            restore_temp = None
            try:
                restore_temp = target.with_name(target.name + ".rollbacktmp")
                with restore_temp.open("w", encoding="utf-8", newline="") as file:
                    file.write(original_contents[target])
                    file.flush()
                    os.fsync(file.fileno())
                restore_temp.replace(target)
                print(f"[RESTORED] {target.relative_to(PROJECT)}")
            except Exception as rollback_error:
                rollback_errors.append((target, rollback_error))
                if restore_temp and restore_temp.exists():
                    try:
                        restore_temp.unlink()
                    except OSError:
                        pass

        if rollback_errors:
            print("CRITICAL: one or more in-memory rollback operations failed.")
            for target, rollback_error in rollback_errors:
                print(f"{target}: {rollback_error}")
        else:
            print("In-memory rollback completed.")

        return False

    finally:
        for temp_file in temporary_files.values():
            try:
                temp_file.unlink(missing_ok=True)
            except OSError:
                pass


# ============================================================
# 6. PATCH LOG
# ============================================================

def write_log(patch_name, status, details):
    try:
        LOG_DIR.mkdir(parents=True, exist_ok=True)
        log_file = LOG_DIR / "PATCH_LOG.txt"

        with log_file.open("a", encoding="utf-8") as file:
            file.write("\n" + "=" * 70 + "\n")
            file.write(f"Date   : {datetime.now()}\n")
            file.write(f"Patch  : {patch_name}\n")
            file.write(f"Status : {status}\n")
            file.write(f"Details: {details}\n")
    except OSError as error:
        print(f"Warning: patch log could not be written: {error}")


# ============================================================
# 7. MAIN
# ============================================================

def main():
    print_header()

    patch_file = choose_patch_file()
    if patch_file is None:
        print("\nPatch cancelled.")
        return

    data = load_patch_file(patch_file)
    if data is None:
        return

    patch_name = data.get("patch_name", patch_file.stem)
    print(f"\nPatch name : {patch_name}")
    print(f"Operations : {len(data['patches'])}")

    result = validate_patches(data)
    if result is None:
        write_log(patch_file.name, "VALIDATION FAILED", "No files modified.")
        return

    original_contents = result["original_contents"]
    final_contents = result["final_contents"]
    validated = result["validated"]
    affected_files = list(final_contents.keys())

    print("\n" + "=" * 70)
    print("PATCH VALIDATION SUCCESSFUL — APPLYING AUTOMATICALLY")
    print("=" * 70)
    print(f"Files affected : {len(affected_files)}")
    print(f"Operations     : {len(validated)}")

    for target in affected_files:
        print(f"  - {target.relative_to(PROJECT)}")

    success = apply_patches(original_contents, final_contents)

    if not success:
        print("\nPATCH FAILED. See rollback result above.")
        write_log(patch_file.name, "WRITE FAILED", "In-memory rollback attempted.")
        return

    print("\nPATCH APPLIED SUCCESSFULLY.")

    write_log(
        patch_file.name,
        "SUCCESS",
        f"{len(validated)} operations applied to {len(affected_files)} file(s). No disk backup created."
    )

    git_push_after_patch(patch_name, affected_files)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nOperation interrupted by user.")
    except Exception as error:
        print(f"\nUNEXPECTED ERROR: {error}")
