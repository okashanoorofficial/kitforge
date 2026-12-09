import { area, chk, colorOpt, num, sel, textTool, tool, txt, genTool } from "./helpers";
import type { Tool } from "./types";

// --- colour maths -----------------------------------------------------------
type RGB = { r: number; g: number; b: number };
const clamp = (n: number, a = 0, b = 255) => Math.min(b, Math.max(a, n));

export function parseColor(input: string): RGB | null {
  const s = input.trim().toLowerCase();
  let m = s.match(/^#?([0-9a-f]{3,8})$/);
  if (m) {
    let h = m[1];
    if (h.length === 3) h = h.split("").map((c) => c + c).join("");
    if (h.length === 6 || h.length === 8) {
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
    }
  }
  m = s.match(/^rgba?\(\s*([\d.]+)[\s,]+([\d.]+)[\s,]+([\d.]+)/);
  if (m) return { r: clamp(+m[1]), g: clamp(+m[2]), b: clamp(+m[3]) };
  m = s.match(/^hsla?\(\s*([\d.]+)[\s,]+([\d.]+)%[\s,]+([\d.]+)%/);
  if (m) return hslToRgb(+m[1], +m[2] / 100, +m[3] / 100);
  return null;
}

const toHex = ({ r, g, b }: RGB) => "#" + [r, g, b].map((x) => Math.round(clamp(x)).toString(16).padStart(2, "0")).join("");

function rgbToHsl({ r, g, b }: RGB) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let h = 0; const l = (max + min) / 2; const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return { h, s: s * 100, l: l * 100 };
}

function hslToRgb(h: number, s: number, l: number): RGB {
  h = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return { r: (r + m) * 255, g: (g + m) * 255, b: (b + m) * 255 };
}

function rgbToHsv({ r, g, b }: RGB) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : (d / max) * 100, v: max * 100 };
}

const srgbToLin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const linToSrgb = (c: number) => clamp(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055));

function rgbToOklch({ r, g, b }: RGB) {
  const R = srgbToLin(r), G = srgbToLin(g), B = srgbToLin(b);
  const l = 0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B;
  const m = 0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B;
  const s = 0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B;
  const l_ = Math.cbrt(l), m_ = Math.cbrt(m), s_ = Math.cbrt(s);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const Bb = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.sqrt(A * A + Bb * Bb);
  let H = (Math.atan2(Bb, A) * 180) / Math.PI; if (H < 0) H += 360;
  return { l: L * 100, c: C, h: H };
}

const lighten = (rgb: RGB, amount: number): RGB => {
  const { h, s, l } = rgbToHsl(rgb);
  return hslToRgb(h, s, Math.min(100, l + amount));
};
const rotate = (rgb: RGB, deg: number): RGB => {
  const { h, s, l } = rgbToHsl(rgb);
  return hslToRgb(h + deg, s, l);
};
const mix = (a: RGB, b: RGB, t: number): RGB => ({ r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t });
const luminance = ({ r, g, b }: RGB) => 0.2126 * srgbToLin(r) + 0.7152 * srgbToLin(g) + 0.0722 * srgbToLin(b);

