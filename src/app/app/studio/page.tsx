"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { Box, ImageMinus, Shirt, Upload } from "lucide-react";
import { setLiveContext } from "@/lib/ai-context";
import { useClients, usePrefs } from "@/lib/store";
import { smooth, mirror } from "@/lib/spline";
import { SAMPLE_MEASUREMENTS, fmt, type Measurements } from "@/lib/types";

type FabricId = "ankara-indigo" | "ankara-ochre" | "adire" | "calico" | "custom";
type GarmentStyle = "gown" | "blouse" | "none";

const FABRICS: { id: Exclude<FabricId, "custom">; label: string; swatch: string }[] = [
  { id: "ankara-indigo", label: "Indigo Ankara", swatch: "#23407f" },
  { id: "ankara-ochre", label: "Ochre wax", swatch: "#9f4a21" },
  { id: "adire", label: "Adire indigo", swatch: "#1d2f5a" },
  { id: "calico", label: "Unbleached calico", swatch: "#dfd3be" },
];

const half = (circ: number) => circ / 3.15 / 2;

function Figure({
  m,
  height,
  garment,
  fabric,
  customUrl,
  tileScale,
}: {
  m: Measurements;
  height: number;
  garment: GarmentStyle;
  fabric: FabricId;
  customUrl: string | null;
  tileScale: number;
}) {
  const uid = useId().replace(/:/g, "");
  const H = height;
  const neckY = H * 0.135;
  const shY = H * 0.175;
  const bustY = shY + Math.max(m.underbust - 3, 5.2);
  const waistY = shY + m.shoulder_to_waist;
  const hipY = waistY + 7.5;
  const thighY = hipY + 7;
  const kneeY = H * 0.72;
  const calfY = H * 0.82;
  const ankleY = H * 0.95;

  const neckW = 1.65;
  const sh = m.shoulder / 2;
  const bu = half(m.bust) * 1.04;
  const wa = half(m.waist);
  const hi = half(m.hip) * 1.04;
  const th = hi * 0.88;
  const kn = hi * 0.56;
  const ca = hi * 0.52;
  const an = hi * 0.34;
  const headR = H * 0.056;

  const rightOuter: [number, number][] = [
    [neckW, neckY],
    [neckW + 0.3, shY - 1.1],
    [sh, shY],
    [bu * 0.98, bustY - 1.8],
    [bu, bustY],
    [wa, waistY],
    [hi, hipY],
    [th, thighY],
    [kn, kneeY],
    [ca, calfY],
    [an, ankleY],
  ];

  const innerLeg: [number, number][] = [
    [an - 1.5, ankleY],
    [ca - 2.3, calfY],
    [kn - 2.4, kneeY],
    [0.6, hipY + 4.8],
    [0, hipY + 4.4],
    [-0.6, hipY + 4.8],
    [-(kn - 2.4), kneeY],
    [-(ca - 2.3), calfY],
    [-(an - 1.5), ankleY],
  ];

  const bodyPts: [number, number][] = [...rightOuter, ...innerLeg, ...mirror(rightOuter)];
  const bodyPath = smooth(bodyPts, true, 0.45);

  const armR = smooth(
    [
      [sh - 0.2, shY + 0.8],
      [sh + 1.4, shY + 5.5],
      [hi + 1.8, waistY + 2],
      [hi + 2.2, hipY + 2.5],
    ],
    false,
    0.5,
  );
  const armL = smooth(
    [
      [-(sh - 0.2), shY + 0.8],
      [-(sh + 1.4), shY + 5.5],
      [-(hi + 1.8), waistY + 2],
      [-(hi + 2.2), hipY + 2.5],
    ],
    false,
    0.5,
  );

  const targetLen = garment === "blouse" ? m.blouse_length : m.gown_length;
  const hemY = Math.min(shY + targetLen, ankleY + 1);
  const flare =
    garment === "blouse"
      ? (hemY <= waistY ? wa + 0.7 : hi * 0.96 + 0.6)
      : hi + Math.min(5.5, Math.max(1.2, (hemY - hipY) / 7));

  const rightGarment: [number, number][] = [
    [2.6, shY - 0.5],
    [sh + 0.2, shY],
    [bu + 0.55, bustY],
    [wa + 0.55, waistY],
  ];
  if (hemY > hipY + 1) {
    rightGarment.push([hi + 0.7, hipY], [flare, hemY]);
  } else {
    rightGarment.push([flare, hemY]);
  }

  const garmentPts: [number, number][] = [
    ...rightGarment,
    [0, hemY + (garment === "gown" ? 1.1 : 0.4)],
    ...mirror(rightGarment),
    [0, shY + 2.8],
  ];
  const garmentPath = smooth(garmentPts, true, 0.35);

  const slLen = Math.min(m.sleeve_length, 16);
  const slW = Math.min(3.4, m.round_sleeve / 5.2);
  const sleeveR = `M ${sh - 0.2} ${shY - 0.3} L ${sh + 0.6 + slLen * 0.22} ${shY + slLen * 0.88} L ${sh - 0.8 + slLen * 0.1} ${shY + slLen * 0.96} L ${sh - 1.2} ${shY + slW * 1.15} Z`;
  const sleeveL = `M ${-(sh - 0.2)} ${shY - 0.3} L ${-(sh + 0.6 + slLen * 0.22)} ${shY + slLen * 0.88} L ${-(sh - 0.8 + slLen * 0.1)} ${shY + slLen * 0.96} L ${-(sh - 1.2)} ${shY + slW * 1.15} Z`;

  const pad = 11;
  const vbW = (Math.max(flare, hi + 3.5) + pad) * 2;
  const fillId = fabric === "custom" && customUrl ? `pat-custom-${uid}` : `pat-${fabric}-${uid}`;

  return (
    <svg viewBox={`${-vbW / 2} -2 ${vbW} ${H + 5}`} role="img" aria-label="Adjusted body proportion preview with garment">
      <defs>
        <pattern id={`pat-ankara-indigo-${uid}`} width="6" height="6" patternUnits="userSpaceOnUse">
          <rect width="6" height="6" fill="#23407f" />
          <circle cx="3" cy="3" r="1.75" fill="#c98a2b" />
          <circle cx="3" cy="3" r="0.8" fill="#23407f" />
          <path d="M0 0L1.2 0 0 1.2ZM6 0L4.8 0 6 1.2ZM0 6L1.2 6 0 4.8ZM6 6L4.8 6 6 4.8Z" fill="#e9c27a" />
          <circle cx="0" cy="3" r="0.35" fill="#e9c27a" />
          <circle cx="6" cy="3" r="0.35" fill="#e9c27a" />
          <circle cx="3" cy="0" r="0.35" fill="#e9c27a" />
          <circle cx="3" cy="6" r="0.35" fill="#e9c27a" />
        </pattern>
        <pattern id={`pat-ankara-ochre-${uid}`} width="6.5" height="6.5" patternUnits="userSpaceOnUse">
          <rect width="6.5" height="6.5" fill="#8f3f1d" />
          <path d="M3.25 0.5 L6 3.25 L3.25 6 L0.5 3.25 Z" fill="none" stroke="#e8c070" strokeWidth="0.45" />
          <circle cx="3.25" cy="3.25" r="1.15" fill="#1e2d4a" />
          <circle cx="3.25" cy="3.25" r="0.45" fill="#e8c070" />
        </pattern>
        <pattern id={`pat-adire-${uid}`} width="5" height="5" patternUnits="userSpaceOnUse">
          <rect width="5" height="5" fill="#1b2d56" />
          <circle cx="2.5" cy="2.5" r="1.8" fill="none" stroke="#9db4dc" strokeWidth="0.24" strokeDasharray="0.4 0.35" />
          <circle cx="2.5" cy="2.5" r="0.85" fill="none" stroke="#d5e1f5" strokeWidth="0.22" />
          <circle cx="0" cy="0" r="0.35" fill="#9db4dc" />
          <circle cx="5" cy="0" r="0.35" fill="#9db4dc" />
          <circle cx="0" cy="5" r="0.35" fill="#9db4dc" />
          <circle cx="5" cy="5" r="0.35" fill="#9db4dc" />
        </pattern>
        <pattern id={`pat-calico-${uid}`} width="2" height="2" patternUnits="userSpaceOnUse">
          <rect width="2" height="2" fill="#e5d9c3" />
          <path d="M0 1H2M1 0V2" stroke="#cbbba0" strokeWidth="0.08" />
        </pattern>
        {customUrl && (
          <pattern id={`pat-custom-${uid}`} width={tileScale} height={tileScale} patternUnits="userSpaceOnUse">
            <image href={customUrl} width={tileScale} height={tileScale} preserveAspectRatio="xMidYMid slice" />
          </pattern>
        )}
        <linearGradient id={`shade-${uid}`} x1="0" x2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.2" />
          <stop offset="0.32" stopColor="#000" stopOpacity="0" />
          <stop offset="0.68" stopColor="#fff" stopOpacity="0.07" />
          <stop offset="1" stopColor="#000" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      <ellipse cx={0} cy={ankleY + 1.4} rx={hi * 1.35} ry={1} fill="#1f1b16" opacity="0.09" />

      <g fill="#8c6b51">
        <ellipse cx={0} cy={headR + 0.8} rx={headR * 0.82} ry={headR} />
        <path d={bodyPath} />
        <path d={armL} stroke="#8c6b51" strokeWidth={2.3} strokeLinecap="round" fill="none" />
        <path d={armR} stroke="#8c6b51" strokeWidth={2.3} strokeLinecap="round" fill="none" />
      </g>

      {garment !== "none" && (
        <g>
          <path d={sleeveL} fill={`url(#${fillId})`} />
          <path d={sleeveR} fill={`url(#${fillId})`} />
          <path d={sleeveL} fill={`url(#shade-${uid})`} />
          <path d={sleeveR} fill={`url(#shade-${uid})`} />
          <path d={garmentPath} fill={`url(#${fillId})`} />
          <path d={garmentPath} fill={`url(#shade-${uid})`} />
          <path d={garmentPath} fill="none" stroke="rgba(23,20,16,0.28)" strokeWidth={0.14} />
          <line x1={-(wa + 0.5)} y1={waistY} x2={wa + 0.5} y2={waistY} stroke="rgba(255,255,255,0.28)" strokeWidth={0.1} strokeDasharray="0.4 0.3" />
        </g>
      )}

      <g fontFamily="var(--font-mono)" fontSize="1.25" fill="#7b7266">
        <line x1={vbW / 2 - 5} y1={0.8} x2={vbW / 2 - 5} y2={ankleY + 1.2} stroke="#7b7266" strokeWidth={0.08} />
        {Array.from({ length: Math.floor((ankleY + 1) / 6) + 1 }, (_, i) => {
          const y = ankleY + 1.2 - i * 6;
          return <line key={i} x1={vbW / 2 - 5} x2={vbW / 2 - 4.1} y1={y} y2={y} stroke="#7b7266" strokeWidth={0.08} />;
        })}
        {[
          { y: bustY, l: "B" },
          { y: waistY, l: "W" },
          { y: hipY, l: "H" },
        ].map((mark) => (
          <g key={mark.l}>
            <line x1={-(hi + 2.8)} y1={mark.y} x2={-(hi + 4.4)} y2={mark.y} stroke="#7b7266" strokeWidth={0.08} />
            <text x={-(hi + 5.2)} y={mark.y + 0.45} textAnchor="end">
              {mark.l}
            </text>
          </g>
        ))}
      </g>
    </svg>
  );
}

