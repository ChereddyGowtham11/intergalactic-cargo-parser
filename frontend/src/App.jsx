import { useCallback, useEffect, useMemo, useState } from "react";

const API_URL = "/api/cargo";
const SYNC_LABEL = "Sync Data";
const SYNC_BUSY_LABEL = "Aligning quantum drives...";
const SYNC_DURATION_MS = 2500;

function sortManifest(records) {
  // Business Rule 4: heaviest first; any "Earth" destination pinned to bottom.
  const earth = [];
  const others = [];
  for (const r of records) {
    (r.destination === "Earth" ? earth : others).push(r);
  }
  others.sort((a, b) => b.weight_kg - a.weight_kg);
  earth.sort((a, b) => b.weight_kg - a.weight_kg);
  return [...others, ...earth];
}

function CargoCard({ record, rank }) {
  const isEarth = record.destination === "Earth";
  const isSector7 = record.destination.includes("Sector-7");
  return (
    <article className={`cargo-card${isEarth ? " cargo-card--earth" : ""}`}>
      <header className="cargo-card__head">
        <span className="cargo-card__rank">#{rank}</span>
        <span className="cargo-card__id">{record.cargo_id}</span>
        {isEarth && <span className="badge badge--earth">EARTH · PINNED</span>}
        {isSector7 && <span className="badge badge--sector7">SECTOR-7 · ×1.45</span>}
      </header>
      <div className="cargo-card__weight">
        <span className="cargo-card__weight-value">
          {record.weight_kg.toLocaleString()}
        </span>
        <span className="cargo-card__weight-unit">kg</span>
      </div>
      <div className="cargo-card__destination">
        <span className="label">Destination</span>
        <span className="value">{record.destination}</span>
      </div>
      <footer className="cargo-card__foot">
        <span className="label">Manifest date</span>
        <span className="value mono">{record.date}</span>
      </footer>
    </article>
  );
}

export default function App() {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState(null);

  const fetchManifest = useCallback(async () => {
    setError(null);
    try {
      const res = await fetch(API_URL);
      if (!res.ok) throw new Error(`API responded ${res.status}`);
      const data = await res.json();
      setRecords(data);
      setLastSync(new Date());
    } catch (err) {
      setError(err.message || "Unable to reach mission control.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchManifest();
  }, [fetchManifest]);

  const sorted = useMemo(() => sortManifest(records), [records]);

  const totalWeight = useMemo(
    () => sorted.reduce((sum, r) => sum + r.weight_kg, 0),
    [sorted]
  );

  const handleSync = useCallback(() => {
    if (syncing) return;
    setSyncing(true);
    // UX Rule: 2.5s lock with custom label, then refresh.
    const start = Date.now();
    fetchManifest().finally(() => {
      const elapsed = Date.now() - start;
      const remaining = Math.max(0, SYNC_DURATION_MS - elapsed);
      setTimeout(() => setSyncing(false), remaining);
    });
  }, [syncing, fetchManifest]);

  return (
    <div className="app">
      <div className="starfield" aria-hidden="true" />
      <div className="grid-overlay" aria-hidden="true" />

      <header className="topbar">
        <div className="topbar__brand">
          <div className="logo">
            <span className="logo__ring" />
            <span className="logo__core" />
          </div>
          <div className="topbar__title">
            <span className="topbar__eyebrow">Intergalactic Cargo Authority</span>
            <h1>Cargo Triager · Mission Control</h1>
          </div>
        </div>
        <div className="topbar__status">
          <span className={`pulse ${error ? "pulse--err" : "pulse--ok"}`} />
          <span className="topbar__status-text">
            {error ? "Relay Offline" : "Quantum Relay Online"}
          </span>
        </div>
      </header>

      <section className="stats">
        <StatCard
          label="Valid Records"
          value={sorted.length}
          hint="post-anomaly filter"
        />
        <StatCard
          label="Total Tonnage"
          value={`${totalWeight.toLocaleString()} kg`}
          hint="across all destinations"
        />
        <StatCard
          label="Heaviest Shipment"
          value={
            sorted.find((r) => r.destination !== "Earth")?.cargo_id || "—"
          }
          hint={
            sorted.find((r) => r.destination !== "Earth")?.destination ||
            "Awaiting data"
          }
        />
        <StatCard
          label="Last Sync"
          value={lastSync ? lastSync.toLocaleTimeString() : "—"}
          hint="local time"
        />
      </section>

      <section className="controls">
        <div className="controls__meta">
          <span className="label">Sort policy</span>
          <span className="value">
            Heaviest → Lightest <span className="dim">(Earth pinned bottom)</span>
          </span>
        </div>
        <button
          type="button"
          className="sync-btn"
          onClick={handleSync}
          disabled={syncing || loading}
        >
          <span className="sync-btn__dot" />
          {syncing ? SYNC_BUSY_LABEL : SYNC_LABEL}
        </button>
      </section>

      {error && (
        <div className="error-banner">
          <strong>Connection lost.</strong> {error} · Make sure the Flask API is
          running on <code>http://127.0.0.1:5000</code>.
        </div>
      )}

      {loading ? (
        <div className="empty">Receiving telemetry…</div>
      ) : sorted.length === 0 ? (
        <div className="empty">No valid cargo records. Check the parser output.</div>
      ) : (
        <main className="grid">
          {sorted.map((record, idx) => (
            <CargoCard
              key={record.cargo_id}
              record={record}
              rank={idx + 1}
            />
          ))}
        </main>
      )}

      <footer className="footer">
        <span>Intergalactic Cargo Authority · Node 07</span>
        <span className="dim">
          Built by Gowtham · Task 3 Dashboard · {new Date().getFullYear()}
        </span>
      </footer>
    </div>
  );
}

function StatCard({ label, value, hint }) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      <span className="stat__value">{value}</span>
      <span className="stat__hint">{hint}</span>
    </div>
  );
}
