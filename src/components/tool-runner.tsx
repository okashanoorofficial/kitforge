"use client";

import { useMemo, useRef, useState, useEffect } from "react";
import { Copy, Check, Download, Trash2, Wand2, ClipboardPaste } from "lucide-react";
import type { Tool, Option } from "@/lib/tools/types";
import { OptionField } from "./option-field";

function defaultOpts(options: Option[] = []): Record<string, any> {
  return Object.fromEntries(options.map((o) => [o.key, o.value]));
}

export function ToolRunner({ tool }: { tool: Tool }) {
  const [opts, setOpts] = useState<Record<string, any>>(() => defaultOpts(tool.options));
  const [input, setInput] = useState("");
  const [copied, setCopied] = useState(false);
  const [gen, setGen] = useState(0);
  const outRef = useRef<HTMLTextAreaElement>(null);

  const output = useMemo(() => {
    try {
      if (tool.kind === "gen") return gen === 0 ? "" : tool.generate?.(opts) ?? "";
      if (!input && tool.kind === "text") return "";
      return tool.run?.(input, opts) ?? "";
    } catch (e) {
      return "Error: " + (e as Error).message;
    }
  }, [input, opts, tool, gen]);

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(output);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch { /* ignore */ }
  }

  function download() {
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${tool.slug}.txt`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function paste() {
    try {
      const t = await navigator.clipboard.readText();
      setInput((v) => (v ? v + "\n" + t : t));
    } catch { /* clipboard permission */ }
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      {tool.options && tool.options.length > 0 && (
        <div className="flex flex-wrap items-end gap-x-4 gap-y-3 border-b border-line bg-bg-2/50 px-4 py-3">
          {tool.options.map((o) => (
            <OptionField key={o.key} option={o} value={opts[o.key]} onChange={(v) => setOpts((s) => ({ ...s, [o.key]: v }))} />
          ))}
        </div>
      )}

      {tool.kind === "text" ? (
        <div className="grid md:grid-cols-2">
          <div className="flex min-h-[300px] flex-col border-b border-line md:border-b-0 md:border-r">
            <div className="flex h-9 items-center justify-between border-b border-line px-3">
              <span className="label">Input</span>
              <div className="flex items-center gap-1">
                <button onClick={paste} className="btn btn-ghost btn-sm !h-7 !px-2 !text-[11px]"><ClipboardPaste className="size-3" /> Paste</button>
                {input && <button onClick={() => setInput("")} className="btn btn-ghost btn-sm !h-7 !px-2 !text-[11px]"><Trash2 className="size-3" /> Clear</button>}
              </div>
            </div>
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={tool.placeholder ?? "Type or paste here…"}
              spellCheck={false}
              className="min-h-[260px] flex-1 resize-none bg-transparent p-3 font-mono text-[13px] leading-relaxed outline-none placeholder:text-ink-3"
            />
            <div className="flex h-8 items-center justify-end border-t border-line px-3">
              <span className="mono text-[10px] text-ink-3">{input.length.toLocaleString()} chars</span>
            </div>
          </div>

          <div className="flex min-h-[300px] flex-col">
            <div className="flex h-9 items-center justify-between border-b border-line px-3">
              <span className="label">Result</span>
              <div className="flex items-center gap-1">
                <button onClick={copy} disabled={!output} className="btn btn-ghost btn-sm !h-7 !px-2 !text-[11px]">
                  {copied ? <><Check className="size-3 text-[var(--accent)]" /> Copied</> : <><Copy className="size-3" /> Copy</>}
                </button>
                <button onClick={download} disabled={!output} className="btn btn-ghost btn-sm !h-7 !px-2 !text-[11px]"><Download className="size-3" /> Save</button>
              </div>
            </div>
            <textarea
              ref={outRef}
              readOnly
              value={output}
              placeholder="The result appears here as you type."
              className="min-h-[260px] flex-1 resize-none bg-transparent p-3 font-mono text-[13px] leading-relaxed outline-none placeholder:text-ink-3"
            />
            <div className="flex h-8 items-center justify-between border-t border-line px-3">
              <span className="mono text-[10px] text-ink-3">{output.length.toLocaleString()} chars</span>
              <span className="mono text-[10px] text-ink-3">local · no upload</span>
            </div>
          </div>
        </div>
      ) : (
        <div className="p-4">
          <button onClick={() => setGen((g) => g + 1)} className="btn btn-accent">
            <Wand2 className="size-4" /> {gen === 0 ? "Generate" : "Generate again"}
          </button>
          <div className="mt-4 rounded-lg border border-line bg-bg-2 p-4">
            {output ? (
              <pre className="whitespace-pre-wrap break-words font-mono text-[13.5px] leading-relaxed">{output}</pre>
            ) : (
              <p className="py-8 text-center text-sm text-ink-3">Press Generate to make one — it happens on your device.</p>
            )}
          </div>
          {output && (
            <div className="mt-3 flex gap-2">
              <button onClick={copy} className="btn btn-sm">{copied ? <><Check className="size-3.5" /> Copied</> : <><Copy className="size-3.5" /> Copy</>}</button>
              <button onClick={download} className="btn btn-sm"><Download className="size-3.5" /> Save</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

