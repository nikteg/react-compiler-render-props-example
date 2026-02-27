import { useEffect, useRef, useState } from "react";

/**
 * Tracks whether one or more callback references stay stable across renders.
 * Pass a single `callback` for simple cases, or a `callbacks` record to
 * track each level of a nested render-prop chain independently.
 */
export function RenderTracker({
  label,
  callback,
  callbacks,
  children,
}: {
  label: string;
  callback?: unknown;
  callbacks?: Record<string, unknown>;
  children: React.ReactNode;
}) {
  const allCallbacks = callbacks ?? (callback != null ? { callback } : {});

  return (
    <div style={cardStyle}>
      <h3 style={{ margin: "0 0 8px" }}>{label}</h3>
      {Object.entries(allCallbacks).map(([name, cb]) => (
        <CallbackTracker key={name} name={name} callback={cb} />
      ))}
      <div style={{ marginTop: 12 }}>{children}</div>
    </div>
  );
}

function CallbackTracker({ name, callback }: { name: string; callback: unknown }) {
  const renderCount = useRef(0);
  const prevCallback = useRef(callback);
  const [referenceChanges, setReferenceChanges] = useState(0);
  const [totalRenders, setTotalRenders] = useState(0);

  renderCount.current += 1;

  useEffect(() => {
    setTotalRenders(renderCount.current);

    if (prevCallback.current !== callback) {
      setReferenceChanges((c) => c + 1);
      prevCallback.current = callback;
    }
  });

  const stable = referenceChanges === 0 && totalRenders > 1;

  return (
    <div style={statsRow}>
      <span style={nameStyle}>{name}</span>
      <Stat label="Renders" value={totalRenders} />
      <Stat label="Ref changes" value={referenceChanges} />
      <Tag stable={stable} renders={totalRenders} />
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <span style={statStyle}>
      {label}: <strong>{value}</strong>
    </span>
  );
}

function Tag({ stable, renders }: { stable: boolean; renders: number }) {
  if (renders <= 1) return <span style={tagNeutral}>waiting for re-render…</span>;
  return stable ? (
    <span style={tagGreen}>MEMOIZED</span>
  ) : (
    <span style={tagRed}>NOT MEMOIZED</span>
  );
}

const cardStyle: React.CSSProperties = {
  border: "1px solid #444",
  borderRadius: 10,
  padding: 16,
  marginBottom: 16,
  background: "rgba(255,255,255,0.03)",
};

const statsRow: React.CSSProperties = {
  display: "flex",
  gap: 16,
  alignItems: "center",
  flexWrap: "wrap",
  marginBottom: 4,
};

const nameStyle: React.CSSProperties = {
  fontSize: 13,
  fontWeight: 600,
  color: "#ccc",
  minWidth: 120,
};

const statStyle: React.CSSProperties = {
  fontSize: 14,
  color: "#aaa",
};

const tagGreen: React.CSSProperties = {
  background: "#22c55e",
  color: "#000",
  padding: "2px 8px",
  borderRadius: 4,
  fontSize: 12,
  fontWeight: 700,
};

const tagRed: React.CSSProperties = {
  background: "#ef4444",
  color: "#fff",
  padding: "2px 8px",
  borderRadius: 4,
  fontSize: 12,
  fontWeight: 700,
};

const tagNeutral: React.CSSProperties = {
  background: "#666",
  color: "#fff",
  padding: "2px 8px",
  borderRadius: 4,
  fontSize: 12,
  fontWeight: 700,
};
