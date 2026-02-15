import { useState, useRef, useEffect, useCallback } from "react";

const COLORS = {
  bg: "#0a0a0f",
  panel: "#12121a",
  border: "#1e1e2e",
  text: "#c8c8d4",
  textDim: "#6a6a7a",
  textBright: "#eeeef4",
  accent1: "#6366f1", // indigo - contraction modes
  accent2: "#10b981", // emerald - invariants
  accent3: "#f59e0b", // amber - drift/deformation
  accent4: "#ec4899", // pink - trajectories
  red: "#ef4444",
  orange: "#f97316",
  cyan: "#06b6d4",
};

// ─── RADAR CHART for 5 invariants ───
function InvariantRadar({ values, prevValues, label, size = 240 }) {
  const cx = size / 2, cy = size / 2, r = size * 0.38;
  const labels = ["Redundancy", "Connectivity\nDensity", "Feedback\nLatency", "Regeneration\nRate", "Dependency\nConcentration"];
  const shortLabels = ["RED", "CON", "FBL", "REG", "DEP"];

  const pointAt = (i, val) => {
    const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    return { x: cx + Math.cos(angle) * r * val, y: cy + Math.sin(angle) * r * val };
  };

  const rings = [0.25, 0.5, 0.75, 1.0];
  const axes = Array.from({ length: 5 }, (_, i) => {
    const angle = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r, angle };
  });

  const currentPoly = values.map((v, i) => pointAt(i, v));
  const prevPoly = prevValues ? prevValues.map((v, i) => pointAt(i, v)) : null;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      {rings.map((ring, i) => (
        <polygon key={i} points={Array.from({ length: 5 }, (_, j) => {
          const p = pointAt(j, ring);
          return `${p.x},${p.y}`;
        }).join(" ")} fill="none" stroke={COLORS.border} strokeWidth={0.5} opacity={0.6} />
      ))}
      {axes.map((a, i) => (
        <g key={i}>
          <line x1={cx} y1={cy} x2={a.x} y2={a.y} stroke={COLORS.border} strokeWidth={0.5} opacity={0.6} />
          <text x={cx + Math.cos(a.angle) * (r + 18)} y={cy + Math.sin(a.angle) * (r + 18)}
            textAnchor="middle" dominantBaseline="middle" fill={COLORS.textDim} fontSize={8} fontFamily="monospace">
            {shortLabels[i]}
          </text>
        </g>
      ))}
      {prevPoly && (
        <polygon points={prevPoly.map(p => `${p.x},${p.y}`).join(" ")}
          fill={COLORS.accent3} fillOpacity={0.08} stroke={COLORS.accent3} strokeWidth={1} strokeDasharray="4,3" opacity={0.5} />
      )}
      <polygon points={currentPoly.map(p => `${p.x},${p.y}`).join(" ")}
        fill={COLORS.accent2} fillOpacity={0.15} stroke={COLORS.accent2} strokeWidth={1.5} />
      {currentPoly.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r={3} fill={COLORS.accent2} />
      ))}
      <text x={cx} y={size - 4} textAnchor="middle" fill={COLORS.textDim} fontSize={9} fontFamily="monospace">{label}</text>
    </svg>
  );
}

