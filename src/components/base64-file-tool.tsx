"use client";

import { useMemo, useState } from "react";
import { Download } from "lucide-react";

export function Base64FileTool() {
  const [text, setText] = useState("");
  const [filename, setFilename] = useState("downloaded-file");

  type Parsed = { b64: string; mime: string } | { error: string } | null;

  const parsed = useMemo<Parsed>(() => {
    const raw = text.trim();
    if (!raw) return null;
    if (raw.startsWith("data:")) {
      const m = raw.match(/^data:([^;,]+)(;base64)?,([\s\S]*)$/);
      if (!m || m[3] === undefined) return { error: "That data URL looks incomplete." };
      return { b64: m[3], mime: m[1] ?? "application/octet-stream" };
    }
    return { b64: raw, mime: "application/octet-stream" };
  }, [text]);

  function download() {
    if (!parsed || !("b64" in parsed)) return;
    try {
      const bin = atob(parsed.b64.replace(/\s+/g, ""));
      const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
      const blob = new Blob([bytes as unknown as BlobPart], { type: parsed.mime });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename.trim() || "downloaded-file";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    } catch {
      /* surfaced via parsed error state below */
    }
  }

  const valid = !!parsed && "b64" in parsed && /^[A-Za-z0-9+/=\s]+$/.test(parsed.b64);
  const sizeApprox = valid && parsed && "b64" in parsed ? Math.floor((parsed.b64.replace(/\s/g, "").length * 3) / 4) : 0;

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      <div className="space-y-4 p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
          <label className="block">
            <span className="label mb-1.5 block">File name for download</span>
            <input value={filename} onChange={(e) => setFilename(e.target.value)} className="field h-9 px-2 text-[13px]" />
          </label>
          <button onClick={download} disabled={!valid} className="btn btn-accent btn-sm">
            <Download className="size-3.5" /> Download file
          </button>
        </div>

        <label className="block">
          <span className="label mb-1.5 block">Base64 or data URL</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="data:application/pdf;base64,JVBERi0…  or raw Base64"
            className="field min-h-[140px] resize-y break-all p-3 font-mono text-[12px] leading-relaxed"
            spellCheck={false}
          />
        </label>

        <p className="mono text-[10.5px] leading-relaxed text-ink-3">
          {parsed && "error" in parsed
            ? parsed.error
            : valid
              ? `Decodes to about ${sizeApprox.toLocaleString()} bytes · type ${("mime" in parsed && parsed.mime) || "application/octet-stream"}`
              : "Paste Base64 to decode it back into a downloadable file. Decoding happens locally."}
        </p>
      </div>
    </div>
  );
}
