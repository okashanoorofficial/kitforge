"use client";

import { useMemo, useState } from "react";
import { Download, ImageOff } from "lucide-react";

const EXT: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/svg+xml": "svg",
};

export function Base64ImageTool() {
  const [text, setText] = useState("");

  type Parsed = { src: string; mime: string; ext: string } | { error: string } | null;

  const parsed = useMemo<Parsed>(() => {
    const raw = text.trim();
    if (!raw) return null;
    if (raw.startsWith("data:")) {
      const m = raw.match(/^data:([^;,]+)(;base64)?,/);
      if (!m) return { error: "That data URL looks incomplete." };
      const mime = m[1] || "image/png";
      return { src: raw, mime, ext: EXT[mime] ?? "bin" };
    }
    if (/^[A-Za-z0-9+/=\s]+$/.test(raw)) {
      return { src: `data:image/png;base64,${raw.replace(/\s+/g, "")}`, mime: "image/png", ext: "png" };
    }
    return { error: "Paste a data URL (data:image/png;base64,…) or raw Base64." };
  }, [text]);

  function download() {
    if (!parsed || !("src" in parsed)) return;
    const a = document.createElement("a");
    a.href = parsed.src;
    a.download = `image.${parsed.ext}`;
    a.click();
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      <div className="border-b border-line p-4 sm:p-5">
        <span className="label mb-1.5 block">Data URL or Base64</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="data:image/png;base64,iVBORw0KGgo…"
          className="field min-h-[110px] resize-y break-all p-3 font-mono text-[12px] leading-relaxed"
          spellCheck={false}
        />
      </div>

      <div className="flex flex-col items-center justify-center gap-3 p-5">
        {parsed && "src" in parsed ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={parsed.src} alt="Decoded image" className="max-h-[360px] w-auto rounded-lg border border-line object-contain" />
            <button onClick={download} className="btn btn-accent btn-sm">
              <Download className="size-3.5" /> Download {parsed.ext.toUpperCase()}
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 py-10 text-ink-3">
            <ImageOff className="size-6" />
            <p className="text-sm">{parsed && "error" in parsed ? parsed.error : "The decoded image will appear here."}</p>
          </div>
        )}
      </div>
    </div>
  );
}