// ─── MANIFOLD VIZ showing contraction modes ───
function ManifoldViz({ mode, time, size = 260 }) {
  const cx = size / 2, cy = size / 2;

  const drawManifold = () => {
    const t = time;
    const paths = [];

    if (mode === "volume") {
      const shrink = 1 - t * 0.5;
      const r = 80 * shrink;
      const pts = Array.from({ length: 60 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 60;
        const wobble = 1 + 0.15 * Math.sin(a * 3 + t) + 0.1 * Math.cos(a * 5);
        return `${cx + Math.cos(a) * r * wobble},${cy + Math.sin(a) * r * wobble}`;
      });
      paths.push(<polygon key="m" points={pts.join(" ")} fill={COLORS.accent1} fillOpacity={0.12} stroke={COLORS.accent1} strokeWidth={1.5} />);
      if (t > 0) {
        const rOrig = 80;
        const ptsOrig = Array.from({ length: 60 }, (_, i) => {
          const a = (Math.PI * 2 * i) / 60;
          const wobble = 1 + 0.15 * Math.sin(a * 3) + 0.1 * Math.cos(a * 5);
          return `${cx + Math.cos(a) * rOrig * wobble},${cy + Math.sin(a) * rOrig * wobble}`;
        });
        paths.push(<polygon key="orig" points={ptsOrig.join(" ")} fill="none" stroke={COLORS.accent1} strokeWidth={0.7} strokeDasharray="3,3" opacity={0.3} />);
      }
    } else if (mode === "dimensional") {
      const squish = 1 - t * 0.7;
      const pts = Array.from({ length: 60 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 60;
        const rx = 80, ry = 80 * Math.max(0.1, squish);
        const wobble = 1 + 0.1 * Math.sin(a * 4);
        return `${cx + Math.cos(a) * rx * wobble},${cy + Math.sin(a) * ry * wobble}`;
      });
      paths.push(<polygon key="m" points={pts.join(" ")} fill={COLORS.accent1} fillOpacity={0.12} stroke={COLORS.accent1} strokeWidth={1.5} />);
      if (t > 0) {
        const ptsOrig = Array.from({ length: 60 }, (_, i) => {
          const a = (Math.PI * 2 * i) / 60;
          const wobble = 1 + 0.1 * Math.sin(a * 4);
          return `${cx + Math.cos(a) * 80 * wobble},${cy + Math.sin(a) * 80 * wobble}`;
        });
        paths.push(<polygon key="orig" points={ptsOrig.join(" ")} fill="none" stroke={COLORS.accent1} strokeWidth={0.7} strokeDasharray="3,3" opacity={0.3} />);
      }
      if (t > 0.3) {
        paths.push(<line key="ax" x1={cx - 90} y1={cy} x2={cx + 90} y2={cy} stroke={COLORS.accent3} strokeWidth={0.7} strokeDasharray="2,2" opacity={0.5} />);
        paths.push(<text key="lbl" x={cx + 92} y={cy + 3} fill={COLORS.accent3} fontSize={7} fontFamily="monospace" opacity={0.6}>collapsed axis</text>);
      }
    } else if (mode === "fragmentation") {
      const sep = t * 40;
      const r = 45;
      const drawBlob = (ox, oy, seed, opacity = 1) => {
        const pts = Array.from({ length: 30 }, (_, i) => {
          const a = (Math.PI * 2 * i) / 30;
          const wobble = 1 + 0.2 * Math.sin(a * 3 + seed);
          return `${cx + ox + Math.cos(a) * r * wobble},${cy + oy + Math.sin(a) * r * wobble}`;
        });
        return <polygon points={pts.join(" ")} fill={COLORS.accent1} fillOpacity={0.1 * opacity} stroke={COLORS.accent1} strokeWidth={1.2} opacity={opacity} />;
      };
      if (t < 0.2) {
        const pts = Array.from({ length: 60 }, (_, i) => {
          const a = (Math.PI * 2 * i) / 60;
          const wobble = 1 + 0.15 * Math.sin(a * 3) + 0.1 * Math.cos(a * 7);
          return `${cx + Math.cos(a) * 80 * wobble},${cy + Math.sin(a) * 80 * wobble}`;
        });
        paths.push(<polygon key="whole" points={pts.join(" ")} fill={COLORS.accent1} fillOpacity={0.12} stroke={COLORS.accent1} strokeWidth={1.5} />);
      } else {
        paths.push(<g key="b1">{drawBlob(-sep, -sep * 0.5, 0)}</g>);
        paths.push(<g key="b2">{drawBlob(sep * 0.8, -sep * 0.3, 2)}</g>);
        paths.push(<g key="b3">{drawBlob(sep * 0.2, sep * 0.8, 4)}</g>);
        if (t < 0.7) {
          const op = 1 - (t - 0.2) / 0.5;
          paths.push(<line key="c1" x1={cx - sep + 20} y1={cy - sep * 0.5 + 10} x2={cx + sep * 0.8 - 20} y2={cy - sep * 0.3 - 5}
            stroke={COLORS.textDim} strokeWidth={0.8} strokeDasharray="2,2" opacity={op * 0.4} />);
          paths.push(<line key="c2" x1={cx + sep * 0.2} y1={cy + sep * 0.8 - 20} x2={cx - sep + 15} y2={cy - sep * 0.5 + 20}
            stroke={COLORS.textDim} strokeWidth={0.8} strokeDasharray="2,2" opacity={op * 0.4} />);
        }
      }
    } else if (mode === "curvature") {
      const pts = Array.from({ length: 60 }, (_, i) => {
        const a = (Math.PI * 2 * i) / 60;
        let r2 = 80;
        const zone = Math.abs(Math.sin(a * 2));
        if (zone > 0.7) r2 = 80 - t * 35 * (zone - 0.7) / 0.3;
        const wobble = 1 + 0.08 * Math.sin(a * 5);
        return `${cx + Math.cos(a) * r2 * wobble},${cy + Math.sin(a) * r2 * wobble}`;
      });
      paths.push(<polygon key="m" points={pts.join(" ")} fill={COLORS.accent1} fillOpacity={0.12} stroke={COLORS.accent1} strokeWidth={1.5} />);
      if (t > 0.3) {
        [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75].forEach((a, i) => {
          const ir = 80 - t * 25;
          paths.push(<circle key={`hot${i}`} cx={cx + Math.cos(a) * ir * 0.85} cy={cy + Math.sin(a) * ir * 0.85}
            r={4 + t * 6} fill={COLORS.red} fillOpacity={0.15 * t} stroke={COLORS.red} strokeWidth={0.7} opacity={t * 0.6} />);
        });
        paths.push(<text key="crit" x={cx} y={cy + 105} textAnchor="middle" fill={COLORS.red} fontSize={7} fontFamily="monospace" opacity={t * 0.7}>
          high-curvature zones (near criticality)
        </text>);
      }
    }
    return paths;
  };

  const modeLabels = { volume: "Volume Contraction", dimensional: "Dimensional Collapse", fragmentation: "Topological Fragmentation", curvature: "Curvature Steepening" };

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <rect width={size} height={size} fill="transparent" />
      {drawManifold()}
      <text x={cx} y={16} textAnchor="middle" fill={COLORS.accent1} fontSize={10} fontFamily="monospace" fontWeight="bold">
        {modeLabels[mode]}
      </text>
    </svg>
  );
}

