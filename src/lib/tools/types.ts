export type CategoryId =
  | "images"
  | "pdf"
  | "data"
  | "developer"
  | "text"
  | "design"
  | "files"
  | "utilities"
  | "business"
  | "social"
  | "security"
  | "media";

export type Option =
  | { type: "select"; key: string; label: string; value: string; choices: [string, string][] }
  | { type: "text"; key: string; label: string; value: string; placeholder?: string }
  | { type: "textarea"; key: string; label: string; value: string; placeholder?: string }
  | { type: "number"; key: string; label: string; value: number; min?: number; max?: number; step?: number }
  | { type: "checkbox"; key: string; label: string; value: boolean }
  | { type: "color"; key: string; label: string; value: string };

export type ToolKind = "text" | "gen" | "custom";

export interface Tool {
  slug: string;
  name: string;
  category: CategoryId;
  /** Extra categories this tool is also listed in. */
  also?: CategoryId[];
  tagline: string;
  /** One or two sentences used for meta description and the page lede. */
  summary: string;
  keywords: string[];
  /** What you can drop or paste into it. */
  worksWith: WorksWith[];
  kind: ToolKind;
  options?: Option[];
  /** Pure transform for kind: "text". */
  run?: (input: string, opts: Record<string, any>) => string;
  /** Generator for kind: "gen". */
  generate?: (opts: Record<string, any>) => string;
  /** Key of a custom client component for kind: "custom". */
  ui?: string;
  placeholder?: string;
  sample?: string;
  outputLanguage?: string;
  faq?: { q: string; a: string }[];
  steps?: string[];
  /** Hide from listings while the tool is still being built. */
  soon?: boolean;
  /** What a custom file tool produces. */
  output?: "file" | "zip" | "text" | "palette" | "info";
  /** Custom tool accepts several files. */
  multi?: boolean;
}

export type WorksWith =
  | "text"
  | "image"
  | "pdf"
  | "audio"
  | "video"
  | "csv"
  | "json"
  | "code"
  | "file"
  | "color"
  | "none";
