"""Build the index before starting one server process in a fresh container."""
import os
from pathlib import Path
import subprocess
import sys

root = Path(__file__).resolve().parent
if not os.getenv("GEMINI_API_KEY", "").strip():
    sys.exit("Set GEMINI_API_KEY in the container environment.")
for i in range(1, 7):
    path = root / "backend" / "data" / f"sample_{i}.pdf"
    if not path.is_file():
        sys.exit("Missing " + path.name + ". Mount all six PDFs at /app/backend/data.")
subprocess.run([sys.executable, "backend/app/services/vector_store.py"], cwd=root, check=True)
os.execv(sys.executable, [
    sys.executable, "-m", "uvicorn", "run_finbase:app", "--host", "0.0.0.0",
    "--port", os.environ.get("PORT", "8000"), "--workers", "1",
])
