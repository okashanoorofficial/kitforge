import { num, sel, tool, txt } from "./helpers";
import type { Tool } from "./types";

const pdf = (
  slug: string,
  name: string,
  tagline: string,
  summary: string,
  opts: Tool["options"] = [],
  extra: Partial<Tool> = {},
): Tool =>
  tool(slug, name, "pdf", {
    tagline,
    summary,
    keywords: [name.toLowerCase(), "pdf", "document"],
    worksWith: ["pdf"],
    kind: "custom",
    ui: "pdf",
    options: opts,
    ...extra,
  });

export const pdfTools: Tool[] = [
  pdf("pdf-merge", "Merge PDF", "Combine several PDFs into one file.",
    "Merge multiple PDF documents into a single file in the order you choose, entirely in the browser.",
    [], { multi: true, keywords: ["merge pdf", "combine pdf", "join pdf"] }),

  pdf("pdf-split", "Split PDF", "Split by ranges, every page or every N pages.",
    "Split a PDF into separate files by page range, one page per file, or fixed-size chunks.",
    [sel("mode", "Split", "range", [["range", "By page ranges"], ["each", "Every page separately"], ["every", "Every N pages"]]), txt("ranges", "Ranges", "1-3, 4-6"), num("every", "Pages per file", 2, { min: 1, max: 100 })],
    { output: "zip", keywords: ["split pdf", "separate pdf pages"] }),

  pdf("pdf-rotate", "Rotate PDF", "Turn pages or the whole document.",
    "Rotate every page or selected pages of a PDF by 90, 180 or 270 degrees.",
    [sel("angle", "Angle", "90", [["90", "90° clockwise"], ["180", "180°"], ["270", "270° clockwise"]]), txt("pages", "Pages (blank = all)", "")],
    { keywords: ["rotate pdf", "landscape pdf"] }),

  pdf("pdf-delete-pages", "Delete PDF Pages", "Remove unwanted pages.",
    "Delete specific pages or page ranges from a PDF and save the rest.",
    [txt("pages", "Pages to delete", "2, 4-5")],
    { keywords: ["delete pdf pages", "remove pages"] }),

  pdf("pdf-extract-pages", "Extract PDF Pages", "Save chosen pages as a new PDF.",
    "Extract selected pages or page ranges from a PDF into a new document.",
    [txt("pages", "Pages to keep", "1-2, 5")],
    { keywords: ["extract pdf pages", "pdf page range"] }),

  pdf("pdf-reorder", "Reorder PDF Pages", "Drag pages into a new order.",
    "Reorder the pages of a PDF by listing the new page order.",
    [txt("order", "New order", "3,1,2")],
    { keywords: ["reorder pdf", "rearrange pages"] }),

  pdf("pdf-info", "PDF Info", "Page count, sizes and metadata.",
    "Inspect a PDF's page count, page sizes, title, author and producer without uploading it.",
    [], { output: "info" }),

  pdf("pdf-compress", "Compress PDF", "Re-save a PDF to reduce overhead.",
    "Reduce a PDF's file size by re-saving it with object streams and compressed content where possible.",
    [], { keywords: ["compress pdf", "reduce pdf size"] }),

  pdf("pdf-watermark", "Watermark PDF", "Stamp text across every page.",
    "Add a diagonal text watermark to every page of a PDF with adjustable opacity and size.",
    [txt("text", "Watermark text", "CONFIDENTIAL"), num("opacity", "Opacity %", 18, { min: 2, max: 100 }), num("size", "Font size", 48, { min: 8, max: 120 })]),

  pdf("pdf-page-numbers", "PDF Page Numbers", "Number every page.",
    "Add page numbers to a PDF, with a position, starting number and font size.",
    [sel("position", "Position", "bottom-center", [["bottom-center", "Bottom centre"], ["bottom-right", "Bottom right"], ["bottom-left", "Bottom left"], ["top-center", "Top centre"]]), num("start", "Start at", 1, { min: 1, max: 999 }), num("size", "Font size", 10, { min: 6, max: 24 })]),

  pdf("pdf-flip", "Flip PDF Pages", "Mirror pages horizontally or vertically.",
    "Flip every page of a PDF horizontally or vertically.",
    [sel("dir", "Flip", "h", [["h", "Horizontal"], ["v", "Vertical"]])]),

  pdf("pdf-metadata-editor", "PDF Metadata Editor", "Title, author, subject and keywords.",
    "View and edit a PDF's document properties — title, author, subject and keywords — locally, then save the updated file.",
    [txt("title", "Title (blank = keep)", ""), txt("author", "Author (blank = keep)", ""), txt("subject", "Subject (blank = keep)", ""), txt("keywords", "Keywords, comma separated (blank = keep)", "")],
    { output: "file", keywords: ["pdf metadata", "edit pdf title", "pdf properties"] }),

  pdf("pdf-add-blank-pages", "Add Blank Pages", "Insert empty pages anywhere in a PDF.",
    "Insert one or more blank pages at the end, or after any page number you choose.",
    [num("count", "Blank pages to add", 1, { min: 1, max: 100 }), txt("at", "Insert after page (blank = end)", "")],
    { output: "file", keywords: ["add blank pages", "insert pages pdf"] }),

  pdf("pdf-page-size", "PDF Page Size", "Re-page a document to A4, Letter and more.",
    "Put every page onto a new standard size — A3, A4, A5, Letter or Legal — fitted proportionally onto the page.",
    [sel("size", "New page size", "a4", [["a4", "A4"], ["letter", "US Letter"], ["a3", "A3"], ["a5", "A5"], ["legal", "US Legal"]]), sel("fit", "Fit", "fit", [["fit", "Fit proportionally (centre)"], ["actual", "Keep original size (centre)"]])],
    { output: "file", keywords: ["pdf page size", "change pdf size", "a4 pdf"] }),

  pdf("pdf-sign", "Sign PDF", "A typed signature line on every page.",
    "Add a typed signature (your name in italic serif) above a line at the foot of every page — for forms that need a name, not ink.",
    [txt("name", "Name to sign with", "Your Name"), sel("position", "Position", "bottom-right", [["bottom-right", "Bottom right"], ["bottom-left", "Bottom left"]]), num("size", "Font size", 20, { min: 10, max: 48 })],
    { output: "file", keywords: ["sign pdf", "pdf signature", "e sign"] }),


  pdf("pdf-page-counter", "PDF Page Counter", "Count pages in a PDF.",
    "See how many pages a PDF has, instantly in your browser.",
    [],
    { output: "text", keywords: ["pdf page count", "count pdf pages", "pdf pages"] }),

  pdf("pdf-compare", "PDF Compare", "Compare two PDFs by basic info.",
    "Compare page counts and sizes of two PDF files.",
    [],
    { output: "text", keywords: ["compare pdf", "pdf compare", "pdf diff"], multi: true }),

  pdf("pdf-word-counter", "PDF Word Counter", "Count words in a PDF.",
    "Get a quick word and character count from a PDF's text content (when extractable).",
    [],
    { output: "text", keywords: ["pdf word count", "count words pdf", "pdf words"] }),
];
