
import json
import shutil
import subprocess
import sys
from pathlib import Path
from datetime import datetime

try:
    from dotenv import load_dotenv
    _HAS_DOTENV = True
except Exception:
    _HAS_DOTENV = False


PROJECT = Path(__file__).resolve().parents[2]
PATCH_DIR = PROJECT / "PATCHES"
BACKUP_DIR = PROJECT / "BACKUPS"
LOG_DIR = PROJECT / "SYSTEM" / "logs"
ENV_PATH = PROJECT / ".env"

EXCLUDED_PARTS = {
    ".git", "__pycache__", "node_modules",
    ".venv", "venv", "dist", "build",
    "BACKUPS", "PATCHES"
}


def load_env():
    env = {}
    if ENV_PATH.exists():
        env = {}
        for line in ENV_PATH.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip()
            if (val.startswith('"') and val.endswith('"')) or (val.startswith("'") and val.endswith("'")):
                val = val[1:-1]
            env[key] = val
    return env


def run_git(args, check=True):
    git_exe = shutil.which("git") or "git"
    result = subprocess.run(
        [git_exe, *args],
        cwd=str(PROJECT),
        capture_output=True,
        text=True,
        shell=False,
    )
    if check and result.returncode != 0:
        err = (result.stderr or "").strip()
        err = err.replace("https://", "https://***REDACTED***")
        raise RuntimeError(f"git {' '.join(args)} failed: {err}")
    return result


def auto_push(patch_name):
    """
    Commit and push the applied patch changes to GitHub.
    Requires: git installed + GITHUB_USER, GITHUB_REPO, GITHUB_BRANCH, GITHUB_TOKEN in .env
    """
    env = load_env()
    user = env.get("GITHUB_USER", "")
    repo = env.get("GITHUB_REPO", "")
    branch = env.get("GITHUB_BRANCH", "main")
    token = env.get("GITHUB_TOKEN", "")

    if not (user and repo and token):
        print("[AUTO_PUSH] Skipped: GitHub credentials missing in .env")
        return False

    try:
        # Stage all changes (gitignored files like .env/BACKUPS/output are excluded via .gitignore)
        run_git(["add", "-A"])

        # Check if anything changed
        status = run_git(["status", "--porcelain"], check=False)
        if not status.stdout.strip():
            print("[AUTO_PUSH] No changes to commit.")
            return False

        commit_msg = f"PATCH: {patch_name}"
        commit_result = run_git(["commit", "-m", commit_msg], check=False)
        if commit_result.returncode != 0:
            # Nothing to commit (no tracked changes) -> skip push
            print("[AUTO_PUSH] No commit created (working tree clean). Skipping push.")
            return False

        remote_url = f"https://{user}:{token}@github.com/{user}/{repo}.git"
        branch_ref = branch or "main"
        push_result = run_git(["push", remote_url, branch_ref], check=False)
        if push_result.returncode != 0:
            err = (push_result.stderr or "").strip()
            err = err.replace(f"https://{user}:{token}@", "https://***REDACTED***@")
            raise RuntimeError(f"git push failed: {err}")

        print(f"[AUTO_PUSH] Pushed patch '{patch_name}' to {user}/{repo}@{branch_ref}")
        return True

    except Exception as error:
        print(f"[AUTO_PUSH] FAILED: {error}")
        return False


def print_header():
    print("=" * 65)
    print("       CONTENT FACTORY - PATCH ENGINE")
    print("=" * 65)
    print(f"Project : {PROJECT}")
    print(f"Patches : {PATCH_DIR}")
    print(f"Backups : {BACKUP_DIR}")
    print("=" * 65)


def choose_patch_file():
    PATCH_DIR.mkdir(parents=True, exist_ok=True)

    patch_files = sorted(
        p for p in PATCH_DIR.glob("*.txt")
        if p.is_file()
    )

    if not patch_files:
        print("\nNo .txt patch files found in PATCHES.")
        print("Create a patch instruction file first.")
        return None

    print("\nAVAILABLE PATCH FILES")
    print("-" * 50)

    for index, path in enumerate(patch_files, start=1):
        print(f"{index}. {path.name}")

    while True:
        choice = input("\nSelect patch number (0 to cancel): ").strip()

        if choice == "0":
            return None

        if choice.isdigit():
            number = int(choice)
            if 1 <= number <= len(patch_files):
                return patch_files[number - 1]

        print("Invalid selection. Try again.")


def load_patch_file(patch_file):
    try:
        with patch_file.open("r", encoding="utf-8") as file:
            data = json.load(file)

        if not isinstance(data, dict):
            raise ValueError("Patch file must contain a JSON object.")

        patches = data.get("patches")

        if not isinstance(patches, list) or not patches:
            raise ValueError("Missing or empty 'patches' list.")

        return data

    except Exception as error:
        print(f"\nPATCH FILE ERROR: {error}")
        return None


def resolve_target(relative_path):
    if not isinstance(relative_path, str) or not relative_path.strip():
        raise ValueError("Invalid or empty target file path.")

    relative = Path(relative_path)

    if relative.is_absolute():
        raise ValueError("Absolute paths are not allowed.")

    if ".." in relative.parts:
        raise ValueError("Path traversal is not allowed.")

    target = (PROJECT / relative).resolve()

    if not target.is_relative_to(PROJECT):
        raise ValueError("Target is outside the project folder.")

    if any(part in EXCLUDED_PARTS for part in relative.parts):
        raise ValueError("Target is inside an excluded directory.")

    if not target.is_file():
        raise FileNotFoundError(f"Target file not found: {relative_path}")

    return target


