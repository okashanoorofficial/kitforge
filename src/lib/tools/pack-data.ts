import Papa from "papaparse";
import { chk, num, sel, textTool, txt } from "./helpers";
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
];
