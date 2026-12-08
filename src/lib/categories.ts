import type { CategoryId } from "./tools/types";

export interface Category {
  id: CategoryId;
  name: string;
  singular: string;
  description: string;
  accent: string;
  icon: string;
}

export const categories: Category[] = [
  {
    id: "images",
    name: "Images",
    singular: "Image",
    description: "Compress, convert, resize, crop and clean up photos without uploading them.",
    accent: "#ff5c7a",
    icon: "image",
  },
  {
    id: "pdf",
    name: "PDF",
    singular: "PDF",
    description: "Merge, split, rotate and organise PDFs, then export a clean copy.",
    accent: "#ff4d00",
    icon: "file-text",
  },
  {
    id: "data",
    name: "Data",
    singular: "Data",
    description: "Turn CSV, JSON and YAML into the shape you actually need.",
    accent: "#22c55e",
    icon: "database",
  },
  {
    id: "developer",
    name: "Developer",
    singular: "Developer",
    description: "Formatters, encoders, decoders and small tools that save a browser tab.",
    accent: "#8b5cf6",
    icon: "terminal",
  },
  {
    id: "text",
    name: "Text",
    singular: "Text",
    description: "Clean, count, sort and reshape text in a couple of keystrokes.",
    accent: "#06b6d4",
    icon: "type",
  },
  {
    id: "design",
    name: "Design",
    singular: "Design",
    description: "Colour, gradients, shadows and type — with values you can paste.",
    accent: "#ec4899",
    icon: "palette",
  },
  {
    id: "files",
    name: "Files",
    singular: "File",
    description: "Inspect, identify and bundle files right on your device.",
    accent: "#eab308",
    icon: "folder",
  },
  {
    id: "utilities",
    name: "Utilities",
    singular: "Utility",
    description: "Converters and everyday calculators that just work.",
    accent: "#64748b",
    icon: "calculator",
  },
  {
    id: "business",
    name: "Business",
    singular: "Business",
    description: "Invoices, receipts and the numbers behind them.",
    accent: "#0ea5e9",
    icon: "briefcase",
  },
  {
    id: "social",
    name: "Social",
    singular: "Social",
    description: "Post images and captions sized for every platform.",
    accent: "#a855f7",
    icon: "share-2",
  },
  {
    id: "security",
    name: "Security",
    singular: "Security",
    description: "Passwords, hashes and quick checks that stay on your device.",
    accent: "#ef4444",
    icon: "shield",
  },
  {
    id: "media",
    name: "Media",
    singular: "Media",
    description: "Audio and video inspection, trimming and conversion.",
    accent: "#14b8a6",
    icon: "play",
  },
];

export const categoryMap = Object.fromEntries(categories.map((c) => [c.id, c])) as Record<
  CategoryId,
  Category
>;
