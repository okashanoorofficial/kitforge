"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  Upload, X, Loader2, Download, Copy, Check, FileArchive, RotateCcw, FileText, ImageIcon,
} from "lucide-react";
import type { Option } from "@/lib/tools/types";
import { runProcessor, downloadBlob, zipResults, type ToolResult } from "@/lib/processors";
import { OptionsBar } from "./option-field";

const fmt = (n: number) => {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(2)} MB`;
};

export function FileTool({
  slug,
  name,
  accept,
  multi = false,
  options,
  allowNoFile = false,
}: {
  slug: string;
  name: string;
  accept: string;
  multi?: boolean;
  options?: Option[];
  allowNoFile?: boolean;
}) {
  const [files, setFiles] = useState<File[]>([]);
  const [opts, setOpts] = useState<Record<string, any>>(() =>
    Object.fromEntries((options ?? []).map((o) => [o.key, o.value])),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<ToolResult | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const add = useCallback(
    (list: FileList | null) => {
      if (!list) return;
      const next = Array.from(list);
      setResult(null);
      setError("");
      setFiles((prev) => (multi ? [...prev, ...next] : next.slice(0, 1)));
    },
    [multi],
  );

  const total = useMemo(() => files.reduce((n, f) => n + f.size, 0), [files]);

  async function run() {
    if (!files.length && !allowNoFile) return;
    setBusy(true);
    setError("");
    try {
      setResult(await runProcessor(slug, files, opts));
    } catch (e) {
      setError((e as Error).message || "Something went wrong.");
      setResult(null);
    } finally {
      setBusy(false);
    }
  }

  async function copyText(text: string, key: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1400);
    } catch {
      /* ignore */
    }
  }

  async function downloadAll() {
    if (!result) return;
    if (result.files.length === 1) return downloadBlob(result.files[0].blob, result.files[0].name);
    downloadBlob(await zipResults(result.files), `${slug}-results.zip`);
  }

  function reset() {
    setFiles([]);
    setResult(null);
    setError("");
    if (inputRef.current) inputRef.current.value = "";
  }

  const isImage = accept.startsWith("image");

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      <OptionsBar options={options} values={opts} onChange={(k, v) => { setOpts((s) => ({ ...s, [k]: v })); setResult(null); }} />

      <div className="p-4 sm:p-5">
        {files.length === 0 ? (
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => { e.preventDefault(); setDragging(false); add(e.dataTransfer.files); }}
            className={`flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-[1.5px] border-dashed px-6 py-12 text-center transition-colors ${
              dragging ? "border-ink bg-accent text-black" : "border-line-strong bg-bg-2/60 hover:border-ink hover:bg-accent"
            }`}
          >
            <span className="flex size-12 items-center justify-center rounded-xl border-[1.5px] border-current bg-surface/70">
              {isImage ? <ImageIcon className="size-5 text-ink-2" strokeWidth={1.5} /> : <Upload className="size-5 text-ink-2" strokeWidth={1.5} />}
            </span>
            <span className="display text-[27px] leading-none">
              Drop {multi ? "files" : "a file"} here
            </span>
            <span className="mono text-[9px] uppercase tracking-[0.12em] text-ink-3">
              or click to browse · {accept === "*" ? "any file type" : accept.replace(/,/g, " · ")}
            </span>
            <span className="mono text-[8px] uppercase tracking-[0.12em] text-ink-3">
              stays on your device
            </span>
          </button>
        ) : (
          <div className="space-y-2">
            {files.map((f, i) => (
              <div key={i} className="flex items-center gap-3 rounded-md border border-line bg-bg-2 px-3 py-2">
                <FileText className="size-4 shrink-0 text-ink-3" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-medium">{f.name}</p>
                  <p className="mono text-[10.5px] text-ink-3">{fmt(f.size)}</p>
                </div>
                <button
                  onClick={() => setFiles((p) => p.filter((_, j) => j !== i))}
                  className="btn btn-ghost btn-sm !h-7 !px-2"
                  aria-label={`Remove ${f.name}`}
                >
                  <X className="size-3.5" />
                </button>
              </div>
            ))}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <button onClick={run} disabled={busy} className="btn btn-accent">
                {busy ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
                {busy ? "Working…" : `Run ${name}`}
              </button>
              {multi && (
                <button onClick={() => inputRef.current?.click()} className="btn btn-ghost btn-sm">
                  Add more
                </button>
              )}
              <span className="mono ml-auto text-[11px] text-ink-3">
                {files.length} file{files.length > 1 ? "s" : ""} · {fmt(total)}
              </span>
            </div>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={accept === "*" ? undefined : accept}
          multiple={multi}
          onChange={(e) => add(e.target.files)}
          className="hidden"
        />

        {allowNoFile && files.length === 0 && (
          <div className="mt-3 flex justify-center">
            <button onClick={run} disabled={busy} className="btn btn-accent">
              {busy ? <Loader2 className="size-4 animate-spin" /> : <ImageIcon className="size-4" />}
              {busy ? "Working…" : "Generate without a photo"}
            </button>
          </div>
        )}

        {error && (
          <p className="mt-4 rounded-xl border-[1.5px] border-ink bg-accent px-3 py-2.5 text-[12.5px] text-black">
            <span className="mono mr-1.5 text-[8px] uppercase tracking-[0.12em]">Error /</span> {error}
          </p>
        )}

        {result && (
          <div className="mt-5 animate-fade-up">
            <div className="mb-3 flex items-center justify-between">
              <span className="label">Result</span>
              <div className="flex items-center gap-1.5">
                {result.files.length > 0 && (
                  <button onClick={downloadAll} className="btn btn-sm">
                    <Download className="size-3.5" />
                    {result.files.length > 1 ? "Download ZIP" : "Download"}
                  </button>
                )}
                <button onClick={reset} className="btn btn-ghost btn-sm">
                  <RotateCcw className="size-3.5" /> Reset
                </button>
              </div>
            </div>

            {result.preview && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={result.preview}
                alt="Result preview"
                className="mb-3 max-h-[360px] w-auto rounded-lg border border-line bg-[repeating-conic-gradient(var(--line)_0%_25%,transparent_0%_50%)] bg-[length:18px_18px] object-contain"
              />
            )}

            {result.palette && (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {result.palette.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => copyText(hex, hex)}
                    className="group flex items-center gap-2.5 rounded-md border border-line p-2 text-left hover:border-line-strong"
                  >
                    <span className="size-8 shrink-0 rounded border border-line" style={{ background: hex }} />
                    <span className="mono text-[12px] uppercase">{hex}</span>
                    {copied === hex ? (
                      <Check className="ml-auto size-3.5 text-accent" />
                    ) : (
                      <Copy className="ml-auto size-3.5 text-ink-3 opacity-0 group-hover:opacity-100" />
                    )}
                  </button>
                ))}
              </div>
            )}

            {result.info && (
              <dl className="divide-y divide-[var(--line)] rounded-lg border border-line bg-bg-2">
                {result.info.map((row) => (
                  <div key={row.label} className="flex items-start gap-4 px-3.5 py-2.5">
                    <dt className="w-32 shrink-0 text-[12.5px] text-ink-3">{row.label}</dt>
                    <dd className="mono break-all text-[12.5px]">{row.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            {result.text && (
              <div className="rounded-lg border border-line bg-bg-2">
                <div className="flex items-center justify-between border-b border-line px-3 py-2">
                  <span className="label">Output</span>
                  <button onClick={() => copyText(result.text!, "text")} className="btn btn-ghost btn-sm !h-7 !px-2 !text-[11px]">
                    {copied === "text" ? <><Check className="size-3" /> Copied</> : <><Copy className="size-3" /> Copy</>}
                  </button>
                </div>
                <pre className="max-h-[360px] overflow-auto whitespace-pre-wrap break-words p-3 font-mono text-[12.5px] leading-relaxed">
                  {result.text}
                </pre>
              </div>
            )}

            {result.files.length > 0 && (
              <div className="space-y-2">
                {result.files.map((f, i) => (
                  <div key={i} className="flex items-center gap-3 rounded-md border border-line bg-bg-2 px-3 py-2">
                    <FileArchive className="size-4 shrink-0 text-ink-3" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium">{f.name}</p>
                      <p className="mono text-[10.5px] text-ink-3">{fmt(f.blob.size)}</p>
                    </div>
                    <button onClick={() => downloadBlob(f.blob, f.name)} className="btn btn-ghost btn-sm !h-7 !px-2">
                      <Download className="size-3.5" /> Save
                    </button>
                  </div>
                ))}
              </div>
            )}

            {result.entries && result.entries.length > 0 && (
              <div className="space-y-1.5">
                {result.entries.map((e) => (
                  <div key={e.name} className="flex items-center gap-3 rounded-md border border-line bg-bg-2 px-3 py-2">
                    <FileArchive className="size-4 shrink-0 text-ink-3" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px]">{e.name}</p>
                      <p className="mono text-[10.5px] text-ink-3">{fmt(e.size)}</p>
                    </div>
                    <button onClick={() => downloadBlob(e.blob, e.name)} className="btn btn-ghost btn-sm !h-7 !px-2">
                      <Download className="size-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <p className="mono mt-4 flex items-center gap-1.5 text-[8.5px] uppercase tracking-[0.1em] text-ink-3">
          <span className="inline-block size-1.5 bg-accent" />
          Runs entirely in this browser tab. Nothing is uploaded.
        </p>
      </div>
    </div>
  );
}
