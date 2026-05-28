"""
Task 2: REST API for the parsed cargo manifest.

Endpoints:
  GET /api/cargo           -> JSON array of valid cargo records
  GET /api/health          -> simple health probe

Business Rule 3: any request carrying the header `X-System-Override: true`
must bypass the data and return HTTP 418 with the exact text body
"System override denied".
"""
import json
import subprocess
import sys
from pathlib import Path

from flask import Flask, Response, jsonify, request
from flask_cors import CORS

ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT / "data" / "Task 1 - Gowtham - Parser.json"
PARSER = ROOT / "parser" / "parser.py"

app = Flask(__name__)
CORS(app)


def _ensure_data() -> list[dict]:
    if not DATA_FILE.exists():
        subprocess.run([sys.executable, str(PARSER)], check=True)
    return json.loads(DATA_FILE.read_text(encoding="utf-8"))


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "service": "intergalactic-cargo-triager"})


@app.get("/api/cargo")
def cargo():
    # Business Rule 3 — strict 418 teapot override
    if request.headers.get("X-System-Override", "").strip().lower() == "true":
        return Response(
            "System override denied",
            status=418,
            mimetype="text/plain",
        )
    return jsonify(_ensure_data())


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
