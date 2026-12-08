import yaml from "js-yaml";
import Papa from "papaparse";
import { chk, num, sel, textTool, txt, genTool } from "./helpers";
import type { Tool } from "./types";
import {
  utf8b64, b64decode, toHex, fromHex, toBinary, fromBinary, toUnicodeEscapes,
  fromUnicodeEscapes, escapeHtml, unescapeHtml, bytes,
} from "./str";

const safe = (fn: () => string) => {
  try { return fn(); } catch (e) { return "Error: " + (e as Error).message; }
};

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
];
