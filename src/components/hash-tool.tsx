"use client";

import { useEffect, useState } from "react";
import { Copy, Check, Fingerprint } from "lucide-react";
import { md5 } from "@/lib/tools/str";

const ALGOS: { id: AlgorithmIdentifier; label: string }[] = [
  { id: "MD5" as AlgorithmIdentifier, label: "MD5" },
  { id: "SHA-1", label: "SHA-1" },
  { id: "SHA-256", label: "SHA-256" },
  { id: "SHA-384", label: "SHA-384" },
  { id: "SHA-512", label: "SHA-512" },
];

async function digest(algo: AlgorithmIdentifier, text: string) {
  if (algo === "MD5") return md5(text);
  const buf = await crypto.subtle.digest(algo, new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function HashTool() {
  const [text, setText] = useState("");
  const [upper, setUpper] = useState(false);
  const [hashes, setHashes] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const out: Record<string, string> = {};
      for (const a of ALGOS) out[String(a.id)] = text ? await digest(a.id, text) : "";
      if (alive) setHashes(out);
    })();
    return () => {
      alive = false;
    };
  }, [text]);

  async function copy(v: string, k: string) {
    await navigator.clipboard.writeText(v).catch(() => {});
    setCopied(k);
    setTimeout(() => setCopied(null), 1400);
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      <div className="border-b border-line p-4 sm:p-5">
        <span className="label mb-1.5 block">Text to hash</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste the text you want to hash…"
          className="field min-h-[120px] resize-y p-3 font-mono text-[13px] leading-relaxed"
        />
        <div className="mt-3 flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-[13px]">
            <input type="checkbox" checked={upper} onChange={(e) => setUpper(e.target.checked)} className="size-4 accent-[var(--accent)]" />
            Uppercase output
          </label>
          <span className="mono text-[10.5px] text-ink-3">
            <Fingerprint className="mr-1 inline size-3" />
            {text.length} chars · Web Crypto
          </span>
        </div>
      </div>

      <div className="divide-y divide-[var(--line)]">
        {ALGOS.map((a) => {
          const value = hashes[String(a.id)] ?? "";
          const shown = upper ? value.toUpperCase() : value;
          return (
            <div key={String(a.id)} className="flex items-start gap-3 px-4 py-3">
              <span className="mono w-16 shrink-0 pt-0.5 text-[11px] uppercase tracking-wider text-ink-3">{a.label}</span>
              <code className="min-w-0 flex-1 break-all font-mono text-[12px] leading-relaxed text-ink-2">
                {shown || <span className="text-ink-3">—</span>}
              </code>
              <button onClick={() => copy(shown, String(a.id))} disabled={!shown} className="btn btn-ghost btn-sm !h-7 !px-2">
                {copied === String(a.id) ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
