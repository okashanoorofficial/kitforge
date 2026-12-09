"use client";

import { useState } from "react";
import { Copy, Check, Lock, Unlock } from "lucide-react";

const ITERATIONS = 150000;

function bytesToB64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}
function b64ToBytes(b64: string): Uint8Array {
  const bin = atob(b64.replace(/\s+/g, ""));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase) as BufferSource, "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: ITERATIONS, hash: "SHA-256" },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export function AesTool({ initialMode = "encrypt" }: { initialMode?: "encrypt" | "decrypt" }) {
  const [mode, setMode] = useState<"encrypt" | "decrypt">(initialMode);
  const [passphrase, setPassphrase] = useState("");
  const [input, setInput] = useState("");
  const [output, setOutput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function run() {
    setError("");
    setOutput("");
    if (!passphrase) { setError("Enter a passphrase first."); return; }
    if (!input) { setError(mode === "encrypt" ? "Type the text to encrypt." : "Paste the encrypted text."); return; }
    setBusy(true);
    try {
      if (mode === "encrypt") {
        const salt = crypto.getRandomValues(new Uint8Array(16));
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const key = await deriveKey(passphrase, salt);
        const ct = new Uint8Array(
          await crypto.subtle.encrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, new TextEncoder().encode(input) as BufferSource),
        );
        const payload = new Uint8Array(salt.length + iv.length + ct.length);
        payload.set(salt, 0);
        payload.set(iv, salt.length);
        payload.set(ct, salt.length + iv.length);
        setOutput(bytesToB64(payload));
      } else {
        const payload = b64ToBytes(input);
        if (payload.length < 29) throw new Error("That does not look like Kitforge AES output (too short).");
        const salt = payload.slice(0, 16);
        const iv = payload.slice(16, 28);
        const ct = payload.slice(28);
        const key = await deriveKey(passphrase, salt);
        const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: iv as BufferSource }, key, ct as BufferSource);
        setOutput(new TextDecoder().decode(pt));
      }
    } catch (e) {
      setError(mode === "decrypt" ? "Decryption failed — wrong passphrase or corrupted text." : (e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    await navigator.clipboard.writeText(output).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  }

  return (
    <div className="overflow-hidden rounded-[18px] border border-line-strong bg-surface">
      <div className="flex flex-wrap items-center gap-2 border-b border-line bg-bg-2/50 px-4 py-3">
        <button onClick={() => setMode("encrypt")} data-active={mode === "encrypt"} className="chip">
          <Lock className="size-3" /> Encrypt
        </button>
        <button onClick={() => setMode("decrypt")} data-active={mode === "decrypt"} className="chip">
          <Unlock className="size-3" /> Decrypt
        </button>
        <span className="mono ml-auto hidden text-[10px] text-ink-3 sm:block">AES-256-GCM · PBKDF2 {ITERATIONS.toLocaleString()}</span>
      </div>

      <div className="space-y-4 p-4 sm:p-5">
        <label className="block">
          <span className="label mb-1.5 block">Passphrase</span>
          <input
            type="password"
            value={passphrase}
            onChange={(e) => setPassphrase(e.target.value)}
            placeholder={mode === "encrypt" ? "Choose a strong passphrase" : "The passphrase used to encrypt"}
            className="field h-10 px-3 text-[14px]"
            autoComplete="off"
          />
        </label>

        <label className="block">
          <span className="label mb-1.5 block">{mode === "encrypt" ? "Plaintext" : "Encrypted text (Base64)"}</span>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={mode === "encrypt" ? "The secret message…" : "Paste the Base64 output from Encrypt…"}
            className="field min-h-[110px] resize-y p-3 font-mono text-[13px] leading-relaxed"
          />
        </label>

        <button onClick={run} disabled={busy} className="btn btn-accent">
          {mode === "encrypt" ? <Lock className="size-4" /> : <Unlock className="size-4" />}
          {busy ? "Working…" : mode === "encrypt" ? "Encrypt" : "Decrypt"}
        </button>

        {error && <p className="rounded-md border border-ink bg-accent text-black px-3 py-2 text-[13px] text-ink">{error}</p>}

        {output && (
          <div className="animate-fade-up">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="label">Result</span>
              <button onClick={copy} className="btn btn-ghost btn-sm !h-7 !px-2 !text-[11px]">
                {copied ? <><Check className="size-3" /> Copied</> : <><Copy className="size-3" /> Copy</>}
              </button>
            </div>
            <pre className="max-h-[260px] overflow-auto whitespace-pre-wrap break-all rounded-lg border border-line bg-bg-2 p-3 font-mono text-[12.5px] leading-relaxed">{output}</pre>
          </div>
        )}

        <p className="mono text-[10.5px] leading-relaxed text-ink-3">
          Key derived with PBKDF2-SHA256 ({ITERATIONS.toLocaleString()} rounds); the output bundles salt and IV with the ciphertext, so the same passphrase decrypts it. Everything happens in this tab.
        </p>
      </div>
    </div>
  );
}
