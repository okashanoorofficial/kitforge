"use client";

import { useEffect, useRef, useState } from "react";
import { Download, Copy, Check } from "lucide-react";

type Mode = "text" | "url" | "wifi" | "email" | "phone" | "sms";

function escapeWifi(s: string) {
  return s.replace(/([\\;,":])/g, "\\$1");
}

export function QrTool() {
  const [mode, setMode] = useState<Mode>("url");
  const [value, setValue] = useState("https://kitforgee.netlify.app");
  const [size, setSize] = useState(320);
  const [margin, setMargin] = useState(2);
  const [ec, setEc] = useState<"L" | "M" | "Q" | "H">("M");
  const [dark, setDark] = useState("#0b0b0c");
  const [light, setLight] = useState("#ffffff");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // secondary fields
  const [ssid, setSsid] = useState("My network");
  const [password, setPassword] = useState("");
  const [enc, setEnc] = useState("WPA");
  const [to, setTo] = useState("");
  const [subject, setSubject] = useState("");

  const payload =
    mode === "text"
      ? value
      : mode === "url"
        ? value
        : mode === "wifi"
          ? `WIFI:T:${enc};S:${escapeWifi(ssid)};${password ? `P:${escapeWifi(password)};` : ""};`
          : mode === "email"
            ? `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(value)}`
            : mode === "phone"
              ? `tel:${value}`
              : `sms:${value}?body=${encodeURIComponent(to)}`;

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const QRCode = (await import("qrcode")).default;
        if (!canvasRef.current || !payload) return;
        await QRCode.toCanvas(canvasRef.current, payload, {
          width: size,
          margin,
          errorCorrectionLevel: ec,
          color: { dark, light },
        });
        if (alive) setError("");
      } catch (e) {
        if (alive) setError((e as Error).message || "Could not render that QR code.");
      }
    })();
    return () => {
      alive = false;
    };
  }, [payload, size, margin, ec, dark, light]);

  async function png() {
    if (!canvasRef.current) return;
    const a = document.createElement("a");
    a.href = canvasRef.current.toDataURL("image/png");
    a.download = "qr-code.png";
    a.click();
  }

  async function svg() {
    const QRCode = (await import("qrcode")).default;
    const s = await QRCode.toString(payload, {
      type: "svg",
      margin,
      errorCorrectionLevel: ec,
      color: { dark, light },
    });
    const blob = new Blob([s], { type: "image/svg+xml" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "qr-code.svg";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(payload);
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      /* ignore */
    }
  }

  const field = "field h-9 px-2 text-[13px]";

  return (
    <div className="grid overflow-hidden rounded-[18px] border border-line-strong bg-surface lg:grid-cols-[1fr_340px]">
      <div className="border-b border-line p-4 sm:p-5 lg:border-b-0 lg:border-r">
        <div className="flex flex-wrap gap-1.5">
          {(["url", "text", "wifi", "email", "phone", "sms"] as Mode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)} data-active={mode === m} className="chip capitalize">
              {m}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {mode === "url" && (
            <label className="block">
              <span className="label mb-1.5 block">Link</span>
              <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="https://…" className={field} />
            </label>
          )}
          {mode === "text" && (
            <label className="block">
              <span className="label mb-1.5 block">Text</span>
              <textarea value={value} onChange={(e) => setValue(e.target.value)} className="field min-h-[96px] p-2 text-[13px]" />
            </label>
          )}
          {mode === "wifi" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block sm:col-span-2">
                <span className="label mb-1.5 block">Network name</span>
                <input value={ssid} onChange={(e) => setSsid(e.target.value)} className={field} />
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Password</span>
                <input value={password} onChange={(e) => setPassword(e.target.value)} className={field} />
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Security</span>
                <select value={enc} onChange={(e) => setEnc(e.target.value)} className={field}>
                  <option value="WPA">WPA / WPA2</option>
                  <option value="WEP">WEP</option>
                  <option value="nopass">Open</option>
                </select>
              </label>
            </div>
          )}
          {mode === "email" && (
            <div className="grid gap-3">
              <label className="block">
                <span className="label mb-1.5 block">To</span>
                <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="hello@example.com" className={field} />
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Subject</span>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} className={field} />
              </label>
              <label className="block">
                <span className="label mb-1.5 block">Body</span>
                <textarea value={value} onChange={(e) => setValue(e.target.value)} className="field min-h-[72px] p-2 text-[13px]" />
              </label>
            </div>
          )}
          {(mode === "phone" || mode === "sms") && (
            <label className="block">
              <span className="label mb-1.5 block">{mode === "phone" ? "Phone number" : "Message"}</span>
              <input value={mode === "phone" ? value : value} onChange={(e) => setValue(e.target.value)} className={field} />
            </label>
          )}

          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label mb-1.5 block">Size</span>
              <select value={size} onChange={(e) => setSize(Number(e.target.value))} className={field}>
                {[200, 320, 480, 640, 1024].map((s) => <option key={s} value={s}>{s} px</option>)}
              </select>
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Error correction</span>
              <select value={ec} onChange={(e) => setEc(e.target.value as any)} className={field}>
                <option value="L">Low (7%)</option>
                <option value="M">Medium (15%)</option>
                <option value="Q">Quartile (25%)</option>
                <option value="H">High (30%)</option>
              </select>
            </label>
            <label className="block">
              <span className="label mb-1.5 block">Margin</span>
              <input type="number" min={0} max={10} value={margin} onChange={(e) => setMargin(Number(e.target.value))} className={field} />
            </label>
            <div className="flex items-end gap-2">
              <label className="flex-1">
                <span className="label mb-1.5 block">Ink</span>
                <input type="color" value={dark} onChange={(e) => setDark(e.target.value)} className="field h-9 p-1" />
              </label>
              <label className="flex-1">
                <span className="label mb-1.5 block">Paper</span>
                <input type="color" value={light} onChange={(e) => setLight(e.target.value)} className="field h-9 p-1" />
              </label>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center gap-4 bg-bg-2/40 p-5">
        <div className="flex items-center justify-center rounded-lg bg-white p-3 shadow-sm">
          <canvas ref={canvasRef} className="max-w-full" />
        </div>
        {error && <p className="text-center text-[12px] text-ink">{error}</p>}
        <div className="flex flex-wrap justify-center gap-2">
          <button onClick={png} className="btn btn-accent btn-sm"><Download className="size-3.5" /> PNG</button>
          <button onClick={svg} className="btn btn-sm"><Download className="size-3.5" /> SVG</button>
          <button onClick={copy} className="btn btn-sm">
            {copied ? <><Check className="size-3.5" /> Copied</> : <><Copy className="size-3.5" /> Payload</>}
          </button>
        </div>
        <p className="mono max-w-[240px] break-all text-center text-[10px] leading-relaxed text-ink-3">{payload}</p>
      </div>
    </div>
  );
}
