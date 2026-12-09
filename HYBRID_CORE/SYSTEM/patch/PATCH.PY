import json
import os
import shutil
import subprocess
import tempfile
from pathlib import Path
from datetime import datetime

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


def load_env():
    values = {}
    if not ENV_PATH.is_file():
        return values
    for raw in ENV_PATH.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in ("'", '"'):
            value = value[1:-1]
        values[key.strip()] = value
    return values


def run_git(args, check=True, extra_env=None):
    env = os.environ.copy()
    if extra_env:
        env.update(extra_env)
    result = subprocess.run(
        [shutil.which("git") or "git", *args],
        cwd=str(PROJECT), capture_output=True, text=True,
        encoding="utf-8", errors="replace", shell=False, env=env
    )
    if check and result.returncode:
        raise RuntimeError((result.stderr or result.stdout or "Git command failed").strip())
    return result


def git_push_all(patch_name):
    # Exactly one confirmation per selected patch run, including validation failures.
    answer = input("\nPush ALL current project changes to GitHub? (Y/N): ").strip().upper()
    if answer != "Y":
        print("GitHub push skipped. Local files are unchanged by this choice.")
        return

    askpass_path = None
    try:
        cfg = load_env()
        user = cfg.get("GITHUB_USER", "").strip()
        repo = cfg.get("GITHUB_REPO", "").strip()
        token = cfg.get("GITHUB_TOKEN", "").strip()
        branch = cfg.get("GITHUB_BRANCH", "").strip()
        if not (user and repo and token):
            raise RuntimeError("Set GITHUB_USER, GITHUB_REPO and GITHUB_TOKEN in .env.")

        if run_git(["rev-parse", "--is-inside-work-tree"], check=False).returncode:
            raise RuntimeError("This folder is not a Git repository.")

        # Refuse to stage anything if .env is not ignored: it may contain the PAT.
        if ENV_PATH.exists():
            ignored = run_git(["check-ignore", "-q", ".env"], check=False)
            if ignored.returncode != 0:
                raise RuntimeError(".env is NOT ignored by Git. Add .env to .gitignore before pushing.")

        expected = f"https://github.com/{user}/{repo}.git"
        expected_ssh = f"git@github.com:{user}/{repo}.git"
        remote = run_git(["remote", "get-url", "origin"], check=False)
        if remote.returncode:
            run_git(["remote", "add", "origin", expected])
        else:
            current = remote.stdout.strip().rstrip("/")
            if current not in (expected, expected[:-4], expected_ssh, expected_ssh[:-4]):
                raise RuntimeError("origin does not match GITHUB_USER/GITHUB_REPO in .env.")

        if not branch:
            branch = run_git(["branch", "--show-current"]).stdout.strip()
        if not branch:
            raise RuntimeError("Could not determine the current Git branch.")

        # Stage all non-ignored project changes, not only files touched by this patch.
        run_git(["add", "-A"])

        staged = run_git(["diff", "--cached", "--quiet"], check=False)
        if staged.returncode == 1:
            commit = run_git(
                ["commit", "-m", f"SYNC: {patch_name}"],
                check=False
            )
            if commit.returncode:
                raise RuntimeError((commit.stderr or commit.stdout).strip())
        elif staged.returncode != 0:
            raise RuntimeError("Could not inspect Git staging area.")

        # Push even when there was no new commit, so earlier local commits are synchronized.
        askpass = tempfile.NamedTemporaryFile(
            mode="w", suffix=".cmd", prefix="factory_askpass_",
            delete=False, encoding="utf-8", newline=""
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

        push_env = {
            "GIT_ASKPASS": askpass_path,
            "GIT_TERMINAL_PROMPT": "0",
            "FACTORY_GIT_USER": user,
            "FACTORY_GIT_TOKEN": token
        }
        push = run_git(
            ["push", "-u", "origin", f"HEAD:refs/heads/{branch}"],
            check=False, extra_env=push_env
        )
        if push.returncode:
            raise RuntimeError((push.stderr or push.stdout).strip())
        print(f"GitHub sync successful: {user}/{repo} ({branch}).")

    except Exception as error:
        print(f"GitHub sync failed: {error}")
        print("Your local project files remain available.")
    finally:
        if askpass_path:
            try:
                Path(askpass_path).unlink(missing_ok=True)
            except OSError:
                pass


def choose_patch():
    PATCH_DIR.mkdir(parents=True, exist_ok=True)
    files = sorted(p for p in PATCH_DIR.glob("*.txt") if p.is_file())
    if not files:
        print("No .txt patch files found.")
        return None
    print("\nAVAILABLE PATCH FILES")
    print("-" * 50)
    for i, path in enumerate(files, 1):
        print(f"{i}. {path.name}")
    while True:
        choice = input("\nSelect patch number (0 to cancel): ").strip()
        if choice == "0":
            return None
        if choice.isdigit() and 1 <= int(choice) <= len(files):
            return files[int(choice) - 1]
        print("Invalid selection.")


def resolve_target(relative):
    if not isinstance(relative, str) or not relative.strip():
        raise ValueError("Invalid target path.")
    rel = Path(relative)
    if rel.is_absolute() or ".." in rel.parts:
        raise ValueError("Absolute paths and path traversal are prohibited.")
    if any(part.lower() in {x.lower() for x in EXCLUDED_PARTS} for part in rel.parts):
        raise ValueError("Target is inside an excluded directory.")
    target = (PROJECT / rel).resolve()
    if not target.is_relative_to(PROJECT) or not target.is_file():
        raise FileNotFoundError(f"Existing target file not found: {relative}")
    if target.suffix.lower() not in SUPPORTED_EXTENSIONS:
        raise ValueError(f"Unsupported extension: {target.suffix}")
    return target


def validate_patch(data):
    print("\nVALIDATING PATCH OPERATIONS")
    print("-" * 65)
    originals, finals, validated, errors = {}, {}, [], []

    for index, op in enumerate(data.get("patches", []), 1):
        label = op.get("label", f"Operation {index}") if isinstance(op, dict) else f"Operation {index}"
        try:
            if not isinstance(op, dict):
                raise ValueError("Operation must be an object.")
            if op.get("enabled", True) is False:
                print(f"[SKIPPED] {label} (disabled)")
                continue

            target = resolve_target(op.get("file"))
            if target not in originals:
                originals[target] = target.read_text(encoding="utf-8")
                finals[target] = originals[target]
            current = finals[target]
            kind = str(op.get("operation", "find_replace")).lower()

            if kind in ("find_replace", "replace"):
                find_text = op.get("find")
                replace_text = op.get("replace")
                expected = op.get("expected_matches", 1)
                if not isinstance(find_text, str) or not find_text:
                    raise ValueError("'find' must be non-empty text.")
                if not isinstance(replace_text, str):
                    raise ValueError("'replace' must be text.")
                if not isinstance(expected, int) or expected < 1:
                    raise ValueError("expected_matches must be a positive integer.")
                count = current.count(find_text)
                if count == expected:
                    finals[target] = current.replace(find_text, replace_text, expected)
                elif count == 0 and replace_text and replace_text in current:
                    print(f"[ALREADY APPLIED] {label}")
                    validated.append((target, label, "already_applied"))
                    continue
                else:
                    raise ValueError(
                        f"Expected {expected} match(es), found {count}; replacement not already present."
                    )
                kind = "find_replace"

            elif kind == "replace_file":
                content = op.get("content")
                if not isinstance(content, str) or not content:
                    raise ValueError("'content' must contain the complete file.")
                finals[target] = content
            else:
                raise ValueError(f"Unsupported operation: {kind}")

            validated.append((target, label, kind))
            print(f"[VALID] {label} | {kind} | {target.relative_to(PROJECT)}")

        except Exception as error:
            errors.append((label, str(error)))
            print(f"[INVALID] {label}: {error}")

    if errors:
        print("\nPATCH VALIDATION FAILED")
        for label, error in errors:
            print(f"- {label}: {error}")
        print("\nNo files have been modified.")
        return None
    if not validated:
        print("No enabled patch operations.")
        return None
    return originals, finals, validated


def apply_patch(originals, finals):
    temps, written = {}, []
    try:
        for target, content in finals.items():
            if content == originals[target]:
                continue
            temp = target.with_name(target.name + ".patchtmp")
            if temp.exists():
                raise FileExistsError(f"Temporary file exists: {temp}")
            with temp.open("w", encoding="utf-8", newline="") as stream:
                stream.write(content)
                stream.flush()
                os.fsync(stream.fileno())
            shutil.copystat(target, temp)
            temps[target] = temp

        for target, temp in temps.items():
            temp.replace(target)
            written.append(target)

        for target, content in finals.items():
            if target.read_text(encoding="utf-8") != content:
                raise RuntimeError(f"Post-write verification failed: {target}")
        print(f"\nPatch applied. Files changed: {len(written)}")
        if not written:
            print("All requested changes were already present; no files needed editing.")
        return True

    except Exception as error:
        print(f"\nPATCH WRITE ERROR: {error}")
        print("Attempting in-memory rollback.")
        for target in reversed(written):
            rollback = target.with_name(target.name + ".rollbacktmp")
            try:
                rollback.write_text(originals[target], encoding="utf-8")
                rollback.replace(target)
                print(f"[RESTORED] {target.relative_to(PROJECT)}")
            except Exception as rollback_error:
                print(f"[ROLLBACK FAILED] {target}: {rollback_error}")
        return False
    finally:
        for temp in temps.values():
            try:
                temp.unlink(missing_ok=True)
            except OSError:
                pass


def write_log(name, status):
    try:
        LOG_DIR.mkdir(parents=True, exist_ok=True)
        with (LOG_DIR / "PATCH_LOG.txt").open("a", encoding="utf-8") as log:
            log.write("\n" + "=" * 65 + "\n")
            log.write(f"Date: {datetime.now()}\nPatch: {name}\nStatus: {status}\n")
    except OSError as error:
        print(f"Log warning: {error}")


def execute_selected_patch(patch_file):
    try:
        data = json.loads(patch_file.read_text(encoding="utf-8-sig"))
        if not isinstance(data, dict) or not isinstance(data.get("patches"), list):
            raise ValueError("Patch JSON must contain a patches list.")
        name = data.get("patch_name", patch_file.stem)
        print(f"\nPatch name : {name}")
        print(f"Operations : {len(data['patches'])}")
        result = validate_patch(data)
        if result is None:
            write_log(patch_file.name, "VALIDATION FAILED / NO FILES MODIFIED")
            return name
        originals, finals, validated = result
        if apply_patch(originals, finals):
            write_log(patch_file.name, f"SUCCESS ({len(validated)} operations)")
        else:
            write_log(patch_file.name, "WRITE FAILED / ROLLBACK ATTEMPTED")
        return name
    except Exception as error:
        print(f"\nPATCH FILE ERROR: {error}")
        write_log(patch_file.name, "PATCH FILE ERROR")
        return patch_file.stem


def main():
    print("=" * 65)
    print("CONTENT FACTORY - PATCH ENGINE V4")
    print("NO DISK BACKUPS | IDEMPOTENT PATCHES | ONE OPTIONAL GIT SYNC")
    print("=" * 65)
    patch_file = choose_patch()
    if patch_file is None:
        print("Patch cancelled.")
        return
    patch_name = execute_selected_patch(patch_file)
    # Always offer one sync after a selected patch run, even when the patch
    # is already applied or validation fails. This can push earlier local work.
    git_push_all(patch_name)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print("\nInterrupted by user.")
    except Exception as error:
        print(f"\nUNEXPECTED ERROR: {error}")
