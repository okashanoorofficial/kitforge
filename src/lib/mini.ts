import type { CategoryId, Tool } from "./tools/types";

/** A serialisable slice of a Tool, safe to pass from server to client components. */
export interface MiniTool {
  slug: string;
  name: string;
  tagline: string;
  category: CategoryId;
  worksWith: string[];
}

export const toMini = (t: Tool): MiniTool => ({
  slug: t.slug,
  name: t.name,
  tagline: t.tagline,
  category: t.category,
  worksWith: t.worksWith,
});
