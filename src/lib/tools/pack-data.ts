import Papa from "papaparse";
import yaml from "js-yaml";
import { area, chk, genTool, num, sel, textTool, txt } from "./helpers";
import type { Tool } from "./types";

const parse = (s: string) => Papa.parse<Record<string, any>>(s.trim(), { header: true, skipEmptyLines: true, dynamicTyping: true });
const safe = (fn: () => string) => { try { return fn(); } catch (e) { return "Error: " + (e as Error).message; } };

export const dataTools: Tool[] = [
  textTool("csv-analyzer", "CSV Analyzer", "data", {
    tagline: "Column types, statistics and value counts.",
    summary: "Profile a CSV: column types, empty cells, unique values, min, max, mean and the most common values.",
    keywords: ["csv analysis", "profile csv", "data profiler"],
    worksWith: ["csv", "text"],
    options: [num("top", "Value counts to show", 3, { min: 1, max: 10 })],
    placeholder: "name,age,city\nAda,36,Paris\nLin,41,Oslo",
    run: (s, o) => safe(() => {
      const res = parse(s);
      const rows = res.data;
      const cols = res.meta.fields ?? [];
      const out: string[] = [`${rows.length} rows · ${cols.length} columns\n`];
      for (const c of cols) {
        const vals = rows.map((r) => r[c]).filter((v) => v !== "" && v !== null && v !== undefined);
        const nums = vals.map(Number).filter((n) => Number.isFinite(n));
        const isNum = vals.length > 0 && nums.length === vals.length;
        const empty = rows.length - vals.length;
        const uniq = new Set(vals.map(String)).size;
        out.push(`■ ${c}`);
        out.push(`  type ${isNum ? "number" : "text"} · ${uniq} unique · ${empty} empty`);
        if (isNum) {
          const sum = nums.reduce((a, b) => a + b, 0);
          out.push(`  min ${Math.min(...nums)} · max ${Math.max(...nums)} · mean ${(sum / nums.length).toFixed(2)}`);
        } else {
          const counts = new Map<string, number>();
          vals.forEach((v) => counts.set(String(v), (counts.get(String(v)) ?? 0) + 1));
          const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, o.top);
          out.push(`  top: ${top.map(([v, n]) => `${v} (${n})`).join(", ")}`);
        }
        out.push("");
      }
      return out.join("\n");
    }),
  }),

  textTool("csv-cleaner", "CSV Cleaner", "data", {
    tagline: "Trim, dedupe and tidy a messy export.",
    summary: "Clean a CSV by trimming cells, removing empty rows, dropping duplicate rows and fixing header names.",
    keywords: ["clean csv", "tidy csv"],
    worksWith: ["csv", "text"],
    options: [chk("trim", "Trim cells", true), chk("headers", "Clean header names", true), chk("dedupe", "Remove duplicate rows", true), chk("empty", "Drop empty rows", true)],
    run: (s, o) => safe(() => {
      const res = parse(s);
      let cols = res.meta.fields ?? [];
      let rows = res.data;
      if (o.headers) cols = cols.map((c) => c.trim().replace(/\s+/g, "_").toLowerCase());
      if (o.trim) rows = rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "string" ? v.trim() : v])));
      if (o.empty) rows = rows.filter((r) => Object.values(r).some((v) => v !== "" && v !== null && v !== undefined));
      if (o.dedupe) { const seen = new Set<string>(); rows = rows.filter((r) => { const k = JSON.stringify(cols.map((c) => r[c])); if (seen.has(k)) return false; seen.add(k); return true; }); }
      return Papa.unparse(rows, { columns: cols });
    }),
  }),

  textTool("csv-sort", "CSV Sort", "data", {
    tagline: "Sort rows by any column.",
    summary: "Sort CSV rows by a column, numerically or alphabetically, ascending or descending.",
    keywords: ["sort csv", "order rows"],
    worksWith: ["csv", "text"],
    options: [txt("column", "Column name", ""), sel("dir", "Direction", "asc", [["asc", "Ascending"], ["desc", "Descending"]]), chk("numeric", "Numeric sort", false)],
    run: (s, o) => safe(() => {
      const res = parse(s);
      const rows = [...res.data];
      if (!o.column) return "Enter a column name.";
      rows.sort((a, b) => {
        const x = a[o.column], y = b[o.column];
        const r = o.numeric ? Number(x) - Number(y) : String(x ?? "").localeCompare(String(y ?? ""));
        return o.dir === "asc" ? r : -r;
      });
      return Papa.unparse(rows, { columns: res.meta.fields });
    }),
  }),

  textTool("csv-dedupe", "CSV Deduplicate", "data", {
    tagline: "Drop repeated rows, or find them.",
    summary: "Find and remove duplicate rows in a CSV, using all columns or a chosen key column.",
    keywords: ["dedupe csv", "duplicate rows"],
    worksWith: ["csv", "text"],
    options: [txt("key", "Key column (blank = all)", ""), chk("remove", "Remove duplicates", true), chk("count", "Add a duplicate count column", false)],
    run: (s, o) => safe(() => {
      const res = parse(s);
      const cols = res.meta.fields ?? [];
      const keyCols = o.key && cols.includes(o.key) ? [o.key] : cols;
      const counts = new Map<string, number>();
      res.data.forEach((r) => { const k = JSON.stringify(keyCols.map((c) => r[c])); counts.set(k, (counts.get(k) ?? 0) + 1); });
      let rows = res.data;
      if (o.remove) { const seen = new Set<string>(); rows = rows.filter((r) => { const k = JSON.stringify(keyCols.map((c) => r[c])); if (seen.has(k)) return false; seen.add(k); return true; }); }
      if (o.count) rows = rows.map((r) => ({ ...r, duplicate_count: counts.get(JSON.stringify(keyCols.map((c) => r[c]))) ?? 1 }));
      return Papa.unparse(rows, { columns: [...cols, ...(o.count ? ["duplicate_count"] : [])] });
    }),
  }),

  textTool("csv-column-split", "CSV Column Splitter", "data", {
    tagline: "Split one column into several by a delimiter.",
    summary: "Split a CSV column into multiple columns by a delimiter, with optional header names.",
    keywords: ["split column", "csv columns"],
    worksWith: ["csv", "text"],
    options: [txt("column", "Column to split", ""), txt("delimiter", "Delimiter", " "), txt("names", "New header names (comma separated)", "part1,part2")],
    run: (s, o) => safe(() => {
      const res = parse(s);
      const cols = res.meta.fields ?? [];
      if (!o.column || !cols.includes(o.column)) return "Enter a column name that exists.";
      const names = String(o.names).split(",").map((x) => x.trim()).filter(Boolean);
      const rows = res.data.map((r) => {
        const parts = String(r[o.column] ?? "").split(o.delimiter);
        const extra: Record<string, any> = {};
        parts.forEach((p, i) => { extra[names[i] ?? `${o.column}_${i + 1}`] = p; });
        return { ...r, ...extra };
      });
      return Papa.unparse(rows, { columns: [...cols, ...names] });
    }),
  }),

  textTool("csv-filter", "CSV Filter", "data", {
    tagline: "Keep rows that match a column value.",
    summary: "Filter CSV rows by a column value, with contains, equals and comparison modes.",
    keywords: ["filter csv", "search csv"],
    worksWith: ["csv", "text"],
    options: [txt("column", "Column", ""), txt("value", "Value", ""), sel("mode", "Match", "contains", [["contains", "Contains"], ["equals", "Equals"], ["not", "Does not contain"], ["gt", "Greater than"], ["lt", "Less than"]])],
    run: (s, o) => safe(() => {
      const res = parse(s);
      if (!o.column) return "Enter a column name.";
      const rows = res.data.filter((r) => {
        const v = String(r[o.column] ?? "").toLowerCase();
        const q = String(o.value).toLowerCase();
        if (o.mode === "equals") return v === q;
        if (o.mode === "not") return !v.includes(q);
        if (o.mode === "gt") return Number(r[o.column]) > Number(o.value);
        if (o.mode === "lt") return Number(r[o.column]) < Number(o.value);
        return v.includes(q);
      });
      return Papa.unparse(rows, { columns: res.meta.fields });
    }),
  }),

  textTool("csv-to-sql", "CSV to SQL INSERT", "data", {
    tagline: "Turn a CSV into INSERT statements.",
    summary: "Convert CSV rows into SQL INSERT statements for any table name.",
    keywords: ["csv to sql", "insert statements"],
    worksWith: ["csv", "code", "text"],
    options: [txt("table", "Table name", "my_table"), chk("create", "Include CREATE TABLE", false)],
    run: (s, o) => safe(() => {
      const res = parse(s);
      const cols = res.meta.fields ?? [];
      const q = (v: any) => (v === null || v === undefined || v === "" ? "NULL" : typeof v === "number" ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
      const head = o.create ? `CREATE TABLE ${o.table} (\n${cols.map((c) => `  ${c} TEXT`).join(",\n")}\n);\n\n` : "";
      return head + res.data.map((r) => `INSERT INTO ${o.table} (${cols.join(", ")}) VALUES (${cols.map((c) => q(r[c])).join(", ")});`).join("\n");
    }),
  }),

  textTool("json-keys", "JSON Keys", "data", {
    tagline: "List every key path in a JSON object.",
    summary: "Extract all key paths from a nested JSON object or array.",
    keywords: ["json keys", "json paths"],
    worksWith: ["json", "code", "text"],
    run: (s) => safe(() => {
      const out: string[] = [];
      const walk = (v: any, path: string) => {
        if (Array.isArray(v)) { if (!v.length) out.push(path + " []"); v.forEach((x, i) => walk(x, `${path}[${i}]`)); }
        else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => walk(x, path ? `${path}.${k}` : k));
        else out.push(`${path}  (${v === null ? "null" : typeof v})`);
      };
      walk(JSON.parse(s), "");
      return out.join("\n");
    }),
  }),

  textTool("json-merge", "JSON Merge", "data", {
    tagline: "Deep-merge two JSON objects.",
    summary: "Deep merge two JSON objects, with later values winning on conflict.",
    keywords: ["merge json", "combine json"],
    worksWith: ["json", "code", "text"],
    placeholder: '{"a":1}\n---\n{"b":2}',
    run: (s) => safe(() => {
      const [a, b] = s.split(/^---$/m).map((x) => JSON.parse(x));
      const merge = (x: any, y: any): any => {
        if (Array.isArray(x) && Array.isArray(y)) return [...x, ...y];
        if (x && y && typeof x === "object" && typeof y === "object") {
          const out: any = { ...x };
          for (const k of Object.keys(y)) out[k] = k in out ? merge(out[k], y[k]) : y[k];
          return out;
        }
        return y === undefined ? x : y;
      };
      return JSON.stringify(merge(a, b), null, 2);
    }),
  }),

  textTool("json-flatten", "JSON Flatten", "data", {
    tagline: "Turn nested JSON into flat key paths.",
    summary: "Flatten a nested JSON object into a single-level object of dotted key paths.",
    keywords: ["flatten json", "json to flat"],
    worksWith: ["json", "code", "text"],
    options: [txt("sep", "Path separator", ".")],
    run: (s, o) => safe(() => {
      const out: Record<string, any> = {};
      const walk = (v: any, path: string) => {
        if (v && typeof v === "object" && !Array.isArray(v)) Object.entries(v).forEach(([k, x]) => walk(x, path ? path + o.sep + k : k));
        else out[path] = v;
      };
      walk(JSON.parse(s), "");
      return JSON.stringify(out, null, 2);
    }),
  }),

  textTool("csv-to-tsv", "CSV to TSV", "data", {
    tagline: "Comma-separated in, tab-separated out.",
    summary: "Convert CSV to tab-separated values so it pastes cleanly into spreadsheets and Linux tools.",
    keywords: ["csv to tsv", "tab separated"],
    worksWith: ["csv", "text"],
    options: [chk("header", "Keep header row", true)],
    run: (s, o) => safe(() => Papa.unparse(parse(s).data, { delimiter: "\t", header: !!o.header })),
  }),

  textTool("tsv-to-csv", "TSV to CSV", "data", {
    tagline: "Tab-separated in, proper CSV out.",
    summary: "Convert tab-separated values (pasted from Excel or Sheets) into clean CSV with quoting.",
    keywords: ["tsv to csv", "tab separated"],
    worksWith: ["csv", "text"],
    options: [chk("header", "First row is a header", true)],
    run: (s, o) => safe(() => {
      const res = Papa.parse(s.trim(), { delimiter: "\t", header: !!o.header, skipEmptyLines: true, dynamicTyping: true });
      return Papa.unparse(res.data as any, { header: !!o.header, columns: o.header ? res.meta.fields : undefined });
    }),
  }),

  textTool("csv-to-markdown", "CSV to Markdown Table", "data", {
    tagline: "A spreadsheet table, ready for your README.",
    summary: "Convert CSV into a GitHub-flavoured Markdown table with escaped pipes.",
    keywords: ["csv to markdown", "markdown table"],
    worksWith: ["csv", "code", "text"],
    run: (s) => safe(() => {
      const res = parse(s);
      const cols = res.meta.fields ?? [];
      if (!cols.length) return "";
      const esc = (v: any) => String(v ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
      const line = (cells: string[]) => `| ${cells.join(" | ")} |`;
      return [line(cols), line(cols.map(() => "---")), ...res.data.map((r) => line(cols.map((c) => esc(r[c]))))].join("\n");
    }),
  }),

  textTool("json-lines-converter", "JSON Lines Converter", "data", {
    tagline: "JSONL (one object per line) ↔ JSON array.",
    summary: "Convert between JSON Lines — one JSON object per line, as in logs and datasets — and a regular JSON array.",
    keywords: ["jsonl", "json lines", "ndjson"],
    worksWith: ["json", "code", "text"],
    options: [sel("mode", "Direction", "toArray", [["toArray", "JSON Lines → Array"], ["toLines", "Array → JSON Lines"]])],
    placeholder: '{"a":1}\n{"a":2}',
    run: (s, o) => safe(() => {
      if (o.mode === "toLines") {
        const v = JSON.parse(s);
        const arr = Array.isArray(v) ? v : [v];
        return arr.map((x) => JSON.stringify(x)).join("\n");
      }
      const rows = s.split("\n").filter((l) => l.trim()).map((l) => JSON.parse(l));
      return JSON.stringify(rows, null, 2);
    }),
  }),

  textTool("json-array-dedupe", "JSON Array Dedupe", "data", {
    tagline: "Remove duplicate items from a JSON array.",
    summary: "Deduplicate a JSON array by exact value, or by the value of one field when items are objects.",
    keywords: ["dedupe json array", "unique json"],
    worksWith: ["json", "code"],
    options: [txt("key", "Dedupe by field (objects; blank = whole item)", "")],
    run: (s, o) => safe(() => {
      const v = JSON.parse(s);
      if (!Array.isArray(v)) throw new Error("Top-level value must be an array.");
      const seen = new Set<string>();
      const out = v.filter((item) => {
        const key = String(o.key ?? "").trim()
          ? JSON.stringify(item && typeof item === "object" ? (item as any)[String(o.key).trim()] : item)
          : JSON.stringify(item);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      return JSON.stringify(out, null, 2);
    }),
  }),

  textTool("json-filter-keys", "JSON Key Filter", "data", {
    tagline: "Keep or drop chosen keys from objects.",
    summary: "Keep only a list of keys — or remove them — at the top level of a JSON object or each object in an array.",
    keywords: ["filter json keys", "pick keys", "omit keys"],
    worksWith: ["json", "code"],
    options: [txt("keys", "Keys (comma separated)", "name, email"), sel("mode", "Mode", "keep", [["keep", "Keep only these"], ["remove", "Remove these"]])],
    run: (s, o) => safe(() => {
      const keys = String(o.keys ?? "").split(",").map((x) => x.trim()).filter(Boolean);
      const apply = (item: any) => {
        if (!item || typeof item !== "object" || Array.isArray(item)) return item;
        const out: Record<string, any> = {};
        for (const [k, v] of Object.entries(item)) {
          const has = keys.includes(k);
          if (o.mode === "keep" ? has : !has) out[k] = v;
        }
        return out;
      };
      const v = JSON.parse(s);
      return JSON.stringify(Array.isArray(v) ? v.map(apply) : apply(v), null, 2);
    }),
  }),

  textTool("csv-transpose", "CSV Transpose", "data", {
    tagline: "Swap rows and columns around.",
    summary: "Transpose a CSV table: rows become columns and columns become rows, padding short rows with blanks.",
    keywords: ["transpose csv", "swap rows columns"],
    worksWith: ["csv", "text"],
    run: (s) => safe(() => {
      const res = Papa.parse(s.trim(), { header: false, skipEmptyLines: true });
      const grid = res.data as string[][];
      const cols = Math.max(...grid.map((r) => r.length), 0);
      const out: string[][] = Array.from({ length: cols }, (_, c) => grid.map((r) => r[c] ?? ""));
      return Papa.unparse(out);
    }),
  }),

  textTool("csv-concat", "CSV Concatenate", "data", {
    tagline: "Stack two CSVs into one.",
    summary: "Concatenate two CSV documents (separated by a line with just ---), aligning columns by header name.",
    keywords: ["merge csv", "combine csv", "append csv"],
    worksWith: ["csv", "text"],
    placeholder: "a,b\n1,2\n---\na,b\n3,4",
    run: (s) => safe(() => {
      const parts = s.split(/^---$/m);
      if (parts.length < 2) return "Separate the two CSVs with a line containing only ---.";
      const parsed = parts.map((p) => parse(p.trim()));
      const cols: string[] = [];
      for (const p of parsed) for (const c of p.meta.fields ?? []) if (!cols.includes(c)) cols.push(c);
      const rows = parsed.flatMap((p) => p.data.map((r) => Object.fromEntries(cols.map((c) => [c, r[c] ?? ""]))));
      return Papa.unparse(rows, { columns: cols });
    }),
  }),

  textTool("csv-head-tail", "CSV Head & Tail", "data", {
    tagline: "The first or last N rows of a CSV.", 
    summary: "Extract the first (head) or last (tail) rows of a CSV, keeping the header intact.",
    keywords: ["csv head", "csv tail", "first rows csv"],
    worksWith: ["csv", "text"],
    options: [sel("mode", "Take", "head", [["head", "First rows (head)"], ["tail", "Last rows (tail)"]]), num("n", "How many", 10, { min: 1, max: 100000 })],
    run: (s, o) => safe(() => {
      const res = parse(s);
      const n = Math.max(0, Math.floor(Number(o.n ?? 10)));
      const rows = o.mode === "tail" ? res.data.slice(-n) : res.data.slice(0, n);
      return Papa.unparse(rows, { columns: res.meta.fields });
    }),
  }),

  textTool("json-to-sql", "JSON to SQL INSERT", "data", {
    tagline: "Turn a JSON array into INSERT statements.", 
    summary: "Convert a JSON array of objects into SQL INSERT statements for a table of your naming.",
    keywords: ["json to sql", "insert statements from json"],
    worksWith: ["json", "code", "text"],
    options: [txt("table", "Table name", "my_table"), chk("create", "Include CREATE TABLE", false)],
    run: (s, o) => safe(() => {
      const v = JSON.parse(s);
      const rows = (Array.isArray(v) ? v : [v]).filter((r) => r && typeof r === "object");
      if (!rows.length) return "";
      const cols: string[] = [];
      rows.forEach((r) => Object.keys(r).forEach((k) => { if (!cols.includes(k)) cols.push(k); }));
      const q = (x: any) => (x === null || x === undefined ? "NULL" : typeof x === "number" || typeof x === "boolean" ? String(x) : `'${String(x).replace(/'/g, "''")}'`);
      const head = o.create ? `CREATE TABLE ${o.table} (\n${cols.map((c) => `  ${c} TEXT`).join(",\n")}\n);\n\n` : "";
      return head + rows.map((r) => `INSERT INTO ${o.table} (${cols.join(", ")}) VALUES (${cols.map((c) => q(r[c])).join(", ")});`).join("\n");
    }),
  }),

  textTool("yaml-to-csv", "YAML to CSV", "data", {
    tagline: "A list of YAML objects becomes a table.", 
    summary: "Convert a YAML sequence of objects into CSV with automatic column detection.",
    keywords: ["yaml to csv", "convert yaml"],
    worksWith: ["code", "csv", "text"],
    run: (s) => safe(() => {
      const v = yaml.load(s) as any;
      const rows = (Array.isArray(v) ? v : [v]).filter((r) => r && typeof r === "object");
      if (!rows.length) return "";
      const cols: string[] = [];
      rows.forEach((r) => Object.keys(r).forEach((k) => { if (!cols.includes(k)) cols.push(k); }));
      return Papa.unparse({
        fields: cols,
        data: rows.map((r) => cols.map((c) => {
          const x = r[c];
          return x && typeof x === "object" ? JSON.stringify(x) : x ?? "";
        })),
      });
    }),
  }),

  textTool("csv-to-yaml", "CSV to YAML", "data", {
    tagline: "A table becomes a YAML list of objects.", 
    summary: "Convert CSV into YAML — a sequence of objects, one per row.",
    keywords: ["csv to yaml", "convert csv"],
    worksWith: ["csv", "code", "text"],
    run: (s) => safe(() => yaml.dump(parse(s).data, { indent: 2, lineWidth: 120 })),
  }),

  textTool("xml-to-csv", "XML to CSV", "data", {
    tagline: "Rows of repeated XML elements become a table.", 
    summary: "Convert XML whose root contains repeated elements (like <item> rows) into CSV, using child tags as columns.",
    keywords: ["xml to csv", "convert xml table"],
    worksWith: ["code", "csv", "text"],
    run: (s) => safe(() => {
      if (typeof DOMParser === "undefined") return "XML parsing needs a browser window.";
      const doc = new DOMParser().parseFromString(s, "text/xml");
      if (doc.querySelector("parsererror")) throw new Error("That does not look like valid XML.");
      const root = doc.documentElement;
      const rowEls = Array.from(root.children);
      if (!rowEls.length) return "";
      const cols: string[] = [];
      for (const row of rowEls) for (const child of Array.from(row.children)) if (!cols.includes(child.tagName)) cols.push(child.tagName);
      const withText = cols.length === 0;
      const rows = rowEls.map((row) => {
        const obj: Record<string, string> = {};
        if (withText) obj.value = (row.textContent ?? "").trim();
        for (const child of Array.from(row.children)) obj[child.tagName] = (child.textContent ?? "").trim();
        return obj;
      });
      const finalCols = withText ? ["value"] : cols;
      return Papa.unparse(rows.map((r) => finalCols.map((c) => r[c] ?? "")), { header: true, columns: finalCols });
    }),
  }),

  textTool("markdown-to-csv", "Markdown Table to CSV", "data", {
    tagline: "Turn a Markdown table back into CSV.",
    summary: "Convert a GitHub-flavoured Markdown table into CSV, skipping the separator row and unescaping pipes.",
    keywords: ["markdown table to csv", "md to csv"],
    worksWith: ["code", "csv", "text"],
    run: (s) => safe(() => {
      const rows = s
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.startsWith("|") && l.endsWith("|"))
        .map((l) => l.slice(1, -1).split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, "|")))
        .filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c.replace(/\s/g, ""))));
      if (!rows.length) return "";
      return Papa.unparse(rows);
    }),
  }),

  textTool("json-unflatten", "JSON Unflatten", "data", {
    tagline: "Join dotted keys into nested JSON.",
    summary: "Turn flat dotted keys like address.city into real nested JSON objects.",
    keywords: ["json unflatten", "json nested", "json deep", "json keys"],
    worksWith: ["text", "json"],
    run: (s) => {
      const root: Record<string, any> = {};
      const src = s.split("\n").map((l) => l.trim()).filter(Boolean);
      const parseVal = (v: string) => { try { return JSON.parse(v); } catch { return v; } };
      const setDeep = (obj: Record<string, any>, keys: string[], v: any) => {
        if (keys.length === 1) { obj[keys[0]] = v; return obj; }
        if (typeof obj[keys[0]] !== "object" || obj[keys[0]] === null) obj[keys[0]] = {};
        return setDeep(obj[keys[0]], keys.slice(1), v);
      };
      for (const l of src) {
        const i = l.indexOf(":");
        if (i < 0) continue;
        const keys = l.slice(0, i).trim().split(".").filter(Boolean);
        const v = parseVal(l.slice(i + 1).trim());
        setDeep(root, keys, v);
      }
      return JSON.stringify(root, null, 2);
    },
  }),

  textTool("json-diff", "JSON Diff", "data", {
    tagline: "See exactly what changed between two JSON docs.",
    summary: "Compare two JSON documents and list added, removed and changed paths.",
    keywords: ["json diff", "json compare", "json compare", "json difference", "json compare"],
    worksWith: ["text", "json"],
    options: [txt("a", "First JSON", "{\"a\":1,\"b\":{\"c\":2}}"), txt("b", "Second JSON", "{\"a\":2,\"b\":{\"c\":3,\"d\":4}}")],
    run: (s, o) => {
      const a = String(o.a ?? "");
      const b = String(o.b ?? "");
      let A: any; let B: any;
      try { A = JSON.parse(a || "{}"); } catch { return "First input is not valid JSON."; }
      try { B = JSON.parse(b || "{}"); } catch { return "Second input is not valid JSON."; }
      const out: string[] = [];
      const walk = (path: string, va: any, vb: any) => {
        const same = JSON.stringify(va) === JSON.stringify(vb);
        if (same) return;
        if (Array.isArray(va) && Array.isArray(vb)) {
          if (va.length !== vb.length) out.push(`${path}: array length ${va.length} → ${vb.length}`);
          const n = Math.max(va.length, vb.length);
          for (let i = 0; i < n; i++) walk(`${path}[${i}]`, va[i] ?? null, vb[i] ?? null);
          return;
        }
        if (typeof va === "object" && typeof vb === "object" && va !== null && vb !== null && !Array.isArray(va) && !Array.isArray(vb)) {
          const ak = Object.keys(va); const bk = Object.keys(vb);
          for (const k of ak) if (!(k in (vb as any))) out.push(`${path}.${k}: removed ${JSON.stringify((va as any)[k])}`);
          for (const k of bk) if (!(k in (va as any))) out.push(`${path}.${k}: added ${JSON.stringify((vb as any)[k])}`);
          for (const k of ak) if (k in (vb as any)) walk(`${path}.${k}`, (va as any)[k], (vb as any)[k]);
          return;
        }
        out.push(`${path}: ${JSON.stringify(va)} → ${JSON.stringify(vb)}`);
      };
      walk("$", A, B);
      return out.length ? out.join("\n") : "No differences — the two documents match.";
    },
  }),

  genTool("mock-data-generator", "Mock Data Generator", "data", {
    tagline: "Random JSON records for testing.",
    summary: "Generate a random JSON array of mock records — ids, names, emails, scores — ready for dev and tests.",
    keywords: ["mock data", "fake data", "test data", "mock json", "faker"],
    worksWith: ["json", "code", "none"],
    options: [num("count", "Records", 5, { min: 1, max: 200 })],
    generate: (o) => {
      const n = Math.max(1, Math.min(200, Math.round(Number(o.count) || 5)));
      const cities = ["Berlin", "Lisbon", "Tokyo", "Nairobi", "Toronto"];
      const rows = Array.from({ length: n }, (_, i) => ({
        id: i + 1,
        name: `User ${i + 1}`,
        email: `user${i + 1}@example.com`,
        age: Math.floor(Math.random() * 60) + 18,
        city: cities[i % cities.length],
        score: Math.round(Math.random() * 100) / 10,
        active: Math.random() > 0.5,
      }));
      return JSON.stringify(rows, null, 2);
    },
  }),

  textTool("csv-validator", "CSV Validator", "data", {
    tagline: "Catch ragged rows and bad values.",
    summary: "Check a CSV for ragged rows, empty headers and obvious type problems before you trust it.",
    keywords: ["csv validator", "csv check", "csv lint", "csv quality"],
    worksWith: ["text", "csv"],
    options: [chk("empty", "Allow empty cells", true)],
    run: (s, o) => {
      const rows = s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parsed = rows.map((l) => l.split(",").map((c) => c.trim()));
      const header = parsed[0] ?? [];
      const ragged = parsed.slice(1).filter((r) => r.length !== header.length);
      const emptyCells = parsed.slice(1).flat().filter((c) => !c && !o.empty);
      return [
        `Rows           ${parsed.length - 1}`,
        `Columns        ${header.length}`,
        `Ragged rows    ${ragged.length}`,
        `Empty headers  ${header.filter((h) => !h).length}`,
        ...(ragged.length ? [`Problem:`, ...ragged.slice(0, 5).map((r, i) => `  row ${i + 2}: ${r.join(", ")}`)] : []),
      ].join("\n");
    },
  }),

  textTool("csv-delimiter-converter", "CSV Delimiter Converter", "data", {
    tagline: "Comma, semicolon, tab or pipe — one click.",
    summary: "Convert CSV between comma, semicolon, tab and pipe delimiters without losing data.",
    keywords: ["csv delimiter", "csv separator", "csv semicolon", "csv tab", "csv pipe"],
    worksWith: ["text", "csv"],
    options: [sel("from", "From", "comma", [["comma", "Comma"], ["semicolon", "Semicolon"], ["tab", "Tab"], ["pipe", "Pipe"]]), sel("to", "To", "semicolon", [["comma", "Comma"], ["semicolon", "Semicolon"], ["tab", "Tab"], ["pipe", "Pipe"]])],
    run: (s, o) => {
      const from = String(o.from ?? "comma");
      const to = String(o.to ?? "semicolon");
      if (from === to) return String(s);
      return String(s).split(/\r?\n/).map((l) => (l ? l.split(from).join(to) : l)).join("\n");
    },
  }),


  genTool("mock-csv", "Mock CSV Generator", "data", {
    tagline: "Fake tabular data for testing.",
    summary: "Generate a realistic CSV file with names, emails and numbers for demos and tests.",
    keywords: ["mock csv", "fake csv", "sample csv", "generate csv", "test data"],
    worksWith: ["csv", "none"],
    options: [num("rows", "Rows", 10, { min: 1, max: 200 })],
    generate: (o) => {
      const n = Math.max(1, Math.min(200, Number(o.rows) || 10));
      const first = ["Ali","Sara","Omar","Lina","Hassan","Mina","Zara","Yusuf","Noor","Leo"];
      const last = ["Khan","Ahmed","Mirza","Shah","Raza","Malik","Iqbal","Baig","Syed","Dar"];
      const lines = ["id,first_name,last_name,email,age,score"];
      for (let i = 1; i <= n; i++) {
        const f = first[(i - 1) % first.length];
        const l = last[(i * 3) % last.length];
        lines.push(`${i},${f},${l},${f.toLowerCase()}.${l.toLowerCase()}@example.com,${20 + (i % 30)},${(Math.random() * 100).toFixed(1)}`);
      }
      return lines.join("\n");
    },
  }),


  textTool("json-sort-keys", "JSON Sort Keys", "data", {
    tagline: "Sort JSON object keys alphabetically.",
    summary: "Recursively sort keys in a JSON object for stable diffs and clean output.",
    keywords: ["json sort keys", "sort json", "json keys"],
    worksWith: ["json", "code"],
    run: (s) => {
      try {
        const sort = (v: any): any => {
          if (Array.isArray(v)) return v.map(sort);
          if (v && typeof v === "object") return Object.keys(v).sort().reduce((acc: any, k) => { acc[k] = sort(v[k]); return acc; }, {});
          return v;
        };
        return JSON.stringify(sort(JSON.parse(String(s ?? ""))), null, 2);
      } catch (e) { return "Invalid JSON: " + (e as Error).message; }
    },
  }),

  textTool("json-path", "JSON Path Extractor", "data", {
    tagline: "Pull a value out of JSON by path.",
    summary: "Extract a value from JSON using a simple dot path like data.users[0].name.",
    keywords: ["json path", "jsonpath", "json extract", "json query"],
    worksWith: ["json", "code"],
    options: [txt("path", "Path (dot notation)", "data.users[0].name")],
    run: (s, o) => {
      try {
        const obj = JSON.parse(String(s ?? ""));
        const path = String(o.path ?? "").trim().replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
        let cur: any = obj;
        for (const k of path) cur = cur?.[k];
        if (cur === undefined) return "Path not found.";
        return typeof cur === "string" ? cur : JSON.stringify(cur, null, 2);
      } catch (e) { return "Invalid JSON: " + (e as Error).message; }
    },
  }),

  textTool("json-schema", "JSON Schema Generator", "data", {
    tagline: "Infer a schema from JSON.",
    summary: "Generate a simple JSON Schema from a sample JSON value.",
    keywords: ["json schema", "schema generator", "json"],
    worksWith: ["json", "code"],
    run: (s) => {
      try {
        const v = JSON.parse(String(s ?? ""));
        const infer = (x: any): any => {
          if (x === null) return { type: "null" };
          if (Array.isArray(x)) return { type: "array", items: x.length ? infer(x[0]) : {} };
          if (typeof x === "object") {
            const props: any = {}; const req: string[] = [];
            for (const [k, val] of Object.entries(x)) { props[k] = infer(val); req.push(k); }
            return { type: "object", properties: props, required: req };
          }
          return { type: typeof x };
        };
        return JSON.stringify(infer(v), null, 2);
      } catch (e) { return "Invalid JSON: " + (e as Error).message; }
    },
  }),

  textTool("json-viewer", "JSON Viewer", "data", {
    tagline: "Pretty-print and inspect JSON.",
    summary: "Format JSON with indentation for easy reading.",
    keywords: ["json viewer", "json pretty", "json format"],
    worksWith: ["json", "code"],
    run: (s) => {
      try { return JSON.stringify(JSON.parse(String(s ?? "")), null, 2); }
      catch (e) { return "Invalid JSON: " + (e as Error).message; }
    },
  }),

  genTool("yaml-json", "YAML to JSON", "data", {
    tagline: "Convert YAML into JSON.",
    summary: "Parse YAML and output formatted JSON.",
    keywords: ["yaml to json", "yaml json", "convert yaml"],
    worksWith: ["code", "text"],
    options: [area("yaml", "YAML", "name: Kitforge\ntools: 516\n")],
    generate: (o) => {
      try {
        // simple YAML subset parser: key: value lines
        const lines = String(o.yaml ?? "").split("\n");
        const obj: any = {};
        for (const line of lines) {
          const m = line.match(/^([A-Za-z0-9_-]+):\s*(.*)$/);
          if (!m) continue;
          const k = m[1]; let v: any = m[2].trim();
          if (v === "true") v = true; else if (v === "false") v = false; else if (v !== "" && !Number.isNaN(Number(v))) v = Number(v);
          obj[k] = v;
        }
        return JSON.stringify(obj, null, 2);
      } catch (e) { return "Could not parse YAML: " + (e as Error).message; }
    },
  }),

  genTool("mock-json", "Mock JSON Generator", "data", {
    tagline: "Fake JSON data for testing.",
    summary: "Generate sample JSON arrays of users for demos and tests.",
    keywords: ["mock json", "fake json", "sample json", "test data"],
    worksWith: ["json", "none"],
    options: [num("count", "Items", 5, { min: 1, max: 100 })],
    generate: (o) => {
      const n = Math.max(1, Math.min(100, Number(o.count) || 5));
      const first = ["Ali","Sara","Omar","Lina","Hassan","Mina","Zara","Yusuf","Noor","Leo"];
      const arr = Array.from({ length: n }, (_, i) => ({ id: i + 1, name: `${first[i % first.length]} ${i + 1}`, email: `user${i + 1}@example.com`, active: i % 3 !== 0 }));
      return JSON.stringify(arr, null, 2);
    },
  }),


  genTool("json-studio", "JSON Studio", "data", {
    tagline: "Format, minify or sort JSON.",
    summary: "A quick JSON workspace: pretty-print, minify, or sort keys.",
    keywords: ["json studio", "json tool", "json format", "json"],
    worksWith: ["json", "code"],
    options: [area("json", "JSON", '{"b":2,"a":1}'), sel("mode", "Mode", "pretty", [["pretty", "Pretty print"], ["minify", "Minify"], ["sort", "Sort keys"]])],
    generate: (o) => {
      try {
        const v = JSON.parse(String(o.json ?? ""));
        if (o.mode === "minify") return JSON.stringify(v);
        const sort = (x: any): any => Array.isArray(x) ? x.map(sort) : x && typeof x === "object" ? Object.keys(x).sort().reduce((a: any, k) => { a[k] = sort(x[k]); return a; }, {}) : x;
        return JSON.stringify(o.mode === "sort" ? sort(v) : v, null, 2);
      } catch (e) { return "Invalid JSON: " + (e as Error).message; }
    },
  }),
];
