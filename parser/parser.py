"""
Task 1: Manifest Parser
Parses manifest.txt into a clean JSON array applying two business rules:
  Rule 1 - if DESTINATION contains exact substring "Sector-7", multiply weight by 1.45
  Rule 2 - round to nearest int; if result is a Prime Number, discard the record
"""
import json
import re
from math import isqrt
from pathlib import Path

LINE_RE = re.compile(
    r"^\[(?P<date>\d{4}-\d{2}-\d{2})\]\s*\|\|\s*"
    r"(?P<cargo_id>CRG-\d+)\s*::\s*"
    r"(?P<weight>\d+(?:\.\d+)?)\s*>>\s*"
    r"(?P<destination>.+?)\s*$"
)


def is_prime(n: int) -> bool:
    if n < 2:
        return False
    if n < 4:
        return True
    if n % 2 == 0:
        return False
    for i in range(3, isqrt(n) + 1, 2):
        if n % i == 0:
            return False
    return True


def parse_manifest(path: Path) -> list[dict]:
    records: list[dict] = []
    with path.open("r", encoding="utf-8") as fh:
        for raw in fh:
            line = raw.strip()
            if not line:
                continue
            m = LINE_RE.match(line)
            if not m:
                continue

            cargo_id = m["cargo_id"]
            date = m["date"]
            destination = m["destination"]
            weight = float(m["weight"])

            # Rule 1: Sector-7 multiplier (case-sensitive, exact substring)
            if "Sector-7" in destination:
                weight *= 1.45

            # Rule 2: round, then discard if prime
            final_weight = round(weight)
            if is_prime(final_weight):
                continue

            records.append(
                {
                    "cargo_id": cargo_id,
                    "date": date,
                    "weight_kg": final_weight,
                    "destination": destination,
                }
            )
    return records


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    manifest = root / "manifest.txt"
    out_path = root / "data" / "Task 1 - Gowtham - Parser.json"

    records = parse_manifest(manifest)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(records, indent=2), encoding="utf-8")

    print(f"Parsed {len(records)} valid records -> {out_path.name}")


if __name__ == "__main__":
    main()
