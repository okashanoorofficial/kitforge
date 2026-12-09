"use client";

import { useEffect, useState } from "react";
import { Copy, Check } from "lucide-react";

const ALGOS = ["SHA-1", "SHA-256", "SHA-384", "SHA-512"] as const;

function toHex(buf: ArrayBuffer) {
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function toB64(buf: ArrayBuffer) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

export function HmacTool() {
  const [algo, setAlgo] = useState<(typeof ALGOS)[number]>("SHA-256");
  const [key, setKey] = useState("");
  const [message, setMessage] = useState("");
  const [encoding, setEncoding] = useState<"hex" | "base64">("hex");
  const [output, setOutput] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const keyData = new TextEncoder().encode(key);
        const cryptoKey = await crypto.subtle.importKey("raw", keyData, { name: "HMAC", hash: algo }, false, ["sign"]);
        const sig = await crypto.subtle.sign("HMAC", cryptoKey, new TextEncoder().encode(message));
        if (!alive) return;
        setOutput(encoding === "hex" ? toHex(sig) : toB64(sig));
        setError("");
      } catch (e) {
        if (alive) setError((e as Error).message);
      }
    })();
    return () => {
      alive = false;
    };
  }, [algo, key, message, encoding]);

  async function copy() {
    await navigator.clipboard.writeText(output).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      <div className="grid gap-4 border-b border-line p-4 sm:grid-cols-3 sm:p-5">
        <label className="block">
          <span className="label mb-1.5 block">Algorithm</span>
          <select value={algo} onChange={(e) => setAlgo(e.target.value as any)} className="field h-9 px-2 text-[13px]">
            {ALGOS.map((a) => (
              <option key={a} value={a}>{a}</option>
            ))}
          </select>
        </label>
        <label className="block sm:col-span-2">
          <span className="label mb-1.5 block">Key</span>
          <input value={key} onChange={(e) => setKey(e.target.value)} placeholder="shared secret" className="field h-9 px-2 font-mono text-[13px]" />
        </label>
      </div>

      <div className="p-4 sm:p-5">
        <span className="label mb-1.5 block">Message</span>
        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="The message to authenticate…"
          className="field min-h-[110px] resize-y p-3 font-mono text-[13px] leading-relaxed"
        />

        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="label">Signature</span>
          <div className="flex items-center gap-1.5">
            {(["hex", "base64"] as const).map((enc) => (
              <button key={enc} onClick={() => setEncoding(enc)} data-active={encoding === enc} className="chip">
                {enc === "hex" ? "Hex" : "Base64"}
              </button>
            ))}
            <button onClick={copy} disabled={!output} className="btn btn-ghost btn-sm !h-7 !px-2 !text-[11px]">
              {copied ? <><Check className="size-3 text-accent" /> Copied</> : <><Copy className="size-3" /> Copy</>}
            </button>
          </div>
        </div>
        <div className="mt-2 rounded-lg border border-line bg-bg-2 p-3">
          <code className="break-all font-mono text-[12.5px] leading-relaxed text-ink-2">{output || "—"}</code>
        </div>
        {error && <p className="mt-2 text-[12px] text-ink">{error}</p>}
        <p className="mono mt-3 text-[10.5px] leading-relaxed text-ink-3">
          Computed with Web Crypto HMAC. The key is used as UTF-8 text; it never leaves this tab.
        </p>
      </div>
    </div>
  );
}
