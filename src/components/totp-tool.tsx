"use client";

import { useEffect, useState } from "react";
import { Copy, Check, KeyRound } from "lucide-react";

function base32Decode(input: string): Uint8Array {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = input.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let value = 0;
  let bits = 0;
  const out: number[] = [];
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx < 0) throw new Error(`"${ch}" is not a Base32 character.`);
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      bits -= 8;
      out.push((value >>> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

async function hotp(secret: Uint8Array, counter: number, digits: number, algo: string): Promise<string> {
  const msg = new DataView(new ArrayBuffer(8));
  msg.setBigUint64(0, BigInt(counter), false);
  const key = await crypto.subtle.importKey("raw", secret as BufferSource, { name: "HMAC", hash: algo }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, msg.buffer as BufferSource));
  const offset = sig[sig.length - 1] & 0x0f;
  const binary = (((sig[offset] & 0x7f) << 24) | (sig[offset + 1] << 16) | (sig[offset + 2] << 8) | sig[offset + 3]) >>> 0;
  return String(binary % Math.pow(10, digits)).padStart(digits, "0");
}

export function TotpTool() {
  const [secret, setSecret] = useState("");
  const [digits, setDigits] = useState(6);
  const [period, setPeriod] = useState(30);
  const [algo, setAlgo] = useState("SHA-1");
  const [code, setCode] = useState("");
  const [nextCode, setNextCode] = useState("");
  const [remaining, setRemaining] = useState(0);
  const [counter, setCounter] = useState(0);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let alive = true;
    const tick = async () => {
      const now = Math.floor(Date.now() / 1000);
      const step = Math.floor(now / period);
      const left = period - (now % period);
      if (alive) setRemaining(left);
      const clean = secret.replace(/\s+/g, "");
      if (!clean) {
        if (alive) { setCode(""); setNextCode(""); setError(""); }
        return;
      }
      try {
        const bytes = base32Decode(clean);
        const [cur, nxt] = await Promise.all([hotp(bytes, step, digits, algo), hotp(bytes, step + 1, digits, algo)]);
        if (!alive) return;
        setCode(cur);
        setNextCode(nxt);
        setCounter(step);
        setError("");
      } catch (e) {
        if (alive) { setError((e as Error).message); setCode(""); setNextCode(""); }
      }
    };
    void tick();
    const id = setInterval(tick, 500);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [secret, digits, period, algo]);

  async function copy() {
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  }

  const pct = Math.min(100, (remaining / period) * 100);

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      <div className="border-b border-line p-4 sm:p-5">
        <span className="label mb-1.5 flex items-center gap-1.5"><KeyRound className="size-3.5" /> Base32 secret</span>
        <input
          value={secret}
          onChange={(e) => setSecret(e.target.value)}
          placeholder="JBSWY3DPEHPK3PXP"
          className="field h-11 px-3 font-mono text-[14px] tracking-wide"
          spellCheck={false}
        />
        <p className="mono mt-2 text-[10.5px] leading-relaxed text-ink-3">
          The otpauth secret from your authenticator app. Codes are computed here and never sent anywhere — but paste secrets only into pages you trust, including this one.
        </p>
        <div className="mt-3 grid grid-cols-3 gap-2 max-w-md">
          <label className="block">
            <span className="label mb-1.5 block">Digits</span>
            <select value={digits} onChange={(e) => setDigits(Number(e.target.value))} className="field h-9 px-2 text-[13px]">
              {[6, 7, 8].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Period (s)</span>
            <select value={period} onChange={(e) => setPeriod(Number(e.target.value))} className="field h-9 px-2 text-[13px]">
              {[15, 30, 60].map((d) => <option key={d} value={d}>{d}s</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label mb-1.5 block">Hash</span>
            <select value={algo} onChange={(e) => setAlgo(e.target.value)} className="field h-9 px-2 text-[13px]">
              {["SHA-1", "SHA-256", "SHA-512"].map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
        </div>
      </div>

      <div className="flex flex-col items-center gap-3 p-6 text-center">
        {error ? (
          <p className="text-[13px] text-ink">{error}</p>
        ) : code ? (
          <>
            <p className="mono text-[44px] font-bold leading-none tracking-[0.18em] tabular-nums">{code}</p>
            <div className="h-1.5 w-56 overflow-hidden rounded-full bg-surface-2">
              <div className="h-full rounded-full bg-accent transition-[width] duration-500 ease-linear" style={{ width: `${pct}%` }} />
            </div>
            <p className="mono text-[11px] text-ink-3">
              refreshes in {remaining}s · next code {nextCode} · counter {counter}
            </p>
            <button onClick={copy} className="btn btn-sm">
              {copied ? <><Check className="size-3.5" /> Copied</> : <><Copy className="size-3.5" /> Copy code</>}
            </button>
          </>
        ) : (
          <p className="py-6 text-sm text-ink-3">Paste a Base32 secret to see the live code.</p>
        )}
      </div>
    </div>
  );
}
