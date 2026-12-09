"""Read-only fingerprint of one terminal job, covering its artifacts, review caches and SQLite ledger."""
import hashlib
import os
from pathlib import Path
import re
import sys

job_id = sys.argv[1]
if not re.fullmatch(r"[0-9a-f-]{36}", job_id):
    raise ValueError("Invalid job ID")
root = Path("/jobs") / job_id
orphaned_resume = (root / "published.json").is_file() and (root / "progress.json").is_file()
if not (root / "job.json").is_file() or not ((root / "result.json").is_file() or orphaned_resume):
    raise ValueError("Terminal job is missing")
digest = hashlib.sha256()
for path in sorted(root.rglob("*")):
    if path.is_symlink():
        content = hashlib.sha256(os.readlink(path).encode()).digest()
    elif path.is_file():
        with path.open("rb") as stream:
            content = hashlib.file_digest(stream, "sha256").digest()
    else:
        continue
    digest.update(os.fsencode(str(path.relative_to(root))) + b"\0" + content)
print(digest.hexdigest())
