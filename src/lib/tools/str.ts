// Small pure helpers shared by the text-ish tool packs.

export const words = (s: string) => s.trim().match(/[\p{L}\p{N}'’_-]+/gu) ?? [];
export const sentences = (s: string) => s.trim().match(/[^.!?…]+[.!?…]+|[^.!?…]+$/gu) ?? [];
export const paragraphs = (s: string) => s.split(/\n{2,}/).filter((p) => p.trim());
export const lines = (s: string) => s.split(/\r?\n/);

export function readingTime(s: string, wpm = 220) {
  const w = words(s).length;
  return { words: w, minutes: Math.max(1, Math.round(w / wpm)), seconds: Math.round((w / wpm) * 60) };
}

export type CaseMode =
  | "upper"
  | "lower"
  | "title"
  | "sentence"
  | "camel"
  | "pascal"
  | "snake"
  | "kebab"
  | "constant"
  | "dot"
  | "alternating"
  | "inverse";

const splitWords = (s: string) =>
  s
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_\-./]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

export function convertCase(s: string, mode: CaseMode): string {
  const w = splitWords(s);
  switch (mode) {
    case "upper":
      return s.toUpperCase();
    case "lower":
      return s.toLowerCase();
    case "title":
      return s.replace(/\p{L}[\p{L}'’]*/gu, (x) => x[0].toUpperCase() + x.slice(1).toLowerCase());
    case "sentence":
      return s
        .toLowerCase()
        .replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (x) => x.toUpperCase());
    case "camel":
      return w.map((x, i) => (i ? cap(x) : x.toLowerCase())).join("");
    case "pascal":
      return w.map(cap).join("");
    case "snake":
      return w.map((x) => x.toLowerCase()).join("_");
    case "kebab":
      return w.map((x) => x.toLowerCase()).join("-");
    case "constant":
      return w.map((x) => x.toUpperCase()).join("_");
    case "dot":
      return w.map((x) => x.toLowerCase()).join(".");
    case "alternating":
      return [...s].map((c, i) => (i % 2 ? c.toLowerCase() : c.toUpperCase())).join("");
    case "inverse":
      return [...s].map((c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join("");
  }
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

export function slugify(s: string, sep = "-") {
  return s
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, sep)
    .replace(new RegExp(`^${sep}+|${sep}+$`, "g"), "");
}

export const dedupeLines = (s: string, keepLast = false, ignoreCase = false) => {
  const seen = new Set<string>();
  const arr = lines(s);
  if (keepLast) {
    const out: string[] = [];
    for (let i = arr.length - 1; i >= 0; i--) {
      const k = ignoreCase ? arr[i].toLowerCase() : arr[i];
      if (!seen.has(k)) { seen.add(k); out.unshift(arr[i]); }
    }
    return out.join("\n");
  }
  return arr
    .filter((l) => {
      const k = ignoreCase ? l.toLowerCase() : l;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .join("\n");
};

export function sortLines(s: string, mode: "az" | "za" | "length" | "natural" | "random" = "az") {
  const arr = lines(s);
  if (mode === "az") return arr.sort((a, b) => a.localeCompare(b)).join("\n");
  if (mode === "za") return arr.sort((a, b) => b.localeCompare(a)).join("\n");
  if (mode === "length") return arr.sort((a, b) => a.length - b.length || a.localeCompare(b)).join("\n");
  if (mode === "random") return shuffle(arr).join("\n");
  return arr.sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).join("\n");
}

export const reverseLines = (s: string) => lines(s).reverse().join("\n");
export const removeEmptyLines = (s: string, trim = false) =>
  lines(s)
    .map((l) => (trim ? l.trim() : l))
    .filter((l) => l.trim() !== "")
    .join("\n");
export const trimLines = (s: string) => lines(s).map((l) => l.trim()).join("\n");
export const collapseSpaces = (s: string) => s.replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n");

export const extractUrls = (s: string) =>
  (s.match(/\bhttps?:\/\/[^\s<>"')\]]+/gi) ?? []).join("\n");
export const extractEmails = (s: string) =>
  Array.from(new Set(s.match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) ?? [])).join("\n");
export const extractHashtags = (s: string) =>
  Array.from(new Set(s.match(/#[\p{L}\p{N}_]+/gu) ?? [])).join("\n");

export const lineNumbers = (s: string, start = 1, pad = 0, sep = ". ") => {
  const arr = lines(s);
  const w = pad || String(arr.length + start - 1).length;
  return arr.map((l, i) => `${String(i + start).padStart(w, "0")}${sep}${l}`).join("\n");
};

export const addPrefixSuffix = (s: string, prefix = "", suffix = "", skipEmpty = true) =>
  lines(s).map((l) => (skipEmpty && !l ? l : prefix + l + suffix)).join("\n");

export function wrapText(s: string, width = 80, mode: "wrap" | "unwrap" = "wrap") {
  if (mode === "unwrap") return s.replace(/\s*\n\s*/g, " ").trim();
  return paragraphs(s)
    .map((p) => {
      const w = p.split(/\s+/);
      const out: string[] = [];
      let line = "";
      for (const word of w) {
        if ((line + " " + word).trim().length > width && line) { out.push(line); line = word; }
        else line = (line + " " + word).trim();
      }
      if (line) out.push(line);
      return out.join("\n");
    })
    .join("\n\n");
}

export const stripHtml = (s: string) =>
  s.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/[ \t]{2,}/g, " ");
export const removePunctuation = (s: string) => s.replace(/[^\p{L}\p{N}\s]/gu, "");
export const removeNumbers = (s: string) => s.replace(/\p{N}+/gu, "");
export const removeLinesContaining = (s: string, q: string, ci = true) =>
  q === "" ? s : lines(s).filter((l) => !(ci ? l.toLowerCase().includes(q.toLowerCase()) : l.includes(q))).join("\n");
export const keepLinesContaining = (s: string, q: string, ci = true) =>
  q === "" ? s : lines(s).filter((l) => (ci ? l.toLowerCase().includes(q.toLowerCase()) : l.includes(q))).join("\n");

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const sortWords = (s: string) => words(s).sort((a, b) => a.localeCompare(b)).join(" ");
export const uniqueWords = (s: string, ci = true) => {
  const seen = new Set<string>();
  return words(s).filter((w) => {
    const k = ci ? w.toLowerCase() : w;
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  }).join(" ");
};

export function wordFrequency(s: string, top = 20) {
  const map = new Map<string, number>();
  for (const w of words(s.toLowerCase())) map.set(w, (map.get(w) ?? 0) + 1);
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, top)
    .map(([w, n], i) => `${String(i + 1).padStart(2, "0")}  ${w.padEnd(20)} ${n}`)
    .join("\n");
}

export function acronym(s: string, sep = "") {
  return words(s).map((w) => w[0]?.toUpperCase() ?? "").join(sep);
}

// Encoding ------------------------------------------------------------------
export const utf8b64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
};
export const b64decode = (s: string) => {
  const bin = atob(s.replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};
export const toHex = (s: string) =>
  [...new TextEncoder().encode(s)].map((b) => b.toString(16).padStart(2, "0")).join(" ");
export const fromHex = (s: string) =>
  new TextDecoder().decode(Uint8Array.from((s.replace(/[^0-9a-f]/gi, "").match(/.{1,2}/g) ?? []).map((h) => parseInt(h, 16))));
export const toBinary = (s: string) =>
  [...new TextEncoder().encode(s)].map((b) => b.toString(2).padStart(8, "0")).join(" ");
export const fromBinary = (s: string) =>
  new TextDecoder().decode(Uint8Array.from((s.replace(/[^01]/g, "").match(/.{8}/g) ?? []).map((b) => parseInt(b, 2))));
export const toUnicodeEscapes = (s: string) =>
  [...s].map((c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0")).join("");
export const fromUnicodeEscapes = (s: string) =>
  s.replace(/\\u([0-9a-fA-F]{4})/g, (_, h) => String.fromCharCode(parseInt(h, 16)));

export function rot13(s: string) {
  return s.replace(/[a-zA-Z]/g, (c) => {
    const b = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - b + 13) % 26) + b);
  });
}

export function caesar(s: string, shift = 3) {
  return s.replace(/[a-zA-Z]/g, (c) => {
    const b = c <= "Z" ? 65 : 97;
    return String.fromCharCode((((c.charCodeAt(0) - b + shift) % 26) + 26) % 26 + b);
  });
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
export const unescapeHtml = (s: string) =>
  s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&amp;/g, "&");

export const bytes = (n: number) => {
  const u = ["B", "KB", "MB", "GB", "TB"];
  let i = 0;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n >= 10 || i === 0 ? Math.round(n) : n.toFixed(1)} ${u[i]}`;
};

export function numberToWords(n: number): string {
  if (!Number.isFinite(n)) return "";
  if (n === 0) return "zero";
  const neg = n < 0;
  n = Math.abs(Math.floor(n));
  const ones = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
  const tens = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
  const chunk = (x: number): string => {
    if (x === 0) return "";
    if (x < 20) return ones[x];
    if (x < 100) return tens[Math.floor(x / 10)] + (x % 10 ? "-" + ones[x % 10] : "");
    return ones[Math.floor(x / 100)] + " hundred" + (x % 100 ? " and " + chunk(x % 100) : "");
  };
  const scales = ["", " thousand", " million", " billion", " trillion"];
  const parts: string[] = [];
  let i = 0;
  while (n > 0) {
    const c = n % 1000;
    if (c) parts.unshift(chunk(c) + scales[i]);
    n = Math.floor(n / 1000);
    i++;
  }
  return (neg ? "minus " : "") + parts.join(" ");
}

export function toRoman(num: number) {
  if (num <= 0 || num >= 4000) return "";
  const map: [number, string][] = [[1000,"M"],[900,"CM"],[500,"D"],[400,"CD"],[100,"C"],[90,"XC"],[50,"L"],[40,"XL"],[10,"X"],[9,"IX"],[5,"V"],[4,"IV"],[1,"I"]];
  let out = "";
  for (const [v, s] of map) while (num >= v) { out += s; num -= v; }
  return out;
}

export const truncate = (s: string, n: number, end = "…") => (s.length <= n ? s : s.slice(0, n).trimEnd() + end);

// MD5 (RFC 1321) — Web Crypto has no MD5, so a compact pure-JS version.
export function md5(input: string): string {
  return md5Bytes(new TextEncoder().encode(input));
}

export function md5Bytes(bytes: Uint8Array): string {
  const origLen = bytes.length;
  const bitLenLo = (origLen * 8) >>> 0;
  const bitLenHi = Math.floor(origLen / 536870912) >>> 0;
  const paddedLen = (((origLen + 8) >> 6) + 1) << 6;
  const buf = new Uint8Array(paddedLen);
  buf.set(bytes);
  buf[origLen] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(paddedLen - 8, bitLenLo, true);
  view.setUint32(paddedLen - 4, bitLenHi, true);

  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0;
  const S = [
    7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22, 7, 12, 17, 22,
    5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20, 5, 9, 14, 20,
    4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23, 4, 11, 16, 23,
    6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21, 6, 10, 15, 21,
  ];
  const rotl = (x: number, c: number) => ((x << c) | (x >>> (32 - c))) >>> 0;

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;
  const M = new Uint32Array(16);

  for (let block = 0; block < paddedLen; block += 64) {
    for (let i = 0; i < 16; i++) M[i] = view.getUint32(block + i * 4, true);
    let A = a0;
    let B = b0;
    let C = c0;
    let D = d0;
    for (let i = 0; i < 64; i++) {
      let F: number;
      let g: number;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      const sum = (A + F + K[i] + M[g]) >>> 0;
      const tmp = D;
      D = C;
      C = B;
      B = (B + rotl(sum, S[i])) >>> 0;
      A = tmp;
    }
    a0 = (a0 + A) >>> 0;
    b0 = (b0 + B) >>> 0;
    c0 = (c0 + C) >>> 0;
    d0 = (d0 + D) >>> 0;
  }
  const hexWord = (w: number) =>
    [0, 8, 16, 24].map((shift) => ((w >>> shift) & 0xff).toString(16).padStart(2, "0")).join("");
  return hexWord(a0) + hexWord(b0) + hexWord(c0) + hexWord(d0);
}

// Cron ------------------------------------------------------------------------
export interface CronSpec {
  seconds: number[] | null;
  minutes: number[];
  hours: number[];
  dom: number[];
  months: number[];
  dow: number[];
  domRestricted: boolean;
  dowRestricted: boolean;
}

const CRON_MONTHS: Record<string, number> = {
  jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6,
  jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12,
};
const CRON_DOW: Record<string, number> = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

function parseCronField(spec: string, min: number, max: number, names?: Record<string, number>): number[] {
  const value = (tok: string): number => {
    const t = tok.trim().toLowerCase();
    const named = names?.[t];
    if (named !== undefined) return named;
    const n = Number(t);
    if (!Number.isInteger(n)) throw new Error(`Invalid cron value "${tok}".`);
    return n;
  };
  const out = new Set<number>();
  for (const partRaw of spec.split(",")) {
    const part = partRaw.trim();
    if (!part) throw new Error(`Empty item in cron field "${spec}".`);
    const [base, stepStr] = part.split("/");
    const step = stepStr === undefined ? 1 : Number(stepStr);
    if (!Number.isInteger(step) || step < 1) throw new Error(`Invalid step in "${part}".`);
    let lo: number;
    let hi: number;
    if (base.trim() === "*") {
      lo = min;
      hi = max;
    } else if (base.includes("-")) {
      const [a, b] = base.split("-").map((x) => value(x));
      lo = a;
      hi = b;
      if (lo > hi) throw new Error(`Range start is after range end in "${part}".`);
    } else {
      lo = value(base);
      hi = stepStr === undefined ? lo : max;
    }
    if (lo < min || hi > max) throw new Error(`Value out of range (${min}–${max}) in "${part}".`);
    for (let v = lo; v <= hi; v += step) out.add(v);
  }
  return [...out].sort((a, b) => a - b);
}

export function parseCron(exprRaw: string): CronSpec {
  const expr = exprRaw.trim().replace(/\s+/g, " ");
  const fields = expr.split(" ");
  let seconds: number[] | null = null;
  let rest: string[];
  if (fields.length === 6) {
    seconds = parseCronField(fields[0], 0, 59);
    rest = fields.slice(1);
  } else if (fields.length === 5) {
    rest = fields;
  } else {
    throw new Error("A cron expression has 5 fields (or 6 with seconds): minute hour day-of-month month day-of-week.");
  }
  const [minuteS, hourS, domS, monthS, dowS] = rest;
  const dow = parseCronField(dowS, 0, 7, CRON_DOW).map((d) => (d === 7 ? 0 : d));
  const uniqueDow = [...new Set(dow)].sort((a, b) => a - b);
  return {
    seconds,
    minutes: parseCronField(minuteS, 0, 59),
    hours: parseCronField(hourS, 0, 23),
    dom: parseCronField(domS, 1, 31),
    months: parseCronField(monthS, 1, 12, CRON_MONTHS),
    dow: uniqueDow,
    domRestricted: domS !== "*",
    dowRestricted: dowS !== "*",
  };
}

// Time zones ------------------------------------------------------------------
export function getZoneOffsetMs(timeZone: string, date: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? "0");
  const hour = get("hour") % 24;
  const asUTC = Date.UTC(get("year"), get("month") - 1, get("day"), hour, get("minute"), get("second"));
  return asUTC - Math.floor(date.getTime() / 1000) * 1000;
}

/** Interpret "YYYY-MM-DDTHH:mm[:ss]" as wall-clock time in the given zone. */
export function zonedWallTimeToDate(wall: string, timeZone: string): Date {
  const m = wall.trim().match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (!m) throw new Error("Use a date and time like 2026-01-15T10:00.");
  const guess = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6] ?? 0));
  let instant = guess - getZoneOffsetMs(timeZone, new Date(guess));
  // One refinement pass handles offsets that change around DST boundaries.
  instant = guess - getZoneOffsetMs(timeZone, new Date(instant));
  return new Date(instant);
}

export function formatTimeInZone(date: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone,
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZoneName: "shortOffset",
  }).format(date);
}

export function nextCronRuns(expr: string, from: Date, count = 5): Date[] {
  const spec = parseCron(expr);
  const secs = spec.seconds && spec.seconds.length ? [...spec.seconds].sort((a, b) => a - b) : [0];
  const crons = {
    minutes: new Set(spec.minutes),
    hours: new Set(spec.hours),
    dom: new Set(spec.dom),
    months: new Set(spec.months),
    dow: new Set(spec.dow),
  };
  const matchesDay = (d: Date) => {
    const domOk = crons.dom.has(d.getDate());
    const dowOk = crons.dow.has(d.getDay());
    if (spec.domRestricted && spec.dowRestricted) return domOk || dowOk;
    if (spec.domRestricted) return domOk;
    if (spec.dowRestricted) return dowOk;
    return true;
  };
  const results: Date[] = [];
  const cursor = new Date(from.getTime());
  cursor.setSeconds(0, 0);
  const maxMinutes = 600000; // ~417 days of searching
  for (let i = 0; i < maxMinutes && results.length < count; i++) {
    const minuteOk =
      crons.minutes.has(cursor.getMinutes()) &&
      crons.hours.has(cursor.getHours()) &&
      crons.months.has(cursor.getMonth() + 1) &&
      matchesDay(cursor);
    if (minuteOk) {
      for (const s of secs) {
        const cand = new Date(cursor.getTime());
        cand.setSeconds(s, 0);
        if (cand.getTime() > from.getTime()) {
          results.push(cand);
          if (results.length >= count) break;
        }
      }
    }
    cursor.setTime(cursor.getTime() + 60000);
  }
  return results;
}