export default function StudioPage() {
  const clients = useClients();
  const prefs = usePrefs();
  const [clientId, setClientId] = useState("");
  const [height, setHeight] = useState(65);
  const [garment, setGarment] = useState<GarmentStyle>("gown");
  const [fabric, setFabric] = useState<FabricId>("ankara-indigo");
  const [customUrl, setCustomUrl] = useState<string | null>(null);
  const [tileScale, setTileScale] = useState(8);

  useEffect(() => {
    return () => {
      if (customUrl) URL.revokeObjectURL(customUrl);
    };
  }, [customUrl]);

  const client = clients.find((c) => c.client_id === clientId);
  const m = client?.measurements ?? SAMPLE_MEASUREMENTS;

  useEffect(() => {
    setLiveContext({
      page: "studio",
      activeClient: client ?? null,
      profileType: client?.profile_type ?? "female",
      pattern: null,
    });
  }, [client]);

  const onPhotoPick = (file?: File) => {
    if (!file) return;
    if (customUrl) URL.revokeObjectURL(customUrl);
    const url = URL.createObjectURL(file);
    setCustomUrl(url);
    setFabric("custom");
  };

  return (
    <>
      <header className="page-head">
        <div>
          <h1>3D studio</h1>
          <p className="sub">Check proportions and fabric print scale on the client&apos;s body before you cut</p>
        </div>
        <div className="page-actions">
          <Link href={client ? `/app/pattern?client=${client.client_id}` : "/app/pattern"} className="btn btn-secondary">
            Open this pattern
          </Link>
        </div>
      </header>

      <div className="studio">
        <div className="stage">
          <Figure m={m} height={height} garment={garment} fabric={fabric} customUrl={customUrl} tileScale={tileScale} />
        </div>

        <aside className="card card-pad controls" aria-label="Avatar and fabric settings">
          <div className="group">
            <h3>Body</h3>
            <select className="select" aria-label="Client" value={clientId} onChange={(e) => setClientId(e.target.value)}>
              <option value="">Sample measurements</option>
              {clients.map((c) => (
                <option key={c.client_id} value={c.client_id}>
                  {c.full_name}
                </option>
              ))}
            </select>
            <div className="field">
              <label htmlFor="height">
                Height{" "}
                <span className="mono" style={{ color: "var(--text-3)", fontWeight: 400 }}>
                  {fmt(height, prefs.unit, 0)}
                </span>
              </label>
              <input
                id="height"
                className="range"
                type="range"
                min={56}
                max={76}
                step={1}
                value={height}
                onChange={(e) => setHeight(Number(e.target.value))}
              />
            </div>
            <div className="kv">
              <span>Bust · waist · hip</span>
              <span className="mono">
                {fmt(m.bust, prefs.unit, 0)} · {fmt(m.waist, prefs.unit, 0)} · {fmt(m.hip, prefs.unit, 0)}
              </span>
            </div>
          </div>

          <div className="group">
            <h3>Garment and fabric</h3>
            <div className="segmented" role="group" aria-label="Garment">
              <button type="button" aria-pressed={garment === "gown"} onClick={() => setGarment("gown")}>
                Gown
              </button>
              <button type="button" aria-pressed={garment === "blouse"} onClick={() => setGarment("blouse")}>
                Blouse
              </button>
              <button type="button" aria-pressed={garment === "none"} onClick={() => setGarment("none")}>
                Body only
              </button>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              {FABRICS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setFabric(f.id)}
                  className="btn btn-secondary btn-sm"
                  style={{
                    justifyContent: "flex-start",
                    borderColor: fabric === f.id ? "var(--accent)" : undefined,
                    background: fabric === f.id ? "var(--accent-soft)" : undefined,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 12,
                      height: 12,
                      borderRadius: 3,
                      background: f.swatch,
                      border: "1px solid rgba(0,0,0,0.15)",
                      flex: "none",
                    }}
                  />
                  {f.label}
                </button>
              ))}
            </div>

            <label className="btn btn-secondary btn-sm" style={{ width: "100%" }}>
              <Upload size={14} strokeWidth={1.5} />
              {customUrl ? "Replace fabric photo" : "Test your own Ankara photo"}
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={(e) => onPhotoPick(e.target.files?.[0])}
              />
            </label>

            {fabric === "custom" && customUrl && (
              <div className="field">
                <label htmlFor="tile">
                  Repeat size{" "}
                  <span className="mono" style={{ color: "var(--text-3)", fontWeight: 400 }}>
                    {fmt(tileScale, prefs.unit, 0)}
                  </span>
                </label>
                <input
                  id="tile"
                  className="range"
                  type="range"
                  min={4}
                  max={16}
                  step={1}
                  value={tileScale}
                  onChange={(e) => setTileScale(Number(e.target.value))}
                />
              </div>
            )}
          </div>

          <div className="group">
            <h3>Cloud rendering</h3>
            <div>
              {[
                { icon: Box, t: "Cloth drape simulation", d: "Headless Blender physics, returned as a light 360° view" },
                { icon: ImageMinus, t: "Workshop background removal", d: "Strip cluttered studio walls for client photos" },
                { icon: Shirt, t: "Model mockups", d: "Render the sewn outfit onto a studio model" },
              ].map(({ icon: Icon, t, d }) => (
                <div className="queue-row" key={t}>
                  <div style={{ display: "grid", gridTemplateColumns: "18px 1fr", gap: 10 }}>
                    <Icon size={16} strokeWidth={1.5} color="var(--text-3)" style={{ marginTop: 2 }} />
                    <div>
                      <h4>{t}</h4>
                      <p>{d}</p>
                    </div>
                  </div>
                  <span className="status">In beta</span>
                </div>
              ))}
            </div>
            <p style={{ fontSize: 13, color: "var(--text-3)" }}>
              Each cloud job will use 1 credit. You have <span className="mono">{prefs.credits}</span> free this month, kept until cloud rendering opens.
            </p>
          </div>
        </aside>
      </div>
    </>
  );
}
