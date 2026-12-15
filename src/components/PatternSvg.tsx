import type { Piece, Placement, Dim } from "@/lib/draft";
import { fmt, type Unit } from "@/lib/types";

interface Props {
  placements: Placement[];
  width: number;
  height: number;
  unit: Unit;
  seam: number;
  mode: "pieces" | "fabric";
  title?: string;
  className?: string;
  /** Render at true physical size (for print/download) */
  physical?: boolean;
}

function DimLine({ d, unit }: { d: Dim; unit: Unit }) {
  const horizontal = Math.abs(d.from.y - d.to.y) < 0.01;
  const o = d.offset;
  const x1 = d.from.x + (horizontal ? 0 : o);
  const y1 = d.from.y + (horizontal ? o : 0);
  const x2 = d.to.x + (horizontal ? 0 : o);
  const y2 = d.to.y + (horizontal ? o : 0);
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2;
  const t = 0.18;
  const text = `${fmt(d.value, unit)}`;
  return (
    <g className="ps-dim">
      <line x1={x1} y1={y1} x2={x2} y2={y2} />
      {horizontal ? (
        <>
          <line x1={x1} y1={y1 - t} x2={x1} y2={y1 + t} />
          <line x1={x2} y1={y2 - t} x2={x2} y2={y2 + t} />
          <text x={mx} y={my - 0.22} textAnchor="middle">
            {text}
          </text>
        </>
      ) : (
        <>
          <line x1={x1 - t} y1={y1} x2={x1 + t} y2={y1} />
          <line x1={x2 - t} y1={y2} x2={x2 + t} y2={y2} />
          <text x={mx} y={my} textAnchor="middle" transform={`rotate(-90 ${mx} ${my}) translate(0 ${o < 0 ? -0.2 : 0.42})`}>
            {text}
          </text>
        </>
      )}
    </g>
  );
}

function PieceShape({ piece, seam, unit, idx }: { piece: Piece; seam: number; unit: Unit; idx: string }) {
  const clipId = `clip-${idx}`;
  const pad = seam + 0.2;
  const [g1, g2] = piece.grain;
  return (
    <g>
      <defs>
        <clipPath id={clipId}>
          <rect x={piece.onFold ? 0 : -pad} y={-pad} width={piece.width + pad * 2} height={piece.height + pad * 2} />
        </clipPath>
      </defs>
      <path
        d={piece.outline}
        className="ps-allow"
        strokeWidth={seam * 2}
        clipPath={`url(#${clipId})`}
      />
      <path d={piece.outline} className="ps-piece" />
      {piece.marks.map((m, i) => (
        <path key={i} d={m} className="ps-mark" />
      ))}
      {piece.onFold && (
        <g className="ps-fold">
          <line x1={0} y1={0} x2={0} y2={piece.height} />
          <text x={0.28} y={piece.height / 2} transform={`rotate(90 0.28 ${piece.height / 2})`} textAnchor="middle">
            Place on fold
          </text>
        </g>
      )}
      <g className="ps-grain">
        <line x1={g1.x} y1={g1.y} x2={g2.x} y2={g2.y} />
        <path d={`M ${g1.x - 0.2} ${g1.y + 0.35} L ${g1.x} ${g1.y} L ${g1.x + 0.2} ${g1.y + 0.35}`} />
        <path d={`M ${g2.x - 0.2} ${g2.y - 0.35} L ${g2.x} ${g2.y} L ${g2.x + 0.2} ${g2.y - 0.35}`} />
      </g>
      <text x={piece.labelAt.x} y={piece.labelAt.y} className="ps-name">
        {piece.name}
      </text>
      <text x={piece.labelAt.x} y={piece.labelAt.y + 0.55} className="ps-cut">
        {piece.cut}
      </text>
      {piece.dims.map((d, i) => (
        <DimLine key={i} d={d} unit={unit} />
      ))}
    </g>
  );
}

export default function PatternSvg({ placements, width, height, unit, seam, mode, title, className, physical }: Props) {
  const margin = mode === "pieces" ? 1.6 : 0.6;
  const vbX = -margin;
  const vbY = -margin;
  const vbW = width + margin * 2;
  const vbH = height + margin * 2;
  const cols = Math.ceil(width);
  const rows = Math.ceil(height);

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}
      width={physical ? `${vbW}in` : undefined}
      height={physical ? `${vbH}in` : undefined}
      className={className}
      role="img"
      aria-label={title ?? "Pattern draft"}
    >
      <title>{title ?? "Pattern draft"}</title>
      <rect x={vbX} y={vbY} width={vbW} height={vbH} className="ps-paper" />
      {mode === "fabric" && <rect x={0} y={0} width={width} height={height} className="ps-fabric" />}
      <g className="ps-grid">
        {Array.from({ length: cols + 1 }, (_, i) => (
          <line key={`c${i}`} x1={i} y1={0} x2={i} y2={height} className={i % 6 === 0 ? "major" : undefined} />
        ))}
        {Array.from({ length: rows + 1 }, (_, i) => (
          <line key={`r${i}`} x1={0} y1={i} x2={width} y2={i} className={i % 6 === 0 ? "major" : undefined} />
        ))}
      </g>
      {/* Tape-measure edge: inch ticks along the top */}
      <g className="ps-ruler">
        {Array.from({ length: cols * 4 + 1 }, (_, i) => {
          const x = i / 4;
          const len = i % 4 === 0 ? 0.32 : i % 2 === 0 ? 0.2 : 0.12;
          return <line key={i} x1={x} y1={-len} x2={x} y2={0} />;
        })}
        {Array.from({ length: Math.floor(cols / 6) + 1 }, (_, i) => (
          <text key={i} x={i * 6} y={-0.45} textAnchor="middle">
            {unit === "in" ? `${i * 6}″` : `${Math.round(i * 6 * 2.54)}`}
          </text>
        ))}
      </g>
      {mode === "fabric" && (
        <g className="ps-fold">
          <line x1={0} y1={0} x2={0} y2={height} />
        </g>
      )}
      {placements.map((pl, i) => (
        <g key={`${pl.piece.id}-${i}`} transform={`translate(${pl.x} ${pl.y})`}>
          <PieceShape piece={pl.piece} seam={seam} unit={unit} idx={`${mode}-${i}`} />
        </g>
      ))}
    </svg>
  );
}
