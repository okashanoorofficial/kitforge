"use client";

import { useEffect, useRef, useState } from "react";
import { Download } from "lucide-react";
import type { Option } from "@/lib/tools/types";
import { OptionsBar } from "./option-field";

export function PlaceholderTool({ options }: { options?: Option[] }) {
  const [values, setValues] = useState<Record<string, any>>(() =>
    Object.fromEntries((options ?? []).map((o) => [o.key, o.value])),
  );
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const width = Math.max(16, Math.min(8000, Number(values.width ?? 1200) || 1200));
  const height = Math.max(16, Math.min(8000, Number(values.height ?? 628) || 628));
  const bg = String(values.bg ?? "#141414");
  const fg = String(values.fg ?? "#F2E7DC");
  const label = String(values.text ?? "").trim() || `${width} × ${height}`;
  const format = String(values.format ?? "png");

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);
    ctx.strokeStyle = fg;
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = Math.max(2, Math.min(width, height) * 0.006);
    const inset = ctx.lineWidth * 2;
    ctx.strokeRect(inset, inset, width - inset * 2, height - inset * 2);
    ctx.globalAlpha = 1;
    ctx.fillStyle = fg;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const fs = Math.max(14, Math.min(width, height) * 0.085);
    ctx.font = `600 ${fs}px "Inter Tight", sans-serif`;
    ctx.fillText(label, width / 2, height / 2);
    ctx.globalAlpha = 0.55;
    ctx.font = `500 ${Math.max(11, fs * 0.34)}px "JetBrains Mono", monospace`;
    ctx.fillText("placeholder · kitforge", width / 2, height / 2 + fs * 0.85);
    ctx.globalAlpha = 1;
  }, [width, height, bg, fg, label]);

  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const type = format === "jpeg" ? "image/jpeg" : "image/png";
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `placeholder-${width}x${height}.${format === "jpeg" ? "jpg" : "png"}`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, type, 0.92);
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      <OptionsBar options={options} values={values} onChange={(k, v) => setValues((s) => ({ ...s, [k]: v }))} />
      <div className="flex flex-col items-center gap-4 p-5">
        <div className="w-full max-w-[720px] overflow-hidden rounded-lg border border-line">
          <canvas ref={canvasRef} className="block h-auto w-full" />
        </div>
        <button onClick={download} className="btn btn-accent btn-sm">
          <Download className="size-3.5" /> Download {format.toUpperCase()} ({width}×{height})
        </button>
      </div>
    </div>
  );
}