// ─── TRAJECTORY VIZ ───
function TrajectoryViz({ type, size = 220 }) {
  const w = size, h = size * 0.65;
  const pad = 20;

  const genPath = () => {
    const points = [];
    const n = 80;
    let y = 0.5;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      const perturbation = (i % 15 === 7) ? 0.15 : 0;
      if (type === "elastic") {
        y = 0.5 + perturbation;
        if (i % 15 > 7 && i % 15 < 14) y = 0.5 + 0.15 * Math.exp(-(i % 15 - 7) * 0.6);
      } else if (type === "plastic") {
        const events = Math.floor(i / 15);
        const base = 0.5 - events * 0.04;
        y = base + perturbation;
        if (i % 15 > 7 && i % 15 < 14) y = base + 0.15 * Math.exp(-(i % 15 - 7) * 0.4) - 0.04 * (1 - Math.exp(-(i % 15 - 7) * 0.3));
        y = Math.max(0.1, y);
      } else if (type === "degenerative") {
        const events = Math.floor(i / 15);
        const decay = Math.pow(0.88, events);
        const base = 0.5 * decay;
        const amp = 0.15 + events * 0.03;
        y = base + perturbation * (1 + events * 0.3);
        if (i % 15 > 7 && i % 15 < 14) y = base + amp * Math.exp(-(i % 15 - 7) * (0.5 - events * 0.06));
        y = Math.max(0.05, y);
      } else if (type === "regenerative") {
        const events = Math.floor(i / 15);
        const growth = 1 + events * 0.06;
        const base = 0.5 * growth;
        y = Math.min(0.9, base + perturbation * 0.8);
        if (i % 15 > 7 && i % 15 < 14) y = Math.min(0.9, base + 0.12 * Math.exp(-(i % 15 - 7) * 0.8));
      }
      points.push({ x: pad + (w - 2 * pad) * t, y: pad + (h - 2 * pad) * (1 - y) });
    }
    return points;
  };

  const points = genPath();
  const pathD = points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`).join(" ");

  const colors = { elastic: COLORS.accent2, plastic: COLORS.accent3, degenerative: COLORS.red, regenerative: COLORS.cyan };
  const labels = { elastic: "Elastic", plastic: "Plastic", degenerative: "Degenerative", regenerative: "Regenerative" };
  const descs = {
    elastic: "Bounces back — invariants restore",
    plastic: "Permanent shift — each event leaves a mark",
    degenerative: "Self-reinforcing decline — R weakens",
    regenerative: "Strengthening — system learns from stress"
  };

  return (
    <svg width={w} height={h + 30} viewBox={`0 0 ${w} ${h + 30}`}>
      <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke={COLORS.border} strokeWidth={0.5} />
      <line x1={pad} y1={pad} x2={pad} y2={h - pad} stroke={COLORS.border} strokeWidth={0.5} />
      <text x={6} y={h / 2} textAnchor="middle" fill={COLORS.textDim} fontSize={7} fontFamily="monospace" transform={`rotate(-90,6,${h / 2})`}>
        manifold health
      </text>
      <text x={w / 2} y={h - 4} textAnchor="middle" fill={COLORS.textDim} fontSize={7} fontFamily="monospace">time →</text>
      {[7, 22, 37, 52, 67].map(i => {
        const x = pad + (w - 2 * pad) * (i / 80);
        return <line key={i} x1={x} y1={pad} x2={x} y2={h - pad} stroke={COLORS.red} strokeWidth={0.3} opacity={0.3} strokeDasharray="2,4" />;
      })}
      <path d={pathD} fill="none" stroke={colors[type]} strokeWidth={1.8} />
      <text x={w / 2} y={h + 12} textAnchor="middle" fill={colors[type]} fontSize={10} fontFamily="monospace" fontWeight="bold">{labels[type]}</text>
      <text x={w / 2} y={h + 24} textAnchor="middle" fill={COLORS.textDim} fontSize={7} fontFamily="monospace">{descs[type]}</text>
    </svg>
  );
}

// ─── DRIFT vs DEFORMATION ───
function DriftDeformationViz({ size = 460 }) {
  const w = size, h = 160;
  const pad = 30;

  const invariantY = (x) => {
    const t = (x - pad) / (w - 2 * pad);
    // slow drift downward, then sudden deformation at t≈0.6
    let y;
    if (t < 0.6) {
      y = 0.8 - t * 0.25 + 0.02 * Math.sin(t * 30);
    } else if (t < 0.65) {
      const dt = (t - 0.6) / 0.05;
      y = 0.65 - dt * 0.35;
    } else {
      y = 0.3 + 0.015 * Math.sin((t - 0.65) * 40) - (t - 0.65) * 0.15;
      y = Math.max(0.1, y);
    }
    return pad + (h - 2 * pad) * (1 - y);
  };

  const points = Array.from({ length: 200 }, (_, i) => {
    const x = pad + (w - 2 * pad) * (i / 199);
    return `${x},${invariantY(x)}`;
  });

  const deformX = pad + (w - 2 * pad) * 0.6;

  return (
    <svg width={w} height={h + 10} viewBox={`0 0 ${w} ${h + 10}`}>
      <line x1={pad} y1={h - pad} x2={w - pad} y2={h - pad} stroke={COLORS.border} strokeWidth={0.5} />
      <line x1={pad} y1={pad} x2={pad} y2={h - pad} stroke={COLORS.border} strokeWidth={0.5} />
      {/* drift zone */}
      <rect x={pad} y={pad} width={deformX - pad} height={h - 2 * pad} fill={COLORS.accent3} fillOpacity={0.04} />
      <text x={(pad + deformX) / 2} y={h - 10} textAnchor="middle" fill={COLORS.accent3} fontSize={8} fontFamily="monospace" opacity={0.7}>DRIFT</text>
      <text x={(pad + deformX) / 2} y={pad + 12} textAnchor="middle" fill={COLORS.accent3} fontSize={7} fontFamily="monospace" opacity={0.5}>gradual, invisible</text>
      {/* deformation zone */}
      <rect x={deformX} y={pad} width={w - pad - deformX} height={h - 2 * pad} fill={COLORS.red} fillOpacity={0.04} />
      <text x={(deformX + w - pad) / 2} y={h - 10} textAnchor="middle" fill={COLORS.red} fontSize={8} fontFamily="monospace" opacity={0.7}>DEFORMATION</text>
      <text x={(deformX + w - pad) / 2} y={pad + 12} textAnchor="middle" fill={COLORS.red} fontSize={7} fontFamily="monospace" opacity={0.5}>acute, visible</text>
      {/* deformation event line */}
      <line x1={deformX} y1={pad} x2={deformX} y2={h - pad} stroke={COLORS.red} strokeWidth={1} strokeDasharray="4,2" opacity={0.6} />
      <polyline points={points.join(" ")} fill="none" stroke={COLORS.accent2} strokeWidth={2} />
      <text x={8} y={(pad + h - pad) / 2} textAnchor="middle" fill={COLORS.textDim} fontSize={7} fontFamily="monospace" transform={`rotate(-90,8,${(pad + h - pad) / 2})`}>
        invariant value
      </text>
    </svg>
  );
}

// ─── RELATIONSHIP DIAGRAM ───
function RelationshipMap({ size = 460 }) {
  const w = size, h = 300;
  const boxes = [
    { id: "modes", label: "Contraction Modes", sub: "WHAT happens to M(t)", x: 60, y: 30, w: 140, h: 44, color: COLORS.accent1 },
    { id: "invariants", label: "Morphological Invariants", sub: "Shape PROPERTIES of risk", x: 260, y: 30, w: 160, h: 44, color: COLORS.accent2 },
    { id: "mechanisms", label: "Drift & Deformation", sub: "HOW shape changes", x: 60, y: 140, w: 140, h: 44, color: COLORS.accent3 },
    { id: "trajectories", label: "Trajectory Types", sub: "PATTERN over time", x: 260, y: 140, w: 160, h: 44, color: COLORS.accent4 },
    { id: "response", label: "Response Modes (R)", sub: "Restoring / Absorbing / Deforming / Cascading", x: 130, y: 240, w: 220, h: 44, color: COLORS.cyan },
  ];

  const arrows = [
    { from: "modes", to: "invariants", label: "invariants determine\nwhich modes activate" },
    { from: "mechanisms", to: "modes", label: "drift primes,\ndeformation triggers" },
    { from: "mechanisms", to: "trajectories", label: "repeated cycles\nreveal pattern" },
    { from: "invariants", to: "trajectories", label: "invariant trajectories\nclassify behavior" },
    { from: "response", to: "mechanisms", label: "R determines whether\nperturbation → drift or deformation" },
    { from: "response", to: "trajectories", label: "R strength determines\nelastic vs degenerative" },
  ];

  const getCenter = (id) => {
    const b = boxes.find(bx => bx.id === id);
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  };

  const getEdge = (fromId, toId) => {
    const f = boxes.find(b => b.id === fromId);
    const t = boxes.find(b => b.id === toId);
    const fc = { x: f.x + f.w / 2, y: f.y + f.h / 2 };
    const tc = { x: t.x + t.w / 2, y: t.y + t.h / 2 };
    const dx = tc.x - fc.x, dy = tc.y - fc.y;
    const angle = Math.atan2(dy, dx);

    let fx, fy, tx, ty;
    if (Math.abs(dx) / f.w > Math.abs(dy) / f.h) {
      fx = dx > 0 ? f.x + f.w : f.x;
      fy = fc.y + (dx > 0 ? 1 : -1) * (f.h / 2) * (dy / Math.abs(dx));
      tx = dx > 0 ? t.x : t.x + t.w;
      ty = tc.y - (dx > 0 ? 1 : -1) * (t.h / 2) * (dy / Math.abs(dx));
    } else {
      fy = dy > 0 ? f.y + f.h : f.y;
      fx = fc.x + (dy > 0 ? 1 : -1) * (f.w / 2) * (dx / Math.abs(dy));
      ty = dy > 0 ? t.y : t.y + t.h;
      tx = tc.x - (dy > 0 ? 1 : -1) * (t.w / 2) * (dx / Math.abs(dy));
    }
    return { x1: fx, y1: fy, x2: tx, y2: ty };
  };

  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <defs>
        <marker id="arrowhead" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
          <polygon points="0 0, 8 3, 0 6" fill={COLORS.textDim} />
        </marker>
      </defs>
      {arrows.map((a, i) => {
        const e = getEdge(a.from, a.to);
        const mx = (e.x1 + e.x2) / 2, my = (e.y1 + e.y2) / 2;
        return (
          <g key={i}>
            <line x1={e.x1} y1={e.y1} x2={e.x2} y2={e.y2} stroke={COLORS.textDim} strokeWidth={0.8} markerEnd="url(#arrowhead)" opacity={0.5} />
            {a.label.split("\n").map((line, li) => (
              <text key={li} x={mx} y={my - 4 + li * 10} textAnchor="middle" fill={COLORS.textDim} fontSize={6.5} fontFamily="monospace" opacity={0.7}>{line}</text>
            ))}
          </g>
        );
      })}
      {boxes.map(b => (
        <g key={b.id}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={4} fill={COLORS.panel} stroke={b.color} strokeWidth={1.2} />
          <text x={b.x + b.w / 2} y={b.y + 16} textAnchor="middle" fill={b.color} fontSize={9} fontFamily="monospace" fontWeight="bold">{b.label}</text>
          <text x={b.x + b.w / 2} y={b.y + 30} textAnchor="middle" fill={COLORS.textDim} fontSize={7} fontFamily="monospace">{b.sub}</text>
        </g>
      ))}
    </svg>
  );
}

// ─── MAIN APP ───
export default function App() {
  const [activeTab, setActiveTab] = useState("overview");
  const [contractionMode, setContractionMode] = useState("volume");
  const [contractionTime, setContractionTime] = useState(0.5);
  const [trajectoryType, setTrajectoryType] = useState("elastic");

  const tabs = [
    { id: "overview", label: "Relationship Map" },
    { id: "contraction", label: "Contraction Modes" },
    { id: "invariants", label: "Invariant Shapes" },
    { id: "temporal", label: "Drift → Deformation" },
    { id: "trajectories", label: "Trajectory Types" },
    { id: "radar-limits", label: "Radar Chart Limits" },
  ];

  const tabStyle = (id) => ({
    padding: "6px 12px",
    fontSize: 11,
    fontFamily: "monospace",
    border: `1px solid ${activeTab === id ? COLORS.accent2 : COLORS.border}`,
    background: activeTab === id ? COLORS.accent2 + "18" : "transparent",
    color: activeTab === id ? COLORS.accent2 : COLORS.textDim,
    borderRadius: 4,
    cursor: "pointer",
    transition: "all 0.2s",
  });

  return (
    <div style={{ background: COLORS.bg, minHeight: "100vh", color: COLORS.text, fontFamily: "monospace", padding: 16 }}>
      <div style={{ maxWidth: 520, margin: "0 auto" }}>
        <h1 style={{ fontSize: 16, color: COLORS.textBright, marginBottom: 4, letterSpacing: 1 }}>
          Risk Ontology Stack — L1 Geometry
        </h1>
        <p style={{ fontSize: 10, color: COLORS.textDim, marginBottom: 16 }}>
          Visual exploration of contraction modes, invariants, temporal dynamics, and trajectory classification
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 4, marginBottom: 20 }}>
          {tabs.map(t => <button key={t.id} style={tabStyle(t.id)} onClick={() => setActiveTab(t.id)}>{t.label}</button>)}
        </div>

        {activeTab === "overview" && (
          <div>
            <p style={{ fontSize: 11, color: COLORS.textDim, marginBottom: 12, lineHeight: 1.6 }}>
              How the five concept groups relate. Arrows show structural dependency — what determines what.
            </p>
            <div style={{ background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}`, padding: 12, display: "flex", justifyContent: "center" }}>
              <RelationshipMap />
            </div>
            <div style={{ marginTop: 16, padding: 12, background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
              <p style={{ fontSize: 10, color: COLORS.textDim, lineHeight: 1.7, margin: 0 }}>
                <span style={{ color: COLORS.cyan }}>Response dynamics (R)</span> sit underneath everything — they determine whether perturbation produces drift or deformation, and whether the system follows an elastic or degenerative trajectory.
                The <span style={{ color: COLORS.accent2 }}>invariants</span> describe the manifold's structural properties, which determine <em>which</em> <span style={{ color: COLORS.accent1 }}>contraction modes</span> activate under stress.
                <span style={{ color: COLORS.accent3 }}>Drift & deformation</span> are the two temporal mechanisms through which shape changes, and repeated cycles of these reveal the system's <span style={{ color: COLORS.accent4 }}>trajectory type</span>.
              </p>
            </div>
          </div>
        )}

        {activeTab === "contraction" && (
          <div>
            <div style={{ display: "flex", gap: 4, marginBottom: 12, flexWrap: "wrap" }}>
              {["volume", "dimensional", "fragmentation", "curvature"].map(m => (
                <button key={m} onClick={() => setContractionMode(m)} style={{
                  ...tabStyle(m), border: `1px solid ${contractionMode === m ? COLORS.accent1 : COLORS.border}`,
                  background: contractionMode === m ? COLORS.accent1 + "18" : "transparent",
                  color: contractionMode === m ? COLORS.accent1 : COLORS.textDim,
                }}>
                  {m === "volume" ? "Volume" : m === "dimensional" ? "Dimensional" : m === "fragmentation" ? "Fragmentation" : "Curvature"}
                </button>
              ))}
            </div>
            <div style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 9, color: COLORS.textDim }}>Contraction severity: </label>
              <input type="range" min={0} max={1} step={0.01} value={contractionTime} onChange={e => setContractionTime(parseFloat(e.target.value))}
                style={{ width: 200, verticalAlign: "middle" }} />
              <span style={{ fontSize: 9, color: COLORS.textDim, marginLeft: 8 }}>{Math.round(contractionTime * 100)}%</span>
            </div>
            <div style={{ background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}`, padding: 12, display: "flex", justifyContent: "center" }}>
              <ManifoldViz mode={contractionMode} time={contractionTime} />
            </div>
            <div style={{ marginTop: 12, padding: 12, background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
              <p style={{ fontSize: 10, color: COLORS.textDim, lineHeight: 1.7, margin: 0 }}>
                {contractionMode === "volume" && "The simplest mode: the manifold uniformly loses extent. Fewer futures are available. Dashed outline = prior reach."}
                {contractionMode === "dimensional" && "The manifold collapses along specific axes while retaining extent on others. Futures become correlated, channeled — the system loses kinds of futures, not just quantity."}
                {contractionMode === "fragmentation" && "The manifold breaks into disconnected regions. Total volume may be preserved, but the system can't navigate freely between future-sets. Narrow pathways thin and sever."}
                {contractionMode === "curvature" && "Steep-curvature zones emerge where small state-space movements produce large changes in reachable futures. Red zones = near-criticality boundaries. The system becomes knife-edge sensitive."}
              </p>
            </div>
          </div>
        )}

        {activeTab === "invariants" && (
          <div>
            <p style={{ fontSize: 10, color: COLORS.textDim, marginBottom: 12, lineHeight: 1.6 }}>
              Three example systems with different invariant profiles. Same "total risk" — radically different shapes.
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
              <div style={{ background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}`, padding: 8 }}>
                <InvariantRadar values={[0.9, 0.7, 0.8, 0.6, 0.2]} label="System A: Resilient Mesh" />
                <p style={{ fontSize: 8, color: COLORS.textDim, textAlign: "center", margin: "4px 0 0 0" }}>
                  High RED, low DEP — distributed, elastic
                </p>
              </div>
              <div style={{ background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}`, padding: 8 }}>
                <InvariantRadar values={[0.2, 0.8, 0.3, 0.2, 0.9]} label="System B: Brittle Hub" />
                <p style={{ fontSize: 8, color: COLORS.textDim, textAlign: "center", margin: "4px 0 0 0" }}>
                  High DEP, low RED — concentrated, fragile
                </p>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "center", marginTop: 8 }}>
              <div style={{ background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}`, padding: 8 }}>
                <InvariantRadar values={[0.5, 0.4, 0.9, 0.8, 0.5]} label="System C: Adaptive Responder" />
                <p style={{ fontSize: 8, color: COLORS.textDim, textAlign: "center", margin: "4px 0 0 0" }}>
                  High FBL+REG — fast response, self-healing
                </p>
              </div>
            </div>
          </div>
        )}

        {activeTab === "temporal" && (
          <div>
            <p style={{ fontSize: 10, color: COLORS.textDim, marginBottom: 12, lineHeight: 1.6 }}>
              The most dangerous dynamic: slow drift that's invisible to snapshots, priming the system for acute deformation from moderate perturbation.
            </p>
            <div style={{ background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}`, padding: 12 }}>
              <DriftDeformationViz />
            </div>
            <div style={{ marginTop: 12, padding: 12, background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
              <p style={{ fontSize: 10, color: COLORS.textDim, lineHeight: 1.7, margin: 0 }}>
                <strong style={{ color: COLORS.accent3 }}>Drift</strong> gradually shifts invariant values — each snapshot looks fine, but the trajectory is toward fragility.
                <strong style={{ color: COLORS.red }}> Deformation</strong> is the acute event — visible but often misattributed to the triggering perturbation rather than the prior drift that made it catastrophic.
                The interaction is where hidden fragility lives.
              </p>
            </div>
          </div>
        )}

        {activeTab === "trajectories" && (
          <div>
            <div style={{ display: "flex", gap: 4, marginBottom: 12, flexWrap: "wrap" }}>
              {["elastic", "plastic", "degenerative", "regenerative"].map(t => {
                const cols = { elastic: COLORS.accent2, plastic: COLORS.accent3, degenerative: COLORS.red, regenerative: COLORS.cyan };
                return (
                  <button key={t} onClick={() => setTrajectoryType(t)} style={{
                    ...tabStyle(t), border: `1px solid ${trajectoryType === t ? cols[t] : COLORS.border}`,
                    background: trajectoryType === t ? cols[t] + "18" : "transparent",
                    color: trajectoryType === t ? cols[t] : COLORS.textDim,
                  }}>{t.charAt(0).toUpperCase() + t.slice(1)}</button>
                );
              })}
            </div>
            <div style={{ background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}`, padding: 12, display: "flex", justifyContent: "center" }}>
              <TrajectoryViz type={trajectoryType} size={460} />
            </div>
            <div style={{ marginTop: 12, padding: 12, background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
              <p style={{ fontSize: 10, color: COLORS.textDim, lineHeight: 1.7, margin: 0 }}>
                {trajectoryType === "elastic" && "Red dashes = perturbation events. The system deforms but restores. Over time, the risk shape oscillates around a stable configuration. This is the signature of strong R (restoring dynamics)."}
                {trajectoryType === "plastic" && "Each perturbation permanently shifts invariant values. The system doesn't collapse, but it accumulates structural damage. The baseline drifts downward — each event leaves a mark that doesn't heal."}
                {trajectoryType === "degenerative" && "The critical positive feedback loop: each deformation weakens R itself, so the next perturbation produces deeper deformation. The recovery gets slower, the drops get steeper. This is the geometric precondition for systemic collapse."}
                {trajectoryType === "regenerative" && "Perturbation triggers adaptation that strengthens the manifold. Each event leaves the system more resilient than before. This is what L3 will later call antifragility — the system learns from stress."}
              </p>
            </div>
          </div>
        )}

        {activeTab === "radar-limits" && (
          <div>
            <p style={{ fontSize: 11, color: COLORS.textBright, marginBottom: 8 }}>What radar charts capture — and what they lose</p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap", marginBottom: 12 }}>
              <div style={{ background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}`, padding: 8 }}>
                <InvariantRadar values={[0.6, 0.7, 0.5, 0.4, 0.8]} prevValues={[0.8, 0.5, 0.7, 0.6, 0.4]} label="Before (dashed) → After (solid)" size={220} />
              </div>
            </div>
            <div style={{ padding: 12, background: COLORS.panel, borderRadius: 8, border: `1px solid ${COLORS.border}` }}>
              <p style={{ fontSize: 10, color: COLORS.accent2, margin: "0 0 6px 0", fontWeight: "bold" }}>What the radar preserves:</p>
              <p style={{ fontSize: 9, color: COLORS.textDim, lineHeight: 1.7, margin: "0 0 10px 0" }}>
                Invariant profile shape (which are high/low). Comparative fingerprinting between systems. Before/after overlay showing deformation direction. Intuitive "area = health" heuristic.
              </p>
              <p style={{ fontSize: 10, color: COLORS.red, margin: "0 0 6px 0", fontWeight: "bold" }}>What the radar loses:</p>
              <p style={{ fontSize: 9, color: COLORS.textDim, lineHeight: 1.7, margin: "0 0 10px 0" }}>
                No contraction mode information — you can't see whether the system is fragmenting vs. steepening. No temporal dynamics — drift vs. deformation distinction is invisible.
                Connectivity density is ambivalent (high can mean resilient mesh OR contagion network) but the radar just shows a scalar.
                Trajectory type (elastic/plastic/degenerative/regenerative) requires time-series, not snapshots. Invariant interactions are invisible — low RED + high DEP is catastrophically worse than either alone, but the radar treats them as independent axes.
              </p>
              <p style={{ fontSize: 10, color: COLORS.accent3, margin: "0 0 6px 0", fontWeight: "bold" }}>The fundamental tension:</p>
              <p style={{ fontSize: 9, color: COLORS.textDim, lineHeight: 1.7, margin: 0 }}>
                Radar charts trade geometric richness for legibility. They're useful for quick comparison and communication, but they flatten the very structure the risk ontology is designed to preserve.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
