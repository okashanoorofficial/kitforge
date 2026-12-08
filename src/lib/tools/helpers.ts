import type { CategoryId, Option, Tool, WorksWith } from "./types";

export const sel = (key: string, label: string, value: string, choices: [string, string][]): Option => ({
  type: "select", key, label, value, choices,
});
export const num = (key: string, label: string, value: number, extra: Partial<{ min: number; max: number; step: number }> = {}): Option => ({
  type: "number", key, label, value, ...extra,
});
export const txt = (key: string, label: string, value = "", placeholder?: string): Option => ({
  type: "text", key, label, value, placeholder,
});
export const area = (key: string, label: string, value = "", placeholder?: string): Option => ({
  type: "textarea", key, label, value, placeholder,
});
export const chk = (key: string, label: string, value = false): Option => ({
  type: "checkbox", key, label, value,
});
export const colorOpt = (key: string, label: string, value: string): Option => ({
  type: "color", key, label, value,
});

type Def = Omit<Tool, "slug" | "name" | "category" | "worksWith" | "keywords"> & {
  worksWith?: WorksWith[];
  keywords?: string[];
};

export const tool = (slug: string, name: string, category: CategoryId, def: Def): Tool => ({
  slug,
  name,
  category,
  worksWith: def.worksWith ?? ["text"],
  keywords: def.keywords ?? [],
  ...def,
});

export const textTool = (
  slug: string,
  name: string,
  category: CategoryId,
  def: Omit<Def, "kind"> & { kind?: never },
): Tool => tool(slug, name, category, { ...def, kind: "text" });

export const genTool = (
  slug: string,
  name: string,
  category: CategoryId,
  def: Omit<Def, "kind" | "run"> & { kind?: never },
): Tool => tool(slug, name, category, { ...def, kind: "gen" });
