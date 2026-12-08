
from pathlib import Path
from datetime import datetime

# ============================================================
# CONTENT FACTORY - FULL SOURCE BACKUP
# ============================================================

PROJECT = Path(__file__).resolve().parents[2]
BACKUP_DIR = PROJECT / "BACKUPS"

TIMESTAMP = datetime.now().strftime("%Y%m%d_%H%M%S")
OUTPUT = BACKUP_DIR / f"CONTENT_FACTORY_BACKUP_{TIMESTAMP}.txt"

INCLUDE_EXTENSIONS = {
    ".html", ".css", ".js", ".mjs", ".py",
    ".json", ".md", ".txt", ".xml", ".yaml",
    ".yml", ".ts", ".tsx", ".jsx", ".sql",
    ".sh", ".bat", ".ps1", ".env"
}

EXCLUDE_DIRS = {
    ".git", "__pycache__", "node_modules",
    ".venv", "venv", "dist", "build",
    "BACKUPS", ".cache", "cache",
    "renders", "frames", "temp", "tmp"
}

def collect_files():
    files = []

    for path in PROJECT.rglob("*"):
        if not path.is_file():
            continue

        relative = path.relative_to(PROJECT)

        if any(part in EXCLUDE_DIRS for part in relative.parts):
            continue

        if path.suffix.lower() in INCLUDE_EXTENSIONS:
            files.append(path)

    return sorted(files)

def create_backup():
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)

    files = collect_files()
    errors = []

    print("=" * 65)
    print("       CONTENT FACTORY - FULL SOURCE BACKUP")
    print("=" * 65)
    print(f"Project : {PROJECT}")
    print(f"Output  : {OUTPUT}")
    print(f"Files   : {len(files)}")
    print("-" * 65)

    with OUTPUT.open("w", encoding="utf-8") as backup:
        backup.write("=" * 75 + "\n")
        backup.write("CONTENT FACTORY - COMPLETE SOURCE BACKUP\n")
        backup.write("=" * 75 + "\n")
        backup.write(f"Backup Date : {datetime.now()}\n")
        backup.write(f"Project     : {PROJECT}\n")
        backup.write(f"Total Files : {len(files)}\n")
        backup.write("=" * 75 + "\n\n")

        for index, path in enumerate(files, start=1):
            relative = path.relative_to(PROJECT)

            try:
                content = path.read_text(
                    encoding="utf-8",
                    errors="replace"
                )

                backup.write("\n" + "=" * 75 + "\n")
                backup.write(f"FILE {index}: {relative}\n")
                backup.write("=" * 75 + "\n\n")
                backup.write(content)
                backup.write("\n\n")

                print(f"[{index}/{len(files)}] Backed up: {relative}")

            except Exception as error:
                errors.append((relative, str(error)))
                print(f"[ERROR] {relative}: {error}")

        backup.write("\n" + "=" * 75 + "\n")
        backup.write(f"BACKUP COMPLETED: {datetime.now()}\n")
        backup.write(f"FILES PROCESSED: {len(files) - len(errors)}\n")
        backup.write(f"ERRORS: {len(errors)}\n")
        backup.write("=" * 75 + "\n")

    print("\n" + "=" * 65)
    print("BACKUP PROCESS FINISHED")
    print(f"Backup file: {OUTPUT}")
    print(f"Successful : {len(files) - len(errors)}")
    print(f"Errors     : {len(errors)}")
    print("=" * 65)

    if errors:
        print("\nFiles with errors:")
        for path, error in errors:
            print(f"- {path}: {error}")

if __name__ == "__main__":
    create_backup()
