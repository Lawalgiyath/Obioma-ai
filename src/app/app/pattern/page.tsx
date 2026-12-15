"use client";

import Link from "next/link";
import { Suspense, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Download, Printer } from "lucide-react";
import PatternSvg from "@/components/PatternSvg";
import SketchPad from "@/components/SketchPad";
import { draftBlouseAndGown, layoutOnFabric, type Placement } from "@/lib/draft";
import { downloadSvg, printTiled, type Paper } from "@/lib/export";
import { setPrefs, useClients, useHydrated, usePrefs } from "@/lib/store";
import { SAMPLE_MEASUREMENTS, fmt } from "@/lib/types";

const SEAMS = [
  { v: 0.375, label: "⅜″  (1 cm)" },
  { v: 0.5, label: "½″  (1.3 cm)" },
  { v: 0.625, label: "⅝″  (1.6 cm)" },
  { v: 1, label: "1″  (2.5 cm)" },
];
const WIDTHS = [36, 45, 60];

function Workspace() {
  const params = useSearchParams();
  const router = useRouter();
  const clients = useClients();
  const prefs = usePrefs();
  const hydrated = useHydrated();
  const svgRef = useRef<SVGSVGElement>(null);

  const clientId = params.get("client") ?? "";
  const client = clients.find((c) => c.client_id === clientId);
  const m = client?.measurements ?? SAMPLE_MEASUREMENTS;
  const who = client?.full_name ?? "Sample measurements";

  const [withSkirt, setWithSkirt] = useState(true);
  const [withSleeve, setWithSleeve] = useState(true);
  const [view, setView] = useState<"pieces" | "fabric" | "sketch">("pieces");
  const [paper, setPaper] = useState<Paper>("A4");
  const [blocked, setBlocked] = useState(false);
  const unit = prefs.unit;

  const draft = useMemo(() => draftBlouseAndGown(m, { skirt: withSkirt, sleeve: withSleeve }), [m, withSkirt, withSleeve]);
  const layout = useMemo(() => layoutOnFabric(draft.pieces, prefs.fabricWidth, prefs.seam), [draft, prefs.fabricWidth, prefs.seam]);

  const piecesView = useMemo(() => {
    const gap = 2.4;
    let x = prefs.seam + 0.4;
    const placements: Placement[] = draft.pieces.map((piece) => {
      const pl = { piece, x, y: prefs.seam + 0.4 };
      x += piece.width + gap;
      return pl;
    });
    const height = Math.max(...draft.pieces.map((pc) => pc.height)) + prefs.seam * 2 + 0.8;
    return { placements, width: x - gap + prefs.seam + 0.4, height };
  }, [draft, prefs.seam]);

  const sheet = view === "pieces" ? piecesView : { placements: layout.placements, width: layout.usableWidth, height: layout.length };
  const title = `${who} — ${view === "pieces" ? "pattern pieces" : `fabric layout, ${prefs.fabricWidth}″ wide`}`;
  const file = `${(client?.full_name ?? "sample").toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${view}.svg`;

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Pattern drafting</h1>
          <p className="sub">Bodice block, sleeve and skirt from {client ? `${who}'s` : "sample"} measurements</p>
        </div>
        <div className="page-actions">
          <button className="btn btn-secondary" disabled={view === "sketch"} onClick={() => svgRef.current && downloadSvg(svgRef.current, file)}>
            <Download size={16} strokeWidth={1.5} />
            True-size SVG
          </button>
          <button
            className="btn btn-primary"
            disabled={view === "sketch"}
            onClick={() => {
              if (svgRef.current) setBlocked(!printTiled(svgRef.current, title, paper));
            }}
          >
            <Printer size={16} strokeWidth={1.5} />
            Print at 1:1
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className="card card-pad controls" aria-label="Draft settings">
          <div className="group">
            <h3>Client</h3>
            <select
              className="select"
              aria-label="Client"
              value={client ? client.client_id : ""}
              onChange={(e) => router.replace(e.target.value ? `/app/pattern?client=${e.target.value}` : "/app/pattern")}
            >
              <option value="">Sample measurements</option>
              {clients.map((c) => (
                <option key={c.client_id} value={c.client_id}>
                  {c.full_name}
                </option>
              ))}
            </select>
            {hydrated && !client && (
              <p style={{ fontSize: 13, color: "var(--text-3)" }}>
                Using sample figures. <Link href="/app/client" className="link">Add a client</Link> to draft to their body.
              </p>
            )}
            {client && (
              <Link href={`/app/client?id=${client.client_id}`} className="link" style={{ fontSize: 13 }}>
                Edit measurements
              </Link>
            )}
          </div>

          <div className="group">
            <h3>Pieces</h3>
            <label className="check">
              <input type="checkbox" checked={withSleeve} onChange={(e) => setWithSleeve(e.target.checked)} />
              Sleeve
            </label>
            <label className="check">
              <input type="checkbox" checked={withSkirt} onChange={(e) => setWithSkirt(e.target.checked)} />
              Skirt to gown length
            </label>
          </div>

          <div className="group">
            <h3>Cutting</h3>
            <div className="field">
              <label htmlFor="seam">Seam allowance</label>
              <select id="seam" className="select" value={prefs.seam} onChange={(e) => setPrefs({ seam: Number(e.target.value) })}>
                {SEAMS.map((s) => (
                  <option key={s.v} value={s.v}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="fw">Fabric width</label>
              <select id="fw" className="select" value={prefs.fabricWidth} onChange={(e) => setPrefs({ fabricWidth: Number(e.target.value) })}>
                {WIDTHS.map((w) => (
                  <option key={w} value={w}>
                    {w}″ ({Math.round(w * 2.54)} cm)
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="paper">Print paper</label>
              <select id="paper" className="select" value={paper} onChange={(e) => setPaper(e.target.value as Paper)}>
                <option value="A4">A4</option>
                <option value="Letter">Letter</option>
              </select>
            </div>
          </div>

          <div className="group">
            <h3>Fabric needed</h3>
            <div className="kv">
              <span>Length</span>
              <span className="mono">{layout.yards.toFixed(2)} yd</span>
            </div>
            <div className="kv">
              <span>Folded width</span>
              <span className="mono">{fmt(layout.usableWidth, unit)}</span>
            </div>
            <div className="kv">
              <span>Layout used</span>
              <span className="mono">{Math.round(layout.efficiency * 100)}%</span>
            </div>
          </div>
        </aside>

        <section aria-label="Pattern sheet">
          <div className="sheet-tools">
            <div className="segmented" role="group" aria-label="View">
              <button aria-pressed={view === "pieces"} onClick={() => setView("pieces")}>
                Pieces
              </button>
              <button aria-pressed={view === "fabric"} onClick={() => setView("fabric")}>
                On fabric
              </button>
              <button aria-pressed={view === "sketch"} onClick={() => setView("sketch")}>
                Sketch
              </button>
            </div>
            <div className="segmented" role="group" aria-label="Unit">
              <button aria-pressed={unit === "in"} onClick={() => setPrefs({ unit: "in" })}>
                in
              </button>
              <button aria-pressed={unit === "cm"} onClick={() => setPrefs({ unit: "cm" })}>
                cm
              </button>
            </div>
          </div>

          {(draft.warnings.length > 0 || blocked) && (
            <div style={{ display: "grid", gap: 8, marginBottom: 12 }}>
              {blocked && (
                <div className="notice" role="alert">
                  <AlertTriangle size={16} strokeWidth={1.5} />
                  The print window was blocked. Allow pop-ups for this site, then try again.
                </div>
              )}
              {draft.warnings.map((w) => (
                <div className="notice" key={w}>
                  <AlertTriangle size={16} strokeWidth={1.5} />
                  {w}
                </div>
              ))}
            </div>
          )}

          {view === "sketch" ? (
            <SketchPad title={who} />
          ) : (
            <>
              <div className="sheet">
                <PatternSvgWithRef
                  svgRef={svgRef}
                  placements={sheet.placements}
                  width={sheet.width}
                  height={sheet.height}
                  unit={unit}
                  seam={prefs.seam}
                  mode={view}
                  title={title}
                />
              </div>
              <p style={{ marginTop: 12, fontSize: 13, color: "var(--text-3)" }}>
                Solid line is the stitching line. The shaded band is the seam allowance, so cut on its outer edge. Grid squares are 1″.
                {view === "fabric" && " Fabric is folded selvedge to selvedge, with the fold on the left."}
              </p>
            </>
          )}
        </section>
      </div>
    </>
  );
}

function PatternSvgWithRef({ svgRef, ...props }: React.ComponentProps<typeof PatternSvg> & { svgRef: React.RefObject<SVGSVGElement | null> }) {
  return (
    <div
      ref={(el) => {
        svgRef.current = el?.querySelector("svg") ?? null;
      }}
    >
      <PatternSvg {...props} />
    </div>
  );
}

export default function PatternPage() {
  return (
    <Suspense fallback={null}>
      <Workspace />
    </Suspense>
  );
}
