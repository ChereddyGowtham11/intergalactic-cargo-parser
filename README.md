# Intergalactic Cargo Triager — Gowtham

An internal tool to parse, serve, and display legacy cargo manifests for the
Intergalactic Cargo Authority. Built as a one-day evaluation project.

**Stack:** Python (parser + Flask API) · React + Vite (dashboard)

---

## Project Layout

```
IntergalacticCargoTriager-Gowtham/
├── manifest.txt                          # raw legacy manifest input
├── parser/
│   └── parser.py                         # Task 1 — parser script
├── data/
│   └── Task 1 - Gowtham - Parser.json    # generated JSON output
├── backend/
│   ├── app.py                            # Task 2 — Flask REST API
│   └── requirements.txt
├── frontend/                             # Task 3 — React (Vite) dashboard
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       └── App.css
└── README.md
```

---

## Task 1 — The Parser

The parser reads `manifest.txt` and emits a clean JSON array, applying two
business rules:

1. **Sector-7 multiplier** — if the destination string contains the exact
   substring `Sector-7`, the weight is multiplied by `1.45`.
2. **Prime discard** — after Rule 1, the weight is rounded to the nearest
   whole number. If that integer is a Prime Number, the record is discarded
   entirely.

### Prime Number Logic

A standard deterministic trial-division check on the *post-multiplier, rounded*
weight: integers below 2 are non-prime; 2 and 3 are prime; even numbers above 2
are non-prime; everything else is tested against odd divisors up to
`isqrt(n)`. Records whose rounded weight is prime are dropped from the output
array before serialization.

### Run

```bash
cd IntergalacticCargoTriager-Gowtham
python parser/parser.py
# -> writes data/Task 1 - Gowtham - Parser.json
```

Expected: **10 valid records** (CRG-002 dropped — 17 is prime; CRG-005
dropped — 20 × 1.45 = 29 is prime).

---

## Task 2 — The API

A local Flask server exposing the parsed data over REST.

### Endpoints

| Method | Path           | Behavior                                                       |
|--------|----------------|----------------------------------------------------------------|
| GET    | `/api/cargo`   | Returns the JSON array of valid cargo records.                 |
| GET    | `/api/health`  | Health probe (`{"status":"ok"}`).                              |

### Business Rule 3 — System Override

Any request to `/api/cargo` carrying the header `X-System-Override: true`
bypasses the data and returns:

- **HTTP 418 I'm a teapot**
- Body (`text/plain`): `System override denied`

### Setup & Run

```bash
cd IntergalacticCargoTriager-Gowtham/backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate

pip install -r requirements.txt
python app.py
# -> http://127.0.0.1:5000
```

### cURL — Trigger the 418 Teapot Response

```bash
curl -i -H "X-System-Override: true" http://127.0.0.1:5000/api/cargo
```

Expected response:

```
HTTP/1.1 418 I'M A TEAPOT
Content-Type: text/plain; charset=utf-8

System override denied
```

### cURL — Normal Cargo Request

```bash
curl http://127.0.0.1:5000/api/cargo
```

---

## Task 3 — The Dashboard

A single-page React dashboard that fetches `/api/cargo`, renders the records
in a responsive card grid, and applies the project's display rules.

### Business Rule 4 — Sort Policy

- Sort by weight, **heaviest → lightest**.
- **Exception:** any cargo whose destination is exactly `Earth` is pinned to
  the absolute bottom of the list, regardless of its weight (CRG-008 at
  9999 kg ends up last).

### UX Rule — Sync Data Button

Clicking **Sync Data** disables the button, swaps its label to
`Aligning quantum drives...`, holds for **exactly 2.5 seconds**, then reverts.
Underneath the cosmetic delay it re-fetches `/api/cargo`.

### Setup & Run

```bash
cd IntergalacticCargoTriager-Gowtham/frontend
npm install
npm run dev
# -> http://localhost:5173
```

The Vite dev server proxies `/api/*` to the Flask backend on port 5000, so
make sure the backend is running first.

---

## End-to-End Local Dev (TL;DR)

Open two terminals:

**Terminal 1 — backend**
```bash
cd IntergalacticCargoTriager-Gowtham/backend
pip install -r requirements.txt
python app.py
```

**Terminal 2 — frontend**
```bash
cd IntergalacticCargoTriager-Gowtham/frontend
npm install
npm run dev
```

Then open <http://localhost:5173>.

---

## Notes for Reviewers

- Sector-7 detection is **case-sensitive, exact substring**, as specified.
- The Sector-7 multiplier is applied **before** rounding, and the prime check
  runs against the **rounded** result.
- Earth (`CRG-008`, 9999 kg) is pinned to the bottom of the dashboard list —
  it remains visible, just last.
- The 418 teapot response body is plain text exactly equal to
  `System override denied` (no JSON envelope, no trailing newline added by
  the code).
