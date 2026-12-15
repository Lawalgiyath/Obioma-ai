/** Standalone styles so exported SVGs and printed tiles look like the screen. */
export const SVG_STYLE = `
.ps-paper{fill:#fff}.ps-fabric{fill:#fff}
.ps-grid line{stroke:rgba(92,70,38,.14);stroke-width:.02}
.ps-grid line.major{stroke:rgba(92,70,38,.3);stroke-width:.035}
.ps-ruler line{stroke:#5c4626;stroke-width:.03}
.ps-ruler text{font-family:ui-monospace,Menlo,monospace;font-size:.3px;fill:#5c4626}
.ps-allow{fill:rgba(39,69,138,.06);stroke:rgba(39,69,138,.16);stroke-linejoin:round}
.ps-piece{fill:none;stroke:#27458a;stroke-width:.05;stroke-linejoin:round}
.ps-mark{fill:none;stroke:#27458a;stroke-width:.03;stroke-dasharray:.2 .12}
.ps-fold line{stroke:#5c4626;stroke-width:.04;stroke-dasharray:.4 .15 .08 .15}
.ps-fold text{font-family:ui-monospace,Menlo,monospace;font-size:.26px;fill:#5c4626}
.ps-grain line,.ps-grain path{fill:none;stroke:#5c4626;stroke-width:.03}
.ps-name{font-family:system-ui,sans-serif;font-size:.42px;font-weight:500;fill:#1f1b16}
.ps-cut{font-family:ui-monospace,Menlo,monospace;font-size:.3px;fill:#5c4626}
.ps-dim line{stroke:#5e554a;stroke-width:.022}
.ps-dim text{font-family:ui-monospace,Menlo,monospace;font-size:.3px;fill:#1f1b16}
`;

function parseViewBox(svg: SVGSVGElement) {
  const [x, y, w, h] = (svg.getAttribute("viewBox") ?? "0 0 10 10").split(/\s+/).map(Number);
  return { x, y, w, h };
}

/** True-scale SVG file (1 unit = 1 inch). */
export function downloadSvg(svg: SVGSVGElement, filename: string) {
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const vb = parseViewBox(svg);
  clone.setAttribute("width", `${vb.w}in`);
  clone.setAttribute("height", `${vb.h}in`);
  clone.removeAttribute("class");
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  style.textContent = SVG_STYLE;
  clone.insertBefore(style, clone.firstChild);
  const blob = new Blob([`<?xml version="1.0" encoding="UTF-8"?>\n${clone.outerHTML}`], { type: "image/svg+xml" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const PAPER = {
  A4: { w: 8.27, h: 11.69 },
  Letter: { w: 8.5, h: 11 },
} as const;
export type Paper = keyof typeof PAPER;

/**
 * Opens a print window that splits the pattern into pages at 1:1 scale.
 * Each page carries its row and column and a 2 inch check square.
 */
export function printTiled(svg: SVGSVGElement, title: string, paper: Paper = "A4"): boolean {
  const margin = 0.4;
  const overlap = 0.25;
  const tileW = PAPER[paper].w - margin * 2;
  const tileH = PAPER[paper].h - margin * 2 - 0.4; // room for the caption
  const vb = parseViewBox(svg);
  const stepX = tileW - overlap;
  const stepY = tileH - overlap;
  const cols = Math.max(1, Math.ceil((vb.w - overlap) / stepX));
  const rows = Math.max(1, Math.ceil((vb.h - overlap) / stepY));
  const inner = svg.innerHTML;

  const pages: string[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = vb.x + c * stepX;
      const y = vb.y + r * stepY;
      const check = r === 0 && c === 0
        ? `<g><rect x="${x + 0.3}" y="${y + 0.3}" width="2" height="2" fill="none" stroke="#1f1b16" stroke-width="0.02"/><text x="${x + 1.3}" y="${y + 1.38}" text-anchor="middle" style="font:0.22px ui-monospace,monospace;fill:#1f1b16">2″ × 2″ check</text></g>`
        : "";
      pages.push(`<section class="page">
  <div class="cap"><span>${escapeHtml(title)}</span><span>Row ${r + 1} of ${rows} · Column ${c + 1} of ${cols}</span></div>
  <svg xmlns="http://www.w3.org/2000/svg" width="${tileW}in" height="${tileH}in" viewBox="${x} ${y} ${tileW} ${tileH}">${inner}${check}<rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" fill="none" stroke="#999" stroke-width="0.01" stroke-dasharray="0.1 0.1"/></svg>
</section>`);
    }
  }

  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)} — print at 100%</title>
<style>
@page{size:${paper};margin:${margin}in}
*{box-sizing:border-box}body{margin:0;font:12px system-ui,sans-serif;color:#1f1b16}
.page{page-break-after:always;break-after:page}
.page:last-child{page-break-after:auto;break-after:auto}
.cap{display:flex;justify-content:space-between;height:0.4in;align-items:center;font:11px ui-monospace,monospace}
.help{padding:16px;background:#f7f4ee;border-bottom:1px solid #ddd;font-size:14px;line-height:20px}
@media print{.help{display:none}}
${SVG_STYLE}
</style></head><body>
<div class="help"><strong>${pages.length} pages at true size.</strong> In the print dialog choose ${paper}, scale 100% (not “fit to page”). Check the 2″ square with a tape before cutting. Pages overlap by ¼″ — line them up by the grid.</div>
${pages.join("\n")}
<script>setTimeout(function(){window.print()},400)</script>
</body></html>`;

  const w = window.open("", "_blank");
  if (!w) return false;
  w.document.open();
  w.document.write(html);
  w.document.close();
  return true;
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);
}
