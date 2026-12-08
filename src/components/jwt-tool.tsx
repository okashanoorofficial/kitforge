"use client";

import { useMemo, useState } from "react";
import { Copy, Check, AlertTriangle } from "lucide-react";

function b64urlDecode(s: string) {
  const pad = s + "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(pad.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function JwtTool() {
  const [token, setToken] = useState("");
  const [copied, setCopied] = useState<string | null>(null);

  const parsed = useMemo(() => {
    const t = token.trim();
    if (!t) return null;
    const parts = t.split(".");
    if (parts.length !== 3) return { error: "A JWT has three dot-separated parts." as string };
    try {
      const header = JSON.parse(b64urlDecode(parts[0]));
      const payload = JSON.parse(b64urlDecode(parts[1]));
      return { header, payload, signature: parts[2] };
    } catch (e) {
      return { error: "Could not decode this token: " + (e as Error).message };
    }
  }, [token]);

  async function copy(v: string, k: string) {
    await navigator.clipboard.writeText(v).catch(() => {});
    setCopied(k);
    setTimeout(() => setCopied(null), 1400);
  }

  const now = Math.floor(Date.now() / 1000);
  const exp = parsed && "payload" in parsed ? Number((parsed as any).payload?.exp) : NaN;
  const iat = parsed && "payload" in parsed ? Number((parsed as any).payload?.iat) : NaN;

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-surface">
      <div className="border-b border-line p-4 sm:p-5">
        <span className="label mb-1.5 block">JSON Web Token</span>
        <textarea
          value={token}
          onChange={(e) => setToken(e.target.value)}
          placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.…"
          className="field min-h-[96px] resize-y break-all p-3 font-mono text-[12px] leading-relaxed"
          spellCheck={false}
        />
        <p className="mono mt-2 text-[10.5px] text-ink-3">
          Decoding happens locally. Signatures are not verified — this only reads the claims.
        </p>
      </div>

      {"error" in (parsed ?? {}) ? (
        <div className="flex items-center gap-2 px-4 py-4 text-[13px] text-red-400">
          <AlertTriangle className="size-4" /> {(parsed as any).error}
        </div>
      ) : parsed ? (
        <div className="grid divide-y divide-[var(--line)] md:grid-cols-2 md:divide-x md:divide-y-0">
          {(["header", "payload"] as const).map((part) => (
            <div key={part} className="p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="label">{part}</span>
                <button
                  onClick={() => copy(JSON.stringify((parsed as any)[part], null, 2), part)}
                  className="btn btn-ghost btn-sm !h-7 !px-2 !text-[11px]"
                >
                  {copied === part ? <><Check className="size-3" /> Copied</> : <><Copy className="size-3" /> Copy</>}
                </button>
              </div>
              <pre className="overflow-x-auto rounded-md border border-line bg-bg-2 p-3 font-mono text-[12px] leading-relaxed">
                {JSON.stringify((parsed as any)[part], null, 2)}
              </pre>
            </div>
          ))}
          <div className="md:col-span-2">
            <div className="flex flex-wrap gap-x-6 gap-y-1.5 px-4 py-3 text-[12px]">
              <span className="text-ink-3">Issued <span className="mono text-ink-2">{Number.isFinite(iat) ? new Date(iat * 1000).toLocaleString() : "—"}</span></span>
              <span className="text-ink-3">Expires <span className="mono text-ink-2">{Number.isFinite(exp) ? new Date(exp * 1000).toLocaleString() : "—"}</span></span>
              {Number.isFinite(exp) && (
                <span className={`mono ${exp < now ? "text-red-400" : "text-green-500"}`}>
                  {exp < now ? "expired" : "valid"}
                </span>
              )}
            </div>
          </div>
        </div>
      ) : (
        <p className="px-4 py-10 text-center text-sm text-ink-3">Paste a token to see its header and claims.</p>
      )}
    </div>
  );
}
