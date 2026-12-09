import yaml from "js-yaml";
import Papa from "papaparse";
import { area, chk, colorOpt, num, sel, textTool, txt, genTool } from "./helpers";
import type { Tool } from "./types";
import {
  utf8b64, b64decode, toHex, fromHex, toBinary, fromBinary, toUnicodeEscapes,
  fromUnicodeEscapes, escapeHtml, unescapeHtml, bytes, lines, parseCron, nextCronRuns,
} from "./str";

const safe = (fn: () => string) => {
  try { return fn(); } catch (e) { return "Error: " + (e as Error).message; }
};

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const b32encode = (s: string): string => {
  const bytesArr = new TextEncoder().encode(s);
  let out = "";
  for (let i = 0; i < bytesArr.length; i += 5) {
    const chunk = bytesArr.slice(i, i + 5);
    let bits = 0;
    let value = 0;
    for (const b of chunk) {
      value = (value << 8) | b;
      bits += 8;
    }
    value <<= 40 - bits;
    const chars = Math.ceil((chunk.length * 8) / 5);
    for (let j = 0; j < 8; j++) {
      if (j < chars) out += B32[(value >>> (35 - j * 5)) & 31];
      else out += "=";
    }
  }
  return out;
};
const b32decode = (s: string): string => {
  const clean = s.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let value = 0;
  let bits = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = B32.indexOf(ch);
    if (idx < 0) throw new Error(`Invalid Base32 character "${ch}".`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >>> bits) & 0xff);
    }
  }
  return new TextDecoder().decode(new Uint8Array(out));
};
const b64urlEncode = (s: string) => utf8b64(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export const developerTools: Tool[] = [
  textTool("json-formatter", "JSON Formatter", "developer", {
    tagline: "Beautify or minify JSON with your indentation.",
    summary: "Format JSON with 2 or 4 spaces, tabs or minified output, and see exactly where a syntax error is.",
    keywords: ["json formatter", "json beautifier", "pretty print json"],
    worksWith: ["json", "code", "text"],
    options: [sel("indent", "Indentation", "2", [["2", "2 spaces"], ["4", "4 spaces"], ["tab", "Tab"], ["min", "Minified"]]), chk("sort", "Sort keys alphabetically", false)],
    placeholder: '{"hello":"world"}',
    run: (s, o) => safe(() => {
      const v = JSON.parse(s);
      const sorted = o.sort ? (function sort(x: any): any {
        if (Array.isArray(x)) return x.map(sort);
        if (x && typeof x === "object") return Object.fromEntries(Object.keys(x).sort().map((k) => [k, sort(x[k])]));
        return x;
      })(v) : v;
      return o.indent === "min" ? JSON.stringify(sorted) : JSON.stringify(sorted, null, o.indent === "tab" ? "\t" : Number(o.indent));
    }),
  }),

  textTool("json-minifier", "JSON Minifier", "developer", {
    tagline: "Strip whitespace from JSON without changing it.",
    summary: "Minify JSON by removing all unnecessary whitespace while keeping the data identical.",
    keywords: ["minify json", "compress json"],
    worksWith: ["json", "code", "text"],
    run: (s) => safe(() => JSON.stringify(JSON.parse(s))),
  }),

  textTool("json-validator", "JSON Validator", "developer", {
    tagline: "Check JSON and see the exact error position.",
    summary: "Validate JSON and get a clear error message with the line and column when something is wrong.",
    keywords: ["validate json", "json checker"],
    worksWith: ["json", "code", "text"],
    run: (s) => safe(() => {
      const v = JSON.parse(s);
      const t = Array.isArray(v) ? "array" : v === null ? "null" : typeof v;
      const count = Array.isArray(v) ? `${v.length} items` : v && typeof v === "object" ? `${Object.keys(v).length} keys` : "";
      return `Valid JSON\nTop-level type: ${t}${count ? "\n" + count : ""}\nSize: ${bytes(new TextEncoder().encode(s).length)}`;
    }),
  }),

  textTool("json-to-yaml", "JSON to YAML", "developer", {
    tagline: "Convert JSON into readable YAML.",
    summary: "Convert JSON to YAML with correct quoting, nesting and block style.",
    keywords: ["json to yaml", "convert json yaml"],
    worksWith: ["json", "code", "text"],
    run: (s) => safe(() => yaml.dump(JSON.parse(s), { indent: 2, lineWidth: 120 })),
  }),

  textTool("yaml-to-json", "YAML to JSON", "developer", {
    tagline: "Turn YAML into clean JSON.",
    summary: "Parse YAML and output formatted JSON, with syntax errors reported clearly.",
    keywords: ["yaml to json", "convert yaml"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => JSON.stringify(yaml.load(s), null, 2)),
  }),

  textTool("yaml-formatter", "YAML Formatter", "developer", {
    tagline: "Validate and re-indent YAML.",
    summary: "Validate YAML and rewrite it with consistent two-space indentation.",
    keywords: ["yaml formatter", "validate yaml"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => yaml.dump(yaml.load(s), { indent: 2, lineWidth: 120 })),
  }),

  textTool("json-to-csv", "JSON to CSV", "developer", {
    tagline: "Flatten an array of objects into a table.",
    summary: "Convert a JSON array of objects into CSV with automatic column detection.",
    keywords: ["json to csv", "convert json csv"],
    worksWith: ["json", "csv", "text"],
    options: [chk("header", "Include header row", true)],
    run: (s, o) => safe(() => {
      const v = JSON.parse(s);
      const rows = Array.isArray(v) ? v : [v];
      if (!rows.length) return "";
      const cols = Array.from(new Set(rows.flatMap((r) => Object.keys(r ?? {}))));
      return Papa.unparse({ fields: cols, data: rows.map((r) => cols.map((c) => {
        const x = r?.[c];
        return x && typeof x === "object" ? JSON.stringify(x) : x ?? "";
      })) }, { header: !!o.header });
    }),
  }),

  textTool("csv-to-json", "CSV to JSON", "developer", {
    tagline: "Turn a spreadsheet export into JSON.",
    summary: "Convert CSV into a JSON array of objects, with type detection for numbers and booleans.",
    keywords: ["csv to json", "convert csv"],
    worksWith: ["csv", "json", "text"],
    options: [chk("types", "Detect numbers and booleans", true), sel("indent", "Indentation", "2", [["2", "2 spaces"], ["min", "Minified"]])],
    run: (s, o) => safe(() => {
      const res = Papa.parse(s.trim(), { header: true, skipEmptyLines: true, dynamicTyping: !!o.types });
      return JSON.stringify(res.data, null, o.indent === "min" ? 0 : 2);
    }),
  }),

  textTool("sort-json-keys", "Sort JSON Keys", "developer", {
    tagline: "Alphabetise every object key, recursively.",
    summary: "Recursively sort JSON object keys alphabetically to make diffs cleaner.",
    keywords: ["sort json", "order keys"],
    worksWith: ["json", "code", "text"],
    run: (s) => safe(() => JSON.stringify((function sort(x: any): any {
      if (Array.isArray(x)) return x.map(sort);
      if (x && typeof x === "object") return Object.fromEntries(Object.keys(x).sort().map((k) => [k, sort(x[k])]));
      return x;
    })(JSON.parse(s)), null, 2)),
  }),

  textTool("json-to-typescript", "JSON to TypeScript", "developer", {
    tagline: "Generate interfaces from a JSON sample.",
    summary: "Generate TypeScript interfaces from a JSON object, with nested types and unions for arrays.",
    keywords: ["json to typescript", "generate interface"],
    worksWith: ["json", "code", "text"],
    options: [txt("name", "Root interface name", "Root"), chk("export", "Export interfaces", true)],
    run: (s, o) => safe(() => {
      const seen = new Map<string, string>();
      const pascal = (x: string) => x.replace(/[^a-zA-Z0-9]+(.)?/g, (_, c) => (c ? c.toUpperCase() : "")).replace(/^./, (c) => c.toUpperCase()) || "Item";
      const typeOf = (v: any, name: string): string => {
        if (v === null) return "null";
        if (Array.isArray(v)) {
          const inner = v.length ? typeOf(v[0], name + "Item") : "unknown";
          return `${inner}[]`;
        }
        if (typeof v === "object") {
          const iface = pascal(name);
          if (!seen.has(iface)) {
            seen.set(iface, "");
            const body = Object.entries(v).map(([k, val]) => `  ${/^[A-Za-z_$][\w$]*$/.test(k) ? k : JSON.stringify(k)}: ${typeOf(val, pascal(k))};`).join("\n");
            seen.set(iface, `interface ${iface} {\n${body}\n}`);
          }
          return iface;
        }
        return typeof v === "string" ? "string" : typeof v === "number" ? "number" : typeof v === "boolean" ? "boolean" : "unknown";
      };
      const v = JSON.parse(s);
      const root = pascal(o.name || "Root");
      const rootType = typeOf(v, root);
      const out = Array.from(seen.values()).filter(Boolean);
      if (v && typeof v === "object" && !Array.isArray(v) && rootType === root) {
        return out.map((x) => (o.export ? "export " : "") + x).join("\n\n");
      }
      return [...out.map((x) => (o.export ? "export " : "") + x), `type ${root} = ${rootType};`].join("\n\n");
    }),
  }),

  textTool("xml-formatter", "XML Formatter", "developer", {
    tagline: "Indent XML so it is readable.",
    summary: "Pretty-print XML with nested indentation while keeping content intact.",
    keywords: ["xml formatter", "pretty xml"],
    worksWith: ["code", "text"],
    options: [num("indent", "Indent width", 2, { min: 1, max: 8 })],
    run: (s, o) => safe(() => {
      const pad = " ".repeat(o.indent);
      let depth = 0;
      return s.replace(/>\s*</g, "><").replace(/</g, "\n<").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
        if (/^<\//.test(l)) depth = Math.max(0, depth - 1);
        const out = pad.repeat(depth) + l;
        if (/^<[^!?/][^>]*[^/]>$/.test(l) && !/^<[^>]+\/>$/.test(l)) depth++;
        return out;
      }).join("\n");
    }),
  }),

  textTool("xml-minifier", "XML Minifier", "developer", {
    tagline: "Collapse XML onto one line.",
    summary: "Remove whitespace between XML tags to produce the smallest valid document.",
    keywords: ["minify xml", "compress xml"],
    worksWith: ["code", "text"],
    run: (s) => s.replace(/>\s+</g, "><").replace(/\s{2,}/g, " ").trim(),
  }),

  textTool("html-formatter", "HTML Formatter", "developer", {
    tagline: "Pretty-print HTML with clean indentation.",
    summary: "Indent HTML tags, keeping text and inline elements readable.",
    keywords: ["html formatter", "pretty html"],
    worksWith: ["code", "text"],
    options: [num("indent", "Indent width", 2, { min: 1, max: 8 })],
    run: (s, o) => safe(() => {
      const pad = " ".repeat(o.indent);
      const voidTags = /^(area|base|br|col|embed|hr|img|input|link|meta|param|source|track|wbr)$/i;
      const tokens = s.replace(/>\s+</g, "><").replace(/</g, "\n<").split("\n").map((l) => l.trim()).filter(Boolean);
      let depth = 0;
      return tokens.map((t) => {
        const closing = /^<\//.test(t);
        if (closing) depth = Math.max(0, depth - 1);
        const out = pad.repeat(depth) + t;
        const m = t.match(/^<([a-zA-Z][\w:-]*)/);
        if (m && !closing && !voidTags.test(m[1]) && !/\/>$/.test(t) && !/<\/[a-zA-Z]/.test(t)) depth++;
        return out;
      }).join("\n");
    }),
  }),

  textTool("html-minifier", "HTML Minifier", "developer", {
    tagline: "Strip comments and extra space from HTML.",
    summary: "Minify HTML by removing comments and collapsing whitespace between tags.",
    keywords: ["minify html", "compress html"],
    worksWith: ["code", "text"],
    run: (s) => s.replace(/<!--[\s\S]*?-->/g, "").replace(/\s{2,}/g, " ").replace(/>\s+</g, "><").trim(),
  }),

  textTool("css-formatter", "CSS Formatter", "developer", {
    tagline: "One rule per block, properly indented.",
    summary: "Format CSS so every selector and declaration sits on its own line.",
    keywords: ["css formatter", "pretty css"],
    worksWith: ["code", "text"],
    options: [num("indent", "Indent width", 2, { min: 1, max: 8 })],
    run: (s, o) => safe(() => {
      const pad = " ".repeat(o.indent);
      const clean = s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ");
      const out: string[] = [];
      let buf = "";
      for (const ch of clean) {
        if (ch === "{") { out.push(buf.trim() + " {"); buf = ""; }
        else if (ch === ";") { if (buf.trim()) out.push(pad + buf.trim() + ";"); buf = ""; }
        else if (ch === "}") { if (buf.trim()) out.push(pad + buf.trim() + ";"); out.push("}"); buf = ""; }
        else buf += ch;
      }
      return out.map((l) => (l === "}" ? l : l.startsWith(pad) ? l : l)).join("\n");
    }),
  }),

  textTool("css-minifier", "CSS Minifier", "developer", {
    tagline: "Shrink CSS by removing comments and space.",
    summary: "Minify CSS by removing comments, unnecessary whitespace and the last semicolon in a block.",
    keywords: ["minify css", "compress css"],
    worksWith: ["code", "text"],
    run: (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").replace(/\s*([{}:;,>])\s*/g, "$1").replace(/;}/g, "}").trim(),
  }),

  textTool("sql-formatter", "SQL Formatter", "developer", {
    tagline: "Uppercase keywords and break clauses onto new lines.",
    summary: "Format SQL by uppercasing keywords and placing each major clause on its own line.",
    keywords: ["sql formatter", "format queries"],
    worksWith: ["code", "text"],
    options: [chk("upper", "Uppercase keywords", true)],
    run: (s, o) => {
      const kw = ["SELECT", "FROM", "WHERE", "GROUP BY", "ORDER BY", "HAVING", "LIMIT", "OFFSET", "INSERT INTO", "VALUES", "UPDATE", "SET", "DELETE FROM", "LEFT JOIN", "RIGHT JOIN", "INNER JOIN", "OUTER JOIN", "FULL JOIN", "JOIN", "ON", "UNION ALL", "UNION", "WITH", "AND", "OR"];
      let out = s.replace(/\s+/g, " ").trim();
      for (const k of kw.sort((a, b) => b.length - a.length)) {
        out = out.replace(new RegExp(`\\b${k.replace(/ /g, "\\s+")}\\b`, "gi"), o.upper ? "\n" + k : "\n" + k.toLowerCase());
      }
      return out.replace(/\n+/g, "\n").trim();
    },
  }),

  textTool("sql-minifier", "SQL Minifier", "developer", {
    tagline: "Collapse a query onto one line.",
    summary: "Remove comments and extra whitespace from SQL, leaving a single-line query.",
    keywords: ["minify sql", "one line sql"],
    worksWith: ["code", "text"],
    run: (s) => s.replace(/--[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\s+/g, " ").trim(),
  }),

  textTool("js-minifier", "JavaScript Minifier", "developer", {
    tagline: "Light minify: comments and blank space out.",
    summary: "A safe, light JavaScript minifier that removes comments and redundant whitespace without renaming anything.",
    keywords: ["minify js", "javascript minifier"],
    worksWith: ["code", "text"],
    run: (s) => s
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:])\/\/[^\n]*/g, "$1")
      .replace(/\n\s*/g, "\n")
      .replace(/[ \t]{2,}/g, " ")
      .replace(/\n{2,}/g, "\n")
      .trim(),
  }),

  textTool("indent-converter", "Indentation Converter", "developer", {
    tagline: "Switch between tabs and 2/4-space indentation.",
    summary: "Convert indentation between tabs and 2, 4 or 8 spaces without touching the content.",
    keywords: ["convert indentation", "tabs to spaces"],
    worksWith: ["code", "text"],
    options: [sel("to", "Convert to", "2", [["2", "2 spaces"], ["4", "4 spaces"], ["8", "8 spaces"], ["tab", "Tab"]])],
    run: (s, o) => s.split("\n").map((l) => {
      const m = l.match(/^[ \t]+/);
      if (!m) return l;
      const raw = m[0];
      const level = raw.includes("\t") ? raw.split("\t").length - 1 : Math.floor(raw.length / 2);
      return (o.to === "tab" ? "\t".repeat(level) : " ".repeat(level * Number(o.to))) + l.slice(raw.length);
    }).join("\n"),
  }),

  textTool("base64-encode", "Base64 Encoder", "developer", {
    tagline: "Encode text as Base64, UTF-8 safe.",
    summary: "Encode text to Base64 with correct UTF-8 handling, including emoji and non-Latin scripts.",
    keywords: ["base64 encode", "encode base64"],
    worksWith: ["text", "code"],
    run: (s) => utf8b64(s),
  }),

  textTool("base64-decode", "Base64 Decoder", "developer", {
    tagline: "Decode Base64 back into text.",
    summary: "Decode Base64 or Base64URL back into readable UTF-8 text.",
    keywords: ["base64 decode", "decode base64"],
    worksWith: ["text", "code"],
    run: (s) => safe(() => b64decode(s)),
  }),

  textTool("url-encode", "URL Encoder", "developer", {
    tagline: "Percent-encode text for links and query strings.",
    summary: "Percent-encode text for safe use in URLs, with a component or full-URL mode.",
    keywords: ["url encode", "percent encode"],
    worksWith: ["text", "code"],
    options: [sel("mode", "Mode", "component", [["component", "Query component"], ["full", "Full URI"]])],
    run: (s, o) => (o.mode === "full" ? encodeURI(s) : encodeURIComponent(s)),
  }),

  textTool("url-decode", "URL Decoder", "developer", {
    tagline: "Turn %20 and friends back into text.",
    summary: "Decode percent-encoded URLs and query strings back into readable text.",
    keywords: ["url decode", "percent decode"],
    worksWith: ["text", "code"],
    run: (s) => safe(() => decodeURIComponent(s.replace(/\+/g, " "))),
  }),

  textTool("html-encode", "HTML Encoder", "developer", {
    tagline: "Escape text so it is safe inside HTML.",
    summary: "Escape ampersands, brackets and quotes so text can be embedded in HTML safely.",
    keywords: ["html encode", "escape html"],
    worksWith: ["text", "code"],
    run: (s) => escapeHtml(s),
  }),

  textTool("html-decode", "HTML Decoder", "developer", {
    tagline: "Turn &amp; and &#x27; back into characters.",
    summary: "Decode HTML entities, numeric and hex, back into plain text.",
    keywords: ["html decode", "unescape html"],
    worksWith: ["text", "code"],
    run: (s) => unescapeHtml(s),
  }),

  textTool("hex-encode", "Hex Encoder", "developer", {
    tagline: "Show the UTF-8 bytes of text as hex.",
    summary: "Encode text into hexadecimal UTF-8 bytes.",
    keywords: ["hex encode", "text to hex"],
    worksWith: ["text", "code"],
    run: (s) => toHex(s),
  }),

  textTool("hex-decode", "Hex Decoder", "developer", {
    tagline: "Read hex bytes as text.",
    summary: "Decode hexadecimal bytes back into readable UTF-8 text.",
    keywords: ["hex decode", "hex to text"],
    worksWith: ["text", "code"],
    run: (s) => safe(() => fromHex(s)),
  }),

  textTool("binary-encode", "Binary Encoder", "developer", {
    tagline: "Turn text into 8-bit binary.",
    summary: "Convert text into its 8-bit binary representation, byte by byte.",
    keywords: ["text to binary", "binary encode"],
    worksWith: ["text", "code"],
    run: (s) => toBinary(s),
  }),

  textTool("binary-decode", "Binary Decoder", "developer", {
    tagline: "Read binary back as text.",
    summary: "Decode 8-bit binary back into readable text.",
    keywords: ["binary to text", "binary decode"],
    worksWith: ["text", "code"],
    run: (s) => safe(() => fromBinary(s)),
  }),

  textTool("unicode-escape", "Unicode Escaper", "developer", {
    tagline: "Escape text as \\uXXXX sequences.",
    summary: "Escape each character as a JavaScript-style Unicode sequence.",
    keywords: ["unicode escape", "\\u"],
    worksWith: ["text", "code"],
    run: (s) => toUnicodeEscapes(s),
  }),

  textTool("unicode-unescape", "Unicode Unescaper", "developer", {
    tagline: "Turn \\uXXXX sequences back into characters.",
    summary: "Decode JavaScript-style Unicode escape sequences back into readable text.",
    keywords: ["unicode unescape", "decode \\u"],
    worksWith: ["text", "code"],
    run: (s) => fromUnicodeEscapes(s),
  }),

  textTool("json-escape", "JSON String Escape", "developer", {
    tagline: "Escape a string for embedding in JSON or code.",
    summary: "Escape quotes, newlines and control characters so a raw string can be embedded as a JSON value.",
    keywords: ["json escape", "escape string"],
    worksWith: ["text", "code"],
    run: (s) => JSON.stringify(s),
  }),

  textTool("json-unescape", "JSON String Unescape", "developer", {
    tagline: "Read an escaped JSON string back as text.",
    summary: "Unescape a JSON string literal back into plain text.",
    keywords: ["json unescape", "unescape string"],
    worksWith: ["text", "code"],
    run: (s) => safe(() => { const t = s.trim(); return JSON.parse(t.startsWith('"') ? t : `"${t}"`); }),
  }),

  textTool("byte-counter", "Byte Counter", "developer", {
    tagline: "Bytes, characters and size for any text.",
    summary: "Count UTF-8 bytes, characters and lines, useful for API limits and database columns.",
    keywords: ["byte counter", "utf8 size"],
    worksWith: ["text", "code"],
    run: (s) => {
      const b = new TextEncoder().encode(s).length;
      return `Bytes        ${b} (${bytes(b)})\nCharacters   ${[...s].length}\nCode points  ${Array.from(s).length}\nLines        ${s.split("\n").length}`;
    },
  }),

  genTool("http-status", "HTTP Status Codes", "developer", {
    tagline: "Look up any HTTP status code.",
    summary: "Search HTTP status codes and see what each one means and when to return it.",
    keywords: ["http status", "status codes"],
    worksWith: ["code", "none"],
    options: [txt("code", "Code or keyword", "")],
    generate: (o) => {
      const map: [number, string, string][] = [
        [100, "Continue", "The server received the headers and the client should continue."],
        [101, "Switching Protocols", "The server is switching protocols as requested."],
        [200, "OK", "The request succeeded."],
        [201, "Created", "A new resource was created."],
        [202, "Accepted", "The request was accepted for processing."],
        [204, "No Content", "Success, but there is nothing to return."],
        [301, "Moved Permanently", "The resource has a new permanent URL."],
        [302, "Found", "Temporary redirect."],
        [304, "Not Modified", "The cached copy is still valid."],
        [307, "Temporary Redirect", "Temporary redirect that keeps the HTTP method."],
        [308, "Permanent Redirect", "Permanent redirect that keeps the HTTP method."],
        [400, "Bad Request", "The request is malformed."],
        [401, "Unauthorized", "Authentication is required or failed."],
        [403, "Forbidden", "Authenticated, but not allowed to access it."],
        [404, "Not Found", "No resource exists at this URL."],
        [405, "Method Not Allowed", "The HTTP method is not supported here."],
        [409, "Conflict", "The request conflicts with the current state."],
        [410, "Gone", "The resource is permanently gone."],
        [422, "Unprocessable Content", "The request is well-formed but semantically invalid."],
        [429, "Too Many Requests", "The client is being rate limited."],
        [500, "Internal Server Error", "The server hit an unexpected condition."],
        [501, "Not Implemented", "The server does not support this functionality."],
        [502, "Bad Gateway", "An upstream server returned an invalid response."],
        [503, "Service Unavailable", "The server is overloaded or down for maintenance."],
        [504, "Gateway Timeout", "An upstream server did not respond in time."],
      ];
      const q = String(o.code ?? "").trim().toLowerCase();
      const hits = map.filter(([c, n, d]) => !q || String(c).includes(q) || n.toLowerCase().includes(q) || d.toLowerCase().includes(q));
      return hits.length ? hits.map(([c, n, d]) => `${c} ${n}\n   ${d}`).join("\n\n") : "No matching status code.";
    },
  }),

  textTool("regex-tester", "Regex Tester", "developer", {
    tagline: "Test a pattern against text and see every match.",
    summary: "Test regular expressions live: see each match with its index and capture groups, and preview a replacement.",
    keywords: ["regex tester", "regular expression", "regex pattern"],
    worksWith: ["text", "code"],
    options: [
      txt("pattern", "Pattern", ""),
      sel("flags", "Flags", "g", [["g", "g — global"], ["gi", "gi — global, ignore case"], ["gim", "gim — global, case, multiline"], ["i", "i — ignore case"], ["gm", "gm — global, multiline"], ["s", "s — dotAll"]]),
      txt("replacement", "Replace matches with (optional)", ""),
    ],
    placeholder: "The text to test your pattern against…",
    run: (s, o) => safe(() => {
      const pattern = String(o.pattern ?? "");
      if (!pattern) return "Enter a pattern first.";
      const flags = String(o.flags || "g");
      const effFlags = flags.includes("g") ? flags : flags + "g";
      const re = new RegExp(pattern, effFlags);
      const matches = [...s.matchAll(re)];
      const linesOut: string[] = [`${matches.length} match${matches.length === 1 ? "" : "es"} · flags: ${effFlags}`];
      matches.slice(0, 200).forEach((m, i) => {
        linesOut.push(`\n#${i + 1}  index ${m.index}  ${JSON.stringify(m[0])}`);
        const groups = m.slice(1).filter((g) => g !== undefined);
        if (groups.length) linesOut.push(`    groups: ${groups.map((g, gi) => `${gi + 1}=${JSON.stringify(g)}`).join("  ")}`);
        if (m.groups && Object.keys(m.groups).length) linesOut.push(`    named: ${Object.entries(m.groups).filter(([, v]) => v !== undefined).map(([k, v]) => `${k}=${JSON.stringify(v)}`).join("  ")}`);
      });
      if (matches.length > 200) linesOut.push(`\n… and ${matches.length - 200} more (showing first 200).`);
      const rep = String(o.replacement ?? "");
      if (rep) linesOut.push(`\nReplaced:\n${s.replace(new RegExp(pattern, effFlags), rep)}`);
      return linesOut.join("\n");
    }),
  }),

  textTool("regex-escape", "Regex Escape", "developer", {
    tagline: "Escape a string so regex treats it literally.",
    summary: "Escape special regex characters in a string so a pattern matches it exactly, character for character.",
    keywords: ["escape regex", "regex escape", "literal string"],
    worksWith: ["text", "code"],
    run: (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
  }),

  textTool("cron-parser", "Cron Parser", "developer", {
    tagline: "Decode a cron expression and preview its next runs.",
    summary: "Explain a cron expression field by field and list the next five times it will run.",
    keywords: ["cron parser", "cron expression", "crontab"],
    worksWith: ["code", "text"],
    placeholder: "*/15 9-17 * * 1-5",
    run: (s) => safe(() => {
      const expr = s.trim().split("\n")[0];
      const spec = parseCron(expr);
      const monthNames = ["", "Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
      const dowNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
      const describe = (label: string, vals: number[], range: number, names?: string[], everyWord = ""): string => {
        const disp = vals.map((v) => names?.[v] ?? String(v)).join(", ");
        if (vals.length === range) return `${label.padEnd(12)} every ${everyWord || label.toLowerCase()}`;
        const step = vals.length > 1 ? vals[1] - vals[0] : 0;
        const isStep = step > 1 && vals.every((v, i) => i === 0 || v - vals[i - 1] === step);
        if (isStep) return `${label.padEnd(12)} every ${step} (${disp})`;
        return `${label.padEnd(12)} ${disp}`;
      };
      const out: string[] = [];
      if (spec.seconds) out.push(describe("Second", spec.seconds, 60, undefined, "second"));
      out.push(describe("Minute", spec.minutes, 60, undefined, "minute"));
      out.push(describe("Hour", spec.hours, 24, undefined, "hour"));
      out.push(describe("Day", spec.dom, 31, undefined, "day of month"));
      out.push(describe("Month", spec.months, 12, monthNames, "month"));
      out.push(describe("Weekday", spec.dow, 7, dowNames, "weekday"));
      if (spec.domRestricted && spec.dowRestricted) out.push("\nNote: day-of-month and day-of-week are both set, so a run happens when either matches (standard cron behaviour).");
      const runs = nextCronRuns(expr, new Date(), 5);
      out.push("\nNext runs:");
      if (!runs.length) out.push("  (none found in the next ~400 days)");
      runs.forEach((d, i) => out.push(`  ${i + 1}. ${d.toLocaleString()}`));
      return out.join("\n");
    }),
  }),

  textTool("timestamp-converter", "Timestamp Converter", "developer", {
    tagline: "Unix seconds to dates, and dates back to Unix time.",
    summary: "Convert Unix timestamps to readable dates (auto-detecting seconds vs milliseconds) and date strings back to timestamps.",
    keywords: ["unix timestamp", "epoch converter", "timestamp to date"],
    worksWith: ["code", "text"],
    options: [sel("mode", "Direction", "toDate", [["toDate", "Timestamp → Date"], ["toTimestamp", "Date → Timestamp"]])],
    placeholder: "1735689600",
    run: (s, o) => safe(() => {
      const rel = (msDiff: number) => {
        const abs = Math.abs(msDiff);
        const units: [number, string][] = [[1000, "millisecond"], [60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.345, "week"], [12, "month"], [Infinity, "year"]];
        let v = abs / 1000;
        let unit = "second";
        for (const [div, name] of units) {
          if (v < div) { unit = name; break; }
          v /= div;
          unit = name;
        }
        const text = `${Math.round(v)} ${unit}${Math.round(v) === 1 ? "" : "s"}`;
        return msDiff >= 0 ? `in ${text}` : `${text} ago`;
      };
      return lines(s)
        .filter((l) => l.trim())
        .map((l) => {
          const t = l.trim();
          if (o.mode === "toTimestamp") {
            const d = new Date(t);
            if (isNaN(d.getTime())) return `${t}  →  not a recognisable date`;
            return `${t}\n  seconds: ${Math.floor(d.getTime() / 1000)}   milliseconds: ${d.getTime()}   (${rel(d.getTime() - Date.now())})`;
          }
          const n = Number(t.replace(/,/g, ""));
          if (!Number.isFinite(n)) return `${t}  →  not a number`;
          const ms = Math.abs(n) >= 1e12 ? n : n * 1000;
          const d = new Date(ms);
          return `${t}\n  ISO:       ${d.toISOString()}\n  Local:     ${d.toLocaleString()}\n  UTC:       ${d.toUTCString()}\n  Relative:  ${rel(ms - Date.now())}`;
        })
        .join("\n\n");
    }),
  }),

  genTool("current-timestamp", "Current Timestamp", "developer", {
    tagline: "Right now, in Unix time and every useful format.",
    summary: "Get the current Unix timestamp in seconds and milliseconds, with ISO, UTC and local date strings.",
    keywords: ["current timestamp", "unix time now", "epoch now"],
    worksWith: ["code", "none"],
    generate: () => {
      const now = new Date();
      return [
        `Unix seconds      ${Math.floor(now.getTime() / 1000)}`,
        `Unix milliseconds ${now.getTime()}`,
        `ISO 8601          ${now.toISOString()}`,
        `UTC               ${now.toUTCString()}`,
        `Local time        ${now.toLocaleString()}`,
      ].join("\n");
    },
  }),

  textTool("ip-analyzer", "IP Address Analyzer", "developer", {
    tagline: "Validate IPv4/IPv6 and see the address class.",
    summary: "Analyse IPv4 and IPv6 addresses: validity, private/public class, and useful alternate forms.",
    keywords: ["ip address", "ipv4", "ipv6", "ip checker"],
    worksWith: ["text", "code"],
    run: (s) => safe(() => {
      const analyseV4 = (ip: string) => {
        const parts = ip.split(".");
        if (parts.length !== 4 || parts.some((p) => !/^\d+$/.test(p) || Number(p) > 255)) return null;
        const [a, b] = parts.map(Number);
        let cls = "Public";
        if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) cls = `Private (${ip.startsWith("10.") ? "10.0.0.0/8" : a === 172 ? "172.16.0.0/12" : "192.168.0.0/16"})`;
        else if (a === 127) cls = "Loopback (127.0.0.0/8)";
        else if (a === 169 && b === 254) cls = "Link-local (169.254.0.0/16)";
        else if (a >= 224 && a <= 239) cls = "Multicast (224.0.0.0/4)";
        else if (a === 0) cls = "Reserved (0.0.0.0/8)";
        const int = parts.map(Number).reduce((n, p) => n * 256 + p, 0);
        const binary = parts.map((p) => Number(p).toString(2).padStart(8, "0")).join(".");
        return `${ip}\n  IPv4 · ${cls}\n  Integer ${int} · Hex 0x${int.toString(16).toUpperCase()}\n  Binary  ${binary}`;
      };
      const analyseV6 = (ip: string) => {
        if (!/^[0-9a-fA-F:]+$/.test(ip) || (ip.match(/::/g) ?? []).length > 1) return null;
        const groups = ip.replace(/::$/, ":0").replace(/^::/, "0:").split("::")[0].split(":").filter(Boolean);
        if (ip.includes("::")) {
          if (groups.length > 7) return null;
        } else if (groups.length !== 8) return null;
        if (groups.some((g) => g.length > 4 || !/^[0-9a-fA-F]+$/.test(g))) return null;
        const first = parseInt((groups[0] ?? "0"), 16);
        let cls = "Global unicast (2000::/3)";
        if (ip === "::1") cls = "Loopback (::1)";
        else if ((first >= 0xfe80 && first <= 0xfebf)) cls = "Link-local (fe80::/10)";
        else if ((first & 0xfe00) === 0xfc00) cls = "Unique local (fc00::/7)";
        else if ((first & 0xff00) === 0xff00) cls = "Multicast (ff00::/8)";
        else if (first < 0x2000) cls = "Reserved";
        return `${ip}\n  IPv6 · ${cls}`;
      };
      return lines(s)
        .filter((l) => l.trim())
        .map((l) => {
          const t = l.trim();
          return analyseV4(t) ?? analyseV6(t) ?? `${t}\n  Not a valid IP address`;
        })
        .join("\n\n");
    }),
  }),

  genTool("user-agent-parser", "User Agent Parser", "developer", {
    tagline: "What browser, OS and device does a UA string mean?",
    summary: "Parse a user-agent string into browser, version, operating system, device type and bot detection. Leave the field empty to parse your own browser.",
    keywords: ["user agent", "ua parser", "browser detect"],
    worksWith: ["code", "none"],
    options: [txt("ua", "User agent (blank = this browser)", "")],
    generate: (o) => {
      const ua = String(o.ua ?? "").trim() || (typeof navigator !== "undefined" ? navigator.userAgent : "");
      if (!ua) return "No user agent available.";
      const ver = (re: RegExp) => ua.match(re)?.[1] ?? "";
      let browser = "Unknown";
      let bver = "";
      if (/Edg\//.test(ua)) { browser = "Microsoft Edge"; bver = ver(/Edg\/([\d.]+)/); }
      else if (/OPR\/|Opera/.test(ua)) { browser = "Opera"; bver = ver(/(?:OPR|Version)\/([\d.]+)/); }
      else if (/Vivaldi\//.test(ua)) { browser = "Vivaldi"; bver = ver(/Vivaldi\/([\d.]+)/); }
      else if (/Firefox\//.test(ua)) { browser = "Firefox"; bver = ver(/Firefox\/([\d.]+)/); }
      else if (/FxiOS\//.test(ua)) { browser = "Firefox (iOS)"; bver = ver(/FxiOS\/([\d.]+)/); }
      else if (/CriOS\//.test(ua)) { browser = "Chrome (iOS)"; bver = ver(/CriOS\/([\d.]+)/); }
      else if (/Chrome\//.test(ua)) { browser = "Chrome"; bver = ver(/Chrome\/([\d.]+)/); }
      else if (/Safari\//.test(ua)) { browser = "Safari"; bver = ver(/Version\/([\d.]+)/); }
      let os = "Unknown";
      const winMap: [string, string][] = [["10.0", "Windows 10/11"], ["6.3", "Windows 8.1"], ["6.2", "Windows 8"], ["6.1", "Windows 7"], ["6.0", "Windows Vista"], ["5.1", "Windows XP"]];
      if (/Windows NT/.test(ua)) { os = winMap.find(([k]) => ua.includes(`Windows NT ${k}`))?.[1] ?? "Windows"; }
      else if (/Android/.test(ua)) os = `Android ${ver(/Android ([\d.]+)/)}`.trim();
      else if (/iPhone|iPad|iPod/.test(ua)) os = `iOS ${ver(/(?:OS|Version\/) ([\d_]+)/).replace(/_/g, ".")}`.trim();
      else if (/Macintosh|Mac OS X/.test(ua)) os = `macOS ${ver(/Mac OS X ([\d_]+)/).replace(/_/g, ".")}`.trim();
      else if (/CrOS/.test(ua)) os = "ChromeOS";
      else if (/Linux/.test(ua)) os = "Linux";
      const isBot = /bot|crawl|spider|slurp|preview|headless|facebookexternalhit|twitterbot|whatsapp|telegram/i.test(ua);
      const device = /iPad|Tablet/.test(ua) ? "Tablet" : /iPhone|iPod|Mobile|Mobi|Android.*Mobile/.test(ua) ? "Mobile" : "Desktop";
      return [
        `Browser   ${browser}${bver ? " " + bver : ""}`,
        `Engine    ${/AppleWebKit/.test(ua) ? (browser === "Firefox" ? "Gecko/WebKit" : "WebKit") : "Unknown"}`,
        `OS        ${os}`,
        `Device    ${device}${isBot ? " · likely a bot or crawler" : ""}`,
        `Length    ${ua.length} characters`,
      ].join("\n");
    },
  }),

  textTool("markdown-to-html", "Markdown to HTML", "developer", {
    tagline: "Headings, lists, code, links and tables of content, converted.",
    summary: "Convert basic Markdown to clean HTML in the browser — headings, emphasis, code blocks, lists, quotes and links.",
    keywords: ["markdown to html", "md converter"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => {
      const codes: string[] = [];
      const inline = (t: string) => {
        let out = t.replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0001${codes.length - 1}\u0002`; });
        out = escapeHtml(out);
        out = out.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img alt="$1" src="$2" />');
        out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
        out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
        out = out.replace(/__([^_]+)__/g, "<strong>$1</strong>");
        out = out.replace(/(^|[^\w*])\*([^*\n]+)\*/g, "$1<em>$2</em>");
        out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
        out = out.replace(/\u0001(\d+)\u0002/g, (_, i) => `<code>${escapeHtml(codes[Number(i)])}</code>`);
        return out;
      };
      const outLines: string[] = [];
      const ls = s.split("\n");
      let para: string[] = [];
      let list: string[] = [];
      let listKind = "";
      let quote: string[] = [];
      let inCode = false;
      let codeBuf: string[] = [];
      const flushPara = () => { if (para.length) { outLines.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
      const flushList = () => {
        if (list.length) {
          const tag = listKind === "ol" ? "ol" : "ul";
          outLines.push(`<${tag}>`);
          list.forEach((li) => outLines.push(`  <li>${inline(li)}</li>`));
          outLines.push(`</${tag}>`);
          list = [];
          listKind = "";
        }
      };
      const flushQuote = () => { if (quote.length) { outLines.push(`<blockquote>${inline(quote.join(" "))}</blockquote>`); quote = []; } };
      const flushAll = () => { flushPara(); flushList(); flushQuote(); };
      for (const raw of ls) {
        if (/^```/.test(raw.trim())) {
          if (inCode) { outLines.push(`<pre><code>${escapeHtml(codeBuf.join("\n"))}</code></pre>`); codeBuf = []; inCode = false; }
          else { flushAll(); inCode = true; }
          continue;
        }
        if (inCode) { codeBuf.push(raw); continue; }
        const t = raw.trim();
        if (!t) { flushAll(); continue; }
        const h = t.match(/^(#{1,6})\s+(.*)$/);
        if (h) { flushAll(); outLines.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
        if (/^(---+|\*\*\*+|___+)$/.test(t)) { flushAll(); outLines.push("<hr />"); continue; }
        const ul = t.match(/^[-*+]\s+(.*)$/);
        const ol = t.match(/^\d+[.)]\s+(.*)$/);
        if (ul || ol) {
          flushPara(); flushQuote();
          const kind = ol ? "ol" : "ul";
          if (listKind && listKind !== kind) flushList();
          listKind = kind;
          list.push((ul ?? ol)![1]);
          continue;
        }
        const q = t.match(/^>\s?(.*)$/);
        if (q) { flushPara(); flushList(); quote.push(q[1]); continue; }
        flushList(); flushQuote();
        para.push(raw);
      }
      if (inCode) outLines.push(`<pre><code>${escapeHtml(codeBuf.join("\n"))}</code></pre>`);
      flushAll();
      return outLines.join("\n");
    }),
  }),

  textTool("html-to-markdown", "HTML to Markdown", "developer", {
    tagline: "Turn a chunk of HTML back into readable Markdown.",
    summary: "Convert basic HTML to Markdown — headings, links, images, emphasis, code and lists.",
    keywords: ["html to markdown", "html converter"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => {
      let t = s
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<br\s*\/?>/gi, "\n");
      for (let lvl = 6; lvl >= 1; lvl--) {
        const re = new RegExp(`<h${lvl}[^>]*>([\\s\\S]*?)</h${lvl}>`, "gi");
        t = t.replace(re, `\n\n${"#".repeat(lvl)} $1\n\n`);
      }
      t = t.replace(/<img[^>]*src="([^"]*)"[^>]*alt="([^"]*)"[^>]*\/?>/gi, "![$2]($1)");
      t = t.replace(/<img[^>]*src="([^"]*)"[^>]*\/?>/gi, "![]($1)");
      t = t.replace(/<a[^>]*href="([^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, (_, u, txt) => `[${String(txt).replace(/<[^>]+>/g, "")}](${u})`);
      t = t.replace(/<(strong|b)[^>]*>([\s\S]*?)<\/\1>/gi, "**$2**");
      t = t.replace(/<(em|i)[^>]*>([\s\S]*?)<\/\1>/gi, "*$2*");
      t = t.replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, "`$1`");
      t = t.replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "- $1\n");
      t = t.replace(/<\/p>\s*/gi, "\n\n").replace(/<p[^>]*>/gi, "");
      t = t.replace(/<[^>]+>/g, "");
      t = unescapeHtml(t);
      return t
        .split("\n")
        .map((l) => l.replace(/[ \t]+/g, " ").trim())
        .join("\n")
        .replace(/\n{3,}/g, "\n\n")
        .trim();
    }),
  }),

  genTool("markdown-table-generator", "Markdown Table Generator", "developer", {
    tagline: "Turn pipe-separated rows into a Markdown table.",
    summary: "Build a Markdown table from rows of |-separated values, with alignment for every column.",
    keywords: ["markdown table", "md table generator"],
    worksWith: ["code", "text"],
    options: [
      area("rows", "Rows (first row = header, separated by |)", "Item|Price\nPen|2.50\nNotebook|4.00"),
      sel("align", "Column alignment", "left", [["left", "Left"], ["center", "Center"], ["right", "Right"]]),
      chk("firstHeader", "First row is the header", true),
    ],
    generate: (o) => {
      const rows = lines(String(o.rows ?? ""))
        .filter((l) => l.trim())
        .map((l) => l.split("|").map((c) => c.trim()));
      if (!rows.length) return "";
      const cols = Math.max(...rows.map((r) => r.length));
      const pad = (r: string[]) => Array.from({ length: cols }, (_, i) => r[i] ?? "");
      const sepCell = o.align === "center" ? ":---:" : o.align === "right" ? "---:" : "---";
      const fmt = (r: string[]) => `| ${pad(r).join(" | ")} |`;
      if (o.firstHeader) {
        return [fmt(rows[0]), `| ${Array.from({ length: cols }, () => sepCell).join(" | ")} |`, ...rows.slice(1).map(fmt)].join("\n");
      }
      return [fmt(Array.from({ length: cols }, (_, i) => `Column ${i + 1}`)), `| ${Array.from({ length: cols }, () => sepCell).join(" | ")} |`, ...rows.map(fmt)].join("\n");
    },
  }),

  textTool("query-string-converter", "Query String Converter", "developer", {
    tagline: "Parse ?a=1&b=2 into JSON, and build one back.",
    summary: "Convert a URL query string to a JSON object and back, with repeated keys becoming arrays.",
    keywords: ["query string", "url params", "parse query"],
    worksWith: ["code", "text"],
    options: [sel("mode", "Direction", "parse", [["parse", "Query → JSON"], ["build", "JSON → Query"]])],
    placeholder: "a=1&b=hello+world&a=2",
    run: (s, o) => safe(() => {
      if (o.mode === "build") {
        const obj = JSON.parse(s);
        const params = new URLSearchParams();
        for (const [k, v] of Object.entries(obj)) {
          if (Array.isArray(v)) v.forEach((x) => params.append(k, String(x)));
          else if (v !== null && v !== undefined) params.append(k, String(v));
        }
        return params.toString();
      }
      const qs = s.trim().replace(/^\?/, "").split("#")[0];
      const params = new URLSearchParams(qs);
      const obj: Record<string, string | string[]> = {};
      for (const [k, v] of params) {
        if (k in obj) {
          obj[k] = Array.isArray(obj[k]) ? [...obj[k], v] : [obj[k] as string, v];
        } else obj[k] = v;
      }
      return JSON.stringify(obj, null, 2);
    }),
  }),

  textTool("json-path-extractor", "JSON Path Extractor", "developer", {
    tagline: "Pull one value out of nested JSON with a path.",
    summary: "Evaluate a simple JSON path like users[0].name, profile.tags[*] or ['weird key'] and print the result.",
    keywords: ["json path", "jsonpath", "extract json value"],
    worksWith: ["json", "code"],
    options: [txt("path", "Path", "name")],
    placeholder: '{"users":[{"name":"Ada"}]}',
    run: (s, o) => safe(() => {
      const data = JSON.parse(s);
      type Tok = { k: string } | { i: number } | { star: true };
      const path = String(o.path ?? "$").trim();
      const tokens: Tok[] = [];
      let i = path.startsWith("$") ? 1 : 0;
      while (i < path.length) {
        if (path[i] === ".") {
          i++;
          const m = path.slice(i).match(/^[A-Za-z_$][\w$-]*/);
          if (!m) throw new Error(`Invalid path near "${path.slice(i)}".`);
          tokens.push({ k: m[0] });
          i += m[0].length;
        } else if (path[i] === "[") {
          const end = path.indexOf("]", i);
          if (end < 0) throw new Error("Unclosed bracket in path.");
          const inner = path.slice(i + 1, end).trim();
          if (inner === "*") tokens.push({ star: true });
          else if (/^\d+$/.test(inner)) tokens.push({ i: Number(inner) });
          else if (/^'[^']*'$/.test(inner) || /^"[^"]*"$/.test(inner)) tokens.push({ k: inner.slice(1, -1) });
          else throw new Error(`Unsupported bracket content "${inner}".`);
          i = end + 1;
        } else throw new Error(`Unexpected character "${path[i]}" in path.`);
      }
      const apply = (value: any, idx: number): any => {
        if (idx >= tokens.length) return value;
        const tok = tokens[idx];
        if ("star" in tok) {
          if (Array.isArray(value)) return value.map((v) => apply(v, idx + 1));
          if (value && typeof value === "object") return Object.values(value).map((v) => apply(v, idx + 1));
          return undefined;
        }
        if ("i" in tok) return Array.isArray(value) ? apply(value[tok.i], idx + 1) : undefined;
        return value && typeof value === "object" ? apply((value as any)[tok.k], idx + 1) : undefined;
      };
      const result = apply(data, 0);
      return result === undefined ? "No match at that path." : typeof result === "string" ? result : JSON.stringify(result, null, 2);
    }),
  }),

  textTool("xml-to-json", "XML to JSON", "developer", {
    tagline: "Convert an XML document into a JSON object.",
    summary: "Parse XML in the browser and convert it to JSON, with attributes as @keys and repeated tags as arrays.",
    keywords: ["xml to json", "convert xml"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => {
      if (typeof DOMParser === "undefined") return "XML parsing needs a browser window.";
      const doc = new DOMParser().parseFromString(s, "text/xml");
      if (doc.querySelector("parsererror")) throw new Error("That does not look like valid XML.");
      const convert = (el: Element): any => {
        const obj: Record<string, any> = {};
        for (const attr of Array.from(el.attributes)) obj["@" + attr.name] = attr.value;
        const kids = Array.from(el.children);
        const text = Array.from(el.childNodes)
          .filter((n) => n.nodeType === 3)
          .map((n) => (n.textContent ?? "").trim())
          .filter(Boolean)
          .join(" ");
        if (!kids.length) {
          if (Object.keys(obj).length) { if (text) obj["#text"] = text; return obj; }
          return text;
        }
        const groups = new Map<string, any[]>();
        for (const kid of kids) {
          const arr = groups.get(kid.tagName) ?? [];
          arr.push(convert(kid));
          groups.set(kid.tagName, arr);
        }
        for (const [tag, arr] of groups) obj[tag] = arr.length === 1 ? arr[0] : arr;
        if (text) obj["#text"] = text;
        return obj;
      };
      const root = doc.documentElement;
      return JSON.stringify({ [root.tagName]: convert(root) }, null, 2);
    }),
  }),

  textTool("json-to-xml", "JSON to XML", "developer", {
    tagline: "Turn a JSON object into an XML document.",
    summary: "Build XML from JSON: nested objects become elements, arrays repeat the tag, @keys become attributes.",
    keywords: ["json to xml", "convert json"],
    worksWith: ["json", "code"],
    options: [txt("root", "Root element", "root"), num("indent", "Indent spaces", 2, { min: 0, max: 8 })],
    run: (s, o) => safe(() => {
      const data = JSON.parse(s);
      const rootName = String(o.root ?? "").trim() || "root";
      const pad = " ".repeat(Number(o.indent ?? 2));
      const escText = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const escAttr = (v: string) => escText(v).replace(/"/g, "&quot;");
      const build = (name: string, val: any, depth: number): string => {
        const ind = pad.repeat(depth);
        if (val === null || val === undefined) return `${ind}<${name} />`;
        if (Array.isArray(val)) return val.map((v) => build(name, v, depth)).join("\n");
        if (typeof val === "object") {
          const attrs = Object.entries(val)
            .filter(([k]) => k.startsWith("@"))
            .map(([k, v]) => ` ${k.slice(1)}="${escAttr(String(v))}"`)
            .join("");
          const children = Object.entries(val).filter(([k]) => !k.startsWith("@") && k !== "#text");
          const text = val["#text"] !== undefined ? escText(String(val["#text"])) : "";
          if (!children.length) return text ? `${ind}<${name}${attrs}>${text}</${name}>` : `${ind}<${name}${attrs} />`;
          const inner: string[] = [];
          if (text) inner.push(pad.repeat(depth + 1) + text);
          for (const [k, v] of children) inner.push(build(k, v, depth + 1));
          return `${ind}<${name}${attrs}>\n${inner.join("\n")}\n${ind}</${name}>`;
        }
        return `${ind}<${name}>${escText(String(val))}</${name}>`;
      };
      return build(rootName, data, 0);
    }),
  }),

  textTool("xml-validator", "XML Validator", "developer", {
    tagline: "Check whether a document is well-formed XML.",
    summary: "Validate XML well-formedness in the browser and read the parser's error message when it fails.",
    keywords: ["xml validator", "validate xml"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => {
      if (typeof DOMParser === "undefined") return "Validation needs a browser window.";
      const doc = new DOMParser().parseFromString(s, "text/xml");
      const err = doc.querySelector("parsererror");
      if (err) return `Invalid XML\n${(err.textContent ?? "").trim()}`;
      const root = doc.documentElement;
      return `Valid XML\nRoot element: ${root.tagName}\nChild elements: ${root.childElementCount}`;
    }),
  }),

  textTool("ini-converter", "INI Converter", "developer", {
    tagline: "Turn INI files into JSON and back.",
    summary: "Parse INI configuration (sections and key=value pairs) into JSON, or build INI from a JSON object.",
    keywords: ["ini to json", "config converter"],
    worksWith: ["code", "text"],
    options: [sel("mode", "Direction", "parse", [["parse", "INI → JSON"], ["build", "JSON → INI"]])],
    placeholder: "[server]\nhost=localhost\nport=8080",
    run: (s, o) => safe(() => {
      if (o.mode === "build") {
        const data = JSON.parse(s);
        const out: string[] = [];
        const plain: [string, any][] = [];
        const sections: [string, any][] = [];
        for (const [k, v] of Object.entries(data)) {
          if (v && typeof v === "object" && !Array.isArray(v)) sections.push([k, v]);
          else plain.push([k, v]);
        }
        plain.forEach(([k, v]) => out.push(`${k}=${v ?? ""}`));
        for (const [name, obj] of sections) {
          if (out.length) out.push("");
          out.push(`[${name}]`);
          for (const [k, v] of Object.entries(obj)) out.push(`${k}=${v ?? ""}`);
        }
        return out.join("\n");
      }
      const result: Record<string, any> = {};
      let current: Record<string, string> = result;
      for (const rawLine of lines(s)) {
        const l = rawLine.trim();
        if (!l || l.startsWith(";") || l.startsWith("#")) continue;
        const sec = l.match(/^\[(.+)\]$/);
        if (sec) {
          const name = sec[1].trim();
          if (!(name in result)) result[name] = {};
          current = result[name];
          continue;
        }
        const eq = l.indexOf("=");
        if (eq < 0) throw new Error(`No "=" found in line "${l}".`);
        current[l.slice(0, eq).trim()] = l.slice(eq + 1).trim();
      }
      return JSON.stringify(result, null, 2);
    }),
  }),

  textTool("env-converter", ".env Converter", "developer", {
    tagline: "Parse a .env file into JSON and back.",
    summary: "Convert .env files to JSON objects and back, handling quoted values and comments.",
    keywords: ["dotenv", "env to json", ".env parser"],
    worksWith: ["code", "text"],
    options: [sel("mode", "Direction", "parse", [["parse", ".env → JSON"], ["build", "JSON → .env"]])],
    placeholder: "DATABASE_URL=postgres://localhost/app\nPORT=3000",
    run: (s, o) => safe(() => {
      if (o.mode === "build") {
        const data = JSON.parse(s);
        return Object.entries(data)
          .map(([k, v]) => {
            const val = String(v ?? "");
            return `${k}=${/[\s#']/.test(val) ? `"${val.replace(/"/g, '\\"')}"` : val}`;
          })
          .join("\n");
      }
      const result: Record<string, string> = {};
      for (const rawLine of lines(s)) {
        const l = rawLine.trim();
        if (!l || l.startsWith("#")) continue;
        const body = l.startsWith("export ") ? l.slice(7).trim() : l;
        const eq = body.indexOf("=");
        if (eq < 0) throw new Error(`No "=" found in line "${l}".`);
        const key = body.slice(0, eq).trim();
        let val = body.slice(eq + 1).trim();
        if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
          val = val.slice(1, -1);
        }
        result[key] = val;
      }
      return JSON.stringify(result, null, 2);
    }),
  }),

  textTool("semver-tool", "SemVer Tool", "developer", {
    tagline: "Parse versions and preview the next major, minor and patch.",
    summary: "Analyse semantic versions, one per line: parsed parts plus the next major, minor and patch bumps.",
    keywords: ["semver", "semantic versioning", "version bump"],
    worksWith: ["code", "text"],
    run: (s) => safe(() =>
      lines(s)
        .filter((l) => l.trim())
        .map((l) => {
          const t = l.trim();
          const m = t.match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/);
          if (!m) return `${t}  →  not a valid semantic version`;
          const [maj, min, pat] = [Number(m[1]), Number(m[2]), Number(m[3])];
          return `${t}\n  major ${maj} · minor ${min} · patch ${pat}${m[4] ? ` · prerelease ${m[4]}` : ""}\n  next major  ${maj + 1}.0.0\n  next minor  ${maj}.${min + 1}.0\n  next patch  ${maj}.${min}.${pat + 1}`;
        })
        .join("\n\n"),
    ),
  }),

  textTool("chmod-calculator", "chmod Calculator", "developer", {
    tagline: "755, rwxr-xr-x and u=rwx — translate between them all.",
    summary: "Convert between octal permissions (755), symbolic strings (rwxr-xr-x) and chmod clauses (u=rwx,g=rx).",
    keywords: ["chmod", "file permissions", "unix permissions"],
    worksWith: ["code", "text"],
    placeholder: "755",
    run: (s) => safe(() => {
      const clsNames = ["user", "group", "other"];
      const toRwx = (digit: number, special: "s" | "t" | null) => {
        const r = digit & 4 ? "r" : "-";
        const w = digit & 2 ? "w" : "-";
        let x = digit & 1 ? "x" : "-";
        if (special === "s") x = digit & 1 ? "s" : "S";
        if (special === "t") x = digit & 1 ? "t" : "T";
        return r + w + x;
      };
      return lines(s)
        .filter((l) => l.trim())
        .map((l) => {
          const t = l.trim();
          if (/^[0-7]{3,4}$/.test(t)) {
            const digits = t.padStart(4, "0").split("").map(Number);
            const special = digits[0];
            const [u, g, o] = digits.slice(1);
            const sym = `${toRwx(u, special & 4 ? "s" : null)}${toRwx(g, special & 2 ? "s" : null)}${toRwx(o, special & 1 ? "t" : null)}`;
            const who = clsNames.map((n, i) => `${n[0]}=${sym.slice(i * 3, i * 3 + 3)}`).join(",");
            const extras = [special & 4 ? "setuid" : "", special & 2 ? "setgid" : "", special & 1 ? "sticky" : ""].filter(Boolean).join(", ");
            return `${t}  →  ${sym}\n  ${who}${extras ? `\n  special bits: ${extras}` : ""}`;
          }
          if (/^[rwxXstST-]{9}$/.test(t)) {
            const val = (triple: string) => (triple[0] === "r" ? 4 : 0) + (triple[1] === "w" ? 2 : 0) + (/[xXtTsS]/.test(triple[2]) && !/[ST]/.test(triple[2]) ? 1 : 0);
            const u = val(t.slice(0, 3));
            const g = val(t.slice(3, 6));
            const o = val(t.slice(6, 9));
            const special = (/[sS]/.test(t[2]) ? 4 : 0) + (/[sS]/.test(t[5]) ? 2 : 0) + (/[tT]/.test(t[8]) ? 1 : 0);
            return `${t}  →  ${special}${u}${g}${o}`;
          }
          if (/^[ugoa]*[=+-][rwxXst,=+-]+$/i.test(t) && !/^\d+$/.test(t) && t.includes("=") || /^[ugoa]+[+-][rwxX]+$/.test(t)) {
            const perms = [0, 0, 0];
            for (const clause of t.split(",")) {
              const m = clause.match(/^([ugoa]*)([=+-])([rwxXst]*)$/i);
              if (!m) throw new Error(`Cannot parse symbolic mode "${t}".`);
              const targets = m[1] === "" || m[1].includes("a") ? [0, 1, 2] : m[1].split("").map((c) => (c === "u" ? 0 : c === "g" ? 1 : 2));
              let bits = 0;
              if (/r/i.test(m[3])) bits |= 4;
              if (/w/i.test(m[3])) bits |= 2;
              if (/x/i.test(m[3]) || /X/i.test(m[3])) bits |= 1;
              for (const idx of targets) {
                if (m[2] === "=") perms[idx] = bits;
                else if (m[2] === "+") perms[idx] |= bits;
                else perms[idx] &= ~bits;
              }
            }
            const sym = perms.map((p) => toRwx(p, null)).join("");
            return `${t}  →  0${perms.join("")}\n  ${sym}`;
          }
          return `${t}  →  enter an octal mode (755), an rwx string (rwxr-xr-x), or a clause like u=rwx,g=rx`;
        })
        .join("\n\n");
    }),
  }),

  textTool("hex-dump", "Hex Dump", "developer", {
    tagline: "Classic xxd-style dump with an ASCII gutter.",
    summary: "Show the UTF-8 bytes of your text as a hex dump with offsets and readable ASCII on the right.",
    keywords: ["hex dump", "hex viewer", "xxd"],
    worksWith: ["code", "text"],
    options: [sel("width", "Bytes per line", "16", [["8", "8"], ["16", "16"], ["32", "32"]]), num("offset", "Start offset", 0, { min: 0, max: 16777215 })],
    run: (s, o) => {
      const data = new TextEncoder().encode(s);
      const width = Number(o.width || 16);
      const base = Number(o.offset || 0);
      const out: string[] = [];
      for (let i = 0; i < data.length; i += width) {
        const chunk = data.slice(i, i + width);
        const hexPart = Array.from({ length: width }, (_, j) => (j < chunk.length ? chunk[j].toString(16).padStart(2, "0") : "  ")).join(" ");
        const ascii = Array.from(chunk).map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
        out.push(`${(base + i).toString(16).padStart(8, "0")}  ${hexPart}  |${ascii}|`);
      }
      return out.join("\n") || "(empty)";
    },
  }),

  textTool("unicode-inspector", "Unicode Inspector", "developer", {
    tagline: "Code points, decimal values and byte lengths per character.",
    summary: "Inspect every character: its Unicode code point, decimal value and UTF-8 byte length.",
    keywords: ["unicode inspector", "code points", "char codes"],
    worksWith: ["text", "code"],
    run: (s) => {
      const chars = [...s].slice(0, 2000);
      const enc = new TextEncoder();
      const rows = chars.map((ch) => {
        const cp = ch.codePointAt(0) ?? 0;
        const shown = ch === "\n" ? "\\n" : ch === "\t" ? "\\t" : ch === " " ? "space" : ch;
        return `${String(shown).padEnd(6)} U+${cp.toString(16).toUpperCase().padStart(4, "0")}  dec ${String(cp).padStart(7)}  ${enc.encode(ch).length} byte${enc.encode(ch).length === 1 ? "" : "s"}`;
      });
      return rows.join("\n") + ([...s].length > 2000 ? "\n… (first 2000 characters shown)" : "");
    },
  }),

  genTool("meta-tags-generator", "Meta Tags Generator", "developer", {
    tagline: "SEO, Open Graph and Twitter meta tags, ready to paste.",
    summary: "Generate complete HTML head meta tags — title, description, canonical, Open Graph and Twitter cards — from a few fields.",
    keywords: ["meta tags", "og tags", "seo generator"],
    worksWith: ["code", "none"],
    options: [
      txt("title", "Title", "My awesome page"),
      txt("description", "Description", "A short summary of the page."),
      txt("url", "Canonical URL", "https://example.com/page"),
      txt("image", "Social image URL", "https://example.com/og.jpg"),
      txt("site", "Site name", "Example Site"),
      txt("author", "Author", ""),
    ],
    generate: (o) => {
      const e = (v: any) => escapeHtml(String(v ?? ""));
      const L: string[] = [
        `<title>${e(o.title)}</title>`,
        `<meta name="description" content="${e(o.description)}" />`,
      ];
      if (String(o.author ?? "").trim()) L.push(`<meta name="author" content="${e(o.author)}" />`);
      L.push(`<link rel="canonical" href="${e(o.url)}" />`, "");
      L.push("<!-- Open Graph -->", `<meta property="og:type" content="website" />`);
      if (String(o.site ?? "").trim()) L.push(`<meta property="og:site_name" content="${e(o.site)}" />`);
      L.push(
        `<meta property="og:title" content="${e(o.title)}" />`,
        `<meta property="og:description" content="${e(o.description)}" />`,
        `<meta property="og:url" content="${e(o.url)}" />`,
      );
      if (String(o.image ?? "").trim()) L.push(`<meta property="og:image" content="${e(o.image)}" />`);
      L.push("", "<!-- Twitter -->", `<meta name="twitter:card" content="summary_large_image" />`, `<meta name="twitter:title" content="${e(o.title)}" />`, `<meta name="twitter:description" content="${e(o.description)}" />`);
      if (String(o.image ?? "").trim()) L.push(`<meta name="twitter:image" content="${e(o.image)}" />`);
      return L.join("\n");
    },
  }),

  genTool("robots-txt-generator", "robots.txt Generator", "developer", {
    tagline: "A correct robots.txt with your paths and sitemap.",
    summary: "Generate a robots.txt file from a user agent, allow/disallow paths and an optional sitemap URL.",
    keywords: ["robots txt", "robots generator", "crawler rules"],
    worksWith: ["code", "none"],
    options: [
      txt("agent", "User agent", "*"),
      area("disallow", "Disallowed paths (one per line)", "/admin/\n/private/"),
      txt("sitemap", "Sitemap URL (optional)", "https://example.com/sitemap.xml"),
      num("delay", "Crawl delay seconds (0 = omit)", 0, { min: 0, max: 3600 }),
    ],
    generate: (o) => {
      const L: string[] = [`User-agent: ${String(o.agent ?? "*").trim() || "*"}`];
      for (const p of lines(String(o.disallow ?? "")).map((x) => x.trim()).filter(Boolean)) L.push(`Disallow: ${p}`);
      if (Number(o.delay) > 0) L.push(`Crawl-delay: ${o.delay}`);
      const sm = String(o.sitemap ?? "").trim();
      if (sm) L.push("", `Sitemap: ${sm}`);
      return L.join("\n") + "\n";
    },
  }),

  textTool("base32-encode", "Base32 Encoder", "developer", {
    tagline: "Encode text as RFC 4648 Base32.",
    summary: "Encode UTF-8 text to Base32 (A–Z, 2–7) with padding, the format TOTP secrets use.",
    keywords: ["base32 encode", "base32"],
    worksWith: ["text", "code"],
    run: (s) => b32encode(s),
  }),

  textTool("base32-decode", "Base32 Decoder", "developer", {
    tagline: "Decode Base32 back to text (padding optional).",
    summary: "Decode RFC 4648 Base32 back into UTF-8 text. Padding is optional.",
    keywords: ["base32 decode", "base32"],
    worksWith: ["text", "code"],
    run: (s) => safe(() => b32decode(s)),
  }),

  textTool("base64-url-encode", "Base64URL Encoder", "developer", {
    tagline: "URL-safe Base64 without padding.",
    summary: "Encode text to Base64URL (- and _ instead of + and /, no padding) for tokens and URLs.",
    keywords: ["base64url encode", "url safe base64"],
    worksWith: ["text", "code"],
    run: (s) => b64urlEncode(s),
  }),

  textTool("base64-url-decode", "Base64URL Decoder", "developer", {
    tagline: "Decode Base64URL, with or without padding.",
    summary: "Decode Base64URL tokens back to UTF-8 text; missing padding is restored automatically.",
    keywords: ["base64url decode", "url safe base64"],
    worksWith: ["text", "code"],
    run: (s) => safe(() => b64decode(s)),
  }),

  textTool("jwt-builder", "Unsigned JWT Builder", "developer", {
    tagline: "Assemble a header.payload token for testing.",
    summary: "Build an unsigned JWT from a header and payload JSON (separated by ---). The signature segment is left empty — handy for debugging token shapes, not for production tokens.",
    keywords: ["jwt builder", "create jwt", "unsigned jwt"],
    worksWith: ["json", "code"],
    placeholder: '{"alg":"none","typ":"JWT"}\n---\n{"sub":"123"}',
    run: (s) => safe(() => {
      const [h, p] = s.split(/^---$/m).map((x) => x.trim());
      if (!p) throw new Error("Separate the header and payload JSON with a line containing only ---.");
      const header = JSON.parse(h);
      const payload = JSON.parse(p);
      return `${b64urlEncode(JSON.stringify(header))}.${b64urlEncode(JSON.stringify(payload))}.`;
    }),
  }),

  genTool("test-data-generator", "Test Data Generator", "developer", {
    tagline: "Fake people and companies for seeding and demos.",
    summary: "Generate realistic test rows — people with emails and cities, or companies — as CSV or JSON lines. For development only; the data is invented.",
    keywords: ["test data", "fake data", "sample data", "seed data"],
    worksWith: ["none"],
    options: [
      sel("type", "Kind of row", "person", [["person", "People"], ["company", "Companies"]]),
      sel("format", "Format", "csv", [["csv", "CSV"], ["json", "JSON lines"]]),
      num("count", "How many", 10, { min: 1, max: 500 }),
    ],
    generate: (o) => {
      const first = "James Mary John Patricia Robert Jennifer Michael Linda William Elizabeth David Barbara Richard Susan Joseph Jessica Thomas Sarah Charles Karen Daniel Lisa Matthew Nancy Donald Betty Mark Margaret Donald Paul Steven Andrew Kenneth Kevin Brian George".split(" ");
      const last = "Smith Johnson Williams Brown Jones Garcia Miller Davis Rodriguez Martinez Hernandez Lopez Gonzalez Wilson Anderson Thomas Taylor Moore Jackson Martin Lee Perez Thompson White Harris Sanchez Clark Ramirez Lewis Robinson Walker".split(" ");
      const cities = "Karachi Lahore Islamabad Faisalabad Multan Peshawar Quetta Hyderabad Sialkot Gujranwala London Manchester Birmingham Leeds Bristol New York Chicago Houston Miami Seattle Austin Denver".split(" ");
      const domains = ["example.com", "example.org", "mail.test", "demo.dev"];
      const compA = ["North", "Blue", "Prime", "Atlas", "Nova", "Summit", "Harbor", "Cedar", "Vertex", "Loop"];
      const compB = ["Studio", "Labs", "Works", "Systems", "Group", "Partners", "Supply", "Foods", "Tech", "Media"];
      const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
      const rows: Record<string, string | number>[] = [];
      for (let i = 0; i < Number(o.count); i++) {
        if (o.type === "company") {
          const name = `${pick(compA)} ${pick(compB)}`;
          rows.push({ company: name, domain: `${name.toLowerCase().replace(/[^a-z]+/g, "")}.com`, city: pick(cities) });
        } else {
          const fn = pick(first);
          const ln = pick(last);
          rows.push({ name: `${fn} ${ln}`, email: `${fn.toLowerCase()}.${ln.toLowerCase()}@${pick(domains)}`, city: pick(cities), age: 18 + Math.floor(Math.random() * 55) });
        }
      }
      if (o.format === "json") return rows.map((r) => JSON.stringify(r)).join("\n");
      const header = Object.keys(rows[0] ?? {});
      const cell = (v: string | number) => {
        const sv = String(v);
        return /[",\n]/.test(sv) ? `"${sv.replace(/"/g, '""')}"` : sv;
      };
      return [header.join(","), ...rows.map((r) => header.map((h) => cell(r[h])).join(","))].join("\n");
    },
  }),

  genTool("html-entities", "HTML Entities Lookup", "developer", {
    tagline: "The common named entities, searchable.", 
    summary: "Look up HTML named entities by name or character — symbols, punctuation, currency and Latin letters with their code points.",
    keywords: ["html entities", "entity codes", "html symbols"],
    worksWith: ["code", "none"],
    options: [txt("search", "Search by name or character", "")],
    generate: (o) => {
      const rows: [string, string][] = [
        ["amp", "&"], ["lt", "<"], ["gt", ">"], ["quot", "\""], ["apos", "'"], ["nbsp", "\u00A0"],
        ["copy", "©"], ["reg", "®"], ["trade", "™"], ["hellip", "…"], ["mdash", "—"], ["ndash", "–"],
        ["lsquo", "‘"], ["rsquo", "’"], ["ldquo", "“"], ["rdquo", "”"], ["laquo", "«"], ["raquo", "»"],
        ["times", "×"], ["divide", "÷"], ["deg", "°"], ["plusmn", "±"], ["sect", "§"], ["para", "¶"],
        ["middot", "·"], ["bull", "•"], ["dagger", "†"], ["Dagger", "‡"], ["permil", "‰"], ["prime", "′"], ["Prime", "″"],
        ["euro", "€"], ["pound", "£"], ["yen", "¥"], ["cent", "¢"], ["curren", "¤"],
        ["iexcl", "¡"], ["iquest", "¿"], ["szlig", "ß"], ["agrave", "à"], ["aacute", "á"], ["eacute", "é"], ["Eacute", "É"],
        ["ntilde", "ñ"], ["ouml", "ö"], ["uuml", "ü"], ["Auml", "Ä"], ["Ouml", "Ö"], ["Uuml", "Ü"],
        ["ccedil", "ç"], ["oslash", "ø"], ["aring", "å"], ["aelig", "æ"], ["oelig", "œ"], ["scaron", "š"], ["yuml", "ÿ"],
        ["spade", "♠"], ["clubs", "♣"], ["hearts", "♥"], ["diams", "♦"], ["check", "✓"], ["starf", "★"], ["infin", "∞"], ["ne", "≠"], ["le", "≤"], ["ge", "≥"], ["larr", "←"], ["rarr", "→"], ["uarr", "↑"], ["darr", "↓"], ["harr", "↔"],
      ];
      const q = String(o.search ?? "").toLowerCase();
      const hits = rows.filter(([n, c]) => !q || n.toLowerCase().includes(q) || c.includes(q));
      if (!hits.length) return "No entities match that search.";
      return hits.map(([n, c]) => `&${n};`.padEnd(12) + `${c}   U+${(c.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}`).join("\n");
    },
  }),

  textTool("hex-to-base64", "Hex to Base64", "developer", {
    tagline: "Hex bytes in, Base64 out.", 
    summary: "Decode hexadecimal bytes and re-encode them as Base64 — handy when data arrives in the wrong radix.",
    keywords: ["hex to base64"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => utf8b64(fromHex(s))),
  }),

  textTool("base64-to-hex", "Base64 to Hex", "developer", {
    tagline: "Base64 in, hex bytes out.", 
    summary: "Decode Base64 to its raw bytes and print them as space-separated hex.",
    keywords: ["base64 to hex"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => toHex(b64decode(s))),
  }),

  textTool("binary-to-hex", "Binary to Hex", "developer", {
    tagline: "Eight-bit groups in, hex bytes out.", 
    summary: "Convert binary (8-bit groups) to hexadecimal bytes via the underlying text.",
    keywords: ["binary to hex"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => toHex(fromBinary(s))),
  }),

  textTool("hex-to-binary", "Hex to Binary", "developer", {
    tagline: "Hex bytes in, binary out.", 
    summary: "Convert hexadecimal bytes to their 8-bit binary representation.",
    keywords: ["hex to binary"],
    worksWith: ["code", "text"],
    run: (s) => safe(() => toBinary(fromHex(s))),
  }),

  textTool("url-parser", "URL Parser", "developer", {
    tagline: "Break a URL into protocol, host, path and params.", 
    summary: "Parse one URL per line into its parts — protocol, host, port, path, query parameters, hash and origin.",
    keywords: ["url parser", "parse url", "url components"],
    worksWith: ["code", "text"],
    placeholder: "https://user:pass@example.com:8080/path?q=1#frag",
    run: (s) => safe(() =>
      lines(s)
        .filter((l) => l.trim())
        .map((l) => {
          const t = l.trim();
          let u: URL;
          try { u = new URL(t); } catch { return `${t}\n  →  not a valid absolute URL`; }
          const params: Record<string, string[]> = {};
          u.searchParams.forEach((v, k) => { (params[k] = params[k] ?? []).push(v); });
          const parts = [
            `Protocol  ${u.protocol}`,
            `Host      ${u.hostname}${u.port ? ":" + u.port : ""}`,
          ];
          if (u.username) parts.push(`User      ${u.username}${u.password ? " (password present)" : ""}`);
          parts.push(`Path      ${u.pathname || "/"}`);
          if (Object.keys(params).length) parts.push(`Query     ${JSON.stringify(params)}`);
          if (u.hash) parts.push(`Hash      ${u.hash}`);
          parts.push(`Origin    ${u.origin}`);
          return `${t}\n` + parts.map((p) => "  " + p).join("\n");
        })
        .join("\n\n"),
    ),
  }),

  textTool("binary-converter", "Binary Converter", "developer", {
    tagline: "Text and binary strings, two ways.",
    summary: "Turn plain text into a binary string of 0s and 1s, or read a binary string back into text.",
    keywords: ["binary converter", "text to binary", "binary to text", "binary encoder"],
    worksWith: ["code", "text"],
    options: [sel("mode", "Direction", "toBinary", [["toBinary", "Text → Binary"], ["toText", "Binary → Text"]])],
    run: (s, o) => {
      const src = String(s ?? "");
      if (o.mode === "toText") {
        const bits = src.replace(/\s+/g, "").replace(/[^01]/g, "");
        const padded = bits.padStart(Math.ceil(bits.length / 8) * 8, "0");
        const bytes = Array.from({ length: Math.ceil(padded.length / 8) }, (_, i) => padded.slice(i * 8, (i + 1) * 8));
        const nums = bytes.map((b) => parseInt(b, 2));
        const u8 = new Uint8Array(nums);
        return new TextDecoder().decode(u8);
      }
      const bytes = new TextEncoder().encode(String(s ?? ""));
      const bits = Array.from(bytes, (b) => b.toString(2).padStart(8, "0")).join("");
      return bits;
    },
  }),

  textTool("cidr-splitter", "CIDR Splitter", "developer", {
    tagline: "Every usable host range inside a network.",
    summary: "Split a CIDR block like 192.168.1.0/24 into its network, first host, last host and broadcast.",
    keywords: ["cidr", "subnet", "network calculator", "ip range", "cidr splitter"],
    worksWith: ["code", "text"],
    options: [txt("cidr", "CIDR notation", "192.168.1.0/24")],
    run: (s, o) => {
      const m = String(o.cidr ?? "").trim().match(/^(\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3})\/(\d{1,2})$/);
      if (!m) return "Enter a CIDR block like 192.168.1.0/24.";
      const octets = m[1].split(".").map(Number);
      const ip = octets.reduce((acc, v, i) => acc + (v || 0) * 256 ** (3 - i), 0);
      const prefix = Number(m[2]);
      const size = Math.pow(2, 32 - prefix);
      const network = ip & ~(size - 1);
      const first = network + 1;
      const last = network + size - 2;
      return [
        `Network    ${m[1]}/${prefix}`,
        `First host  ${first}`,
        `Last host  ${last}`,
        `Usable     ${Math.max(0, last - first + 1)} addresses`,
        `Broadcast  ${network + size - 1}`,
      ].join("\n");
    },
  }),

  textTool("code-point-converter", "Code Point Converter", "developer", {
    tagline: "Characters ⇄ Unicode code points.",
    summary: "Turn any character into its Unicode code point or expand a code point back into the character.",
    keywords: ["code point", "unicode code", "character code", "ord", "unicode"],
    worksWith: ["code", "text"],
    options: [sel("mode", "Direction", "charToCode", [["charToCode", "Character → Code point"], ["codeToChar", "Code point → Character"]]), txt("char", "Character", "A")],
    run: (s, o) => {
      const src = String(o.char ?? s).trim();
      if (o.mode === "charToCode") return `U+${(src.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0")}   ${src}`;
      const n = parseInt(src, 16);
      if (Number.isNaN(n) || n < 0 || n > 0x10ffff) return "Enter a valid code point between 0 and 1114111.";
      let out = "";
      for (let v = 0; v < 0x110000; v++) { if (v === n) { out = String.fromCodePoint(v); break; } if (v > n) break; }
      return `U+${n.toString(16).toUpperCase().padStart(4, "0")}   ${out}`;
    },
  }),

  genTool("conventional-commit", "Conventional Commit Builder", "developer", {
    tagline: "feat, fix, chore… with scope and breaking marker.",
    summary: "Draft a semantic-versioning commit message: type, scope, breaking-change flag and subject.",
    keywords: ["conventional commit", "commit message", "semver commit", "git commit"],
    worksWith: ["code", "none"],
    options: [
      sel("type", "Type", "feat", [["feat", "feat — new feature"], ["fix", "fix — bug fix"], ["docs", "docs"], ["style", "style"], ["refactor", "refactor"], ["test", "test"], ["chore", "chore"]]),
      txt("scope", "Scope (optional)", ""),
      chk("breaking", "Breaking change (!)", false),
      txt("subject", "Subject", "add widget"),
    ],
    generate: (o) => {
      const scope = String(o.scope ?? "").trim();
      const subject = String(o.subject ?? "").trim() || "update thing";
      const head = `${o.type}${scope ? `(${scope})` : ""}${o.breaking ? "!" : ""}`;
      return o.breaking ? `${head}: ${subject}\n\nBREAKING CHANGE: ${subject}` : `${head}: ${subject}`;
    },
  }),

  genTool("curl-generator", "cURL Generator", "developer", {
    tagline: "Turn method, URL and fields into a copy-paste curl command.",
    summary: "Build a cURL command with method, URL, headers and body from simple inputs.",
    keywords: ["curl generator", "curl command", "api request", "rest client"],
    worksWith: ["code", "none"],
    options: [
      sel("method", "Method", "GET", [["get", "GET"], ["post", "POST"], ["put", "PUT"], ["patch", "PATCH"], ["delete", "DELETE"]]),
      txt("url", "URL", "https://api.example.com/users"),
      area("headers", "Headers (one per line: Name: value)", ""),
      txt("body", "Body", ""),
    ],
    generate: (o) => {
      const url = String(o.url ?? "").trim();
      const headers = String(o.headers ?? "").trim();
      const body = String(o.body ?? "").trim();
      let cmd = `curl -X ${o.method} '${url}'`;
      if (headers) cmd += ` \\\n  -H "${headers.replace(/\n/g, "\n  -H \"")}"`;
      if (body) cmd += ` \\\n  -d '${body.replace(/'/g, "%27")}'`;
      return cmd;
    },
  }),

  genTool("css-blob-generator", "CSS Blob Generator", "developer", {
    tagline: "A random, useless but valid CSS blob.",
    summary: "Generate a big random block of CSS custom properties, keyframes and rules — perfect for stress-testing.",
    keywords: ["css blob", "css random", "css stress test", "css playground"],
    worksWith: ["code", "none"],
    options: [num("rules", "Rules", 12, { min: 1, max: 60 }), num("props", "Custom properties", 10, { min: 0, max: 40 })],
    generate: (o) => {
      const props = Array.from({ length: Number(o.props) }, (_, i) => `--r${i}-${Math.random().toString(36).slice(2, 8)}: hsl(${Math.floor(Math.random() * 360)} 70% 55%)`).join(";\n  ");
      const rules = Array.from({ length: Number(o.rules) }, () => `.blob-${Math.floor(Math.random() * 1e6)} { animation: blob ${(1 + Math.random() * 4).toFixed(2)}s ease-in-out infinite; background: hsl(${Math.floor(Math.random() * 360)} 80% 60%); border-radius: ${Math.floor(Math.random() * 100)}px; } @keyframes blob { 0%,100% { transform: translate(${(Math.random() * 40 - 20).toFixed(1)}px, ${(Math.random() * 40 - 20).toFixed(1)}px) scale(${(0.8 + Math.random() * 0.4).toFixed(2)}); } 50% { transform: translate(${(Math.random() * 40 - 20).toFixed(1)}px, ${(Math.random() * 40 - 20).toFixed(1)}px) scale(${(1.2 + Math.random() * 0.4).toFixed(2)}); } }`).join("\n");
      return `:root {\n  ${props};\n}\n${rules}`;
    },
  }),

  genTool("css-button-generator", "CSS Button Generator", "developer", {
    tagline: "A styled, copy-paste button in one shot.",
    summary: "Generate a modern CSS button with variant, size and colour options.",
    keywords: ["css button", "button generator", "css design", "css component"],
    worksWith: ["code", "color", "none"],
    options: [colorOpt("bg", "Background", "#FFB5AD"), num("size", "Height (px)", 44, { min: 32, max: 72 }), sel("variant", "Variant", "solid", [["solid", "Solid"], ["outline", "Outline"], ["ghost", "Ghost"]])],
    generate: (o) => `button {\n  appearance: none;\n  border: ${o.variant === "outline" ? `1.5px solid ${o.bg}` : "none"};\n  cursor: pointer;\n  font: inherit;\n  height: ${o.size}px;\n  padding: 0 ${o.size / 2}px;\n  border-radius: 10px;\n  background: ${o.variant === "solid" ? o.bg : "transparent"};\n  color: ${o.variant === "solid" ? "#ffffff" : o.bg};\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\nbutton:hover { filter: brightness(1.08); }\nbutton:active { transform: translateY(1px); }`,
  }),

  genTool("css-noise-generator", "CSS Noise Generator", "developer", {
    tagline: "A fractal-noise background as a data URI.",
    summary: "Generate a procedural CSS noise texture background with the SVG fractalNoise filter.",
    keywords: ["css noise", "css texture", "noise background", "css art"],
    worksWith: ["code", "color", "none"],
    options: [num("opacity", "Opacity %", 30, { min: 5, max: 100 })],
    generate: (o) => {
      const op = Math.max(0.05, Math.min(1, Number(o.opacity ?? 30) / 100));
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2"/></filter><rect width="256" height="256" filter="url(%23n)" opacity="${op.toFixed(2)}"/></svg>`;
      const data = `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
      return `background-image: url("${data}");\nbackground-size: cover;`;
    },
  }),

  genTool("css-pattern-generator", "CSS Pattern Generator", "developer", {
    tagline: "Seamless repeating CSS background patterns.",
    summary: "Generate repeating CSS background patterns from dots, stripes, grid, waves or checkerboard.",
    keywords: ["css pattern", "css background", "pattern generator", "css texture"],
    worksWith: ["code", "color", "none"],
    options: [sel("kind", "Pattern", "dots", [["dots", "Dots"], ["stripes", "Stripes"], ["grid", "Grid"], ["waves", "Waves"], ["checker", "Checker"]]), num("size", "Tile size (px)", 24, { min: 8, max: 200 })],
    generate: (o) => {
      const size = Number(o.size) || 24;
      let bg = "";
      if (o.kind === "dots") bg = `radial-gradient(#FFB5AD 1.2px, transparent 1.2px)`;
      else if (o.kind === "stripes") bg = `repeating-linear-gradient(45deg, #FFB5AD 0 2px, transparent 2px ${size * 2}px)`;
      else if (o.kind === "grid") bg = `repeating-conic-gradient(#FFB5AD 0% 25%, transparent 0% 50%) ${size}px 100% / ${size}px ${size}px`;
      else if (o.kind === "waves") bg = `repeating-radial-gradient(circle at 50% 50%, transparent 0 ${size / 2}px, #FFB5AD ${size / 2}px ${size}px)`;
      else bg = `repeating-conic-gradient(#FFB5AD 0% 25%, transparent 0% 50%) ${size * 2}px 100% / ${size * 2}px ${size * 2}px`;
      const sizeVal = o.kind === "waves" ? size : o.kind === "grid" || o.kind === "checker" ? (o.kind === "grid" ? size : size * 2) : o.kind === "stripes" ? size * 2 : size;
      const image = o.kind === "dots" ? `radial-gradient(#FFB5AD 1.2px, transparent 1.2px) ${sizeVal}px ${sizeVal}px / ${sizeVal}px ${sizeVal}px no-repeat` : o.kind === "stripes" ? `repeating-linear-gradient(45deg, #FFB5AD 0 2px, transparent 2px ${sizeVal * 2}px) ${sizeVal * 2}px 100% / ${sizeVal * 2}px 100% no-repeat` : o.kind === "grid" ? `repeating-conic-gradient(#FFB5AD 0% 25%, transparent 0% 50%) ${sizeVal}px 100% / ${sizeVal}px ${sizeVal}px no-repeat` : o.kind === "waves" ? `repeating-radial-gradient(circle at 50% 50%, transparent 0 ${sizeVal / 2}px, #FFB5AD ${sizeVal / 2}px ${sizeVal}px) ${sizeVal}px} ${sizeVal}px / ${sizeVal}px ${sizeVal}px no-repeat` : `repeating-conic-gradient(#FFB5AD 0% 25%, transparent 0% 50%) ${sizeVal * 2}px 100% / ${sizeVal * 2}px ${sizeVal * 2}px no-repeat`;
      return `background-color: #0a0a0b;\nbackground-image: ${image};`;
    },
  }),

  genTool("jwt-inspect", "JWT Inspector", "developer", {
    tagline: "Decode a JWT header and payload.",
    summary: "Paste a JSON Web Token and pretty-print its header and payload. Verification stays your job.",
    keywords: ["jwt decoder", "jwt inspect", "jwt debugger", "token decoder", "jwt"],
    worksWith: ["code", "none"],
    options: [txt("jwt", "JSON Web Token", "")],
    generate: (o) => {
      const parts = String(o.jwt ?? "").split(".");
      if (parts.length !== 3) return "A JWT has three dot-separated parts: header.payload.signature.";
      const b64 = (s: string) => {
        const pad = "=".repeat((4 - (s.length % 4)) % 4);
        const json = decodeURIComponent(
          atob(s.replace(/-/g, "+").replace(/_/g, "/") + pad)
            .split("")
            .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
            .join(""),
        );
        return JSON.parse(json);
      };
      const decoded = { header: b64(parts[0]), payload: b64(parts[1]) };
      return `Header & payload decoded:\n\n${JSON.stringify(decoded, null, 2)}`;
    },
  }),

  genTool("jwt-generator", "JWT Generator", "developer", {
    tagline: "Hand-craft an unsigned JWT.",
    summary: "Build a JSON Web Token from a header and payload you paste, with base64url encoding.",
    keywords: ["jwt generator", "jwt builder", "token generator", "jwt"],
    worksWith: ["code", "none"],
    options: [txt("header", "Header JSON", "{\"alg\":\"HS256\",\"typ\":\"JWT\"}"), txt("payload", "Payload JSON", "{\"sub\":\"123\",\"name\":\"Ada\"}")],
    generate: (o) => {
      const b64url = (s: string) => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
      const header = String(o.header || "{}");
      const payload = String(o.payload || "{}");
      const h = b64url(header);
      const p = b64url(payload);
      return [`${h}.${p}.`, `${h}.${p}.signature`].join(".");
    },
  }),

  genTool("http-client-generator", "HTTP Client Generator", "developer", {
    tagline: "Turn an API call into ready-to-paste code.",
    summary: "Generate fetch (or axios) client code from method, URL, headers and body.",
    keywords: ["http client", "api client", "fetch generator", "axios", "http generator"],
    worksWith: ["code", "none"],
    options: [sel("method", "Method", "GET", [["get", "GET"], ["post", "POST"], ["put", "PUT"], ["patch", "PATCH"], ["delete", "DELETE"]]), txt("url", "URL", "https://api.example.com/users"), area("headers", "Headers (one per line: Name: value)", ""), txt("body", "Body", "")],
    generate: (o) => {
      const url = String(o.url ?? "").trim();
      const headers = String(o.headers ?? "").trim();
      const body = String(o.body ?? "").trim();
      const method = o.method || "GET";
      const useFetch = method === "GET" || method === "DELETE";
      const call = useFetch ? "fetch" : "axios";
      const rawHeaders = headers ? headers.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => { const i = l.indexOf(":"); const k = i < 0 ? l : l.slice(0, i); const v = i < 0 ? "" : l.slice(i + 1); return [k.trim(), v.trim()] as [string, string]; }) : [];
      const headerEntries: [string, string][] = rawHeaders.length ? rawHeaders : [["Content-Type", "application/json"]];
      const headerLines = headerEntries.map(([k, v]) => `    "${k}": "${v}"`).join(",\n");
      const hasBody = body.trim().length > 0;
      const snippet = useFetch
        ? `const res = await fetch("${url}", {\n  method: "${method}",\n  headers: {\n${headerLines},\n  },${hasBody ? `\n  body: JSON.stringify(${body}),` : ""}\n});`
        : `const res = await axios({\n  method: "${method}",\n  url: "${url}",\n  headers: {\n${headerLines},\n  },${hasBody ? `\n  data: ${body},` : ""}\n});`;
      return snippet;
    },
  }),

  textTool("github-url-parser", "GitHub URL Parser", "developer", {
    tagline: "Break a GitHub link into owner, repo and path.",
    summary: "Split a GitHub URL into owner, repository, branch or tag, and the file path underneath.",
    keywords: ["github url", "github link", "repo url", "github parser", "owner repo"],
    worksWith: ["code"],
    options: [txt("url", "GitHub URL", "https://github.com/okashanoorofficial/kitforge/tree/main/src")],
    run: (s, o) => {
      const u = String(s ?? String(o.url ?? "")).trim();
      const m = u.match(/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(\/([\w.\/-]*))?/);
      if (!m) return "That does not look like a GitHub URL.";
      const owner = m[1];
      const repo = m[2];
      const path = m[4] ?? "";
      const branch = path.split("/")[0] || "main";
      const file = path.split("/").slice(1).join("/") || null;
      const out = [`Owner        ${owner}`, `Repo         ${repo}`, `Branch/Tag  ${branch}`];
      if (file) out.push(`File         ${file}`);
      if (path.includes("/pull/")) out.push(`Pull/PR      #${path.split("/pull/")[1]?.split("/")[0] ?? ""}`);
      return out.join("\n");
    },
  }),

  genTool("unix-timestamp", "Unix Timestamp Converter", "developer", {
    tagline: "Unix seconds to human date, instantly.",
    summary: "Convert Unix timestamps (seconds or milliseconds) into readable dates and back.",
    keywords: ["unix timestamp", "epoch time", "timestamp converter", "unix time"],
    worksWith: ["code", "none"],
    options: [num("ts", "Timestamp", 1760000000, { min: 0 }), sel("mode", "Convert", "toDate", [["toDate", "Unix → Date"], ["toUnix", "Date → Unix"]])],
    generate: (o) => {
      const ts = Number(o.ts) || 0;
      if (o.mode === "toUnix") {
        const d = new Date(ts * 1000);
        return `${Math.floor(d.getTime() / 1000)}`;
      }
      const d = new Date(ts < 1e12 ? ts * 1000 : ts);
      return `${d.toISOString()}`;
    },
  }),

  genTool("git-branch-name", "Git Branch Name Generator", "developer", {
    tagline: "feature/slug-from-ticket style branch names.",
    summary: "Turn a ticket id or idea into a clean, GitHub-safe branch name.",
    keywords: ["git branch", "branch name", "branch generator", "feature branch"],
    worksWith: ["code"],
    options: [txt("ticket", "Ticket / idea (e.g. PROJ-123 or add dark mode)", "PROJ-123"), sel("type", "Type", "feature", [["feature", "feature"], ["fix", "fix"], ["chore", "chore"], ["docs", "docs"], ["refactor", "refactor"]])],
    generate: (o) => {
      const raw = String(o.ticket ?? "").trim().toUpperCase();
      const slug = raw.replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase();
      const prefix = String(o.type ?? "feature");
      return slug ? `${prefix}/${slug}` : `${prefix}/update-stuff`;
    },
  }),

  genTool("http-headers-reference", "HTTP Headers Reference", "developer", {
    tagline: "Copy-paste header blocks for real APIs.",
    summary: "Generate ready-to-use fetch/axios header blocks for auth, CORS, uploads and generic APIs.",
    keywords: ["http headers", "api headers", "auth headers", "fetch headers", "cors"],
    worksWith: ["code", "none"],
    options: [sel("kind", "Use case", "auth", [["auth", "Auth / bearer token"], ["cors", "CORS preflight"], ["upload", "Multipart file upload"], ["api", "Generic JSON API"]])],
    generate: (o) => {
      const kind = String(o.kind ?? "auth");
      if (kind === "auth") return "const res = await fetch(url, {\n  method: \"GET\",\n  headers: {\n    Authorization: \"Bearer <token>\",\n    \"Content-Type\": \"application/json\",\n  },\n});";
      if (kind === "cors") return "// Server must answer these before the browser allows the real request.\nAccess-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS\nAccess-Control-Allow-Headers: Authorization, Content-Type\nAccess-Control-Allow-Origin: <your-domain>";
      if (kind === "upload") return "const form = new FormData();\nform.append(\"file\", file);\nconst res = await fetch(url, {\n  method: \"POST\",\n  body: form,\n  headers: { Authorization: \"Bearer <token>\" },\n});";
      return "const res = await fetch(url, {\n  method: \"POST\",\n  headers: { \"Content-Type\": \"application/json\" },\n  body: JSON.stringify(payload),\n});";
    },
  }),

  textTool("mime-lookup", "MIME Type Lookup", "developer", {
    tagline: "Extension to MIME mapping.",
    summary: "Look up the MIME type for a file extension and back — text, image, audio and video families.",
    keywords: ["mime type", "mime lookup", "extension", "content type", "file type"],
    worksWith: ["text", "file"],
    options: [txt("ext", "Extension (e.g. pdf, jpg, mp4)", "pdf")],
    run: (s, o) => {
      const ext = String(o.ext ?? "").replace(/^\./, "").toLowerCase();
      const map: Record<string, string> = { pdf: "application/pdf", txt: "text/plain", html: "text/html", css: "text/css", js: "text/javascript", json: "application/json", csv: "text/csv", xml: "application/xml", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", svg: "image/svg+xml", ico: "image/x-icon", mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", zip: "application/zip", gz: "application/gzip" };
      const mime = map[ext] ?? "application/octet-stream";
      const byMime: Record<string, string> = {};
      for (const [k, v] of Object.entries(map)) byMime[v] = k;
      const family = mime.startsWith("image/") ? "Image" : mime.startsWith("audio/") ? "Audio" : mime.startsWith("video/") ? "Video" : mime.startsWith("text/") || mime === "application/json" || mime === "application/xml" ? "Text / Data" : "Application";
      return [`Extension   .${ext}`, `MIME        ${mime}`, `Family      ${family}`].join("\n");
    },
  }),

  textTool("subnet-calculator", "Subnet Calculator", "developer", {
    tagline: "Network, broadcast and host range for any prefix.",
    summary: "Work out network address, broadcast address and usable hosts for an IPv4 subnet.",
    keywords: ["subnet", "subnet calculator", "network", "cidr", "ipv4"],
    worksWith: ["text", "code"],
    options: [txt("cidr", "CIDR (e.g. 192.168.1.0/24)", "192.168.1.0/24")],
    run: (s, o) => {
      const m = String(o.cidr ?? "").trim().match(/^(\d+\.\d+\.\d+\.\d+)\/(\d+)$/);
      if (!m) return "Enter a CIDR like 192.168.1.0/24.";
      const octets = m[1].split(".").map(Number);
      const ip = octets.reduce((acc, v, i) => acc + (v || 0) * 256 ** (3 - i), 0);
      const prefix = Number(m[2]);
      const size = Math.pow(2, 32 - prefix);
      const network = ip & ~(size - 1);
      const broadcast = network + size - 1;
      const hosts = Math.max(0, size - 2);
      const toIp = (n: number) => [0, 0, 0, 0].map((_, i) => Math.floor(n / 256 ** (3 - i)) % 256).join(".");
      return [
        `Network        ${toIp(network)}/${prefix}`,
        `Broadcast      ${toIp(broadcast)}`,
        `First host     ${toIp(network + 1)}`,
        `Last host      ${toIp(broadcast - 1)}`,
        `Usable hosts   ${hosts}`,
      ].join("\n");
    },
  }),

  genTool("query-string-builder", "Query String Builder", "developer", {
    tagline: "Pairs to a query string in one click.",
    summary: "Turn key/value pairs into a formatted URL query string, ready for the browser or fetch.",
    keywords: ["query string", "query builder", "url params", "query"],
    worksWith: ["code", "none"],
    options: [txt("pairs", "Pairs (key=value, one per line)", "q=hello&lang=en&debug=true")],
    generate: (o) => {
      const pairs = String(o.pairs ?? "").split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
        const i = l.indexOf("=");
        const k = i < 0 ? l : l.slice(0, i);
        const v = i < 0 ? "" : l.slice(i + 1);
        return `${encodeURIComponent(k)}=${encodeURIComponent(v)}`;
      });
      return pairs.length ? `?${pairs.join("&")}` : "";
    },
  }),

  genTool("query-string-parser", "Query String Parser", "developer", {
    tagline: "A query string back into pairs.",
    summary: "Split a query string into decoded key/value pairs you can loop over.",
    keywords: ["query string", "query parser", "url params", "parse query"],
    worksWith: ["code", "none"],
    options: [txt("qs", "Query string", "q=hello&lang=en&debug=true")],
    generate: (o) => {
      const qs = String(o.qs ?? "").replace(/^\?/, "");
      if (!qs) return "Nothing to parse.";
      const pairs = new URLSearchParams(qs).entries();
      const out: string[] = [];
      for (const [k, v] of pairs) out.push(`  { key: "${k}", value: "${v}" }`);
      return out.length ? out.join(",\n") : "No pairs found.";
    },
  }),

  genTool("px-to-rem", "PX to REM Converter", "developer", {
    tagline: "Pixels to root-relative ems.",
    summary: "Convert pixel values to rem with a configurable root font size.",
    keywords: ["px to rem", "rem", "font size", "css"],
    worksWith: ["code", "color", "none"],
    options: [num("px", "Pixels", 16, { min: 0, max: 200 }), num("root", "Root font size", 16, { min: 8, max: 32 })],
    generate: (o) => `1rem = ${o.root}px\n\n${Number(o.px)}px = ${(Number(o.px) / Number(o.root)).toFixed(4)}rem`,
  }),

  genTool("semver-parser", "SemVer Parser", "developer", {
    tagline: "Break a version string into numbers.",
    summary: "Split semantic versions into major, minor, patch, pre-release and build metadata.",
    keywords: ["semver", "version parser", "semver parser", "semver"],
    worksWith: ["code", "none"],
    options: [txt("version", "Version", "1.2.3-beta.1+build.5")],
    generate: (o) => {
      const v = String(o.version ?? "1.2.3");
      const m = v.match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+([0-9A-Za-z.-]+))?/);
      if (!m) return "That does not look like a semantic version.";
      const out = [
        `Major          ${m[1]}`,
        `Minor          ${m[2]}`,
        `Patch          ${m[3]}`,
      ];
      if (m[4]) out.push(`Pre-release     ${m[4]}`);
      if (m[5]) out.push(`Build metadata  ${m[5]}`);
      return out.join("\n");
    },
  }),

  genTool("slug-generator", "Slug Generator", "developer", {
    tagline: "Turn any phrase into a URL slug.",
    summary: "Convert a title or phrase into a lowercase, hyphenated URL slug.",
    keywords: ["slug", "slugify", "url slug", "url friendly", "kebab"],
    worksWith: ["text", "code"],
    options: [txt("text", "Text", "Hello World: A Guide!"), sel("sep", "Separator", "-", [["-", "Hyphen"], ["_", "Underscore"], ["dot", "Dot"]])],
    generate: (o) => {
      const sep = String(o.sep ?? "-");
      const s = String(o.text ?? "").toLowerCase().trim().replace(/['"]/g, "").replace(/[^a-z0-9]+/g, sep).replace(new RegExp(`${sep}+`, "g"), sep).replace(new RegExp(`^${sep}|${sep}$`, "g"), "");
      return s;
    },
  }),

  genTool("unicode-converter", "Unicode Converter", "developer", {
    tagline: "Code points to characters and back.",
    summary: "Convert text into Unicode code points or escape sequences like u00e9.",
    keywords: ["unicode", "codepoint", "code point", "escape", "unicode converter"],
    worksWith: ["text", "code"],
    options: [txt("text", "Text", "héllo"), sel("mode", "Mode", "toCode", [["toCode", "Text → Code points"], ["toText", "Code points → Text"]])],
    generate: (o) => {
      const t = String(o.text ?? "");
      if (o.mode === "toText") {
        const parts = String(t).split(",").map((x) => parseInt(x.trim(), 16)).filter((n) => !Number.isNaN(n));
        const chars = parts.map((n) => String.fromCodePoint(n));
        return chars.join("");
      }
      const chars = [...t].map((c) => `U+${c.codePointAt(0)?.toString(16).toUpperCase().padStart(4, "0")}`);
      return chars.join(" ");
    },
  }),

  genTool("base64", "Base64 Encoder / Decoder", "developer", {
    tagline: "Text to Base64 and back, UTF-8 safe.",
    summary: "Encode any text as UTF-8 Base64 or decode a Base64 string back into text.",
    keywords: ["base64", "base64 encode", "base64 decode", "base64 encoder"],
    worksWith: ["text", "code"],
    options: [sel("mode", "Mode", "encode", [["encode", "Encode"], ["decode", "Decode"]])],
    generate: (o) => {
      const t = String(o.text ?? "Hello Kitforge");
      if (o.mode === "decode") return b64decode(t.trim());
      return utf8b64(t);
    },
  }),


  textTool("diff-checker", "Diff Checker", "developer", {
    tagline: "Compare two blocks of text.",
    summary: "Line-by-line diff between two texts with additions and removals.",
    keywords: ["diff", "diff checker", "compare text", "text diff", "compare"],
    worksWith: ["text"],
    options: [txt("a", "Text A", "const a = 1;\nconsole.log(a);"), txt("b", "Text B", "const a = 2;\nconsole.log(a);")],
    run: (s, o) => {
      const a = String(o.a ?? s ?? "").split("\n");
      const b = String(o.b ?? "").split("\n");
      const dp: number[][] = [];
      for (let i = 0; i <= a.length; i++) dp.push(new Array(b.length + 1).fill(0));
      for (let i = a.length - 1; i >= 0; i--) {
        for (let j = b.length - 1; j >= 0; j--) {
          dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      const out: string[] = [];
      let i = 0;
      let j = 0;
      while (i < a.length && j < b.length) {
        if (a[i] === b[j]) { out.push(`  ${a[i]}`); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push(`- ${a[i]}`); i++; }
        else { out.push(`+ ${b[j]}`); j++; }
      }
      while (i < a.length) out.push(`- ${a[i]}`);
      while (j < b.length) out.push(`+ ${b[j]}`);
      return out.join("\n");
    },
  }),

  genTool("semver-calculator", "SemVer Calculator", "developer", {
    tagline: "Bump and compare versions.",
    summary: "Increment major, minor or patch of a semantic version.",
    keywords: ["semver", "version bump", "semantic version", "semver"],
    worksWith: ["code"],
    options: [txt("version", "Version", "1.2.3"), sel("bump", "Bump", "patch", [["patch", "Patch"], ["minor", "Minor"], ["major", "Major"]])],
    generate: (o) => {
      const m = String(o.version ?? "1.2.3").match(/^(\d+)\.(\d+)\.(\d+)/);
      if (!m) return "Enter a semantic version like 1.2.3.";
      const major = Number(m[1]);
      const minor = Number(m[2]);
      const patch = Number(m[3]);
      const bump = String(o.bump ?? "patch");
      let next: string;
      if (bump === "major") next = `${major + 1}.0.0`;
      else if (bump === "minor") next = `${major}.${minor + 1}.0`;
      else next = `${major}.${minor}.${patch + 1}`;
      return [
        `Original version   ${m[0]}`,
        `Bump type          ${bump}`,
        `Next version       ${next}`,
      ].join("\n");
    },
  }),

  genTool("gitignore-generator", "Gitignore Generator", "developer", {
    tagline: "A .gitignore for your stack.",
    summary: "Generate a .gitignore from the frameworks and tools you use.",
    keywords: ["gitignore", "git ignore", "gitignore generator", "repo"],
    worksWith: ["code"],
    options: [
      chk("node", "Node / npm"),
      chk("vite", "Vite"),
      chk("react", "React"),
      chk("nextjs", "Next.js"),
      chk("python", "Python"),
      chk("django", "Django"),
      chk("express", "Express"),
      chk("rust", "Rust"),
      chk("go", "Go"),
    ],
    generate: (o) => {
      const g: string[] = [];
      if (o.node) g.push("node_modules/", "npm-debug.log*", ".env", ".env.local");
      if (o.vite) g.push("dist/", ".vite/");
      if (o.react) g.push("build/", "dist/", "coverage/");
      if (o.nextjs) g.push(".next/", "out/", "node_modules/", ".env*.local");
      if (o.python) g.push("__pycache__/", "*.pyc", ".venv/", "venv/");
      if (o.django) g.push("__pycache__/", "*.pyc", "db.sqlite3", ".env");
      if (o.express) g.push("node_modules/", "dist/");
      if (o.rust) g.push("target/");
      if (o.go) g.push("bin/", "vendor/");
      return g.length ? g.join("\n") : "# Nothing selected - add a framework or tool.";
    },
  }),

  genTool("url-encoder", "URL Encoder", "developer", {
    tagline: "Percent-encode a string for URLs.",
    summary: "Encode text into URL percent-encoding, or decode it back.",
    keywords: ["url encode", "url encoder", "percent encode", "encode url"],
    worksWith: ["code"],
    options: [txt("text", "Text", "hello world & more"), sel("mode", "Mode", "encode", [["encode", "Encode"], ["decode", "Decode"]])],
    generate: (o) => {
      const t = String(o.text ?? "");
      if (String(o.mode) === "decode") {
        try { return decodeURIComponent(t); } catch { return "That string is not valid percent-encoding."; }
      }
      let out = "";
      for (const ch of t) {
        const c = ch.codePointAt(0) ?? 0;
        const safe = (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || (c >= 48 && c <= 57) || c === 45 || c === 46 || c === 95 || c === 126;
        out += safe ? ch : "%" + c.toString(16).toUpperCase().padStart(2, "0");
      }
      return out;
    },
  }),

  genTool("url-decoder", "URL Decoder", "developer", {
    tagline: "Decode percent-encoding in URLs.",
    summary: "Turn percent-encoded text or query strings back into readable text.",
    keywords: ["url decode", "url decoder", "percent decode", "urldecode", "query string"],
    worksWith: ["code"],
    options: [txt("text", "Text or query string", "hello%20world%26more")],
    generate: (o) => {
      const t = String(o.text ?? "");
      if (t.includes("=") && !t.includes("%3D")) {
        const qs = t.replace(/^[?#]?/, "");
        const out: string[] = [];
        for (const [k, v] of new URLSearchParams(qs).entries()) out.push(`${k}=${v}`);
        return out.join("&");
      }
      try { return decodeURIComponent(t); } catch { return "That string is not valid percent-encoding."; }
    },
  }),


  textTool("ascii-converter", "ASCII Converter", "developer", {
    tagline: "Text to ASCII codes and back.",
    summary: "Convert text to ASCII/Unicode code points or decode codes back to text.",
    keywords: ["ascii", "ascii converter", "text to ascii", "char code"],
    worksWith: ["text", "code"],
    options: [sel("mode", "Mode", "encode", [["encode", "Text → codes"], ["decode", "Codes → text"]])],
    run: (s, o) => {
      const t = String(s ?? "");
      if (o.mode === "decode") {
        const nums = t.match(/-?\d+/g) || [];
        return nums.map((n) => String.fromCodePoint(Number(n))).join("");
      }
      return [...t].map((c) => c.codePointAt(0)).join(" ");
    },
  }),

  genTool("base32-encoder", "Base32 Encoder", "developer", {
    tagline: "Encode and decode Base32.",
    summary: "Convert text to Base32 (RFC 4648) or decode Base32 back to text.",
    keywords: ["base32", "base32 encode", "base32 decode"],
    worksWith: ["text", "code"],
    options: [txt("text", "Text", "hello"), sel("mode", "Mode", "encode", [["encode", "Encode"], ["decode", "Decode"]])],
    generate: (o) => {
      const alpha = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
      const t = String(o.text ?? "");
      if (o.mode === "decode") {
        const clean = t.toUpperCase().replace(/[^A-Z2-7]/g, "");
        let bits = 0, val = 0, out = "";
        for (const c of clean) { val = (val << 5) | alpha.indexOf(c); bits += 5; if (bits >= 8) { out += String.fromCharCode((val >> (bits - 8)) & 255); bits -= 8; } }
        return out;
      }
      const bytes = Array.from(new TextEncoder().encode(t));
      let bits = 0, val = 0, out = "";
      for (const b of bytes) { val = (val << 8) | b; bits += 8; while (bits >= 5) { out += alpha[(val >> (bits - 5)) & 31]; bits -= 5; } }
      if (bits > 0) out += alpha[(val << (5 - bits)) & 31];
      while (out.length % 8 !== 0) out += "=";
      return out;
    },
  }),

  genTool("number-base-converter", "Number Base Converter", "developer", {
    tagline: "Convert numbers between bases.",
    summary: "Convert a number between binary, octal, decimal and hex (bases 2-36).",
    keywords: ["number base", "base converter", "binary", "hex", "octal", "decimal"],
    worksWith: ["text", "code"],
    options: [txt("value", "Value", "255"), num("from", "From base", 10, { min: 2, max: 36 }), num("to", "To base", 16, { min: 2, max: 36 })],
    generate: (o) => {
      const v = String(o.value ?? "").trim();
      const from = Math.max(2, Math.min(36, Number(o.from) || 10));
      const to = Math.max(2, Math.min(36, Number(o.to) || 16));
      const n = parseInt(v, from);
      if (Number.isNaN(n)) return "Invalid number for that base.";
      return n.toString(to).toUpperCase();
    },
  }),

  textTool("whitespace-visualizer", "Whitespace Visualizer", "developer", {
    tagline: "See spaces, tabs and newlines.",
    summary: "Make invisible whitespace characters visible with symbols.",
    keywords: ["whitespace", "show spaces", "tabs", "newlines", "invisible characters"],
    worksWith: ["text", "code"],
    run: (s) => String(s ?? "").replace(/\t/g, "→\t").replace(/ /g, "·").replace(/\n/g, "↵\n"),
  }),

  textTool("regex-match-extractor", "Regex Match Extractor", "developer", {
    tagline: "Pull every match from text.",
    summary: "Extract all regex matches from text, one per line.",
    keywords: ["regex extract", "regex matches", "extract matches", "regex"],
    worksWith: ["text", "code"],
    options: [txt("pattern", "Pattern", "\\b\\w+@\\w+\\.\\w+\\b"), txt("flags", "Flags", "g")],
    run: (s, o) => {
      try {
        const re = new RegExp(String(o.pattern || "."), String(o.flags || "g"));
        const matches = String(s ?? "").match(re);
        return matches ? matches.join("\n") : "No matches.";
      } catch (e) { return "Invalid regex: " + (e as Error).message; }
    },
  }),

  textTool("regex-splitter", "Regex Splitter", "developer", {
    tagline: "Split text by a regex pattern.",
    summary: "Split text into parts using a regular expression delimiter.",
    keywords: ["regex split", "split text", "regex", "delimiter"],
    worksWith: ["text", "code"],
    options: [txt("pattern", "Pattern", "\\s+"), txt("flags", "Flags", "g")],
    run: (s, o) => {
      try {
        const re = new RegExp(String(o.pattern || "\\s+"), String(o.flags || "g"));
        return String(s ?? "").split(re).join("\n");
      } catch (e) { return "Invalid regex: " + (e as Error).message; }
    },
  }),


  genTool("hex-encoder", "Hex Encoder", "developer", {
    tagline: "Text to hexadecimal.",
    summary: "Encode text as a hex string.",
    keywords: ["hex encode", "hex encoder", "text to hex"],
    worksWith: ["text", "code"],
    options: [txt("text", "Text", "Hello")],
    generate: (o) => Array.from(new TextEncoder().encode(String(o.text ?? ""))).map((b) => b.toString(16).padStart(2, "0")).join(""),
  }),

  genTool("hex-decoder", "Hex Decoder", "developer", {
    tagline: "Hexadecimal back to text.",
    summary: "Decode a hex string into UTF-8 text.",
    keywords: ["hex decode", "hex decoder", "hex to text"],
    worksWith: ["text", "code"],
    options: [txt("hex", "Hex string", "48656c6c6f")],
    generate: (o) => {
      const clean = String(o.hex ?? "").replace(/[^0-9a-fA-F]/g, "");
      const bytes = new Uint8Array(clean.match(/.{1,2}/g)?.map((h) => parseInt(h, 16)) ?? []);
      return new TextDecoder().decode(bytes);
    },
  }),

  genTool("octal-converter", "Octal Converter", "developer", {
    tagline: "Convert numbers to and from octal.",
    summary: "Convert between octal, decimal and text representations.",
    keywords: ["octal", "octal converter", "base 8"],
    worksWith: ["text", "code"],
    options: [txt("value", "Value", "755"), sel("mode", "Mode", "oct-to-dec", [["oct-to-dec", "Octal → Decimal"], ["dec-to-oct", "Decimal → Octal"]])],
    generate: (o) => {
      const v = String(o.value ?? "").trim();
      if (o.mode === "dec-to-oct") return (parseInt(v, 10) >>> 0).toString(8);
      return String(parseInt(v, 8));
    },
  }),

  genTool("ip-converter", "IP Converter", "developer", {
    tagline: "IP address to decimal and back.",
    summary: "Convert IPv4 addresses between dotted notation and decimal integer.",
    keywords: ["ip converter", "ip to decimal", "decimal to ip", "ipv4"],
    worksWith: ["text", "code"],
    options: [txt("value", "IP or decimal", "192.168.1.1"), sel("mode", "Mode", "ip-to-dec", [["ip-to-dec", "IP → Decimal"], ["dec-to-ip", "Decimal → IP"]])],
    generate: (o) => {
      const v = String(o.value ?? "").trim();
      if (o.mode === "dec-to-ip") {
        const n = Number(v) >>> 0;
        return [24, 16, 8, 0].map((s) => (n >> s) & 255).join(".");
      }
      const parts = v.split(".").map((x) => Number(x));
      if (parts.length !== 4 || parts.some((n) => !Number.isFinite(n) || n < 0 || n > 255)) return "Invalid IPv4 address.";
      return String(((parts[0] << 24) >>> 0) + (parts[1] << 16) + (parts[2] << 8) + parts[3]);
    },
  }),

  genTool("viewport-calculator", "Viewport Calculator", "developer", {
    tagline: "Pixels to vw/vh units.",
    summary: "Convert pixel values to viewport units for responsive layouts.",
    keywords: ["viewport", "vw", "vh", "responsive", "css units"],
    worksWith: ["code", "none"],
    options: [num("px", "Pixels", 320, { min: 0 }), num("viewport", "Viewport size (px)", 1440, { min: 1 })],
    generate: (o) => {
      const px = Number(o.px) || 0;
      const vp = Number(o.viewport) || 1;
      return `${px}px at ${vp}px viewport = ${((px / vp) * 100).toFixed(4)}vw`;
    },
  }),

  genTool("grid-calculator", "Grid Calculator", "developer", {
    tagline: "Column widths for a grid.",
    summary: "Calculate column widths and gutters for a CSS grid layout.",
    keywords: ["grid calculator", "css grid", "columns", "gutter"],
    worksWith: ["code", "none"],
    options: [num("container", "Container width (px)", 1200, { min: 1 }), num("columns", "Columns", 12, { min: 1, max: 24 }), num("gutter", "Gutter (px)", 24, { min: 0 })],
    generate: (o) => {
      const c = Number(o.container) || 1200;
      const cols = Math.max(1, Number(o.columns) || 12);
      const g = Number(o.gutter) || 0;
      const col = (c - g * (cols - 1)) / cols;
      return [`Container: ${c}px`, `Columns: ${cols}`, `Gutter: ${g}px`, `Column width: ${col.toFixed(2)}px`].join("\n");
    },
  }),

  genTool("golden-ratio", "Golden Ratio Calculator", "developer", {
    tagline: "Phi-based sizes for harmonious layouts.",
    summary: "Calculate golden ratio sizes from a base value.",
    keywords: ["golden ratio", "phi", "design ratio", "1.618"],
    worksWith: ["code", "none"],
    options: [num("base", "Base size", 16, { min: 1 })],
    generate: (o) => {
      const b = Number(o.base) || 16;
      const phi = 1.61803398875;
      const up = [1,2,3,4,5].map((i) => (b * Math.pow(phi, i)).toFixed(2));
      const down = [1,2,3].map((i) => (b / Math.pow(phi, i)).toFixed(2));
      return [`Base: ${b}`, `Larger: ${up.join(", ")}`, `Smaller: ${down.join(", ")}`, `Phi: ${phi}`].join("\n");
    },
  }),

  genTool("clamp-generator", "CSS Clamp Generator", "developer", {
    tagline: "Fluid values with clamp().",
    summary: "Generate a CSS clamp() value for fluid sizing between min and max viewport widths.",
    keywords: ["clamp", "css clamp", "fluid size", "responsive"],
    worksWith: ["code", "none"],
    options: [num("minSize", "Min size (px)", 16, { min: 0 }), num("maxSize", "Max size (px)", 32, { min: 0 }), num("minVw", "Min viewport (px)", 320, { min: 1 }), num("maxVw", "Max viewport (px)", 1200, { min: 1 })],
    generate: (o) => {
      const minS = Number(o.minSize), maxS = Number(o.maxSize), minV = Number(o.minVw), maxV = Number(o.maxVw);
      const slope = (maxS - minS) / (maxV - minV);
      const y = minS - slope * minV;
      return `clamp(${minS}px, ${y.toFixed(4)}px + ${(slope * 100).toFixed(4)}vw, ${maxS}px)`;
    },
  }),
];
