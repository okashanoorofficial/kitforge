import type { CategoryId, Tool } from "./types";
import { textTools } from "./pack-text";
import { developerTools } from "./pack-developer";
import { dataTools } from "./pack-data";
import { designTools } from "./pack-design";
import { utilityTools } from "./pack-utilities";
import { securityTools } from "./pack-security";
import { imageTools } from "./pack-images";
import { pdfTools } from "./pack-pdf";
import { businessTools } from "./pack-business";
import { socialTools } from "./pack-social";
import { fileTools } from "./pack-files";
import { mediaTools } from "./pack-media";

export const allTools: Tool[] = [
  ...textTools,
  ...developerTools,
  ...dataTools,
  ...designTools,
  ...utilityTools,
  ...securityTools,
  ...imageTools,
  ...pdfTools,
  ...businessTools,
  ...socialTools,
  ...fileTools,
  ...mediaTools,
].sort((a, b) => a.name.localeCompare(b.name));

export const liveTools = allTools.filter((t) => !t.soon);
export const toolMap = new Map(allTools.map((t) => [t.slug, t]));

export const getTool = (slug: string) => toolMap.get(slug);

export function toolsIn(category: CategoryId): Tool[] {
  return liveTools.filter((t) => t.category === category || t.also?.includes(category));
}

export function countIn(category: CategoryId): number {
  return toolsIn(category).length;
}

export function worksWithIn(category: CategoryId): { id: string; count: number }[] {
  const tally = new Map<string, number>();
  for (const t of toolsIn(category)) for (const w of t.worksWith) tally.set(w, (tally.get(w) ?? 0) + 1);
  return [...tally.entries()]
    .filter(([id]) => id !== "none" && id !== "text")
    .sort((a, b) => b[1] - a[1])
    .map(([id, count]) => ({ id, count }));
}

const categoryKeywords: Record<string, string[]> = {
  image: ["image", "photo", "picture", "jpg", "png", "webp", "canvas"],
  pdf: ["pdf", "document", "page"],
  csv: ["csv", "spreadsheet", "table", "excel"],
  json: ["json", "data"],
  code: ["code", "developer", "format", "minify"],
  text: ["text", "string"],
  file: ["file", "zip", "binary"],
  color: ["color", "colour", "hex", "rgb", "hsl"],
  audio: ["audio", "mp3", "wav", "sound", "music"],
  video: ["video", "mp4", "movie", "clip"],
};

export interface SearchHit {
  tool: Tool;
  score: number;
}

export function searchTools(query: string, limit = 40): Tool[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = q.split(/\s+/).filter(Boolean);
  const hits: SearchHit[] = [];
  for (const t of liveTools) {
    const name = t.name.toLowerCase();
    const slug = t.slug.toLowerCase();
    const hay = [name, slug, t.tagline, t.summary, ...t.keywords, ...(categoryKeywords[t.category] ?? []), ...t.worksWith.flatMap((w) => categoryKeywords[w] ?? [])].join(" ").toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (name === term) score += 100;
      else if (name.startsWith(term)) score += 60;
      else if (name.includes(term)) score += 40;
      else if (slug.includes(term)) score += 25;
      else if (t.keywords.some((k) => k.toLowerCase().includes(term))) score += 18;
      else if (hay.includes(term)) score += 8;
      else { score = -1; break; }
    }
    if (score > 0) hits.push({ tool: t, score: score + Math.max(0, 12 - t.name.length / 8) });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit).map((h) => h.tool);
}

export function relatedTools(tool: Tool, limit = 6): Tool[] {
  const same = toolsIn(tool.category).filter((t) => t.slug !== tool.slug);
  const scored = same.map((t) => {
    const overlap = t.worksWith.filter((w) => tool.worksWith.includes(w)).length;
    return { t, s: overlap * 3 + (t.category === tool.category ? 1 : 0) };
  });
  return scored.sort((a, b) => b.s - a.s).slice(0, limit).map((x) => x.t);
}

export const popularSlugs = [
  "image-compress", "pdf-merge", "json-formatter", "password-generator", "color-converter",
  "image-convert", "qr-code-generator", "word-counter", "base64-encode", "image-resize",
  "uuid-generator", "sql-formatter", "hash-generator", "csv-to-json", "pdf-split",
  "case-converter", "contrast-checker", "regex-tester", "invoice-generator", "image-crop",
];

export const popularTools: Tool[] = popularSlugs.map((s) => toolMap.get(s)).filter((t): t is Tool => !!t && !t.soon);

export function faqFor(tool: Tool): { q: string; a: string }[] {
  if (tool.faq?.length) return tool.faq;
  return [
    { q: `What does ${tool.name} do?`, a: tool.summary },
    {
      q: `Is ${tool.name} free?`,
      a: `Yes. ${tool.name} is free, has no account requirement and leaves no watermark. It runs in your browser, so there is nothing to install.`,
    },
    {
      q: "Are my files uploaded to a server?",
      a: "No. Everything happens inside this browser tab. Files you open are read on your device and never sent anywhere.",
    },
    {
      q: "Does it work on a phone?",
      a: "Yes. Kitforge is built mobile first, so it works in Chrome, Safari, Firefox and Edge on Android, iPhone, Mac and Windows.",
    },
  ];
}

export function stepsFor(tool: Tool): string[] {
  if (tool.steps?.length) return tool.steps;
  return [
    `Open ${tool.name} and add your input — type, paste or drop a file.`,
    "Adjust the options; the result updates as you go.",
    "Copy the result or download the file. Nothing leaves your device.",
  ];
}

export const stats = {
  tools: liveTools.length,
  categories: 12,
};
