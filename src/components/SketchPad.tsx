"use client";

import { useRef, useState } from "react";
import { Download, RotateCcw, Trash2 } from "lucide-react";

interface Stroke {
  points: [number, number][];
  mirror: boolean;
  color: string;
}

const W = 640;
const H = 640;
const CX = W / 2;

function toPath(pts: [number, number][], flip = false): string {
  if (pts.length === 0) return "";
  const mapX = (x: number) => (flip ? W - x : x);
  if (pts.length === 1) {
    const [x, y] = pts[0];
    return `M ${mapX(x)} ${y} L ${mapX(x) + 0.1} ${y}`;
  }
  let d = `M ${mapX(pts[0][0]).toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [x, y] = pts[i];
    d += ` L ${mapX(x).toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

export default function SketchPad({ title }: { title: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [active, setActive] = useState<Stroke | null>(null);
  const [symmetry, setSymmetry] = useState(true);
  const [showCroquis, setShowCroquis] = useState(true);
  const [ink, setInk] = useState("#27458a");

  const ptFromEvent = (e: React.PointerEvent<SVGSVGElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    return [((e.clientX - rect.left) / rect.width) * W, ((e.clientY - rect.top) / rect.height) * H];
  };

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setActive({ points: [ptFromEvent(e)], mirror: symmetry, color: ink });
  };

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!active) return;
    const p = ptFromEvent(e);
    setActive((cur) => {
      if (!cur) return null;
      const last = cur.points[cur.points.length - 1];
      if (Math.hypot(p[0] - last[0], p[1] - last[1]) < 2.5) return cur;
      return { ...cur, points: [...cur.points, p] };
    });
  };

  const onUp = () => {
    if (!active) return;
    setStrokes((s) => [...s, active]);
    setActive(null);
  };

  const exportSvg = () => {
    if (!svgRef.current) return;
    const clone = svgRef.current.cloneNode(true) as SVGSVGElement;
    clone.setAttribute("width", String(W));
    clone.setAttribute("height", String(H));
    const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${clone.outerHTML}`], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-sketch.svg`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const all = active ? [...strokes, active] : strokes;

  return (
    <div>
      <div className="sheet-tools" style={{ marginBottom: 12 }}>
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <label className="check">
            <input type="checkbox" checked={symmetry} onChange={(e) => setSymmetry(e.target.checked)} />
            Mirror symmetry
          </label>
          <label className="check">
            <input type="checkbox" checked={showCroquis} onChange={(e) => setShowCroquis(e.target.checked)} />
            Bodice croquis
          </label>
          <div className="segmented" role="group" aria-label="Chalk colour">
            <button type="button" aria-pressed={ink === "#27458a"} onClick={() => setInk("#27458a")}>
              Blue chalk
            </button>
            <button type="button" aria-pressed={ink === "#1f1b16"} onClick={() => setInk("#1f1b16")}>
              Pencil
            </button>
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <button type="button" className="btn btn-secondary btn-sm" disabled={strokes.length === 0} onClick={() => setStrokes((s) => s.slice(0, -1))}>
            <RotateCcw size={14} strokeWidth={1.5} />
            Undo
          </button>
          <button type="button" className="btn btn-secondary btn-sm" disabled={strokes.length === 0} onClick={() => setStrokes([])}>
            <Trash2 size={14} strokeWidth={1.5} />
            Clear
          </button>
          <button type="button" className="btn btn-secondary btn-sm" disabled={strokes.length === 0} onClick={exportSvg}>
            <Download size={14} strokeWidth={1.5} />
            Save SVG
          </button>
        </div>
      </div>

      <div className="sheet" style={{ touchAction: "none", userSelect: "none", cursor: "crosshair" }}>
        <svg
          ref={svgRef}
          xmlns="http://www.w3.org/2000/svg"
          viewBox={`0 0 ${W} ${H}`}
          style={{ width: "100%", maxHeight: 640, minWidth: 0, display: "block" }}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          role="img"
          aria-label="Freehand neckline and style sketchpad"
        >
          <rect width={W} height={H} fill="#e8dbc2" />
          {/* 32px drafting grid */}
          <g stroke="rgba(92,70,38,0.12)" strokeWidth="1">
            {Array.from({ length: 21 }, (_, i) => (
              <line key={`v${i}`} x1={i * 32} y1={0} x2={i * 32} y2={H} />
            ))}
            {Array.from({ length: 21 }, (_, i) => (
              <line key={`h${i}`} x1={0} y1={i * 32} x2={W} y2={i * 32} />
            ))}
          </g>
          {/* Centre fold / symmetry axis */}
          <line x1={CX} y1={16} x2={CX} y2={H - 16} stroke="#5c4626" strokeWidth="1" strokeDasharray="6 4" opacity="0.55" />

          {/* Pre-loaded fashion croquis guide */}
          {showCroquis && (
            <g fill="none" stroke="#5c4626" strokeWidth="1.2" opacity="0.28">
              <ellipse cx={CX} cy={66} rx={24} ry={30} />
              <path d="M 304 94 L 304 116 L 232 138 C 228 186 244 218 250 250 C 254 276 262 292 260 314 C 244 352 216 392 218 442 L 228 600" />
              <path d="M 336 94 L 336 116 L 408 138 C 412 186 396 218 390 250 C 386 276 378 292 380 314 C 396 352 424 392 422 442 L 412 600" />
              <line x1={238} y1={212} x2={402} y2={212} strokeDasharray="4 4" />
              <line x1={256} y1={312} x2={384} y2={312} strokeDasharray="4 4" />
              <line x1={220} y1={418} x2={420} y2={418} strokeDasharray="4 4" />
            </g>
          )}

          {/* User vector strokes */}
          {all.map((s, idx) => (
            <g key={idx} fill="none" stroke={s.color} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
              <path d={toPath(s.points, false)} />
              {s.mirror && <path d={toPath(s.points, true)} />}
            </g>
          ))}
        </svg>
      </div>
      <p style={{ marginTop: 12, fontSize: 13, color: "var(--text-3)" }}>
        Draw necklines, yoke seams or sleeve shapes directly on the croquis. Mirror symmetry copies every stroke across the centre line.
      </p>
    </div>
  );
}