export function contrastRatio(a: RGB, b: RGB) {
  const l1 = luminance(a), l2 = luminance(b);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

const describe = (rgb: RGB) => {
  const hex = toHex(rgb);
  const hsl = rgbToHsl(rgb);
  const hsv = rgbToHsv(rgb);
  const ok = rgbToOklch(rgb);
  const r = Math.round(rgb.r), g = Math.round(rgb.g), b = Math.round(rgb.b);
  return [
    `HEX      ${hex}`,
    `RGB      rgb(${r} ${g} ${b})`,
    `HSL      hsl(${hsl.h.toFixed(0)} ${hsl.s.toFixed(1)}% ${hsl.l.toFixed(1)}%)`,
    `HSV      hsv(${hsv.h.toFixed(0)} ${hsv.s.toFixed(1)}% ${hsv.v.toFixed(1)}%)`,
    `OKLCH    oklch(${ok.l.toFixed(1)}% ${ok.c.toFixed(3)} ${ok.h.toFixed(1)})`,
    `CSS      --color: ${hex};`,
  ].join("\n");
};

export const designTools: Tool[] = [
  textTool("color-converter", "Colour Converter", "design", {
    tagline: "HEX, RGB, HSL, HSV and OKLCH in one place.",
    summary: "Convert a colour between HEX, RGB, HSL, HSV and OKLCH, with copy-ready CSS.",
    keywords: ["color converter", "hex to rgb", "oklch"],
    worksWith: ["color", "text"],
    placeholder: "#FFB5AD",
    options: [chk("swatch", "Include a swatch line", false)],
    run: (s) => {
      const c = parseColor(s.split("\n")[0] ?? "");
      return c ? describe(c) : "Enter a colour like #FFB5AD, rgb(255 77 0) or hsl(17 100% 50%).";
    },
  }),

  textTool("palette-generator", "Palette Generator", "design", {
    tagline: "Harmonies, shades and tints from one colour.",
    summary: "Generate complementary, analogous, triadic, split-complementary and monochrome palettes from a base colour.",
    keywords: ["color palette", "color harmony", "palette generator"],
    worksWith: ["color", "text"],
    placeholder: "#FFB5AD",
    options: [sel("mode", "Harmony", "complementary", [["complementary", "Complementary"], ["analogous", "Analogous"], ["triadic", "Triadic"], ["split", "Split complementary"], ["tetradic", "Tetradic"], ["mono", "Monochrome"]])],
    run: (s, o) => {
      const c = parseColor(s.trim());
      if (!c) return "Enter a valid colour, for example #FFB5AD.";
      const m: Record<string, RGB[]> = {
        complementary: [c, rotate(c, 180)],
        analogous: [rotate(c, -30), c, rotate(c, 30)],
        triadic: [c, rotate(c, 120), rotate(c, 240)],
        split: [c, rotate(c, 150), rotate(c, 210)],
        tetradic: [c, rotate(c, 90), rotate(c, 180), rotate(c, 270)],
        mono: [lighten(c, 30), lighten(c, 15), c, lighten(c, -15), lighten(c, -30)],
      };
      return m[o.mode].map((x) => `${toHex(x)}  ${(() => { const h = rgbToHsl(x); return `${h.h.toFixed(0)}° ${h.s.toFixed(0)}% ${h.l.toFixed(0)}%`; })()}`).join("\n");
    },
  }),

  genTool("shades-tints", "Shades & Tints", "design", {
    tagline: "A full 50–950 scale from one colour.",
    summary: "Build a nine-step shade and tint scale from a base colour, ready for a design token file.",
    keywords: ["shades", "tints", "color scale"],
    worksWith: ["color", "none"],
    options: [colorOpt("base", "Base colour", "#FFB5AD")],
    generate: (o) => {
      const c = parseColor(o.base) ?? { r: 255, g: 77, b: 0 };
      const steps = [95, 88, 78, 66, 52, 40, 30, 22, 15];
      return steps.map((l, i) => {
        const { h, s } = rgbToHsl(c);
        const rgb = hslToRgb(h, s, l);
        return `${String((i + 1) * 100).padEnd(4)} ${toHex(rgb)}  L ${l}%`;
      }).join("\n");
    },
  }),

  genTool("gradient-generator", "Gradient Generator", "design", {
    tagline: "CSS gradients with a live, copyable value.",
    summary: "Generate linear, radial and conic CSS gradients from two or three colours.",
    keywords: ["css gradient", "gradient generator"],
    worksWith: ["color", "none"],
    options: [
      colorOpt("a", "From", "#FFB5AD"),
      colorOpt("b", "To", "#8b5cf6"),
      num("angle", "Angle", 135, { min: 0, max: 360 }),
      sel("type", "Type", "linear", [["linear", "Linear"], ["radial", "Radial"], ["conic", "Conic"]]),
    ],
    generate: (o) => {
      if (o.type === "radial") return `background: radial-gradient(circle at 50% 0%, ${o.a} 0%, ${o.b} 70%);`;
      if (o.type === "conic") return `background: conic-gradient(from ${o.angle}deg, ${o.a}, ${o.b}, ${o.a});`;
      return `background: linear-gradient(${o.angle}deg, ${o.a} 0%, ${o.b} 100%);`;
    },
  }),

  genTool("contrast-checker", "Contrast Checker", "design", {
    tagline: "WCAG ratio for text and UI colours.",
    summary: "Check the WCAG contrast ratio between text and background colours, including AA and AAA results.",
    keywords: ["contrast ratio", "wcag", "accessibility"],
    worksWith: ["color", "none"],
    options: [colorOpt("fg", "Text", "#F2E7DC"), colorOpt("bg", "Background", "#141414")],
    generate: (o) => {
      const fg = parseColor(o.fg), bg = parseColor(o.bg);
      if (!fg || !bg) return "Pick both colours.";
      const ratio = contrastRatio(fg, bg);
      return [
        `Contrast ratio   ${ratio.toFixed(2)}:1`,
        `Normal text AA   ${ratio >= 4.5 ? "pass" : "fail"} (needs 4.5)`,
        `Normal text AAA  ${ratio >= 7 ? "pass" : "fail"} (needs 7)`,
        `Large text AA    ${ratio >= 3 ? "pass" : "fail"} (needs 3)`,
        `Large text AAA   ${ratio >= 4.5 ? "pass" : "fail"} (needs 4.5)`,
        `UI components    ${ratio >= 3 ? "pass" : "fail"} (needs 3)`,
      ].join("\n");
    },
  }),

  textTool("color-blender", "Colour Blender", "design", {
    tagline: "Mix two colours at any ratio.",
    summary: "Blend two colours together at a chosen ratio and get the resulting HEX and RGB values.",
    keywords: ["mix colors", "blend colors"],
    worksWith: ["color", "text"],
    options: [txt("a", "First colour", "#FFB5AD"), txt("b", "Second colour", "#8b5cf6"), num("percent", "Second colour %", 50, { min: 0, max: 100 })],
    run: (_, o) => {
      const a = parseColor(o.a), b = parseColor(o.b);
      if (!a || !b) return "Enter two valid colours.";
      return describe(mix(a, b, o.percent / 100));
    },
  }),

  genTool("shadow-generator", "Shadow Generator", "design", {
    tagline: "Layered box-shadows with copy-ready CSS.",
    summary: "Design a smooth CSS box-shadow with offset, blur, spread, colour and opacity.",
    keywords: ["box shadow", "css shadow"],
    worksWith: ["color", "none"],
    options: [num("x", "X offset", 0, { min: -50, max: 50 }), num("y", "Y offset", 18, { min: -50, max: 50 }), num("blur", "Blur", 40, { min: 0, max: 120 }), num("spread", "Spread", -12, { min: -50, max: 50 }), colorOpt("color", "Colour", "#000000"), num("opacity", "Opacity %", 45, { min: 0, max: 100 })],
    generate: (o) => {
      const alpha = Math.round((o.opacity / 100) * 255).toString(16).padStart(2, "0");
      return `box-shadow: ${o.x}px ${o.y}px ${o.blur}px ${o.spread}px ${o.color}${alpha};\n\n/* layered */\nbox-shadow: 0 1px 2px ${o.color}14, ${o.x}px ${o.y}px ${o.blur}px ${o.spread}px ${o.color}${alpha};`;
    },
  }),

  genTool("border-radius", "Border Radius", "design", {
    tagline: "Per-corner radius, with the CSS.",
    summary: "Set each corner radius independently and copy the resulting border-radius CSS.",
    keywords: ["border radius", "rounded corners"],
    worksWith: ["none"],
    options: [num("tl", "Top left", 12), num("tr", "Top right", 12), num("br", "Bottom right", 12), num("bl", "Bottom left", 12)],
    generate: (o) => `border-radius: ${o.tl}px ${o.tr}px ${o.br}px ${o.bl}px;\n\n/* individual corners */\nborder-top-left-radius: ${o.tl}px;\nborder-top-right-radius: ${o.tr}px;\nborder-bottom-right-radius: ${o.br}px;\nborder-bottom-left-radius: ${o.bl}px;`,
  }),

  genTool("type-scale", "Type Scale", "design", {
    tagline: "A modular type scale as CSS variables.",
    summary: "Generate a modular typographic scale in rem, with a chosen base size and ratio.",
    keywords: ["type scale", "font sizes", "modular scale"],
    worksWith: ["none"],
    options: [num("base", "Base size (px)", 16, { min: 10, max: 32 }), sel("ratio", "Ratio", "1.25", [["1.125", "Major second 1.125"], ["1.2", "Minor third 1.2"], ["1.25", "Major third 1.25"], ["1.333", "Perfect fourth 1.333"], ["1.414", "Augmented fourth 1.414"], ["1.5", "Perfect fifth 1.5"], ["1.618", "Golden ratio 1.618"]]), num("steps", "Steps up", 6, { min: 1, max: 9 })],
    generate: (o) => {
      const r = Number(o.ratio);
      const lines: string[] = [];
      for (let i = -2; i <= o.steps; i++) {
        const px = o.base * Math.pow(r, i);
        const name = i === 0 ? "base" : i > 0 ? `up-${i}` : `down-${-i}`;
        lines.push(`  --text-${name}: ${(px / 16).toFixed(3)}rem; /* ${px.toFixed(1)}px */`);
      }
      return `:root {\n${lines.join("\n")}\n}`;
    },
  }),

  genTool("color-picker", "Colour Picker", "design", {
    tagline: "Pick a colour and copy every format.",
    summary: "Pick any colour and copy it instantly as HEX, RGB, HSL and OKLCH.",
    keywords: ["color picker", "hex color"],
    worksWith: ["color", "none"],
    options: [colorOpt("c", "Colour", "#FFB5AD")],
    generate: (o) => describe(parseColor(o.c) ?? { r: 255, g: 77, b: 0 }),
  }),

  textTool("font-size-converter", "Font Size Converter", "design", {
    tagline: "px, rem, pt and em — all four at once.",
    summary: "Convert a font size between pixels, rem, points and em, with the base size of your choice.",
    keywords: ["font size converter", "px to rem", "rem to px"],
    worksWith: ["none"],
    options: [
      num("value", "Value", 18, { step: 0.5 }),
      sel("unit", "It is in", "px", [["px", "px"], ["rem", "rem"], ["pt", "pt"], ["em", "em"]]),
      num("base", "Base font size (px)", 16, { min: 8, max: 32 }),
    ],
    run: (_, o) => {
      const v = Number(o.value);
      const base = Number(o.base || 16);
      const px = o.unit === "px" ? v : o.unit === "rem" || o.unit === "em" ? v * base : (v * 96) / 72;
      const f = (n: number) => Number(n.toPrecision(6)).toString();
      return `px   ${f(px)}\nrem  ${f(px / 16)}\nem   ${f(px / base)}\npt   ${f((px * 72) / 96)}\n%    ${f((px / base) * 100)} (of ${base}px)`;
    },
  }),

  textTool("line-height-calculator", "Line Height Calculator", "design", {
    tagline: "Line height as a ratio, percent and pixels.",
    summary: "Work out line-height in all its forms from a font size and a line height value.",
    keywords: ["line height", "leading calculator", "css line-height"],
    worksWith: ["none"],
    options: [num("font", "Font size (px)", 18), num("line", "Line height (px)", 28)],
    run: (_, o) => {
      const font = Number(o.font);
      const line = Number(o.line);
      if (!(font > 0)) return "Font size must be above zero.";
      return `Unitless   ${(line / font).toFixed(3)}\nPercent      ${((line / font) * 100).toFixed(1)}%\nPixels       ${line}px\nRem          ${(line / 16).toFixed(3)}rem`;
    },
  }),

  genTool("css-border-generator", "CSS Border Generator", "design", {
    tagline: "Width, style, colour and radius — as CSS.",
    summary: "Generate a CSS border declaration with width, style, colour and corner radius.",
    keywords: ["css border", "border generator"],
    worksWith: ["color", "none"],
    options: [
      num("width", "Width (px)", 2, { min: 0, max: 40 }),
      sel("style", "Style", "solid", [["solid", "Solid"], ["dashed", "Dashed"], ["dotted", "Dotted"], ["double", "Double"], ["groove", "Groove"], ["ridge", "Ridge"], ["inset", "Inset"], ["outset", "Outset"]]),
      colorOpt("color", "Colour", "#FFB5AD"),
      num("radius", "Radius (px)", 12, { min: 0, max: 200 }),
    ],
    generate: (o) => `border: ${o.width}px ${o.style} ${o.color};\nborder-radius: ${o.radius}px;`,
  }),

  genTool("text-shadow-generator", "Text Shadow Generator", "design", {
    tagline: "Layered text shadows with copy-ready CSS.",
    summary: "Design a CSS text-shadow with offset, blur, colour and opacity.",
    keywords: ["text shadow", "css text-shadow"],
    worksWith: ["color", "none"],
    options: [num("x", "X offset", 0, { min: -40, max: 40 }), num("y", "Y offset", 4, { min: -40, max: 40 }), num("blur", "Blur", 12, { min: 0, max: 100 }), colorOpt("color", "Colour", "#000000"), num("opacity", "Opacity %", 35, { min: 0, max: 100 })],
    generate: (o) => {
      const a = Math.round((o.opacity / 100) * 255).toString(16).padStart(2, "0");
      return `text-shadow: ${o.x}px ${o.y}px ${o.blur}px ${o.color}${a};`;
    },
  }),

  genTool("flexbox-generator", "Flexbox Generator", "design", {
    tagline: "A flex container as ready-to-paste CSS.",
    summary: "Generate CSS for a flexbox container: direction, justification, alignment, wrapping and gap.",
    keywords: ["flexbox generator", "css flex"],
    worksWith: ["none"],
    options: [
      sel("direction", "Direction", "row", [["row", "Row"], ["row-reverse", "Row reverse"], ["column", "Column"], ["column-reverse", "Column reverse"]]),
      sel("justify", "Justify content", "center", [["flex-start", "Start"], ["flex-end", "End"], ["center", "Center"], ["space-between", "Space between"], ["space-around", "Space around"], ["space-evenly", "Space evenly"]]),
      sel("align", "Align items", "center", [["stretch", "Stretch"], ["flex-start", "Start"], ["flex-end", "End"], ["center", "Center"], ["baseline", "Baseline"]]),
      sel("wrap", "Wrap", "wrap", [["nowrap", "No wrap"], ["wrap", "Wrap"], ["wrap-reverse", "Wrap reverse"]]),
      num("gap", "Gap (px)", 16, { min: 0, max: 200 }),
    ],
    generate: (o) => `.container {\n  display: flex;\n  flex-direction: ${o.direction};\n  justify-content: ${o.justify};\n  align-items: ${o.align};\n  flex-wrap: ${o.wrap};\n  gap: ${o.gap}px;\n}`,
  }),

  genTool("grid-generator", "CSS Grid Generator", "design", {
    tagline: "A grid container as ready-to-paste CSS.",
    summary: "Generate CSS grid declarations: column and row templates with a gap.",
    keywords: ["grid generator", "css grid"],
    worksWith: ["none"],
    options: [
      num("cols", "Columns", 3, { min: 1, max: 12 }),
      num("rows", "Rows (0 = auto)", 0, { min: 0, max: 12 }),
      num("gap", "Gap (px)", 16, { min: 0, max: 200 }),
      sel("rowH", "Row height", "auto", [["auto", "Auto"], ["1fr", "1fr"], ["120px", "120px"], ["min-content", "Min content"]]),
    ],
    generate: (o) => {
      const L = [".container {", "  display: grid;", `  grid-template-columns: repeat(${o.cols}, 1fr);`];
      if (Number(o.rows) > 0) L.push(`  grid-template-rows: repeat(${o.rows}, ${o.rowH});`);
      L.push(`  gap: ${o.gap}px;`, "}");
      return L.join("\n");
    },
  }),

  genTool("easing-presets", "Easing Function Presets", "design", {
    tagline: "Battle-tested cubic-bezier curves, searchable.",
    summary: "Browse a library of named easing curves with their cubic-bezier values and CSS transitions, ready to paste.",
    keywords: ["easing functions", "cubic bezier", "animation timing"],
    worksWith: ["code", "none"],
    options: [txt("search", "Search presets", "")],
    generate: (o) => {
      const presets: [string, string, string][] = [
        ["ease (CSS default)", "cubic-bezier(0.25, 0.1, 0.25, 1)", "The browser default curve."],
        ["ease-in-out (material standard)", "cubic-bezier(0.4, 0, 0.2, 1)", "Material Design's standard easing."],
        ["ease-out (material)", "cubic-bezier(0, 0, 0.2, 1)", "Fast start, gentle landing; good for entrances."],
        ["ease-in (material)", "cubic-bezier(0.4, 0, 1, 1)", "Slow start, accelerating exit."],
        ["spring / overshoot", "cubic-bezier(0.34, 1.56, 0.64, 1)", "Snaps past the target then settles."],
        ["ease-out-back", "cubic-bezier(0.34, 1.56, 0.64, 1)", "Playful overshoot for pop-ins."],
        ["ease-out-expo", "cubic-bezier(0.16, 1, 0.3, 1)", "Very fast start, long gentle approach."],
        ["ease-in-out-quart", "cubic-bezier(0.76, 0, 0.24, 1)", "Dramatic, smooth both ends."],
        ["ease-out-quint", "cubic-bezier(0.22, 1, 0.36, 1)", "Editorial sites love this one."],
        ["ease-out-circ", "cubic-bezier(0, 0, 0.37, 1)", "Circular ease-out."],
        ["ease-out-quad", "cubic-bezier(0.5, 1, 0.89, 1)", "Quadratic ease-out."],
        ["ease-in-quad", "cubic-bezier(0.11, 0, 0.5, 0)", "Quadratic ease-in."],
        ["anticipation (ease-in-back)", "cubic-bezier(0.36, 0, 0.66, -0.56)", "Pulls back before moving forward."],
        ["linear", "cubic-bezier(0, 0, 1, 1)", "Constant speed."],
      ];
      const q = String(o.search ?? "").toLowerCase();
      const hits = presets.filter(([n, , d]) => !q || n.toLowerCase().includes(q) || d.toLowerCase().includes(q));
      if (!hits.length) return "No presets match that search.";
      return hits.map(([n, v, d]) => `${n}\n  ${v}\n  transition: all .3s ${v};\n  ${d}`).join("\n\n");
    },
  }),

  genTool("letter-favicon", "Letter Favicon Generator", "design", {
    tagline: "A simple SVG favicon from one letter.",
    summary: "Create a clean SVG favicon from a letter or short text with your colours and shape, ready to save as .svg.",
    keywords: ["favicon svg", "letter favicon", "svg icon generator"],
    worksWith: ["color", "none"],
    options: [
      txt("text", "Letter or text", "K"),
      colorOpt("bg", "Background", "#141414"),
      colorOpt("fg", "Letter colour", "#f5f2ec"),
      sel("shape", "Shape", "rounded", [["rounded", "Rounded square"], ["circle", "Circle"], ["square", "Square"]]),
    ],
    generate: (o) => {
      const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const t = String(o.text ?? "K").slice(0, 2) || "K";
      const bgEl = o.shape === "circle"
        ? `<circle cx="32" cy="32" r="30" fill="${o.bg}"/>`
        : o.shape === "square"
          ? `<rect width="64" height="64" fill="${o.bg}"/>`
          : `<rect width="64" height="64" rx="14" fill="${o.bg}"/>`;
      const fs = t.length === 1 ? 36 : 26;
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">\n  ${bgEl}\n  <text x="32" y="33" font-family="Inter Tight, Arial, sans-serif" font-size="${fs}" font-weight="700" fill="${o.fg}" text-anchor="middle" dominant-baseline="middle">${esc(t)}</text>\n</svg>`;
    },
  }),

  genTool("css-variables-generator", "CSS Variables Generator", "design", {
    tagline: "A palette in, tokens out — CSS, Tailwind or JSON.",
    summary: "Turn a list of hex colours into design tokens: CSS custom properties, a Tailwind colour object, or JSON.",
    keywords: ["css variables", "design tokens", "tailwind colors"],
    worksWith: ["color", "code", "none"],
    options: [
      area("colors", "Colours (one per line)", "#FFB5AD\n#ffb300\n#141414\n#f5f2ec"),
      txt("name", "Token name prefix", "brand"),
      sel("format", "Output format", "css", [["css", "CSS variables"], ["tailwind", "Tailwind colours"], ["json", "JSON tokens"]]),
    ],
    generate: (o) => {
      const hexes = String(o.colors ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
      const parsed = hexes.map((h) => parseColor(h)).filter((c): c is NonNullable<typeof c> => !!c).map((c) => toHex(c));
      if (!parsed.length) return "Add at least one valid colour per line.";
      const name = String(o.name ?? "brand").trim().replace(/[^a-zA-Z0-9-_]/g, "") || "brand";
      if (o.format === "json") {
        return JSON.stringify(Object.fromEntries(parsed.map((h, i) => [`${name}-${(i + 1) * 100}`, h])), null, 2);
      }
      if (o.format === "tailwind") {
        return `colors: {\n${parsed.map((h, i) => `  '${name}-${(i + 1) * 100}': '${h}',`).join("\n")}\n}`;
      }
      return `:root {\n${parsed.map((h, i) => `  --${name}-${i + 1}: ${h};`).join("\n")}\n}`;
    },
  }),

  textTool("complementary-color", "Complementary Colour", "design", {
    tagline: "The colour opposite yours on the wheel.",
    summary: "Find the complementary colour (180° away) of any hex, RGB or HSL colour, in every format.",
    keywords: ["complementary color", "opposite color"],
    worksWith: ["color", "text"],
    placeholder: "#FFB5AD",
    run: (s) => {
      const c = parseColor(s.split("\n")[0] ?? "");
      return c ? describe(rotate(c, 180)) : "Enter a colour like #FFB5AD.";
    },
  }),

  textTool("triadic-colors", "Triadic Colours", "design", {
    tagline: "Three colours, evenly spaced at 120°.", 
    summary: "Generate a triadic colour scheme from one base colour, in HEX with HSL values.",
    keywords: ["triadic colors", "color harmony"],
    worksWith: ["color", "text"],
    placeholder: "#FFB5AD",
    run: (s) => {
      const c = parseColor(s.split("\n")[0] ?? "");
      if (!c) return "Enter a colour like #FFB5AD.";
      return [c, rotate(c, 120), rotate(c, 240)]
        .map((x) => { const h = rgbToHsl(x); return `${toHex(x)}   ${h.h.toFixed(0)}° ${h.s.toFixed(0)}% ${h.l.toFixed(0)}%`; })
        .join("\n");
    },
  }),

  textTool("hex-to-rgb", "Hex to RGB", "design", {
    tagline: "Quick hex → rgb() conversion.", 
    summary: "Convert hex colours (with or without #) to RGB values, one per line.",
    keywords: ["hex to rgb", "hex converter"],
    worksWith: ["color", "text"],
    placeholder: "#FFB5AD",
    run: (s) => s.split("\n").filter((l) => l.trim()).map((l) => {
      const c = parseColor(l.trim());
      return c ? `rgb(${Math.round(c.r)}, ${Math.round(c.g)}, ${Math.round(c.b)})` : `${l.trim()}  →  not a colour`;
    }).join("\n"),
  }),

  textTool("rgb-to-hex", "RGB to Hex", "design", {
    tagline: "Quick rgb() → hex conversion.", 
    summary: "Convert RGB colours — rgb(255, 77, 0) or just 255, 77, 0 — to hex, one per line.",
    keywords: ["rgb to hex", "rgb converter"],
    worksWith: ["color", "text"],
    placeholder: "255, 77, 0",
    run: (s) => s.split("\n").filter((l) => l.trim()).map((l) => {
      const t = l.trim();
      let c = parseColor(t);
      if (!c) {
        const parts = t.replace(/rgba?\(|\)/gi, "").split(/[,\s]+/).filter(Boolean).map(Number);
        if (parts.length >= 3 && parts.slice(0, 3).every((n) => Number.isFinite(n))) c = { r: parts[0], g: parts[1], b: parts[2] };
      }
      return c ? toHex(c) : `${t}  →  not a colour`;
    }).join("\n"),
  }),

  tool("placeholder-image", "Placeholder Image", "design", {
    tagline: "Sized placeholder graphics for mockups and layouts.",
    summary: "Generate a labelled placeholder image at any size for mockups, wireframes and layout work, then download PNG or JPEG.",
    keywords: ["placeholder image", "placeholder generator", "dummy image"],
    worksWith: ["none"],
    kind: "custom",
    ui: "placeholder",
    options: [
      num("width", "Width", 1200, { min: 16, max: 8000 }),
      num("height", "Height", 628, { min: 16, max: 8000 }),
      txt("text", "Label", ""),
      colorOpt("bg", "Background", "#141414"),
      colorOpt("fg", "Text colour", "#F2E7DC"),
      sel("format", "Format", "png", [["png", "PNG"], ["jpeg", "JPEG"]]),
    ],
  }),

  genTool("opacity-converter", "Opacity Converter", "design", {
    tagline: "Percent opacity to hex alpha and CSS rgba().", 
    summary: "Convert a colour plus opacity into 8-digit hex (#RRGGBBAA), rgba() and modern rgb() / alpha syntax.",
    keywords: ["opacity converter", "hex alpha", "rgba converter"],
    worksWith: ["color", "code", "none"],
    options: [colorOpt("color", "Colour", "#FFB5AD"), num("opacity", "Opacity %", 60, { min: 0, max: 100 })],
    generate: (o) => {
      const c = parseColor(String(o.color)) ?? { r: 255, g: 77, b: 0 };
      const a = Math.max(0, Math.min(100, Number(o.opacity ?? 100)));
      const alpha = Math.round((a / 100) * 255).toString(16).padStart(2, "0");
      const r = Math.round(c.r);
      const g = Math.round(c.g);
      const b = Math.round(c.b);
      return `${toHex(c)}${alpha}   (8-digit hex)\nrgba(${r}, ${g}, ${b}, ${a / 100})   (legacy)\nrgb(${r} ${g} ${b} / ${a / 100})   (modern CSS)`;
    },
  }),

  genTool("mesh-gradient-generator", "Mesh Gradient Generator", "design", {
    tagline: "Soft aurora gradients from up to four colours.",
    summary: "Generate a layered, soft mesh-gradient background from a palette of up to four colours.",
    keywords: ["mesh gradient", "css gradient", "mesh", "gradient generator", "aurora"],
    worksWith: ["color", "code", "none"],
    options: [colorOpt("c1", "Colour 1", "#FFB5AD"), colorOpt("c2", "Colour 2", "#8b5cf6"), colorOpt("c3", "Colour 3", "#22c55e"), colorOpt("c4", "Colour 4", "#0ea5e9")],
    generate: (o) => {
      const c = (x: string) => x;
      return [
        `background: radial-gradient(circle at 20% 20%, ${c(o.c1)} 0%, transparent 60%),`,
        `radial-gradient(circle at 80% 10%, ${c(o.c2)} 0%, transparent 55%),`,
        `radial-gradient(circle at 60% 90%, ${c(o.c3)} 0%, transparent 60%),`,
        `radial-gradient(circle at 10% 80%, ${c(o.c4)} 0%, transparent 55%);`,
      ].join("\n");
    },
  }),

  genTool("glassmorphism-generator", "Glassmorphism Generator", "design", {
    tagline: "Frosted-glass panel CSS in one shot.",
    summary: "Generate a frosted-glass card style with tint, blur, radius and border — copy the CSS straight into a project.",
    keywords: ["glassmorphism", "frosted glass", "glass panel", "css card", "frosted"],
    worksWith: ["color", "code", "none"],
    options: [colorOpt("bg", "Tint", "#0ea5e9"), num("blur", "Blur (px)", 18, { min: 0, max: 60 }), num("radius", "Radius (px)", 18, { min: 0, max: 60 }), num("opacity", "Tint opacity %", 18, { min: 0, max: 60 })],
    generate: (o) => {
      const hex = /^#([0-9a-f]{6})$/i.exec(String(o.bg ?? "#0ea5e9"))?.[1] ?? "0ea5e9";
      const r = parseInt(hex.slice(0, 2), 16);
      const g = parseInt(hex.slice(2, 4), 16);
      const b = parseInt(hex.slice(4, 6), 16);
      const a = Math.max(0, Math.min(100, Number(o.opacity ?? 18))) / 100;
      return [
        `.glass-panel {`,
        `  background: rgba(${r}, ${g}, ${b}, ${a.toFixed(2)});`,
        `  backdrop-filter: blur(${o.blur}px) saturate(160%);`,
        `  -webkit-backdrop-filter: blur(${o.blur}px) saturate(160%);`,
        `  border: 1px solid rgba(255, 255, 255, 0.25);`,
        `  border-radius: ${o.radius}px;`,
        `}`,
      ].join("\n");
    },
  }),

  genTool("css-animate-generator", "CSS Animation Generator", "design", {
    tagline: "Copy-paste keyframe animations for anything.",
    summary: "Generate fill-mode-aware keyframe animations: fade, slide, pulse, bounce, float, spin or zoom.",
    keywords: ["css animation", "keyframes", "css animate", "animation generator", "css"],
    worksWith: ["code", "color", "none"],
    options: [sel("preset", "Preset", "fade", [["fade", "Fade"], ["slide", "Slide in"], ["pulse", "Pulse"], ["bounce", "Bounce"], ["float", "Float"], ["spin", "Spin"], ["zoom", "Zoom"]])],
    generate: (o) => {
      const preset = String(o.preset ?? "fade");
      const specs: Record<string, { kf: string; props: Record<string, Record<string, string>> }> = {
        fade: { kf: "@keyframes kf { from { opacity: 0; } to { opacity: 1; } }", props: { "0%": { opacity: "0" }, "100%": { opacity: "1" } } },
        slide: { kf: "@keyframes kf { from { transform: translateY(24px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }", props: { "0%": { transform: "translateY(24px)", opacity: "0" }, "100%": { transform: "translateY(0)", opacity: "1" } } },
        pulse: { kf: "@keyframes kf { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.06); } }", props: { "0%, 100%": { transform: "scale(1)" }, "50%": { transform: "scale(1.06)" } } },
        bounce: { kf: "@keyframes kf { 0%, 100% { transform: translateY(0); } 30% { transform: translateY(-18px); } 60% { transform: translateY(6px); } }", props: { "0%, 100%": { transform: "translateY(0)" }, "30%": { transform: "translateY(-18px)" }, "60%": { transform: "translateY(6px)" } } },
        float: { kf: "@keyframes kf { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-12px); } }", props: { "0%, 100%": { transform: "translateY(0)" }, "50%": { transform: "translateY(-12px)" } } },
        spin: { kf: "@keyframes kf { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }", props: { from: { transform: "rotate(0deg)" }, to: { transform: "rotate(360deg)" } } },
        zoom: { kf: "@keyframes kf { from { transform: scale(0.8); opacity: 0; } to { transform: scale(1); opacity: 1; } }", props: { from: { transform: "scale(0.8)", opacity: "0" }, to: { transform: "scale(1)", opacity: "1" } } },
      };
      const spec = specs[preset] ?? specs.fade;
      const body = Object.entries(spec.props)
        .map(([k, v]) => `  ${k} {${Object.entries(v).map(([prop, val]) => ` ${prop}: ${val};`).join(" ")}}`)
        .join("\n");
      const usage = ".anim { animation: kf 600ms ease both; }\n.anim:hover { animation-play-state: paused; }";
      return `@keyframes kf {\n${body}\n}\n\n${usage}`;
    },
  }),

  genTool("font-pairing", "Font Pairing Generator", "design", {
    tagline: "Elegant font families for headings and body.",
    summary: "Pick a display + body pairing from curated font stacks and copy the CSS variables.",
    keywords: ["font pairing", "font family", "typography", "font stack"],
    worksWith: ["code", "color", "none"],
    options: [sel("heading", "Heading font", "display", [["display", "Fraunces / Playfair"], ["sans", "Inter Tight / Space Grotesk"], ["mono", "JetBrains Mono / IBM Sans"]]), sel("body", "Body font", "sans", [["sans", "Inter Tight / Space Grotesk"], ["serif", "Source Serif"], ["mono", "JetBrains Mono / IBM Sans"]])],
    generate: (o) => {
      const heading = o.heading === "display" ? "Fraunces, Georgia, serif" : o.heading === "mono" ? "JetBrains Mono, ui-monospace, monospace" : "Inter Tight, system-ui, sans-serif";
      const body = o.body === "serif" ? "Source Serif, Georgia, serif" : o.body === "mono" ? "JetBrains Mono, ui-monospace, monospace" : "Inter Tight, system-ui, sans-serif";
      return [
        `:root {`,
        `  --font-heading: ${heading};`,
        `  --font-body: ${body};`,
        `}`,
        ``,
        `h1, h2, h3 { font-family: var(--font-heading); }`,
        `body { font-family: var(--font-body); }`,
      ].join("\n");
    },
  }),

  genTool("neo-brutalism-generator", "Neo-Brutalism Generator", "design", {
    tagline: "Hard-edged brutalist CSS components.",
    summary: "Generate neo-brutalism style cards, buttons and badges with hard borders, offset shadows and raw colours.",
    keywords: ["neo brutalism", "brutalist", "css design", "neo-brutalism", "brutalism"],
    worksWith: ["code", "color", "none"],
    options: [colorOpt("bg", "Background", "#ffffff"), colorOpt("fg", "Foreground", "#111111"), num("radius", "Radius", 0, { min: 0, max: 24 })],
    generate: (o) => {
      const c = (x: string) => x;
      return [
        `.neo-card {`,
        `  background: ${c(o.bg)};`,
        `  color: ${c(o.fg)};`,
        `  border: 3px solid ${c(o.fg)};`,
        `  border-radius: ${o.radius}px;`,
        `  box-shadow: 8px 8px 0 ${c(o.fg)};`,
        `}`,
        ``,
        `.neo-btn {`,
        `  background: ${c(o.fg)};`,
        `  color: ${c(o.bg)};`,
        `  border: 3px solid ${c(o.fg)};`,
        `  border-radius: ${o.radius}px;`,
        `  box-shadow: 6px 6px 0 ${o.fg};`,
        `  font-weight: 900;`,
        `}`,
      ].join("\n");
    },
  }),

  genTool("neumorphism-generator", "Neumorphism Generator", "design", {
    tagline: "Soft UI with dual shadows.",
    summary: "Generate neumorphism-style components with light and dark inset shadows.",
    keywords: ["neumorphism", "soft ui", "css design", "neu"],
    worksWith: ["code", "color", "none"],
    options: [colorOpt("bg", "Background", "#e0e5ec"), colorOpt("fg", "Foreground", "#4b5563"), num("radius", "Radius", 16, { min: 0, max: 40 })],
    generate: (o) => {
      const c = (x: string) => x;
      return [
        `.neu-card {`,
        `  background: ${c(o.bg)};`,
        `  color: ${c(o.fg)};`,
        `  border-radius: ${o.radius}px;`,
        `  box-shadow: 8px 8px 16px rgba(0, 0, 0, 0.18), -8px -8px 16px rgba(255, 255, 255, 0.6);`,
        `}`,
        ``,
        `.neu-btn {`,
        `  background: ${c(o.bg)};`,
        `  color: ${c(o.fg)};`,
        `  border-radius: ${o.radius}px;`,
        `  box-shadow: 6px 6px 12px rgba(0, 0, 0, 0.18), -6px -6px 12px rgba(255, 255, 255, 0.6);`,
        `}`,
      ].join("\n");
    },
  }),


  genTool("responsive-font-calculator", "Responsive Font Calculator", "design", {
    tagline: "Fluid type with clamp().",
    summary: "Generate a fluid font size using clamp() for mobile, tablet and desktop.",
    keywords: ["responsive font", "clamp", "fluid type", "typography", "font size"],
    worksWith: ["code", "color"],
    options: [num("mobile", "Mobile px", 16, { min: 10, max: 32 }), num("tablet", "Tablet px", 18, { min: 12, max: 40 }), num("desktop", "Desktop px", 22, { min: 14, max: 72 })],
    generate: (o) => {
      const m = Number(o.mobile) || 16;
      const d = Number(o.desktop) || 22;
      const pref = m + ((d - m) * 0.5);
      return `font-size: clamp(${m}px, ${pref.toFixed(2)}px, ${d}px);`;
    },
  }),

  genTool("spacing-calculator", "Spacing Calculator", "design", {
    tagline: "Build a spacing scale.",
    summary: "Generate a spacing scale as CSS custom properties.",
    keywords: ["spacing", "spacing scale", "css", "design", "margin"],
    worksWith: ["code", "color"],
    options: [num("base", "Base size (px)", 4, { min: 2, max: 16 })],
    generate: (o) => {
      const b = Number(o.base) || 4;
      const steps = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 48];
      const vars = steps.map((s) => `  --space-${s}: ${b * s}px;`).join("\n");
      const usage = steps.slice(0, 6).map((s) => `  margin: var(--space-${s}); /* ${b * s}px */`).join("\n");
      return `:root {\n${vars}\n}\n\n${usage}`;
    },
  }),

  genTool("font-inspector", "Font Inspector", "design", {
    tagline: "Font shorthand in CSS.",
    summary: "Build a CSS font shorthand declaration from family, weight and size.",
    keywords: ["font", "font inspector", "css font", "typography"],
    worksWith: ["code", "color"],
    options: [txt("family", "Font family", "Inter Tight"), txt("weight", "Weight", "500"), num("size", "Size (px)", 16, { min: 8, max: 200 })],
    generate: (o) => {
      const family = String(o.family ?? "Inter Tight");
      const weight = String(o.weight ?? "400");
      const size = Number(o.size) || 16;
      return [
        `font-family: "${family}", system-ui, sans-serif;`,
        `font-size: ${size}px;`,
        `font-weight: ${weight};`,
      ].join("\n");
    },
  }),

  genTool("dpi-calculator", "DPI Calculator", "design", {
    tagline: "Dots per inch, simply.",
    summary: "Convert between CSS pixels and physical DPI.",
    keywords: ["dpi", "dots per inch", "resolution", "retina", "screen"],
    worksWith: ["code", "color"],
    options: [num("px", "Pixels", 1920, { min: 1, max: 10000 }), num("dpi", "DPI", 72, { min: 72, max: 2000 })],
    generate: (o) => {
      const px = Number(o.px) || 0;
      const dpi = Number(o.dpi) || 72;
      const cssPx = (px * 96) / dpi;
      return `At ${dpi} DPI, ${px} px equals ${cssPx.toFixed(2)} CSS px.`;
    },
  }),


  genTool("text-favicon", "Text Favicon Generator", "design", {
    tagline: "A tiny favicon from letters.",
    summary: "Generate an SVG favicon from one or two characters and a color.",
    keywords: ["favicon", "text favicon", "icon generator", "svg favicon"],
    worksWith: ["code", "color"],
    options: [txt("text", "Text (1-2 chars)", "K"), colorOpt("bg", "Background", "#FFB5AD"), colorOpt("fg", "Text color", "#ffffff")],
    generate: (o) => {
      const t = String(o.text ?? "K").slice(0, 2).toUpperCase();
      const bg = String(o.bg ?? "#FFB5AD");
      const fg = String(o.fg ?? "#ffffff");
      return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="14" fill="${bg}"/>
  <text x="32" y="38" font-family="Arial, sans-serif" font-size="30" font-weight="700" fill="${fg}" text-anchor="middle">${t}</text>
</svg>`;
    },
  }),

  genTool("svg-inspector", "SVG Inspector", "design", {
    tagline: "Quick facts about an SVG.",
    summary: "Inspect an SVG's viewBox, dimensions and element counts.",
    keywords: ["svg inspector", "svg info", "svg", "viewbox"],
    worksWith: ["code", "image"],
    options: [area("svg", "SVG markup", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="40"/></svg>')],
    generate: (o) => {
      const svg = String(o.svg ?? "");
      const vb = svg.match(/viewBox=["']([^"']+)["']/i)?.[1] ?? "(none)";
      const w = svg.match(/\bwidth=["']([^"']+)["']/i)?.[1] ?? "(none)";
      const h = svg.match(/\bheight=["']([^"']+)["']/i)?.[1] ?? "(none)";
      const tags = ["path","circle","rect","line","polyline","polygon","ellipse","g","text","defs","use","mask","clipPath"];
      const counts = tags.map((t) => [t, (svg.match(new RegExp(`<${t}\\b`, "gi")) || []).length] as const).filter(([, n]) => n > 0);
      return [`viewBox: ${vb}`, `width: ${w}`, `height: ${h}`, `size: ${svg.length} chars`, counts.length ? `elements: ${counts.map(([t,n]) => `${t}(${n})`).join(", ")}` : "elements: (none found)"].join("\n");
    },
  }),

  genTool("svg-optimizer", "SVG Optimizer", "design", {
    tagline: "Trim the fat from SVG markup.",
    summary: "A lightweight SVG cleanup: remove comments, metadata, and collapse whitespace.",
    keywords: ["svg optimizer", "svg minify", "optimize svg", "svg"],
    worksWith: ["code", "image"],
    options: [area("svg", "SVG markup", '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">\n  <!-- comment -->\n  <circle cx="50" cy="50" r="40" fill="#FFB5AD" />\n</svg>')],
    generate: (o) => {
      let s = String(o.svg ?? "");
      const before = s.length;
      s = s.replace(/<!--[\s\S]*?-->/g, "");
      s = s.replace(/<metadata[\s\S]*?<\/metadata>/gi, "");
      s = s.replace(/\s+/g, " ");
      s = s.replace(/>\s+</g, "><");
      s = s.trim();
      const after = s.length;
      return s + `\n\n<!-- ${before} -> ${after} chars (${before ? Math.round((1 - after / before) * 100) : 0}% smaller) -->`;
    },
  }),
];
