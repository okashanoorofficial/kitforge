import { chk, colorOpt, num, sel, textTool, txt, genTool } from "./helpers";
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
    placeholder: "#ff4d00",
    options: [chk("swatch", "Include a swatch line", false)],
    run: (s) => {
      const c = parseColor(s.split("\n")[0] ?? "");
      return c ? describe(c) : "Enter a colour like #ff4d00, rgb(255 77 0) or hsl(17 100% 50%).";
    },
  }),

  textTool("palette-generator", "Palette Generator", "design", {
    tagline: "Harmonies, shades and tints from one colour.",
    summary: "Generate complementary, analogous, triadic, split-complementary and monochrome palettes from a base colour.",
    keywords: ["color palette", "color harmony", "palette generator"],
    worksWith: ["color", "text"],
    placeholder: "#ff4d00",
    options: [sel("mode", "Harmony", "complementary", [["complementary", "Complementary"], ["analogous", "Analogous"], ["triadic", "Triadic"], ["split", "Split complementary"], ["tetradic", "Tetradic"], ["mono", "Monochrome"]])],
    run: (s, o) => {
      const c = parseColor(s.trim());
      if (!c) return "Enter a valid colour, for example #ff4d00.";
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
    options: [colorOpt("base", "Base colour", "#ff4d00")],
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
      colorOpt("a", "From", "#ff4d00"),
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
    options: [colorOpt("fg", "Text", "#f3f0e9"), colorOpt("bg", "Background", "#09090a")],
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
    options: [txt("a", "First colour", "#ff4d00"), txt("b", "Second colour", "#8b5cf6"), num("percent", "Second colour %", 50, { min: 0, max: 100 })],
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
    options: [colorOpt("c", "Colour", "#ff4d00")],
    generate: (o) => describe(parseColor(o.c) ?? { r: 255, g: 77, b: 0 }),
  }),
];
