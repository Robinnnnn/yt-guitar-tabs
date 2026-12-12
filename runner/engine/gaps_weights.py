"""Provision the exact MIT-licensed GAPS paper checkpoint used by the detector."""
import hashlib
import os
from pathlib import Path
import shutil
import tempfile
from urllib.request import urlopen

MODEL_REVISION = "b7bec65a2b860aca72856b0feef58b5df407b777"
MODEL_SHA256 = "94a7c936ec9fde83686d29007dc256274384e832739cadece39e92cee3b69a7e"
MODEL_NAME = "guitar-gaps-paper-version-12200_iterations.pth"
MODEL_URL = f"https://huggingface.co/xavriley/midi-transcription-models/resolve/{MODEL_REVISION}/{MODEL_NAME}"
DECODER_REVISION = "7568dc7f78b625e40cf9776e2806d164006610e3"


def checkpoint_path():
    directory = Path(os.environ.get("TAB_SESSION_MODEL_DIR", Path.home() / ".cache" / "yt-guitar-tabs" / "models"))
    return directory / MODEL_NAME


def verify(path):
    with path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != MODEL_SHA256:
            raise ValueError("GAPS checkpoint failed SHA-256 verification")


def provision():
    path = checkpoint_path()
    if path.exists():
        verify(path)
        return path
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as output:
        temp = Path(output.name)
    try:
        with urlopen(MODEL_URL, timeout=120) as source, temp.open("wb") as output:
            shutil.copyfileobj(source, output)
        verify(temp)
        os.replace(temp, path)
    finally:
        temp.unlink(missing_ok=True)
    return path


if __name__ == "__main__":
    print(provision())
