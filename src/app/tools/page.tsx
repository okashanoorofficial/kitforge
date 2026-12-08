import type { Metadata } from "next";
import { ToolList } from "@/components/tool-list";
import { toMini } from "@/lib/mini";
import { liveTools } from "@/lib/tools";

export const metadata: Metadata = {
  title: "All tools",
  description: "Browse every Kitforge tool — images, PDFs, data, code, text, design, files and more. All free, all local.",
};

export default function AllToolsPage() {
  const tools = liveTools.map(toMini).sort((a, b) => a.name.localeCompare(b.name));

  return (
    <div className="shell py-12 sm:py-16">
      <div className="max-w-2xl">
        <p className="label">Directory</p>
        <h1 className="display mt-3 text-[clamp(36px,6vw,56px)] leading-[0.98]">
          Every tool, <span className="italic">one page.</span>
        </h1>
        <p className="mt-4 text-[14.5px] leading-relaxed text-ink-2">
          {tools.length} tools across 12 categories. Filter by name or jump straight to a category. Everything
          runs on your device.
        </p>
      </div>

      <div className="mt-9">
        <ToolList tools={tools} placeholder="Filter all tools…" />
      </div>
    </div>
  );
}
