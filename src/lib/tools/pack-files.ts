import { chk, num, sel, tool } from "./helpers";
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
];
