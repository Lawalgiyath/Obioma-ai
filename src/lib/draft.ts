import type { Measurements } from "./types";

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
  /** offset of the dimension line, perpendicular, in inches */
  offset: number;
}

export interface Piece {
  id: string;
  name: string;
  cut: string;
  onFold: boolean;
  width: number;
  height: number;
  outline: string; // SVG path data in inches
  marks: string[]; // darts and internal lines
  grain: [Pt, Pt];
  dims: Dim[];
  labelAt: Pt;
}

export interface Draft {
  pieces: Piece[];
  warnings: string[];
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r = (n: number) => Math.round(n * 1000) / 1000;
const p = (x: number, y: number) => `${r(x)},${r(y)}`;

interface BodiceOpts {
  front: boolean;
}

function bodice(m: Measurements, { front }: BodiceOpts): Piece {
  const B = m.bust;
  const neckW = clamp(B / 12 - 0.25, 2.25, 3.75);
  const neckD = front ? neckW + 0.5 : 0.75;
  const drop = 1.5;
  const shoulderX = m.shoulder / 2;
  const armY = clamp(B / 6 + 1.5, 6.5, 11);
  const chestX = B / 4 + (front ? 0.5 : 0.25);
  const waistY = m.shoulder_to_waist + (front ? 0.5 : 0);
  const L = Math.max(m.blouse_length, armY + 2);

  const waistHalf = m.waist / 4 + 0.5;
  const suppression = Math.max(0, chestX - waistHalf);
  const dart = Math.min(2.5, suppression * 0.6);
  const sideTake = suppression - dart;
  const waistSideX = chestX - sideTake;
  const hipX = Math.max(waistSideX, m.hip / 4 + 0.5);
  const hipY = waistY + 7;

  // Side seam x for a given y below the armhole
  const sideAt = (y: number) => {
    if (y <= waistY) {
      const t = (y - armY) / (waistY - armY);
      return chestX + (waistSideX - chestX) * clamp(t, 0, 1);
    }
    const t = (y - waistY) / (hipY - waistY);
    return waistSideX + (hipX - waistSideX) * clamp(t, 0, 1);
  };

  const hemX = sideAt(L);
  const dartX = B / 10;
  const apexY = front ? clamp(m.underbust - 2.5, armY + 1, waistY - 2) : waistY - 6;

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
  // Waist line and chest line guides
  if (L > waistY) marks.push(`M ${p(0, waistY)} L ${p(waistSideX, waistY)}`);

  const width = Math.max(chestX, hipX, hemX, shoulderX);
  return {
    id: front ? "front" : "back",
    name: front ? "Front bodice" : "Back bodice",
    cut: "Cut 1 on fold",
    onFold: true,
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
        label: front ? "¼ bust + ½″" : "¼ bust + ¼″",
        offset: 0,
      },
      { from: { x: 0, y: 0 }, to: { x: 0, y: L }, value: L, label: "Length", offset: -0.9 },
    ],
    labelAt: { x: width * 0.2, y: armY + 2.5 },
  };
}

function sleeve(m: Measurements): Piece {
  const armY = clamp(m.bust / 6 + 1.5, 6.5, 11);
  const w = m.round_sleeve + 2;
  const capH = clamp(armY * 0.55, 3.5, 6);
  const len = Math.max(m.sleeve_length, capH + 1.5);
  const hemW = Math.min(w, m.round_sleeve * 0.85 + 1);
  const inset = (w - hemW) / 2;
  let d = `M ${p(0, capH)} `;
  d += `C ${p(w * 0.18, capH)} ${p(w * 0.3, 0)} ${p(w / 2, 0)} `;
  d += `C ${p(w * 0.7, 0)} ${p(w * 0.82, capH)} ${p(w, capH)} `;
  d += `L ${p(w - inset, len)} L ${p(inset, len)} Z`;
  return {
    id: "sleeve",
    name: "Sleeve",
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
      { from: { x: 0, y: capH }, to: { x: w, y: capH }, value: w, label: "Round sleeve + 2″", offset: 0 },
      { from: { x: w, y: 0 }, to: { x: w, y: len }, value: len, label: "Sleeve", offset: 0.9 },
    ],
    labelAt: { x: w * 0.18, y: capH + 1.6 },
  };
}

function skirt(m: Measurements): Piece | null {
  const len = m.gown_length - m.shoulder_to_waist;
  if (len < 10) return null;
  const topX = m.waist / 4 + 0.5 + 1; // +1 for dart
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

export function validate(m: Measurements): string[] {
  const w: string[] = [];
  if (m.waist > m.bust + 6) w.push("Waist is much larger than bust. Check the waist figure.");
  if (m.hip < m.waist) w.push("Hip is smaller than waist. The skirt will be drafted straight.");
  if (m.shoulder_to_waist >= m.blouse_length) w.push("Blouse ends above the waist, so no waist dart is drafted.");
  if (m.underbust >= m.shoulder_to_waist) w.push("Shoulder to underbust should be shorter than shoulder to waist.");
  if (m.shoulder / 2 > m.bust / 4 + 1.5) w.push("Shoulder is wide for this bust. Check both figures.");
  return w;
}

export function draftBlouseAndGown(m: Measurements, opts: { skirt: boolean; sleeve: boolean }): Draft {
  const pieces: Piece[] = [bodice(m, { front: true }), bodice(m, { front: false })];
  if (opts.sleeve) pieces.push(sleeve(m));
  if (opts.skirt) {
    const s = skirt(m);
    if (s) pieces.push(s);
  }
  return { pieces, warnings: validate(m) };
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

/**
 * Lays pieces on fabric folded selvedge to selvedge. Pieces cut on the fold
 * sit against the fold at x = 0; the rest fill the space beside them, or go
 * below if they do not fit.
 */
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

  let colX = foldColW + gap;
  let colY = seam;
  let colW = 0;
  let below = foldEnd;
  for (const pc of free) {
    if (colX + pc.width + seam <= usable) {
      // Start a new column when this one would run past the folded pieces
      if (colY > seam && colY + pc.height > foldEnd && colX + colW + gap + pc.width + seam <= usable) {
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

  const length = Math.max(below, colY, foldEnd) - gap + seam * 2;
  const used = pieces.reduce((s, pc) => s + pc.width * pc.height * 0.82, 0);
  return {
    placements,
    usableWidth: usable,
    length,
    yards: Math.ceil((length / 36) * 4) / 4,
    efficiency: clamp(used / (usable * length), 0, 1),
  };
}
