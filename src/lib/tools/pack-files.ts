import { area, chk, num, sel, textTool, tool, txt } from "./helpers";
import type { Tool } from "./types";

export const fileTools: Tool[] = [
  tool("file-inspector", "File Inspector", "files", {
    tagline: "Type, size, signature and checksum for any file.",
    summary:
      "Inspect any file locally: detected type from its magic bytes, exact size, SHA-256 checksum and a hex preview.",
    keywords: ["file inspector", "file type", "sha256", "hex"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "info",
  }),

  tool("file-type-detector", "File Type Detector", "files", {
    tagline: "Identify a file by its contents, not its name.",
    summary: "Detect a file's real type from its magic bytes, even if the extension is missing or wrong.",
    keywords: ["file type", "mime type", "magic bytes"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
  }),

  tool("checksum", "File Checksum", "files", {
    tagline: "SHA-256, SHA-1 and SHA-512 for a file.",
    summary: "Calculate SHA-256, SHA-1 and SHA-512 checksums for any file without uploading it.",
    keywords: ["checksum", "sha256 file", "hash file"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
  }),

  tool("file-size-analyzer", "File Size Analyzer", "files", {
    tagline: "Compare sizes across a group of files.",
    summary: "Drop a group of files and see each one's size, type and share of the total.",
    keywords: ["file size", "largest files"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "info",
    multi: true,
  }),

  tool("zip-create", "ZIP Creator", "files", {
    tagline: "Bundle files into a ZIP archive.",
    summary: "Bundle any number of files into a single ZIP archive, with optional compression level.",
    keywords: ["zip", "create zip", "archive"],
    worksWith: ["file"],
    kind: "custom",
    ui: "zip",
    multi: true,
    output: "zip",
    options: [num("level", "Compression level (0–9)", 6, { min: 0, max: 9 }), chk("dirs", "Keep folder names", true)],
  }),

  tool("zip-extract", "ZIP Extractor", "files", {
    tagline: "Browse a ZIP and extract selected files.",
    summary: "Open a ZIP archive in the browser, list its contents and download individual files.",
    keywords: ["unzip", "extract zip", "open zip"],
    worksWith: ["file"],
    kind: "custom",
    ui: "unzip",
  }),

  tool("batch-images", "Batch Image Processor", "files", {
    tagline: "Resize, convert and compress many images to a ZIP.",
    summary: "Process dozens of images in one pass — resize, convert and compress them into a ZIP.",
    keywords: ["batch images", "bulk resize", "bulk convert"],
    worksWith: ["image"],
    kind: "custom",
    ui: "image",
    multi: true,
    output: "zip",
    options: [
      sel("format", "Output", "auto", [["auto", "Keep format"], ["jpeg", "JPEG"], ["webp", "WebP"], ["png", "PNG"]]),
      num("quality", "Quality", 80, { min: 10, max: 100 }),
      num("width", "Max width (0 = keep)", 1600, { min: 0, max: 8000 }),
    ],
  }),

  tool("file-to-base64", "File to Base64", "files", {
    tagline: "Any file as a data URL or raw Base64 text.",
    summary: "Encode any file — image, PDF, document — into a Base64 data URL or raw Base64 string you can paste into code, email or a form.",
    keywords: ["file to base64", "data url", "base64 encode file"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
    options: [sel("format", "Output format", "dataurl", [["dataurl", "Data URL (data:…;base64,)"], ["raw", "Raw Base64 only"]])],
  }),

  tool("base64-to-file", "Base64 to File", "files", {
    tagline: "Turn Base64 text back into a downloadable file.",
    summary: "Decode a Base64 string or data URL back into the original file and download it, whatever the type.",
    keywords: ["base64 to file", "decode base64 file"],
    worksWith: ["text", "file"],
    kind: "custom",
    ui: "base64file",
  }),

  tool("checksum-compare", "Checksum Compare", "files", {
    tagline: "Add two files and see whether they match.",
    summary: "Compare the SHA-256 checksums of two (or more) files to verify a download or copy is byte-for-byte identical.",
    keywords: ["compare checksums", "file diff", "verify file"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
    multi: true,
  }),

  tool("duplicate-finder", "Duplicate File Finder", "files", {
    tagline: "Find exact copies hiding in a file pile.",
    summary: "Drop a set of files and find exact duplicates by size and SHA-256 hash — safe copies of the same content, whatever their names.",
    keywords: ["duplicate finder", "find duplicates", "dedupe files"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
    multi: true,
  }),

  tool("hex-viewer", "Hex Viewer", "files", {
    tagline: "Read a file's raw bytes, xxd-style.",
    summary: "View the first bytes of any file as a hex dump with an ASCII gutter — handy for identifying formats and inspecting headers.",
    keywords: ["hex viewer", "hex dump file", "file hex"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
    options: [num("limit", "Bytes to show", 4096, { min: 16, max: 1048576 })],
  }),


  textTool("file-compare", "File Compare", "files", {
    tagline: "Compare two text files line by line.",
    summary: "Paste two texts and see a simple line-by-line diff.",
    keywords: ["file compare", "compare files", "diff", "text compare"],
    worksWith: ["text", "file"],
    options: [area("a", "File A", "line 1\nline 2"), area("b", "File B", "line 1\nline 3")],
    run: (_s, o) => {
      const a = String(o.a ?? "").split("\n");
      const b = String(o.b ?? "").split("\n");
      const max = Math.max(a.length, b.length);
      const out: string[] = [];
      for (let i = 0; i < max; i++) {
        if (a[i] === b[i]) out.push(`  ${a[i] ?? ""}`);
        else { if (i < a.length) out.push(`- ${a[i]}`); if (i < b.length) out.push(`+ ${b[i]}`); }
      }
      return out.join("\n");
    },
  }),

  tool("folder-inspector", "Folder Inspector", "files", {
    tagline: "Inspect files you drop in.",
    summary: "Drop files and see names, sizes and types at a glance.",
    keywords: ["folder inspector", "file list", "inspect files"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
    multi: true,
  }),


  tool("file-hash", "File Hash", "files", {
    tagline: "SHA hashes for any file.",
    summary: "Compute SHA-1, SHA-256 or SHA-512 hash of a file in the browser.",
    keywords: ["file hash", "sha256 file", "checksum", "file checksum"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
    options: [sel("algo", "Algorithm", "SHA-256", [["SHA-1", "SHA-1"], ["SHA-256", "SHA-256"], ["SHA-512", "SHA-512"]])],
  }),

  tool("batch-rename", "Batch Rename", "files", {
    tagline: "Rename files with a pattern.",
    summary: "Generate a rename plan for a batch of files using prefix, suffix and numbering.",
    keywords: ["batch rename", "rename files", "bulk rename"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
    multi: true,
    options: [txt("prefix", "Prefix", "file-"), txt("suffix", "Suffix", ""), num("start", "Start number", 1, { min: 0 })],
  }),

  tool("zip-browser", "ZIP Browser", "files", {
    tagline: "See what's inside a ZIP.",
    summary: "List the contents of a ZIP file without extracting it.",
    keywords: ["zip browser", "view zip", "zip contents", "unzip list"],
    worksWith: ["file"],
    kind: "custom",
    ui: "file",
    output: "text",
  }),
];
