import type { Measurements, ProfileType, Unit } from "./types";
import { fmt } from "./types";

/**
 * Parametric block drafting, in inches.
 * Coordinates: x grows to the right, y grows downward. Pieces marked `onFold`
 * have their fold edge on x = 0.
 */

export interface Pt {
  x: number;
  y: number;
}

export interface Dim {
  from: Pt;
  to: Pt;
  value: number;
  label: string;
  offset: number;
}

export interface Piece {
  id: string;
  name: string;
  cut: string;
  onFold: boolean;
  width: number;
  height: number;
  outline: string;
  marks: string[];
  grain: [Pt, Pt];
  dims: Dim[];
  labelAt: Pt;
}

export interface Draft {
  pieces: Piece[];
  warnings: string[];
}

export interface ChalkStep {
  title: string;
  mark: string;
  detail: string;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r = (n: number) => Math.round(n * 1000) / 1000;
const p = (x: number, y: number) => `${r(x)},${r(y)}`;

/* ---------------- Women's blocks ---------------- */

function bodice(m: Measurements, opts: { front: boolean; princess?: boolean }): Piece {
  const B = m.bust;
  const neckW = clamp(B / 12 - 0.25, 2.25, 3.75);
  const neckD = opts.front ? neckW + 0.5 : 0.75;
  const drop = 1.5;
  const shoulderX = m.shoulder / 2;
  const armY = clamp(B / 6 + 1.5, 6.5, 11);
  const chestX = B / 4 + (opts.front ? 0.5 : 0.25);
  const waistY = m.shoulder_to_waist + (opts.front ? 0.5 : 0);
  const L = Math.max(m.blouse_length, armY + 2);

  const waistHalf = m.waist / 4 + 0.5;
  const suppression = Math.max(0, chestX - waistHalf);
  const dart = Math.min(2.5, suppression * 0.65);
  const sideTake = suppression - dart;
  const waistSideX = chestX - sideTake;
  const hipX = Math.max(waistSideX, m.hip / 4 + 0.5);
  const hipY = waistY + 7;

  const sideAt = (y: number) => {
    if (y <= waistY) {
      const t = (y - armY) / (waistY - armY);
      return chestX + (waistSideX - chestX) * clamp(t, 0, 1);
    }
    const t = (y - waistY) / (hipY - waistY);
    return waistSideX + (hipX - waistSideX) * clamp(t, 0, 1);
  };

  const hemX = sideAt(L);
  const dartX = m.bust_span ? m.bust_span / 2 : B / 10;
  const apexY = opts.front ? clamp(m.underbust - 2.5, armY + 1, waistY - 2) : waistY - 6;

  let d = `M ${p(0, neckD)} `;
  d += `C ${p(neckW * 0.55, neckD)} ${p(neckW, neckD * 0.45)} ${p(neckW, 0)} `;
  d += `L ${p(shoulderX, drop)} `;
  d += `C ${p(shoulderX - 0.4, drop + (armY - drop) * 0.5)} ${p(shoulderX - 0.2, armY)} ${p(chestX, armY)} `;
  if (L > waistY) {
    d += `L ${p(waistSideX, waistY)} `;
    if (L > hipY) d += `L ${p(hipX, hipY)} `;
  }
  d += `L ${p(hemX, L)} L ${p(0, L)} Z`;

  const marks: string[] = [];
  if (dart > 0.2 && L > waistY) {
    const a = dartX - dart / 2;
    const b = dartX + dart / 2;
    marks.push(`M ${p(a, waistY)} L ${p(dartX, apexY)} L ${p(b, waistY)}`);
    const lower = Math.min(waistY + 4.5, L - 1);
    if (lower > waistY + 1.5) marks.push(`M ${p(a, waistY)} L ${p(dartX, lower)} L ${p(b, waistY)}`);
  }
  // Princess seam / armhole-to-apex split for fitted & corset styles
  if (opts.princess && opts.front) {
    const armMidX = shoulderX - 0.25;
    const armMidY = drop + (armY - drop) * 0.55;
    marks.push(`M ${p(armMidX, armMidY)} Q ${p(dartX + 0.8, apexY - 0.5)} ${p(dartX, apexY)}`);
    marks.push(`M ${p(0, m.underbust)} L ${p(sideAt(m.underbust), m.underbust)}`);
  }
  if (L > waistY) marks.push(`M ${p(0, waistY)} L ${p(waistSideX, waistY)}`);

  const width = Math.max(chestX, hipX, hemX, shoulderX);
  return {
    id: opts.front ? "front" : "back",
    name: opts.front ? (opts.princess ? "Front bodice (princess)" : "Front bodice") : "Back bodice",
    cut: opts.front ? "Cut 1 on fold" : "Cut 2 (zipper back)",
    onFold: opts.front,
    width,
    height: L,
    outline: d,
    marks,
    grain: [
      { x: width * 0.62, y: armY + 1 },
      { x: width * 0.62, y: L - 2 },
    ],
    dims: [
      {
        from: { x: 0, y: armY },
        to: { x: chestX, y: armY },
        value: chestX,
        label: opts.front ? "¼ bust + ½″" : "¼ bust + ¼″",
        offset: 0,
      },
      { from: { x: 0, y: 0 }, to: { x: 0, y: L }, value: L, label: "Length", offset: -0.9 },
    ],
    labelAt: { x: width * 0.18, y: armY + 2.5 },
  };
}

function sleeve(m: Measurements, male = false): Piece {
  const chest = male ? (m.chest ?? m.bust) : m.bust;
  const armY = clamp(chest / 6 + 1.5, 6.5, 11.5);
  const w = m.round_sleeve + (male ? 2.5 : 2);
  const capH = clamp(armY * (male ? 0.48 : 0.55), 3.5, 6.2);
  const len = Math.max(m.sleeve_length, capH + 1.5);
  const cuffTarget = male && m.cuff ? m.cuff + 1.5 : m.round_sleeve * 0.85 + 1;
  const hemW = Math.min(w, cuffTarget);
  const inset = (w - hemW) / 2;
  let d = `M ${p(0, capH)} `;
  d += `C ${p(w * 0.18, capH)} ${p(w * 0.3, 0)} ${p(w / 2, 0)} `;
  d += `C ${p(w * 0.7, 0)} ${p(w * 0.82, capH)} ${p(w, capH)} `;
  d += `L ${p(w - inset, len)} L ${p(inset, len)} Z`;
  return {
    id: "sleeve",
    name: male ? "Senator sleeve" : "Sleeve",
    cut: "Cut 2",
    onFold: false,
    width: w,
    height: len,
    outline: d,
    marks: [`M ${p(0, capH)} L ${p(w, capH)}`],
    grain: [
      { x: w / 2, y: capH + 0.6 },
      { x: w / 2, y: len - 0.8 },
    ],
    dims: [
      { from: { x: 0, y: capH }, to: { x: w, y: capH }, value: w, label: "Sleeve width", offset: 0 },
      { from: { x: w, y: 0 }, to: { x: w, y: len }, value: len, label: "Length", offset: 0.9 },
    ],
    labelAt: { x: w * 0.16, y: capH + 1.6 },
  };
}

function skirt(m: Measurements, sixPieces = false): Piece | null {
  const len = m.gown_length - m.shoulder_to_waist;
  if (len < 10) return null;
  if (sixPieces) {
    // Center panel (cut 2 on fold) represents the 6-piece fitted-flare silhouette
    const topX = m.waist / 6 + 0.35;
    const hipY = Math.min(8, len - 1);
    const hipX = Math.max(topX, m.hip / 6 + 0.35);
    const kneeY = Math.min(len * 0.52, hipY + 11);
    const kneeX = Math.max(topX, hipX - 0.65);
    const hemX = hipX + clamp(len / 8, 2.5, 5.5);
    const d =
      `M ${p(0, 0)} L ${p(topX, 0)} ` +
      `C ${p(hipX, hipY * 0.45)} ${p(hipX, hipY * 0.85)} ${p(hipX, hipY)} ` +
      `L ${p(kneeX, kneeY)} L ${p(hemX, len)} L ${p(0, len)} Z`;
    return {
      id: "skirt-6pc",
      name: "Six-pieces panel",
      cut: "Cut 2 center + 4 side",
      onFold: true,
      width: hemX,
      height: len,
      outline: d,
      marks: [`M ${p(0, hipY)} L ${p(hipX, hipY)}`, `M ${p(0, kneeY)} L ${p(kneeX, kneeY)}`],
      grain: [
        { x: kneeX * 0.55, y: hipY + 2 },
        { x: kneeX * 0.55, y: len - 3 },
      ],
      dims: [
        { from: { x: 0, y: hipY }, to: { x: hipX, y: hipY }, value: hipX, label: "⅙ hip panel", offset: 0 },
        { from: { x: 0, y: 0 }, to: { x: 0, y: len }, value: len, label: "Skirt length", offset: -0.9 },
      ],
      labelAt: { x: hipX * 0.14, y: hipY + 3.5 },
    };
  }

  const topX = m.waist / 4 + 0.5 + 1;
  const hipY = Math.min(8, len - 1);
  const hipX = Math.max(topX, m.hip / 4 + 0.5);
  const hemX = hipX + clamp(len / 12, 1, 4);
  const d = `M ${p(0, 0)} L ${p(topX, 0)} C ${p(hipX - 0.1, hipY * 0.45)} ${p(hipX, hipY * 0.8)} ${p(hipX, hipY)} L ${p(hemX, len)} L ${p(0, len)} Z`;
  const dx = topX / 2;
  return {
    id: "skirt",
    name: "Skirt, front and back",
    cut: "Cut 2 on fold",
    onFold: true,
    width: hemX,
    height: len,
    outline: d,
    marks: [`M ${p(dx - 0.5, 0)} L ${p(dx, 4)} L ${p(dx + 0.5, 0)}`, `M ${p(0, hipY)} L ${p(hipX, hipY)}`],
    grain: [
      { x: hemX * 0.6, y: hipY + 2 },
      { x: hemX * 0.6, y: len - 3 },
    ],
    dims: [
      { from: { x: 0, y: hipY }, to: { x: hipX, y: hipY }, value: hipX, label: "¼ hip + ½″", offset: 0 },
      { from: { x: 0, y: 0 }, to: { x: 0, y: len }, value: len, label: "Skirt length", offset: -0.9 },
    ],
    labelAt: { x: hemX * 0.18, y: hipY + 4 },
  };
}

/* ---------------- Men's Senator / Kaftan & Trouser blocks ---------------- */

function senatorTop(m: Measurements, front: boolean): Piece {
  const chest = m.chest ?? m.bust;
  const neck = m.neck ?? 16;
  const neckW = clamp(neck / 6 + 0.25, 2.5, 3.6);
  const neckD = front ? clamp(neck / 6 + 0.5, 2.75, 4) : 1.0;
  const shoulderX = m.shoulder / 2 + 0.35;
  const drop = 1.75;
  const armY = clamp(chest / 6 + 2.25, 7.5, 12);
  const bodyX = Math.max(chest / 4 + 1.5, m.hip / 4 + 1.25);
  const waistX = Math.max(m.waist / 4 + 1.25, bodyX - 0.65);
  const L = Math.max(m.top_length ?? 35, 26);
  const waistY = 17.5;
  const slitY = L - 7.5;

  let d = `M ${p(0, neckD)} `;
  d += `C ${p(neckW * 0.6, neckD)} ${p(neckW, neckD * 0.45)} ${p(neckW, 0)} `;
  d += `L ${p(shoulderX, drop)} `;
  d += `C ${p(shoulderX - 0.3, drop + (armY - drop) * 0.5)} ${p(shoulderX - 0.1, armY)} ${p(bodyX, armY)} `;
  d += `L ${p(waistX, waistY)} L ${p(bodyX, L)} L ${p(0, L)} Z`;

  const marks: string[] = [];
  if (front) {
    // Placket line & chest pocket guide
    marks.push(`M ${p(0, neckD)} L ${p(0, neckD + 8.5)}`);
    marks.push(`M ${p(bodyX * 0.32, armY + 0.6)} L ${p(bodyX * 0.72, armY + 0.6)} L ${p(bodyX * 0.72, armY + 5.2)} L ${p(bodyX * 0.32, armY + 5.2)} Z`);
  }
  // Side slit mark
  marks.push(`M ${p(bodyX - 0.8, slitY)} L ${p(bodyX, slitY)}`);

  return {
    id: front ? "senator-front" : "senator-back",
    name: front ? "Senator front" : "Senator back",
    cut: "Cut 1 on fold",
    onFold: true,
    width: Math.max(bodyX, shoulderX),
    height: L,
    outline: d,
    marks,
    grain: [
      { x: bodyX * 0.65, y: armY + 6.5 },
      { x: bodyX * 0.65, y: L - 3 },
    ],
    dims: [
      { from: { x: 0, y: armY }, to: { x: bodyX, y: armY }, value: bodyX, label: "¼ chest + 1½″", offset: 0 },
      { from: { x: 0, y: 0 }, to: { x: 0, y: L }, value: L, label: "Top length", offset: -0.9 },
    ],
    labelAt: { x: bodyX * 0.16, y: waistY + 2 },
  };
}

function trouserLeg(m: Measurements, front: boolean): Piece {
  const L = Math.max(m.trouser_length ?? 40, 28);
  const hip = m.hip;
  const waist = m.waist;
  const thigh = m.thigh ?? hip * 0.58;
  const knee = m.knee ?? thigh * 0.7;
  const ankle = m.ankle ?? 14.5;

  const crotchY = clamp(hip / 4 + 0.75, 9.5, 14.5);
  const kneeY = crotchY + (L - crotchY) * 0.45;
  const halfThigh = thigh / 2 + (front ? 0.5 : 1.5);
  const waistW = waist / 4 + (front ? 0.75 : 1.75);
  const fork = front ? clamp(hip / 20, 1.75, 2.75) : clamp(hip / 10, 3.25, 5.25);
  const backRise = front ? 0 : 1.25;
  const kneeW = knee / 2 + (front ? 0.25 : 1.0);
  const hemW = ankle / 2 + (front ? 0 : 0.75);

  const cx = halfThigh / 2; // crease line
  const wLeft = cx - waistW / 2;
  const wRight = cx + waistW / 2;
  const cLeft = 0;
  const cRight = halfThigh + fork * 0.45;
  const kLeft = cx - kneeW / 2;
  const kRight = cx + kneeW / 2;
  const hLeft = cx - hemW / 2;
  const hRight = cx + hemW / 2;

  const d =
    `M ${p(wLeft, backRise)} L ${p(wRight, 0)} ` +
    `C ${p(wRight + 0.4, crotchY * 0.6)} ${p(cRight - fork * 0.5, crotchY - 0.5)} ${p(cRight, crotchY)} ` +
    `L ${p(kRight, kneeY)} L ${p(hRight, L)} L ${p(hLeft, L)} L ${p(kLeft, kneeY)} ` +
    `C ${p(cLeft, crotchY + 1)} ${p(cLeft, crotchY * 0.6)} ${p(wLeft, backRise)} Z`;

  const width = Math.max(cRight, wRight, hRight);
  return {
    id: front ? "trouser-front" : "trouser-back",
    name: front ? "Trouser front" : "Trouser back",
    cut: "Cut 2",
    onFold: false,
    width,
    height: L,
    outline: d,
    marks: [
      `M ${p(0, crotchY)} L ${p(cRight, crotchY)}`,
      `M ${p(kLeft, kneeY)} L ${p(kRight, kneeY)}`,
      `M ${p(cx, 1)} L ${p(cx, L - 1)}`,
    ],
    grain: [
      { x: cx, y: crotchY + 2 },
      { x: cx, y: L - 3 },
    ],
    dims: [
      { from: { x: 0, y: crotchY }, to: { x: cRight, y: crotchY }, value: cRight, label: "Lap + fork", offset: 0 },
      { from: { x: width, y: 0 }, to: { x: width, y: L }, value: L, label: "Outseam", offset: 0.9 },
    ],
    labelAt: { x: cx - 2.2, y: crotchY + 4 },
  };
}

export function validate(m: Measurements, profile: ProfileType = "female"): string[] {
  const w: string[] = [];
  if (profile === "male") {
    const chest = m.chest ?? m.bust;
    if (m.waist > chest + 8) w.push("Trouser waist is much larger than chest. Confirm both numbers before cutting.");
    if ((m.thigh ?? 24) > m.hip * 0.8) w.push("Lap measurement looks unusually large compared to seat/hip.");
    if (m.shoulder / 2 > chest / 4 + 2.5) w.push("Shoulder is wide relative to chest. Double-check across-back width.");
    return w;
  }
  if (m.waist > m.bust + 6) w.push("Waist is much larger than bust. Check the waist figure.");
  if (m.hip < m.waist) w.push("Hip is smaller than waist. The skirt will be drafted straight.");
  if (m.shoulder_to_waist >= m.blouse_length) w.push("Blouse ends above the waist, so no waist dart is drafted.");
  if (m.underbust >= m.shoulder_to_waist) w.push("Shoulder to underbust should be shorter than half length (shoulder to waist).");
  if (m.bust - m.waist >= 8) w.push("Large bust-to-waist drop (8″+). Consider switching on Princess seam for cleaner shaping.");
  if (m.shoulder / 2 > m.bust / 4 + 1.5) w.push("Shoulder is wide for this bust. Check both figures.");
  return w;
}

export function draftGarment(
  m: Measurements,
  opts: {
    profile?: ProfileType;
    skirt?: boolean;
    sleeve?: boolean;
    princess?: boolean;
    sixPieces?: boolean;
    trouser?: boolean;
  },
): Draft {
  const profile = opts.profile ?? "female";
  if (profile === "male") {
    const pieces: Piece[] = [senatorTop(m, true), senatorTop(m, false)];
    if (opts.sleeve !== false) pieces.push(sleeve(m, true));
    if (opts.trouser !== false) {
      pieces.push(trouserLeg(m, true), trouserLeg(m, false));
    }
    return { pieces, warnings: validate(m, "male") };
  }
  const pieces: Piece[] = [
    bodice(m, { front: true, princess: opts.princess }),
    bodice(m, { front: false, princess: opts.princess }),
  ];
  if (opts.sleeve !== false) pieces.push(sleeve(m, false));
  if (opts.skirt !== false) {
    const s = skirt(m, opts.sixPieces);
    if (s) pieces.push(s);
  }
  return { pieces, warnings: validate(m, "female") };
}

/** Backwards-compatible wrapper used on landing page and existing callers. */
export function draftBlouseAndGown(m: Measurements, opts: { skirt: boolean; sleeve: boolean }): Draft {
  return draftGarment(m, { profile: "female", skirt: opts.skirt, sleeve: opts.sleeve });
}

/** Freehand chalk-on-cloth breakdown so tailors can cut directly without a printer. */
export function buildChalkGuide(m: Measurements, profile: ProfileType, seam: number, unit: Unit): ChalkStep[] {
  if (profile === "male") {
    const chest = m.chest ?? m.bust;
    const foldW = Math.max(chest / 4 + 1.5, m.hip / 4 + 1.25) + seam;
    const armY = clamp(chest / 6 + 2.25, 7.5, 12);
    const neckW = clamp((m.neck ?? 16) / 6 + 0.25, 2.5, 3.6);
    const crotchY = clamp(m.hip / 4 + 0.75, 9.5, 14.5);
    const lapMark = (m.thigh ?? m.hip * 0.58) / 2 + 0.5 + seam;
    return [
      { title: "Fold fabric for top", mark: fmt(foldW, unit), detail: `¼ chest + 1½″ ease + ${fmt(seam, unit)} seam allowance` },
      { title: "Neckline opening", mark: `${fmt(neckW, unit)} wide`, detail: `Front drop ${fmt(neckW + 0.4, unit)}, back drop ${fmt(1, unit)}` },
      { title: "Shoulder and armhole", mark: `${fmt(m.shoulder / 2 + seam, unit)} across`, detail: `Drop shoulder ${fmt(1.75, unit)}, armhole depth ${fmt(armY, unit)}` },
      { title: "Senator top length", mark: fmt((m.top_length ?? 35) + 2, unit), detail: "Includes 2″ bottom hem; mark side slits 7.5″ from hem" },
      { title: "Trouser crotch depth", mark: fmt(crotchY, unit), detail: `¼ seat + ¾″ from top of trouser (below waistband)` },
      { title: "Trouser lap width", mark: fmt(lapMark, unit), detail: `Front lap + ease + seam; add 1″ more on back panel` },
    ];
  }

  const B = m.bust;
  const foldW = Math.max(B / 4 + 0.5, m.hip / 4 + 0.5) + seam + 0.5;
  const armY = clamp(B / 6 + 1.5, 6.5, 11);
  const dartX = m.bust_span ? m.bust_span / 2 : B / 10;
  const neckW = clamp(B / 12 - 0.25, 2.25, 3.75);
  return [
    { title: "Fold fabric for bodice", mark: fmt(foldW, unit), detail: `¼ widest circumference + ease + ${fmt(seam, unit)} seam` },
    { title: "Shoulder & neck mark", mark: `${fmt(m.shoulder / 2 + seam, unit)} across`, detail: `Neck width ${fmt(neckW, unit)}, front depth ${fmt(neckW + 0.5, unit)}, slope ${fmt(1.5, unit)}` },
    { title: "Chest / armhole line", mark: `${fmt(armY, unit)} down`, detail: `Mark ¼ bust + ½″ ease + seam = ${fmt(B / 4 + 0.5 + seam, unit)}` },
    { title: "Underbust & half length", mark: `${fmt(m.underbust, unit)} / ${fmt(m.shoulder_to_waist, unit)}`, detail: "Measure straight from shoulder tip over bust point" },
    { title: "Waist line & dart", mark: `${fmt(m.waist / 4 + 1.5 + seam, unit)} across`, detail: `Place dart ${fmt(dartX, unit)} from centre fold (½ bust span)` },
    { title: "Hip line (7″ below waist)", mark: `${fmt(m.hip / 4 + 0.5 + seam, unit)} across`, detail: `Extend smoothly to ${fmt(m.gown_length + 1.5, unit)} for full gown with hem` },
  ];
}

/* ---------------- Fabric layout ---------------- */

export interface Placement {
  piece: Piece;
  x: number;
  y: number;
}

export interface Layout {
  placements: Placement[];
  usableWidth: number;
  length: number;
  yards: number;
  efficiency: number;
}

export function layoutOnFabric(pieces: Piece[], fabricWidth: number, seam: number): Layout {
  const usable = fabricWidth / 2;
  const gap = seam * 2 + 0.5;
  const fold = pieces.filter((pc) => pc.onFold).sort((a, b) => b.height - a.height);
  const free = pieces.filter((pc) => !pc.onFold).sort((a, b) => b.height - a.height);
  const placements: Placement[] = [];

  let y = seam;
  let foldColW = 0;
  for (const pc of fold) {
    placements.push({ piece: pc, x: 0, y });
    y += pc.height + gap;
    foldColW = Math.max(foldColW, pc.width);
  }
  const foldEnd = y;

  let colX = foldColW > 0 ? foldColW + gap : seam;
  let colY = seam;
  let colW = 0;
  let below = foldEnd;
  for (const pc of free) {
    if (colX + pc.width + seam <= usable) {
      if (colY > seam && foldEnd > seam && colY + pc.height > foldEnd && colX + colW + gap + pc.width + seam <= usable) {
        colX += colW + gap;
        colY = seam;
        colW = 0;
      }
      placements.push({ piece: pc, x: colX, y: colY });
      colY += pc.height + gap;
      colW = Math.max(colW, pc.width);
      continue;
    }
    placements.push({ piece: pc, x: seam, y: below });
    below += pc.height + gap;
  }

  const length = Math.max(below, colY, foldEnd, 12) - gap + seam * 2;
  const used = pieces.reduce((s, pc) => s + pc.width * pc.height * 0.82, 0);
  return {
    placements,
    usableWidth: usable,
    length,
    yards: Math.ceil((length / 36) * 4) / 4,
    efficiency: clamp(used / (usable * length), 0, 1),
  };
}
