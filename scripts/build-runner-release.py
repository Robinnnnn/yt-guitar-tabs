"""Bundle server-only Python modules into the same immutable Worker version as their API."""
import base64
import hashlib
import io
import json
from pathlib import Path
import zipfile

repo = Path(__file__).resolve().parents[1]
sources = [*repo.glob("runner/*.py"), *repo.glob("runner/engine/*.py"), repo / "scripts/import-song.py"]
archive = io.BytesIO()
with zipfile.ZipFile(archive, "w") as output:
    for path in sorted(sources):
        if path.name.startswith("test_"):
            continue
        info = zipfile.ZipInfo(path.relative_to(repo).as_posix())
        output.writestr(info, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
data = archive.getvalue()
encoded = base64.b64encode(data).decode()
parts = {f"RUNNER_PART_{i // 12000:04d}":encoded[i:i + 12000] for i in range(0, len(encoded), 12000)}
if len(encoded) > 600_000:
    raise ValueError("Runner release exceeds Cloudflare's container startup environment limit")
release = {"RUNNER_SHA256":hashlib.sha256(data).hexdigest(), **parts}
target = repo / "worker/runner-release.generated.js"
target.write_text("export default " + json.dumps(release, separators=(",", ":")) + ";\n")