def validate_patches(data):
    print("\nVALIDATING PATCH OPERATIONS")
    print("-" * 60)

    validated = []
    errors = []
    file_contents = {}

    for index, patch in enumerate(data["patches"], start=1):
        label = patch.get("label", f"Operation {index}")

        try:
            if not isinstance(patch, dict):
                raise ValueError("Patch operation must be an object.")

            file_name = patch.get("file")
            find_text = patch.get("find")
            replace_text = patch.get("replace", "")

            if not isinstance(find_text, str) or not find_text:
                raise ValueError("'find' must be a non-empty string.")

            if not isinstance(replace_text, str):
                raise ValueError("'replace' must be a string.")

            target = resolve_target(file_name)

            if target not in file_contents:
                file_contents[target] = target.read_text(
                    encoding="utf-8",
                    errors="strict"
                )

            content = file_contents[target]
            occurrences = content.count(find_text)

            if occurrences != 1:
                raise ValueError(
                    f"Expected exactly 1 match, found {occurrences}."
                )

            file_contents[target] = content.replace(
                find_text,
                replace_text,
                1
            )

            validated.append({
                "file": target,
                "label": label
            })

            print(f"[VALID] {label}")

        except Exception as error:
            errors.append((label, str(error)))
            print(f"[INVALID] {label}: {error}")

    if errors:
        print("\nPATCH VALIDATION FAILED")
        print("No files have been modified.")
        return None

    print("\nALL PATCH OPERATIONS VALIDATED.")
    return file_contents, validated


def create_backup(file_contents):
    timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
    backup_dir = BACKUP_DIR / f"BACKUP_BEFORE_PATCH_{timestamp}"

    backup_dir.mkdir(parents=True, exist_ok=False)

    for target in file_contents:
        relative = target.relative_to(PROJECT)
        backup_file = backup_dir / relative
        backup_file.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(target, backup_file)

    print(f"\nBackup created: {backup_dir}")
    return backup_dir


def write_patches(file_contents, backup_dir):
    temporary_files = {}
    written_files = []

    try:
        # Prepare all temporary files before replacing originals.
        for target, content in file_contents.items():
            temp_file = target.with_name(target.name + ".patchtmp")
            temp_file.write_text(content, encoding="utf-8", newline="")
            temporary_files[target] = temp_file

        # Replace originals only after all temporary files are ready.
        for target, temp_file in temporary_files.items():
            temp_file.replace(target)
            written_files.append(target)

        return True

    except Exception as error:
        print(f"\nWRITE ERROR: {error}")
        print("Starting rollback...")

        rollback_errors = []

        for target in written_files:
            try:
                relative = target.relative_to(PROJECT)
                backup_file = backup_dir / relative
                shutil.copy2(backup_file, target)
                print(f"[RESTORED] {relative}")
            except Exception as rollback_error:
                rollback_errors.append((target, rollback_error))

        for temp_file in temporary_files.values():
            try:
                if temp_file.exists():
                    temp_file.unlink()
            except OSError:
                pass

        if rollback_errors:
            print("\nCRITICAL: Some rollback operations failed.")
            for target, error in rollback_errors:
                print(f"{target}: {error}")
        else:
            print("Rollback completed.")

        return False

    finally:
        for temp_file in temporary_files.values():
            try:
                if temp_file.exists():
                    temp_file.unlink()
            except OSError:
                pass


def write_log(patch_name, status, details):
    LOG_DIR.mkdir(parents=True, exist_ok=True)

    log_file = LOG_DIR / "PATCH_LOG.txt"

    with log_file.open("a", encoding="utf-8") as file:
        file.write("\n" + "=" * 65 + "\n")
        file.write(f"Date   : {datetime.now()}\n")
        file.write(f"Patch  : {patch_name}\n")
        file.write(f"Status : {status}\n")
        file.write(f"Details: {details}\n")


def main():
    print_header()

    patch_file = choose_patch_file()

    if patch_file is None:
        print("\nPatch cancelled.")
        return

    data = load_patch_file(patch_file)

    if data is None:
        return

    print(f"\nPatch name: {data.get('patch_name', patch_file.name)}")
    print(f"Operations: {len(data['patches'])}")

    result = validate_patches(data)

    if result is None:
        write_log(patch_file.name, "VALIDATION FAILED", "No files modified.")
        return

    file_contents, validated = result

    print("\n" + "=" * 65)
    print("PATCH VALIDATION SUCCESSFUL")
    print(f"Files affected: {len(file_contents)}")
    print(f"Operations    : {len(validated)}")
    print("=" * 65)

    confirmation = input(
        "\nApply these changes? Type YES to continue: "
    ).strip()

    if confirmation != "YES":
        print("\nPatch cancelled. No files modified.")
        write_log(patch_file.name, "CANCELLED", "User cancelled.")
        return

    try:
        backup_dir = create_backup(file_contents)
    except Exception as error:
        print(f"\nBACKUP FAILED: {error}")
        print("Patch stopped. No files modified.")
        write_log(patch_file.name, "BACKUP FAILED", str(error))
        return

    success = write_patches(file_contents, backup_dir)

    if success:
        print("\nPATCH APPLIED SUCCESSFULLY.")
        write_log(
            patch_file.name,
            "SUCCESS",
            f"{len(validated)} operations applied."
        )

        # Auto-push applied patch changes to GitHub (best-effort; logged, not blocking patch result)
        auto_push(patch_file.name)

    else:
        print("\nPATCH FAILED. Check rollback status above.")
        write_log(patch_file.name, "WRITE FAILED", "Check rollback status.")


if __name__ == "__main__":
    main()
