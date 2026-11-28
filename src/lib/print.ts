// Shared by client (designer preview) and server (print-file generation).
export type Rect = { x: number; y: number; w: number; h: number };

export type DesignElement = {
  id: string;
  type: "text";
  text: string;               // may contain {{column}} placeholders for CSV merge
  x: number; y: number; w: number; h: number; // mm, relative to the canvas
  fontSize: number; minFont: number; maxFont: number; // mm (cap-size proxy)
  color: string;
};

export type Design = { elements: DesignElement[] };

export const BLEED_MM = 3;

export const safeArea = (w: number, h: number, inset: number): Rect => ({
  x: inset, y: inset, w: w - 2 * inset, h: h - 2 * inset,
});

// Print-area constraint: every element must sit inside the safe area.
export function validateDesign(design: Design, safe: Rect): string[] {
  return design.elements
    .filter(el =>
      el.x < safe.x || el.y < safe.y ||
      el.x + el.w > safe.x + safe.w || el.y + el.h > safe.y + safe.h)
    .map(el => `"${el.text.slice(0, 24)}" is outside the printable area`);
}

export function clampToSafe(el: DesignElement, safe: Rect): DesignElement {
  const w = Math.min(el.w, safe.w);
  const h = Math.min(el.h, safe.h);
  const x = Math.min(Math.max(el.x, safe.x), safe.x + safe.w - w);
  const y = Math.min(Math.max(el.y, safe.y), safe.y + safe.h - h);
  return { ...el, x, y, w, h };
}

const GLYPH_W = 0.55; // average glyph width in em
const LINE_H = 1.2;   // line height in em

// Per-placeholder fitting: shrink-to-fit within min/max font size.
export function fitFont(
  text: string, box: { w: number; h: number },
  min: number, max: number, desired: number,
) {
  const byWidth = box.w / (Math.max(text.length, 1) * GLYPH_W);
  const byHeight = box.h / LINE_H;
  const raw = Math.min(max, desired, byWidth, byHeight);
  const size = Math.max(min, raw);
  return { size: Math.round(size * 10) / 10, overflow: raw < min };
}

export const fillPlaceholders = (text: string, row: Record<string, string>) =>
  text.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, k) => row[k] ?? "");

export function parseCsv(csv: string): Record<string, string>[] {
  const [head, ...lines] = csv.trim().split(/\r?\n/);
  const cols = head.split(",").map(s => s.trim());
  return lines
    .filter(l => l.trim())
    .map(l => {
      const vals = l.split(",").map(s => s.trim());
      return Object.fromEntries(cols.map((c, i) => [c, vals[i] ?? ""]));
    });
}

const escapeXml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Server-side print output: one print-ready SVG per data row, with bleed.
export function renderRow(design: Design, row: Record<string, string>, w: number, h: number) {
  let overflow = false;
  const sizes: number[] = [];
  const shapes = design.elements.map(el => {
    const text = fillPlaceholders(el.text, row);
    const fit = fitFont(text, { w: el.w, h: el.h }, el.minFont, el.maxFont, el.fontSize);
    overflow = overflow || fit.overflow;
    sizes.push(fit.size);
    return `<text x="${el.x}" y="${el.y}" font-size="${fit.size}" fill="${el.color}" font-family="Helvetica, Arial, sans-serif" dominant-baseline="hanging">${escapeXml(text)}</text>`;
  }).join("");

  const W = w + 2 * BLEED_MM;
  const H = h + 2 * BLEED_MM;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm" viewBox="0 0 ${W} ${H}">` +
    `<rect width="${W}" height="${H}" fill="#ffffff"/>` +
    `<g transform="translate(${BLEED_MM} ${BLEED_MM})">${shapes}</g></svg>`;

  return { svg, overflow, sizes };
}