"use client";

import { useMemo, useState } from "react";
import PatternSvg from "@/components/PatternSvg";
import { draftBlouseAndGown, type Placement } from "@/lib/draft";
import { SAMPLE_MEASUREMENTS, fmt, type Measurements, type Unit } from "@/lib/types";

const PRESETS: { id: string; name: string; code: string; m: Measurements }[] = [
  {
    id: "amaka",
    name: "Amaka Oba",
    code: "NG-2026-0089",
    m: SAMPLE_MEASUREMENTS,
  },
  {
    id: "funke",
    name: "Funke Adeyemi",
    code: "NG-2026-0114",
    m: {
      shoulder: 16.5,
      bust: 42,
      underbust: 14.5,
      waist: 35,
      hip: 46,
      blouse_length: 25,
      gown_length: 60,
      sleeve_length: 11,
      round_sleeve: 14,
      shoulder_to_waist: 16.5,
    },
  },
];

export default function LandingPreview() {
  const [presetId, setPresetId] = useState("amaka");
  const [unit, setUnit] = useState<Unit>("in");

  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  const { placements, width, height } = useMemo(() => {
    const draft = draftBlouseAndGown(preset.m, { skirt: false, sleeve: true });
    const seam = 0.5;
    const gap = 2.2;
    let x = seam + 0.4;
    const pls: Placement[] = draft.pieces.map((piece) => {
      const pl = { piece, x, y: seam + 0.4 };
      x += piece.width + gap;
      return pl;
    });
    const h = Math.max(...draft.pieces.map((pc) => pc.height)) + seam * 2 + 0.8;
    return { placements: pls, width: x - gap + seam + 0.4, height: h };
  }, [preset]);

  const rows: [string, number][] = [
    ["Shoulder", preset.m.shoulder],
    ["Bust", preset.m.bust],
    ["Shoulder to underbust", preset.m.underbust],
    ["Waist", preset.m.waist],
    ["Hip", preset.m.hip],
    ["Blouse length", preset.m.blouse_length],
    ["Gown length", preset.m.gown_length],
  ];

  return (
    <div className="window">
      <div className="window-bar">
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span>Pattern drafting</span>
          <span className="mono" style={{ color: "var(--text-3)", fontSize: 12 }}>
            {preset.code}
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div className="segmented" role="group" aria-label="Sample client">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                aria-pressed={presetId === p.id}
                onClick={() => setPresetId(p.id)}
              >
                {p.name.split(" ")[0]}
              </button>
            ))}
          </div>
          <div className="segmented" role="group" aria-label="Unit">
            <button type="button" aria-pressed={unit === "in"} onClick={() => setUnit("in")}>
              in
            </button>
            <button type="button" aria-pressed={unit === "cm"} onClick={() => setUnit("cm")}>
              cm
            </button>
          </div>
        </div>
      </div>

      <div className="window-body">
        <div className="window-side">
          <h3>{preset.name}</h3>
          <p className="meta mono">{preset.code} · Saved offline</p>
          {rows.map(([label, val]) => (
            <div className="m-row" key={label}>
              <span>{label}</span>
              <span className="mono">{fmt(val, unit)}</span>
            </div>
          ))}
        </div>

        <div className="window-canvas">
          <PatternSvg
            placements={placements}
            width={width}
            height={height}
            unit={unit}
            seam={0.5}
            mode="pieces"
            title={`${preset.name} bodice and sleeve draft`}
          />
        </div>
      </div>
    </div>
  );
}
