"""Entrypoint supplied by the trusted Worker. Terminal job upgrades install code separately from the restored job filesystem."""
import base64
import hashlib
import io
import os
from pathlib import Path
import shutil
import sys
import zipfile

release = Path("/release")
if "RUNNER_SHA256" in os.environ:
    digest = os.environ.pop("RUNNER_SHA256")
    parts = [os.environ.pop(k) for k in sorted(os.environ) if k.startswith("RUNNER_PART_")]
    data = base64.b64decode("".join(parts), validate=True)
    if hashlib.sha256(data).hexdigest() != digest:
        raise RuntimeError("Invalid runner release")
    if release.exists():
        shutil.rmtree(release)
    release.mkdir()
    with zipfile.ZipFile(io.BytesIO(data)) as archive:
        archive.extractall(release)
    if not (release / "public").exists():
        (release / "public").symlink_to("/app/public", target_is_directory=True)
    (release / "revision").write_text(digest)
if (release / "revision").exists():
    os.environ["TAB_SESSION_ENGINE_REVISION"] = (release / "revision").read_text()
else:
    # A pre-release snapshot resumes the application baked into its own image.
    release = Path("/app")
os.chdir(release)
os.execv(sys.executable, [sys.executable, "runner/service.py"])
