// Client-side file processors. Everything runs in the browser; nothing is uploaded.

export type OutFile = { name: string; blob: Blob };
export type ToolResult = {
  files: OutFile[];
  text?: string;
  info?: { label: string; value: string }[];
  palette?: string[];
  preview?: string;
  entries?: { name: string; size: number; blob: Blob }[];
};

const MIME: Record<string, string> = {
  jpeg: "image/jpeg", jpg: "image/jpeg", png: "image/png", webp: "image/webp",
  avif: "image/avif", gif: "image/gif", svg: "image/svg+xml", pdf: "application/pdf",
};
const EXT: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif",
};

const baseName = (name: string) => name.replace(/\.[^.]+$/, "");

/** Blob from typed bytes, dodging the Uint8Array<ArrayBufferLike> / BlobPart mismatch. */
const bytesBlob = (data: Uint8Array | ArrayBuffer, type?: string) =>
  new Blob([data as unknown as BlobPart], type ? { type } : undefined);

function loadImage(file: File | Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read that image.")); };
    img.src = url;
  });
}

function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error(`This browser cannot encode ${type}.`))), type, quality);
  });
}

async function encode(canvas: HTMLCanvasElement, format: string, quality: number, fallbackName: string): Promise<OutFile> {
  const type = MIME[format] ?? "image/png";
  let blob: Blob;
  try { blob = await canvasBlob(canvas, type, type === "image/png" ? undefined : quality / 100); }
  catch { blob = await canvasBlob(canvas, "image/png"); }
  const ext = EXT[blob.type] ?? (format === "jpeg" ? "jpg" : format);
  return { name: `${fallbackName}.${ext}`, blob };
}

function maxDim(w: number, h: number, max: number): [number, number] {
  if (!max || Math.max(w, h) <= max) return [w, h];
  const s = max / Math.max(w, h);
  return [Math.round(w * s), Math.round(h * s)];
}

function drawTo(w: number, h: number, fn: (ctx: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext("2d")!;
  fn(ctx);
  return c;
}

type RGB = [number, number, number];
const hex = (r: number, g: number, b: number) => "#" + [r, g, b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("");
const rgbTuple = (c: string): RGB => {
  const h = String(c).replace("#", "");
  const p = (i: number) => parseInt(h.slice(i, i + 2) || "0", 16) || 0;
  return [p(0), p(2), p(4)];
};

function extractPalette(img: HTMLImageElement, count: number): string[] {
  const c = drawTo(Math.min(160, img.naturalWidth), Math.min(160, img.naturalHeight), (ctx) => ctx.drawImage(img, 0, 0, Math.min(160, img.naturalWidth), Math.min(160, img.naturalHeight)));
  const data = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
  const buckets = new Map<string, { r: number; g: number; b: number; n: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 80) continue;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    const key = [Math.round(r / 32), Math.round(g / 32), Math.round(b / 32)].join(",");
    const e = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0 };
    e.r += r; e.g += g; e.b += b; e.n++;
    buckets.set(key, e);
  }
  return [...buckets.values()]
    .sort((a, b) => b.n - a.n)
    .slice(0, count)
    .map((e) => hex(e.r / e.n, e.g / e.n, e.b / e.n));
}

async function processImage(tool: string, files: File[], o: Record<string, any>): Promise<ToolResult> {
  // aliases
  if (tool === "image-flip") tool = "flip-image";
  if (tool === "image-filters") tool = "image-filter";
  if (tool === "add-text-to-image") tool = "add-caption";
  if (tool === "image-viewer") tool = "image-dimensions";
  if (tool === "image-metadata") {
    const img = await loadImage(files[0]);
    const W = img.naturalWidth, H = img.naturalHeight;
    return { files: [], preview: URL.createObjectURL(files[0]), info: [
      { label: "File", value: files[0].name },
      { label: "Type", value: files[0].type || "unknown" },
      { label: "Size", value: `${(files[0].size/1024).toFixed(1)} KB` },
      { label: "Width", value: `${W} px` },
      { label: "Height", value: `${H} px` },
    ] };
  }
  if (tool === "color-extractor") {
    const img = await loadImage(files[0]);
    const palette = extractPalette(img, Number(o.count ?? 6));
    return { files: [], palette, text: palette.join("\n"), preview: "" };
  }
  if (tool === "image-dimensions") {
    const img = await loadImage(files[0]);
    const W = img.naturalWidth, H = img.naturalHeight;
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    const g = gcd(W, H);
    return {
      files: [],
      preview: URL.createObjectURL(files[0]),
      info: [
        { label: "File", value: files[0].name },
        { label: "Width", value: `${W} px` },
        { label: "Height", value: `${H} px` },
        { label: "Aspect ratio", value: `${W / g}:${H / g}` },
        { label: "Megapixels", value: `${((W * H) / 1e6).toFixed(2)} MP` },
        { label: "File size", value: `${(files[0].size / 1024).toFixed(1)} KB` },
      ],
    };
  }
  if (tool === "image-to-ascii") {
    const img0 = await loadImage(files[0]);
    const cols = Math.max(10, Math.min(400, Math.round(Number(o.width ?? 100))));
    const rows = Math.max(1, Math.min(600, Math.round(cols * (img0.naturalHeight / Math.max(1, img0.naturalWidth)) * 0.5)));
    const rampName = String(o.charset ?? "standard");
    const ramp = rampName === "blocks" ? " ░▒▓█" : rampName === "minimal" ? " .:oO" : " .:-=+*#%@";
    const invert = !!o.invert;
    const small = drawTo(cols, rows, (ctx) => ctx.drawImage(img0, 0, 0, cols, rows));
    const data = small.getContext("2d")!.getImageData(0, 0, cols, rows).data;
    const outLines: string[] = [];
    for (let y = 0; y < rows; y++) {
      let line = "";
      for (let x = 0; x < cols; x++) {
        const i = (y * cols + x) * 4;
        const lum = (0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]) / 255;
        const t = invert ? lum : 1 - lum;
        line += ramp[Math.min(ramp.length - 1, Math.floor(t * ramp.length))];
      }
      outLines.push(line.replace(/\s+$/, ""));
    }
    return { files: [], text: outLines.join("\n") };
  }
  if (tool === "image-to-base64") {
    const b64 = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error("Could not read file"));
      r.readAsDataURL(files[0]);
    });
    return { files: [], text: b64 };
  }

  const results: OutFile[] = [];
  for (const file of files) {
    const img = await loadImage(file);
    const W = img.naturalWidth, H = img.naturalHeight;
    let canvas: HTMLCanvasElement;
    let outFormat = String(o.format ?? "auto");
    const isBatch = tool === "batch-images";
    if (outFormat === "auto") outFormat = (EXT[file.type] ?? "png") === "jpg" ? "jpeg" : EXT[file.type] ?? "png";
    const name = baseName(file.name) + (isBatch ? "" : "-kitforge");

    if (tool === "flip-image") {
      const mode = String(o.mode ?? "horizontal");
      canvas = drawTo(W, H, (ctx) => {
        ctx.save();
        if (mode === "horizontal" || mode === "both") { ctx.translate(W, 0); ctx.scale(-1, 1); }
        if (mode === "vertical" || mode === "both") { ctx.translate(0, H); ctx.scale(1, -1); }
        ctx.drawImage(img, 0, 0, W, H);
        ctx.restore();
      });
      results.push(await encode(canvas, "png", 92, name));
      continue;
    }
    if (tool === "image-filter") {
      const f = String(o.filter ?? "grayscale");
      const filter = f === "grayscale" ? "grayscale(1)" : f === "sepia" ? "sepia(1)" : f === "invert" ? "invert(1)" : f === "warm" ? "sepia(0.35) saturate(1.4)" : f === "cool" ? "saturate(0.8) hue-rotate(20deg)" : f === "dramatic" ? "contrast(1.3) saturate(1.2) brightness(0.95)" : "none";
      canvas = drawTo(W, H, (ctx) => { ctx.filter = filter; ctx.drawImage(img, 0, 0, W, H); });
      results.push(await encode(canvas, "png", 92, name));
      continue;
    }
    if (tool === "add-caption") {
      const text = String(o.text ?? "");
      const size = Math.max(8, Number(o.size ?? 48));
      const color = String(o.color ?? "#ffffff");
      const pos = String(o.position ?? "bottom");
      canvas = drawTo(W, H, (ctx) => {
        ctx.drawImage(img, 0, 0, W, H);
        ctx.font = `bold ${size}px sans-serif`;
        ctx.fillStyle = color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        const y = pos === "top" ? size + 20 : pos === "center" ? H / 2 : H - size - 20;
        ctx.shadowColor = "rgba(0,0,0,0.6)";
        ctx.shadowBlur = 8;
        ctx.fillText(text, W / 2, y, W - 40);
      });
      results.push(await encode(canvas, "png", 92, name));
      continue;
    }

    switch (tool) {
      case "image-compress":
      case "image-convert": {
        const [w, h] = maxDim(W, H, Number(o.max ?? 0));
        canvas = drawTo(w, h, (ctx) => ctx.drawImage(img, 0, 0, w, h));
        break;
      }
      case "image-resize": {
        let w = Number(o.width ?? 0), h = Number(o.height ?? 0);
        const pct = Number(o.percent ?? 0);
        if (pct > 0) { w = Math.round((W * pct) / 100); h = Math.round((H * pct) / 100); }
        if (!w && !h) { w = W; h = H; }
        if (w && !h) h = Math.round((w * H) / W);
        if (h && !w) w = Math.round((h * W) / H);
        if (o.lock) h = Math.round((w * H) / W);
        canvas = drawTo(w, h, (ctx) => ctx.drawImage(img, 0, 0, w, h));
        break;
      }
      case "image-crop": {
        const x = (Number(o.x) / 100) * W, y = (Number(o.y) / 100) * H;
        const w = (Number(o.w) / 100) * W, h = (Number(o.h) / 100) * H;
        canvas = drawTo(Math.max(1, w), Math.max(1, h), (ctx) => ctx.drawImage(img, x, y, w, h, 0, 0, w, h));
        break;
      }
      case "image-rotate": {
        const angle = (Number(o.angle ?? 90) * Math.PI) / 180;
        const swap = Math.abs(Math.round(Number(o.angle) / 90)) % 2 === 1;
        const cw = swap ? H : W, ch = swap ? W : H;
        canvas = drawTo(cw, ch, (ctx) => {
          ctx.translate(cw / 2, ch / 2);
          ctx.rotate(angle);
          if (o.flipH) ctx.scale(-1, 1);
          if (o.flipV) ctx.scale(1, -1);
          ctx.drawImage(img, -W / 2, -H / 2);
        });
        break;
      }
      case "photo-editor": {
        canvas = drawTo(W, H, (ctx) => {
          const b = Number(o.brightness ?? 100), c = Number(o.contrast ?? 100), s = Number(o.saturate ?? 100);
          const f = String(o.filter ?? "none");
          const extra = f === "mono" ? " grayscale(1)" : f === "sepia" ? " sepia(0.8)" : f === "warm" ? " sepia(0.25) saturate(1.3)" : f === "cool" ? " hue-rotate(-12deg) saturate(1.1)" : f === "noir" ? " grayscale(1) contrast(1.25)" : "";
          ctx.filter = `brightness(${b}%) contrast(${c}%) saturate(${s}%)${extra}`;
          ctx.drawImage(img, 0, 0);
        });
        break;
      }
      case "grayscale-image":
      case "invert-image":
      case "sepia-filter":
      case "blur-image":
      case "pixelate-image": {
        if (tool === "pixelate-image") {
          const size = Math.max(2, Number(o.size ?? 12));
          const sw = Math.max(1, Math.round(W / size)), sh = Math.max(1, Math.round(H / size));
          const tiny = drawTo(sw, sh, (ctx) => ctx.drawImage(img, 0, 0, sw, sh));
          canvas = drawTo(W, H, (ctx) => { ctx.imageSmoothingEnabled = false; ctx.drawImage(tiny, 0, 0, W, H); });
        } else {
          canvas = drawTo(W, H, (ctx) => {
            if (tool === "grayscale-image") ctx.filter = "grayscale(1)";
            if (tool === "invert-image") ctx.filter = "invert(1)";
            if (tool === "sepia-filter") ctx.filter = "sepia(1)";
            if (tool === "blur-image") ctx.filter = `blur(${Number(o.radius ?? 8)}px)`;
            ctx.drawImage(img, 0, 0);
          });
        }
        break;
      }
      case "image-watermark": {
        canvas = drawTo(W, H, (ctx) => {
          ctx.drawImage(img, 0, 0);
          const fs = (Number(o.size ?? 5) / 100) * Math.min(W, H);
          ctx.font = `700 ${fs}px "Inter Tight", sans-serif`;
          ctx.fillStyle = `rgba(255,255,255,${Number(o.opacity ?? 55) / 100})`;
          const text = String(o.text ?? "kitforge");
          const m = ctx.measureText(text);
          const pad = fs * 0.6;
          const pos = String(o.position ?? "br");
          let x = W - m.width - pad, y = H - pad;
          if (pos === "bl" || pos === "tl") x = pad;
          if (pos === "tr" || pos === "tl") y = pad + fs * 0.8;
          if (pos === "center") { x = (W - m.width) / 2; y = H / 2; }
          ctx.shadowColor = "rgba(0,0,0,.35)"; ctx.shadowBlur = fs * 0.15;
          ctx.fillText(text, x, y);
        });
        break;
      }
      case "remove-metadata": {
        canvas = drawTo(W, H, (ctx) => ctx.drawImage(img, 0, 0));
        outFormat = file.type.includes("png") ? "png" : "jpeg";
        break;
      }
      case "image-split": {
        const rows = Number(o.rows ?? 2), cols = Number(o.cols ?? 2);
        const tw = Math.floor(W / cols), th = Math.floor(H / rows);
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const tile = drawTo(tw, th, (ctx) => ctx.drawImage(img, c * tw, r * th, tw, th, 0, 0, tw, th));
          results.push(await encode(tile, "png", 100, `${baseName(file.name)}-${r + 1}-${c + 1}`));
        }
        continue;
      }
      case "favicon-generator": {
        for (const s of [16, 32, 48, 180, 192, 512]) {
          const sq = drawTo(s, s, (ctx) => ctx.drawImage(img, 0, 0, s, s));
          results.push({ name: `icon-${s}.png`, blob: await canvasBlob(sq, "image/png") });
        }
        continue;
      }
      case "profile-picture-maker": {
        const s = Math.min(W, H);
        const sq = drawTo(s, s, (ctx) => ctx.drawImage(img, (W - s) / 2, (H - s) / 2, s, s, 0, 0, s, s));
        canvas = drawTo(Number(o.width ?? 512), Number(o.height ?? 512), (ctx) => ctx.drawImage(sq, 0, 0, Number(o.width ?? 512), Number(o.height ?? 512)));
        outFormat = "png";
        break;
      }
      case "meme-generator": {
        canvas = drawTo(W, H, (ctx) => {
          ctx.drawImage(img, 0, 0);
          const fs = Math.max(16, (Number(o.size ?? 9) / 100) * Math.min(W, H) * 1.6);
          ctx.font = `700 ${fs}px Impact, "Arial Black", sans-serif`;
          ctx.textAlign = "center";
          ctx.lineJoin = "round";
          const wrap = (text: string): string[] => {
            const wordsArr = String(text).toUpperCase().split(/\s+/).filter(Boolean);
            const linesArr: string[] = [];
            let cur = "";
            for (const w of wordsArr) {
              const test = cur ? cur + " " + w : w;
              if (ctx.measureText(test).width > W * 0.92 && cur) { linesArr.push(cur); cur = w; }
              else cur = test;
            }
            if (cur) linesArr.push(cur);
            return linesArr;
          };
          const drawBlock = (textRaw: string, top: boolean) => {
            const block = wrap(textRaw);
            const lh = fs * 1.08;
            block.forEach((l, idx) => {
              const y = top ? fs * 0.9 + idx * lh : H - fs * 0.45 - (block.length - 1 - idx) * lh;
              ctx.strokeStyle = "rgba(0,0,0,.85)";
              ctx.lineWidth = Math.max(2, fs * 0.14);
              ctx.strokeText(l, W / 2, y);
              ctx.fillStyle = "#fff";
              ctx.fillText(l, W / 2, y);
            });
          };
          if (String(o.top ?? "").trim()) drawBlock(String(o.top), true);
          if (String(o.bottom ?? "").trim()) drawBlock(String(o.bottom), false);
        });
        outFormat = "png";
        break;
      }
      case "duotone-image": {
        const [sr, sg, sb] = rgbTuple(String(o.shadow ?? "#111827"));
        const [hr, hg, hb] = rgbTuple(String(o.highlight ?? "#f59e0b"));
        canvas = drawTo(W, H, (ctx) => {
          ctx.drawImage(img, 0, 0);
          const id = ctx.getImageData(0, 0, W, H);
          const d = id.data;
          for (let i = 0; i < d.length; i += 4) {
            const lum = (0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]) / 255;
            d[i] = sr + (hr - sr) * lum;
            d[i + 1] = sg + (hg - sg) * lum;
            d[i + 2] = sb + (hb - sb) * lum;
          }
          ctx.putImageData(id, 0, 0);
        });
        outFormat = "png";
        break;
      }
      case "color-blind-simulator": {
        const matrices: Record<string, number[]> = {
          protanopia: [0.567, 0.433, 0, 0.558, 0.442, 0, 0, 0.242, 0.758],
          deuteranopia: [0.625, 0.375, 0, 0.7, 0.3, 0, 0, 0.3, 0.7],
          tritanopia: [0.95, 0.05, 0, 0, 0.433, 0.567, 0, 0.475, 0.525],
          achromatopsia: [0.299, 0.587, 0.114, 0.299, 0.587, 0.114, 0.299, 0.587, 0.114],
        };
        const m = matrices[String(o.type ?? "deuteranopia")] ?? matrices.deuteranopia;
        canvas = drawTo(W, H, (ctx) => {
          ctx.drawImage(img, 0, 0);
          const id = ctx.getImageData(0, 0, W, H);
          const d = id.data;
          for (let i = 0; i < d.length; i += 4) {
            const r = d[i], g = d[i + 1], b = d[i + 2];
            d[i] = Math.min(255, Math.max(0, m[0] * r + m[1] * g + m[2] * b));
            d[i + 1] = Math.min(255, Math.max(0, m[3] * r + m[4] * g + m[5] * b));
            d[i + 2] = Math.min(255, Math.max(0, m[6] * r + m[7] * g + m[8] * b));
          }
          ctx.putImageData(id, 0, 0);
        });
        outFormat = "png";
        break;
      }
      case "sharpen-image": {
        const amt = Math.max(0, Math.min(3, Number(o.amount ?? 0.8)));
        canvas = drawTo(W, H, (ctx) => {
          ctx.drawImage(img, 0, 0);
          const id = ctx.getImageData(0, 0, W, H);
          const src = new Uint8ClampedArray(id.data);
          const d = id.data;
          const at = (x: number, y: number, c: number) => src[(y * W + x) * 4 + c];
          for (let y = 1; y < H - 1; y++) {
            for (let x = 1; x < W - 1; x++) {
              const i = (y * W + x) * 4;
              for (let c = 0; c < 3; c++) {
                d[i + c] = Math.min(255, Math.max(0, (1 + 4 * amt) * at(x, y, c) - amt * (at(x - 1, y, c) + at(x + 1, y, c) + at(x, y - 1, c) + at(x, y + 1, c))));
              }
            }
          }
          ctx.putImageData(id, 0, 0);
        });
        outFormat = "png";
        break;
      }
      case "vignette-image": {
        const strength = Math.max(5, Math.min(100, Number(o.strength ?? 55))) / 100;
        canvas = drawTo(W, H, (ctx) => {
          ctx.drawImage(img, 0, 0);
          const r = Math.sqrt(W * W + H * H) / 2;
          const grad = ctx.createRadialGradient(W / 2, H / 2, r * 0.42, W / 2, H / 2, r);
          grad.addColorStop(0, "rgba(0,0,0,0)");
          grad.addColorStop(1, `rgba(0,0,0,${strength})`);
          ctx.fillStyle = grad;
          ctx.fillRect(0, 0, W, H);
        });
        outFormat = "png";
        break;
      }
      case "image-to-size": {
        const target = Math.max(10, Number(o.targetKb ?? 200)) * 1024;
        const type = String(o.format ?? "jpeg") === "webp" ? "image/webp" : "image/jpeg";
        let scale = 1;
        let best: Blob | null = null;
        canvas = drawTo(W, H, (ctx) => ctx.drawImage(img, 0, 0));
        for (let attempt = 0; attempt < 8; attempt++) {
          const w = Math.max(16, Math.round(W * scale));
          const h = Math.max(16, Math.round(H * scale));
          const c = drawTo(w, h, (ctx) => ctx.drawImage(img, 0, 0, w, h));
          let lo = 0.05;
          let hi = 0.95;
          let chosen: Blob | null = null;
          for (let q = 0; q < 7; q++) {
            const mid = (lo + hi) / 2;
            const b = await canvasBlob(c, type, mid);
            if (b.size <= target) { chosen = b; lo = mid; }
            else hi = mid;
          }
          if (chosen) { best = chosen; canvas = c; break; }
          const smallest = await canvasBlob(c, type, 0.05);
          if (!best || smallest.size < best.size) { best = smallest; canvas = c; }
          scale *= 0.8;
        }
        results.push({ name: `${name}.${type === "image/webp" ? "webp" : "jpg"}`, blob: best ?? (await canvasBlob(canvas, type, 0.8)) });
        continue;
      }
      case "batch-images": {
        const [w, h] = maxDim(W, H, Number(o.width ?? 0));
        canvas = drawTo(w, h, (ctx) => ctx.drawImage(img, 0, 0, w, h));
        break;
      }
      default:
        canvas = drawTo(W, H, (ctx) => ctx.drawImage(img, 0, 0));
    }
    results.push(await encode(canvas, outFormat, Number(o.quality ?? 90), name));
  }

  return { files: results, preview: results[0] ? URL.createObjectURL(results[0].blob) : undefined };
}

// --- PDF ---------------------------------------------------------------------
function decodePdfLiteral(raw: string): string {
  return raw.replace(/\\([nrtbf()\\]|[0-7]{1,3}|.)/gs, (_m, g: string) => {
    if (/^[0-7]{1,3}$/.test(g)) return String.fromCharCode(parseInt(g, 8));
    switch (g) {
      case "n": return "\n";
      case "r": return "\r";
      case "t": return "\t";
      case "b": return "\b";
      case "f": return "\f";
      default: return g;
    }
  });
}

function decodePdfHex(raw: string): string {
  const clean = raw.replace(/[^0-9a-fA-F]/g, "");
  let out = "";
  for (let i = 0; i + 1 < clean.length; i += 2) out += String.fromCharCode(parseInt(clean.slice(i, i + 2), 16));
  return out;
}

/** Decode Flate-compressed content streams and pull text operators out of them. */
async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const { unzlibSync, inflateSync } = await import("fflate");
  const latin = new TextDecoder("windows-1252");
  const raw = latin.decode(bytes);
  const streams: string[] = [];
  const marker = /stream\r?\n/g;
  let match: RegExpExecArray | null;

  while ((match = marker.exec(raw))) {
    const start = match.index + match[0].length;
    const end = raw.indexOf("endstream", start);
    if (end < 0) break;
    const dictionary = raw.slice(Math.max(0, match.index - 500), match.index);
    const data = bytes.subarray(start, end);
    let decoded: Uint8Array | null = null;

    if (/\/FlateDecode/.test(dictionary)) {
      try { decoded = unzlibSync(data); } catch {
        try { decoded = inflateSync(data); } catch { decoded = null; }
      }
    } else if (!/\/Filter\s*\//.test(dictionary)) {
      decoded = data;
    }

    if (decoded) {
      const body = latin.decode(decoded);
      if (/\b(?:Tj|TJ|Td|TD|T\*)\b/.test(body)) streams.push(body);
    }
    marker.lastIndex = end + 9;
  }

  const content = streams.length ? streams.join("\n") : raw;
  const pieces: string[] = [];
  // A string or TJ array immediately followed by a text showing operator.
  const show = /(\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>|\[(?:[^\[\]]|\((?:\\.|[^\\()])*\))*\])\s*(?:Tj|TJ|'|")/g;
  let op: RegExpExecArray | null;
  while ((op = show.exec(content))) {
    const token = op[1];
    if (token.startsWith("[")) {
      const inner = /\((?:\\.|[^\\()])*\)|<[0-9A-Fa-f\s]+>/g;
      let part: RegExpExecArray | null;
      while ((part = inner.exec(token))) {
        const p = part[0];
        if (p.startsWith("(")) pieces.push(decodePdfLiteral(p.slice(1, -1)));
        else pieces.push(decodePdfHex(p.slice(1, -1)));
      }
    } else if (token.startsWith("(")) {
      pieces.push(decodePdfLiteral(token.slice(1, -1)));
    } else {
      pieces.push(decodePdfHex(token.slice(1, -1)));
    }
    if (pieces.length > 0) pieces.push(" ");
  }

  return pieces
    .join("")
    .replace(/\u0000/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function parsePages(spec: string, total: number): number[] {
  const out = new Set<number>();
  for (const part of String(spec).split(",")) {
    const p = part.trim();
    if (!p) continue;
    const m = p.match(/^(\d+)\s*-\s*(\d+)$/);
    if (m) {
      const a = Math.max(1, Number(m[1])), b = Math.min(total, Number(m[2]));
      for (let i = a; i <= b; i++) out.add(i - 1);
    } else if (/^\d+$/.test(p)) {
      const i = Number(p);
      if (i >= 1 && i <= total) out.add(i - 1);
    }
  }
  return [...out].sort((a, b) => a - b);
}

async function processPdf(tool: string, files: File[], o: Record<string, any>): Promise<ToolResult> {
  const { PDFDocument, degrees, rgb, StandardFonts } = await import("pdf-lib");
  const bytes = async (f: File) => new Uint8Array(await f.arrayBuffer());

  if (tool === "pdf-merge") {
    const out = await PDFDocument.create();
    for (const f of files) {
      const doc = await PDFDocument.load(await bytes(f));
      const pages = await out.copyPages(doc, doc.getPageIndices());
      pages.forEach((p) => out.addPage(p));
    }
    return { files: [{ name: "merged.pdf", blob: bytesBlob(await out.save(), "application/pdf") }] };
  }

  const doc = await PDFDocument.load(await bytes(files[0]));
  const total = doc.getPageCount();

  if (tool === "pdf-page-counter") {
    return { files: [], info: [{ label: "File", value: files[0].name }, { label: "Pages", value: String(total) }, { label: "Size", value: `${(files[0].size/1024).toFixed(1)} KB` }] };
  }

  if (tool === "pdf-compare") {
    const fileB = files[1] || files[0];
    const docB = await PDFDocument.load(await bytes(fileB));
    const totalB = docB.getPageCount();
    const [textA, textB] = await Promise.all([
      extractPdfText(await bytes(files[0])),
      extractPdfText(await bytes(fileB)),
    ]);
    const wordsA = textA ? textA.split(/\s+/).length : 0;
    const wordsB = textB ? textB.split(/\s+/).length : 0;
    const comparable = textA.length > 0 && textB.length > 0;
    const sameText = comparable && textA === textB;
    const aName = files[0].name; const bName = fileB.name;
    const aSize = files[0].size; const bSize = fileB.size;
    return { files: [], info: [
      { label: "File A", value: aName },
      { label: "Pages A", value: String(total) },
      { label: "Size A", value: `${(aSize/1024).toFixed(1)} KB` },
      { label: "File B", value: bName },
      { label: "Pages B", value: String(totalB) },
      { label: "Size B", value: `${(bSize/1024).toFixed(1)} KB` },
      { label: "Same page count", value: total === totalB ? "Yes" : "No" },
      { label: "Words A / B", value: comparable ? `${wordsA} / ${wordsB}` : "No extractable text" },
      { label: "Text content", value: comparable ? (sameText ? "Identical" : "Different") : "Could not compare (scanned or image-only PDF)" },
    ] };
  }

  if (tool === "pdf-word-counter") {
    const text = await extractPdfText(await bytes(files[0]));
    const words = text ? text.split(/\s+/).filter(Boolean).length : 0;
    const characters = text.replace(/\s/g, "").length;
    return { files: [], info: [
      { label: "File", value: files[0].name },
      { label: "Pages", value: String(total) },
      { label: "Words", value: String(words) },
      { label: "Characters", value: String(characters) },
      { label: "Characters (with spaces)", value: String(text.length) },
      { label: "Extraction", value: words ? "Text streams decoded locally" : "No machine-readable text (scanned/image-only PDF)" },
    ], text: text || "" };
  }

  if (tool === "pdf-info") {
    const sizes = doc.getPages().map((p, i) => ({ i: i + 1, w: Math.round(p.getWidth()), h: Math.round(p.getHeight()) }));
    const info = [
      { label: "Pages", value: String(total) },
      { label: "Title", value: doc.getTitle() || "—" },
      { label: "Author", value: doc.getAuthor() || "—" },
      { label: "Producer", value: doc.getProducer() || "—" },
      { label: "Created", value: doc.getCreationDate()?.toISOString().slice(0, 10) ?? "—" },
      { label: "Page sizes", value: [...new Set(sizes.map((s) => `${s.w}×${s.h}`))].join(", ") },
    ];
    return { files: [], info };
  }

  if (tool === "pdf-split") {
    const out: OutFile[] = [];
    const name = baseName(files[0].name);
    if (o.mode === "each") {
      for (let i = 0; i < total; i++) {
        const d = await PDFDocument.create();
        const [p] = await d.copyPages(doc, [i]);
        d.addPage(p);
        out.push({ name: `${name}-page-${i + 1}.pdf`, blob: bytesBlob(await d.save(), "application/pdf") });
      }
    } else if (o.mode === "every") {
      const n = Math.max(1, Number(o.every ?? 2));
      for (let start = 0; start < total; start += n) {
        const idx = Array.from({ length: Math.min(n, total - start) }, (_, k) => start + k);
        const d = await PDFDocument.create();
        const pages = await d.copyPages(doc, idx);
        pages.forEach((p) => d.addPage(p));
        out.push({ name: `${name}-${start + 1}-${start + idx.length}.pdf`, blob: bytesBlob(await d.save(), "application/pdf") });
      }
    } else {
      const groups = String(o.ranges).split(",").map((s) => parsePages(s, total)).filter((g) => g.length);
      groups.forEach((g, i) => out.push({ name: `${name}-part-${i + 1}.pdf`, blob: bytesBlob(new Uint8Array(), "application/pdf") }));
      for (let i = 0; i < groups.length; i++) {
        const d = await PDFDocument.create();
        const pages = await d.copyPages(doc, groups[i]);
        pages.forEach((p) => d.addPage(p));
        out[i].blob = bytesBlob(await d.save(), "application/pdf");
      }
    }
    return { files: out };
  }

  if (tool === "pdf-rotate") {
    const sel = o.pages ? parsePages(o.pages, total) : doc.getPageIndices();
    doc.getPages().forEach((p, i) => { if (sel.includes(i)) p.setRotation(degrees(Number(o.angle ?? 90))); });
    return { files: [{ name: `${baseName(files[0].name)}-rotated.pdf`, blob: bytesBlob(await doc.save(), "application/pdf") }] };
  }

  if (tool === "pdf-delete-pages" || tool === "pdf-extract-pages") {
    const sel = parsePages(o.pages, total);
    const keep = tool === "pdf-delete-pages" ? Array.from({ length: total }, (_, i) => i).filter((i) => !sel.includes(i)) : sel;
    if (!keep.length) throw new Error("That would leave no pages.");
    const d = await PDFDocument.create();
    const pages = await d.copyPages(doc, keep);
    pages.forEach((p) => d.addPage(p));
    return { files: [{ name: `${baseName(files[0].name)}-pages.pdf`, blob: bytesBlob(await d.save(), "application/pdf") }] };
  }

  if (tool === "pdf-reorder") {
    const order = parsePages(o.order, total);
    const final = [...order, ...Array.from({ length: total }, (_, i) => i).filter((i) => !order.includes(i))];
    const d = await PDFDocument.create();
    const pages = await d.copyPages(doc, final);
    pages.forEach((p) => d.addPage(p));
    return { files: [{ name: `${baseName(files[0].name)}-reordered.pdf`, blob: bytesBlob(await d.save(), "application/pdf") }] };
  }

  if (tool === "pdf-watermark") {
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    for (const p of doc.getPages()) {
      const { width, height } = p.getSize();
      const size = Number(o.size ?? 48);
      p.drawText(String(o.text ?? "CONFIDENTIAL"), {
        x: width / 2 - (String(o.text).length * size * 0.5) / 2,
        y: height / 2,
        size,
        font,
        color: rgb(0.35, 0.35, 0.35),
        opacity: Number(o.opacity ?? 18) / 100,
        rotate: degrees(35),
      });
    }
    return { files: [{ name: `${baseName(files[0].name)}-watermarked.pdf`, blob: bytesBlob(await doc.save(), "application/pdf") }] };
  }

  if (tool === "pdf-page-numbers") {
    const font = await doc.embedFont(StandardFonts.Helvetica);
    const start = Number(o.start ?? 1), size = Number(o.size ?? 10);
    doc.getPages().forEach((p, i) => {
      const { width, height } = p.getSize();
      const label = String(start + i);
      const pos = String(o.position ?? "bottom-center");
      const w = font.widthOfTextAtSize(label, size);
      const x = pos.endsWith("right") ? width - 36 - w : pos.endsWith("left") ? 36 : width / 2 - w / 2;
      const y = pos.startsWith("top") ? height - 28 : 22;
      p.drawText(label, { x, y, size, font, color: rgb(0.3, 0.3, 0.3) });
    });
    return { files: [{ name: `${baseName(files[0].name)}-numbered.pdf`, blob: bytesBlob(await doc.save(), "application/pdf") }] };
  }

  if (tool === "pdf-flip") {
    for (const p of doc.getPages()) {
      const { width, height } = p.getSize();
      if (String(o.dir ?? "h") === "v") {
        p.translateContent(0, height);
        p.scaleContent(1, -1);
      } else {
        p.translateContent(width, 0);
        p.scaleContent(-1, 1);
      }
    }
    return { files: [{ name: `${baseName(files[0].name)}-flipped.pdf`, blob: bytesBlob(await doc.save(), "application/pdf") }] };
  }

  if (tool === "pdf-metadata-editor") {
    const setIf = (v: any, fn: (s: string) => void) => {
      const t = String(v ?? "").trim();
      if (t) fn(t);
    };
    setIf(o.title, (v) => doc.setTitle(v));
    setIf(o.author, (v) => doc.setAuthor(v));
    setIf(o.subject, (v) => doc.setSubject(v));
    setIf(o.keywords, (v) => doc.setKeywords(v.split(",").map((x) => x.trim()).filter(Boolean)));
    setIf(o.creator, (v) => doc.setCreator(v));
    const saved = await doc.save();
    return {
      files: [{ name: `${baseName(files[0].name)}-metadata.pdf`, blob: bytesBlob(saved, "application/pdf") }],
      info: [
        { label: "Title", value: doc.getTitle() || "—" },
        { label: "Author", value: doc.getAuthor() || "—" },
        { label: "Subject", value: doc.getSubject() || "—" },
        { label: "Keywords", value: doc.getKeywords() || "—" },
      ],
    };
  }

  if (tool === "pdf-add-blank-pages") {
    const count = Math.max(1, Math.min(100, Math.round(Number(o.count ?? 1))));
    const atRaw = String(o.at ?? "").trim();
    if (!atRaw) {
      for (let i = 0; i < count; i++) doc.addPage();
    } else {
      const at = Math.max(0, Math.min(total, Math.round(Number(atRaw)) || 0));
      for (let i = 0; i < count; i++) doc.insertPage(at);
    }
    return {
      files: [{ name: `${baseName(files[0].name)}-extended.pdf`, blob: bytesBlob(await doc.save(), "application/pdf") }],
      info: [{ label: "Pages now", value: String(doc.getPageCount()) }],
    };
  }

  if (tool === "pdf-page-size") {
    const sizes: Record<string, [number, number]> = {
      a3: [841.89, 1190.55],
      a4: [595.28, 841.89],
      a5: [419.53, 595.28],
      letter: [612, 792],
      legal: [612, 1008],
    };
    const [tw, th] = sizes[String(o.size ?? "a4")] ?? sizes.a4;
    const outDoc = await PDFDocument.create();
    for (const page of doc.getPages()) {
      const embedded = await outDoc.embedPage(page);
      const landscape = o.size === "a4" ? embedded.width > embedded.height : false;
      const pw = landscape ? th : tw;
      const ph = landscape ? tw : th;
      const newPage = outDoc.addPage([pw, ph]);
      const fit = String(o.fit ?? "fit") === "fit";
      const scale = fit ? Math.min(pw / embedded.width, ph / embedded.height) : 1;
      const w = embedded.width * scale;
      const h = embedded.height * scale;
      newPage.drawPage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
    }
    return { files: [{ name: `${baseName(files[0].name)}-resized.pdf`, blob: bytesBlob(await outDoc.save(), "application/pdf") }] };
  }

  if (tool === "pdf-sign") {
    const font = await doc.embedFont(StandardFonts.TimesRomanItalic);
    const name = String(o.name ?? "").trim() || "Signed";
    const size = Number(o.size ?? 20);
    for (const p of doc.getPages()) {
      const { width } = p.getSize();
      const w = font.widthOfTextAtSize(name, size);
      const left = String(o.position ?? "bottom-right") === "bottom-left";
      const x = left ? 48 : width - 48 - w;
      const y = 56;
      p.drawLine({ start: { x: left ? 48 : width - 48 - Math.max(w, 140), y }, end: { x: left ? 48 + Math.max(w, 140) : width - 48, y }, thickness: 0.75, color: rgb(0.15, 0.15, 0.15) });
      p.drawText(name, { x, y: y + 8, size, font, color: rgb(0.1, 0.1, 0.35) });
    }
    return { files: [{ name: `${baseName(files[0].name)}-signed.pdf`, blob: bytesBlob(await doc.save(), "application/pdf") }] };
  }

  // compress
  const blob = bytesBlob(await doc.save({ useObjectStreams: true }), "application/pdf");
  return { files: [{ name: `${baseName(files[0].name)}-compressed.pdf`, blob }] };
}

// --- Images to PDF -----------------------------------------------------------
async function imagesToPdf(files: File[], o: Record<string, any>): Promise<ToolResult> {
  const { PDFDocument } = await import("pdf-lib");
  const doc = await PDFDocument.create();
  for (const f of files) {
    const img = await loadImage(f);
    const c = drawTo(img.naturalWidth, img.naturalHeight, (ctx) => ctx.drawImage(img, 0, 0));
    const jpg = await canvasBlob(c, "image/jpeg", 0.92);
    const embedded = await doc.embedJpg(new Uint8Array(await jpg.arrayBuffer()));
    let pw = 595.28, ph = 841.89;
    if (o.page === "letter") { pw = 612; ph = 792; }
    if (o.page === "fit") { pw = embedded.width; ph = embedded.height; }
    const landscape = o.orient === "landscape" || (o.orient === "auto" && embedded.width > embedded.height);
    if (landscape && o.page !== "fit") [pw, ph] = [ph, pw];
    const page = doc.addPage([pw, ph]);
    const margin = o.page === "fit" ? 0 : 24;
    const scale = Math.min((pw - margin * 2) / embedded.width, (ph - margin * 2) / embedded.height);
    const w = embedded.width * scale, h = embedded.height * scale;
    page.drawImage(embedded, { x: (pw - w) / 2, y: (ph - h) / 2, width: w, height: h });
  }
  return { files: [{ name: "images.pdf", blob: bytesBlob(await doc.save(), "application/pdf") }] };
}

// --- Files -------------------------------------------------------------------
const SIGNATURES: { sig: number[]; type: string; ext: string }[] = [
  { sig: [0x89, 0x50, 0x4e, 0x47], type: "image/png", ext: "png" },
  { sig: [0xff, 0xd8, 0xff], type: "image/jpeg", ext: "jpg" },
  { sig: [0x47, 0x49, 0x46, 0x38], type: "image/gif", ext: "gif" },
  { sig: [0x25, 0x50, 0x44, 0x46], type: "application/pdf", ext: "pdf" },
  { sig: [0x50, 0x4b, 0x03, 0x04], type: "application/zip", ext: "zip" },
  { sig: [0x52, 0x49, 0x46, 0x46], type: "audio/video (RIFF)", ext: "riff" },
  { sig: [0x1a, 0x45, 0xdf, 0xa3], type: "video/webm or matroska", ext: "webm" },
  { sig: [0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70], type: "video/mp4", ext: "mp4" },
  { sig: [0x49, 0x44, 0x33], type: "audio/mpeg", ext: "mp3" },
  { sig: [0x4f, 0x67, 0x67, 0x53], type: "audio/ogg", ext: "ogg" },
  { sig: [0x7f, 0x45, 0x4c, 0x46], type: "application/x-elf", ext: "elf" },
  { sig: [0x4d, 0x5a], type: "application/x-msdownload", ext: "exe" },
  { sig: [0x77, 0x4f, 0x46, 0x46], type: "font/woff", ext: "woff" },
  { sig: [0x77, 0x4f, 0x46, 0x32], type: "font/woff2", ext: "woff2" },
];

function detect(head: Uint8Array): { type: string; ext: string } {
  for (const s of SIGNATURES) {
    if (s.sig.every((b, i) => head[i] === b)) return { type: s.type, ext: s.ext };
  }
  return { type: "application/octet-stream", ext: "bin" };
}

const fmtSize = (n: number) => {
  const u = ["B", "KB", "MB", "GB"];
  let i = 0; while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(i ? 1 : 0)} ${u[i]}`;
};

async function sha(algo: "SHA-1" | "SHA-256" | "SHA-512", buf: ArrayBuffer) {
  const d = await crypto.subtle.digest(algo, buf);
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function processFile(tool: string, files: File[], o: Record<string, any>): Promise<ToolResult> {
  if (tool === "folder-inspector") {
    const total = files.reduce((n, f) => n + f.size, 0);
    return {
      files: [],
      info: [
        { label: "Files", value: String(files.length) },
        { label: "Total size", value: fmtSize(total) },
        ...files
          .slice()
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((f) => ({ label: f.name, value: `${fmtSize(f.size)} · ${f.type || "unknown"}` })),
      ],
    };
  }

  if (tool === "file-hash") {
    const algo = String(o.algo ?? "SHA-256");
    const out: string[] = [];
    for (const f of files) {
      const h = await sha(algo as "SHA-1" | "SHA-256" | "SHA-512", await f.arrayBuffer());
      out.push(`${f.name}\n  ${fmtSize(f.size)} · ${algo} ${h}`);
    }
    return { files: [], text: out.join("\n\n") };
  }

  if (tool === "batch-rename") {
    const prefix = String(o.prefix ?? "");
    const suffix = String(o.suffix ?? "");
    const start = Number(o.start ?? 1);
    const out = files.map((f, i) => {
      const ext = f.name.includes(".") ? "." + f.name.split(".").pop() : "";
      const base = f.name.replace(/\.[^.]+$/, "");
      const next = `${prefix}${start + i}${suffix}${ext}`;
      return `${f.name}  ->  ${next}`;
    });
    return { files: [], text: out.join("\n") || "No files provided." };
  }

  if (tool === "zip-browser") {
    const { unzipSync } = await import("fflate");
    try {
      const data = unzipSync(new Uint8Array(await files[0].arrayBuffer()));
      const entries = Object.entries(data).filter(([name]) => !name.endsWith("/"));
      const lines = entries.map(([name, bytes]) => `${fmtSize(bytes.length).padStart(9)}  ${name}`);
      const total = entries.reduce((n, [, bytes]) => n + bytes.length, 0);
      return {
        files: [],
        text: lines.length ? lines.join("\n") : "ZIP is empty.",
        info: [
          { label: "Entries", value: String(entries.length) },
          { label: "Uncompressed", value: fmtSize(total) },
          { label: "Archive", value: fmtSize(files[0].size) },
        ],
      };
    } catch {
      throw new Error("That file is not a readable ZIP archive.");
    }
  }

  if (tool === "file-to-base64") {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.onerror = () => reject(new Error("Could not read that file."));
      r.readAsDataURL(files[0]);
    });
    const text = String(o.format ?? "dataurl") === "raw" ? dataUrl.slice(dataUrl.indexOf(",") + 1) : dataUrl;
    return { files: [], text };
  }

  if (tool === "checksum-compare") {
    if (files.length < 2) return { files: [], text: "Add at least two files to compare their checksums." };
    const lines: string[] = [];
    const hashes: string[] = [];
    for (const f of files) {
      const h = await sha("SHA-256", await f.arrayBuffer());
      hashes.push(h);
      lines.push(`${f.name}\n  ${fmtSize(f.size)} · SHA-256 ${h}`);
    }
    const allSame = hashes.every((h) => h === hashes[0]);
    lines.push("", allSame ? "Verdict: all files are identical (same SHA-256)." : "Verdict: files differ.");
    return { files: [], text: lines.join("\n") };
  }

  if (tool === "duplicate-finder") {
    const bySize = new Map<number, File[]>();
    for (const f of files) {
      const arr = bySize.get(f.size) ?? [];
      arr.push(f);
      bySize.set(f.size, arr);
    }
    const out: string[] = [];
    let dupCount = 0;
    for (const group of [...bySize.values()].filter((g) => g.length > 1)) {
      const byHash = new Map<string, File[]>();
      for (const f of group) {
        const h = await sha("SHA-256", await f.arrayBuffer());
        const arr = byHash.get(h) ?? [];
        arr.push(f);
        byHash.set(h, arr);
      }
      for (const [h, dupes] of byHash) {
        if (dupes.length < 2) continue;
        dupCount += dupes.length - 1;
        out.push(`Identical files (${fmtSize(dupes[0].size)} each):`);
        dupes.forEach((f) => out.push(`  ${f.name}`));
        out.push(`  SHA-256 ${h}`, "");
      }
    }
    return { files: [], text: dupCount ? out.join("\n") : `No duplicates found among ${files.length} files (${files.reduce((n, f) => n + f.size, 0) > 0 ? fmtSize(files.reduce((n, f) => n + f.size, 0)) : "0 B"} total).` };
  }

  if (tool === "hex-viewer") {
    const limit = Math.max(16, Math.min(1048576, Math.round(Number(o.limit ?? 4096))));
    const fullBuffer = await files[0].arrayBuffer();
    const buf = new Uint8Array(fullBuffer.slice(0, limit));
    const width = 16;
    const out: string[] = [];
    for (let i = 0; i < buf.length; i += width) {
      const chunk = buf.slice(i, i + width);
      const hexPart = Array.from({ length: width }, (_, j) => (j < chunk.length ? chunk[j].toString(16).padStart(2, "0") : "  ")).join(" ");
      const ascii = Array.from(chunk).map((b) => (b >= 32 && b <= 126 ? String.fromCharCode(b) : ".")).join("");
      out.push(`${i.toString(16).padStart(8, "0")}  ${hexPart}  |${ascii}|`);
    }
    return { files: [], text: out.join("\n") || "(empty file)" };
  }

  if (tool === "zip-create") {
    const { zip } = await import("fflate");
    const entries: Record<string, Uint8Array> = {};
    for (const f of files) entries[o.dirs ? f.name : baseName(f.name) + "." + (f.name.split(".").pop() ?? "bin")] = new Uint8Array(await f.arrayBuffer());
    const zipped = await new Promise<Uint8Array>((resolve, reject) => zip(entries, { level: Number(o.level ?? 6) as any }, (err, data) => (err ? reject(err) : resolve(data))));
    return { files: [{ name: "archive.zip", blob: bytesBlob(zipped, "application/zip") }] };
  }

  if (tool === "file-size-analyzer") {
    const total = files.reduce((n, f) => n + f.size, 0);
    const rows = files.sort((a, b) => b.size - a.size).map((f) => ({ label: f.name, value: `${fmtSize(f.size)} · ${((f.size / total) * 100).toFixed(1)}%` }));
    return { files: [], info: [{ label: "Total", value: fmtSize(total) }, { label: "Files", value: String(files.length) }, ...rows] };
  }

  const f = files[0];
  const buf = await f.arrayBuffer();
  const head = new Uint8Array(buf.slice(0, 16));
  const detected = detect(head);

  if (tool === "file-type-detector") {
    return {
      files: [],
      text: [
        `Name        ${f.name}`,
        `Reported    ${f.type || "unknown"}`,
        `Detected    ${detected.type}`,
        `Signature   ${[...head.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join(" ")}`,
        `Size        ${fmtSize(f.size)}`,
      ].join("\n"),
    };
  }

  if (tool === "checksum") {
    const [s1, s256, s512] = await Promise.all([sha("SHA-1", buf), sha("SHA-256", buf), sha("SHA-512", buf)]);
    return { files: [], text: `File     ${f.name}\nSize     ${fmtSize(f.size)}\n\nSHA-1    ${s1}\nSHA-256  ${s256}\nSHA-512  ${s512}` };
  }

  // file-inspector
  const s256 = await sha("SHA-256", buf);
  return {
    files: [],
    info: [
      { label: "Name", value: f.name },
      { label: "Reported type", value: f.type || "unknown" },
      { label: "Detected type", value: detected.type },
      { label: "Size", value: fmtSize(f.size) },
      { label: "Signature", value: [...head.slice(0, 8)].map((b) => b.toString(16).padStart(2, "0")).join(" ") },
      { label: "SHA-256", value: s256 },
    ],
  };
}

async function processZip(tool: string, files: File[], _o: Record<string, any>): Promise<ToolResult> {
  const { unzipSync } = await import("fflate");
  const data = unzipSync(new Uint8Array(await files[0].arrayBuffer()));
  const entries = Object.entries(data)
    .filter(([name]) => !name.endsWith("/"))
    .map(([name, bytes]) => ({ name, size: bytes.length, blob: bytesBlob(bytes) }));
  return { files: [], entries };
}

// --- Social ------------------------------------------------------------------
async function processSocial(tool: string, files: File[], o: Record<string, any>): Promise<ToolResult> {
  const presets: Record<string, [number, number]> = {
    "instagram-post": [1080, 1080], "instagram-story": [1080, 1920], "x-post": [1600, 900],
    "linkedin-post": [1200, 627], "youtube-thumb": [1280, 720], "og-image": [1200, 630],
  };
  const [pw, ph] = o.preset === "custom" ? [Number(o.width), Number(o.height)] : presets[o.preset] ?? [1080, 1080];
  const img = files[0] ? await loadImage(files[0]) : null;
  const canvas = drawTo(pw, ph, (ctx) => {
    ctx.fillStyle = String(o.bg ?? "#ff4d00");
    ctx.fillRect(0, 0, pw, ph);
    if (img) {
      const scale = o.fit === "contain" ? Math.min(pw / img.naturalWidth, ph / img.naturalHeight) : Math.max(pw / img.naturalWidth, ph / img.naturalHeight);
      const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
      ctx.drawImage(img, (pw - w) / 2, (ph - h) / 2, w, h);
      ctx.fillStyle = "rgba(0,0,0,.28)";
      ctx.fillRect(0, 0, pw, ph);
    }
    const fs = Math.round(Math.min(pw, ph) * 0.085);
    ctx.fillStyle = "#fff";
    ctx.textAlign = "left";
    ctx.font = `800 ${fs}px "Inter Tight", sans-serif`;
    const headline = String(o.headline ?? "");
    const words = headline.split(" ");
    const linesArr: string[] = [];
    let cur = "";
    for (const w of words) { if ((cur + " " + w).trim().length * fs * 0.52 > pw * 0.84 && cur) { linesArr.push(cur); cur = w; } else cur = (cur + " " + w).trim(); }
    if (cur) linesArr.push(cur);
    const lh = fs * 1.1;
    const startY = ph * 0.72 - (linesArr.length - 1) * lh;
    linesArr.forEach((l, i) => ctx.fillText(l, pw * 0.08, startY + i * lh));
    ctx.font = `500 ${Math.round(fs * 0.28)}px "Inter Tight", sans-serif`;
    ctx.fillStyle = "rgba(255,255,255,.85)";
    ctx.fillText(String(o.sub ?? ""), pw * 0.08, startY + linesArr.length * lh);
  });
  const blob = await canvasBlob(canvas, "image/png");
  return { files: [{ name: `${o.preset ?? "social"}-${pw}x${ph}.png`, blob }], preview: URL.createObjectURL(blob) };
}

// --- Media (audio / video, all local) ----------------------------------------
const fmtDuration = (sec: number) => {
  if (!Number.isFinite(sec) || sec < 0) return "—";
  const s = Math.round(sec);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  const mm = h > 0 ? String(m).padStart(2, "0") : String(m);
  return `${h > 0 ? h + ":" : ""}${mm}:${String(r).padStart(2, "0")}`;
};

function loadMediaElement(file: File, kind: "audio" | "video"): Promise<HTMLMediaElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const el = (kind === "video" ? document.createElement("video") : document.createElement("audio")) as HTMLMediaElement;
    const timer = setTimeout(() => {
      URL.revokeObjectURL(url);
      reject(new Error("Timed out reading that media file. Try a smaller or standard-format file."));
    }, 20000);
    el.preload = "auto";
    if (kind === "video") {
      (el as HTMLVideoElement).muted = true;
      (el as HTMLVideoElement).playsInline = true;
    }
    el.onloadedmetadata = () => {
      clearTimeout(timer);
      resolve(el);
    };
    el.onerror = () => {
      clearTimeout(timer);
      URL.revokeObjectURL(url);
      reject(new Error("Could not read that media file. This browser may not support its format."));
    };
    el.src = url;
  });
}

async function decodeAudio(file: File): Promise<AudioBuffer> {
  const Ctx = window.AudioContext || (window as any).webkitAudioContext;
  if (!Ctx) throw new Error("This browser has no Web Audio support, so audio decoding is unavailable.");
  const ctx: AudioContext = new Ctx();
  try {
    const buf = await file.arrayBuffer();
    return await ctx.decodeAudioData(buf.slice(0));
  } catch {
    throw new Error("Could not decode that audio file. This browser may not support its format.");
  } finally {
    void ctx.close().catch(() => undefined);
  }
}

/** Interleave AudioBuffer channels into a 16-bit PCM WAV blob. */
function encodeWav(buffer: AudioBuffer, startSec: number, endSec: number): Blob {
  const sampleRate = buffer.sampleRate;
  const channels = buffer.numberOfChannels;
  const from = Math.max(0, Math.floor(startSec * sampleRate));
  const to = endSec > 0 ? Math.min(buffer.length, Math.ceil(endSec * sampleRate)) : buffer.length;
  const frames = Math.max(1, to - from);
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = frames * blockAlign;
  const out = new ArrayBuffer(44 + dataSize);
  const view = new DataView(out);
  const writeStr = (off: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, dataSize, true);

  const channelData: Float32Array[] = [];
  for (let c = 0; c < channels; c++) channelData.push(buffer.getChannelData(c));
  let off = 44;
  for (let i = from; i < to; i++) {
    for (let c = 0; c < channels; c++) {
      const v = Math.max(-1, Math.min(1, channelData[c][i] ?? 0));
      view.setInt16(off, v < 0 ? v * 0x8000 : v * 0x7fff, true);
      off += 2;
    }
  }
  return bytesBlob(new Uint8Array(out), "audio/wav");
}

async function processMedia(tool: string, files: File[], o: Record<string, any>): Promise<ToolResult> {
  const file = files[0];

  if (tool === "audio-info" || tool === "audio-inspector") {
    let info: { label: string; value: string }[];
    try {
      const buffer = await decodeAudio(file);
      let peak = 0;
      for (let c = 0; c < buffer.numberOfChannels; c++) {
        const data = buffer.getChannelData(c);
        for (let i = 0; i < data.length; i += 16) {
          const a = Math.abs(data[i]);
          if (a > peak) peak = a;
        }
      }
      const kbps = buffer.duration > 0 ? Math.round(((file.size * 8) / buffer.duration) / 1000) : 0;
      info = [
        { label: "File", value: file.name },
        { label: "Type", value: file.type || "audio" },
        { label: "Size", value: fmtSize(file.size) },
        { label: "Duration", value: fmtDuration(buffer.duration) },
        { label: "Channels", value: buffer.numberOfChannels === 1 ? "Mono (1)" : buffer.numberOfChannels === 2 ? "Stereo (2)" : String(buffer.numberOfChannels) },
        { label: "Sample rate", value: `${(buffer.sampleRate / 1000).toFixed(1)} kHz` },
        { label: "Est. bitrate", value: kbps ? `~${kbps} kbps` : "—" },
        { label: "Peak level", value: peak > 0 ? `${(20 * Math.log10(peak)).toFixed(1)} dB` : "silent" },
      ];
    } catch {
      const el = await loadMediaElement(file, "audio");
      info = [
        { label: "File", value: file.name },
        { label: "Type", value: file.type || "audio" },
        { label: "Size", value: fmtSize(file.size) },
        { label: "Duration", value: fmtDuration(el.duration) },
      ];
    }
    return { files: [], info };
  }

  if (tool === "video-info" || tool === "video-inspector") {
    const el = (await loadMediaElement(file, "video")) as HTMLVideoElement;
    const W = el.videoWidth || 0;
    const H = el.videoHeight || 0;
    const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
    const g = W && H ? gcd(W, H) : 0;
    return {
      files: [],
      info: [
        { label: "File", value: file.name },
        { label: "Type", value: file.type || "video" },
        { label: "Size", value: fmtSize(file.size) },
        { label: "Duration", value: fmtDuration(el.duration) },
        { label: "Dimensions", value: W ? `${W} × ${H}` : "—" },
        { label: "Aspect ratio", value: g ? `${W / g}:${H / g}` : "—" },
        { label: "Orientation", value: W > H ? "Landscape" : W < H ? "Portrait" : "Square" },
      ],
    };
  }

  if (tool === "video-thumbnail") {
    const el = (await loadMediaElement(file, "video")) as HTMLVideoElement;
    const at = Number(o.at ?? 1);
    const target = o.mode === "percent"
      ? (Math.min(100, Math.max(0, at)) / 100) * (el.duration || 0)
      : at;
    const seekTo = Math.max(0, Math.min(target, Math.max(0, (el.duration || 0) - 0.05)));
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("Seeking stalled. Try a different moment.")), 20000);
      el.onseeked = () => {
        clearTimeout(timer);
        resolve();
      };
      el.currentTime = seekTo;
    });
    let w = el.videoWidth;
    let h = el.videoHeight;
    const maxW = Number(o.maxWidth ?? 0);
    if (maxW > 0 && w > maxW) {
      h = Math.round((h * maxW) / w);
      w = maxW;
    }
    const canvas = drawTo(Math.max(1, w), Math.max(1, h), (ctx) => ctx.drawImage(el, 0, 0, w, h));
    const format = String(o.format ?? "png");
    const type = format === "jpeg" ? "image/jpeg" : "image/png";
    const blob = await canvasBlob(canvas, type, format === "jpeg" ? 0.92 : undefined);
    const ext = format === "jpeg" ? "jpg" : "png";
    const stamp = String(Math.round(seekTo * 10)).replace(".", "p");
    return {
      files: [{ name: `${baseName(file.name)}-frame-${stamp}s.${ext}`, blob }],
      preview: URL.createObjectURL(blob),
      info: [
        { label: "Frame at", value: fmtDuration(seekTo) },
        { label: "Image size", value: `${w} × ${h}` },
      ],
    };
  }

  if (tool === "audio-trim" || tool === "audio-trimmer") {
    const buffer = await decodeAudio(file);
    const start = Number(o.start ?? 0);
    let end = Number(o.end ?? 0);
    if (start >= buffer.duration) throw new Error("The start point is beyond the end of the file.");
    if (end <= 0 || end > buffer.duration) end = buffer.duration;
    if (end <= start) throw new Error("The end point must be after the start point.");
    const blob = encodeWav(buffer, start, end);
    return {
      files: [{ name: `${baseName(file.name)}-trimmed.wav`, blob }],
      info: [
        { label: "Kept", value: `${fmtDuration(start)} → ${fmtDuration(end)} (${fmtDuration(end - start)})` },
        { label: "Format", value: `WAV · ${(buffer.sampleRate / 1000).toFixed(1)} kHz · ${buffer.numberOfChannels === 1 ? "mono" : "stereo"}` },
      ],
    };
  }

  if (tool === "audio-speed") {
    const buffer = await decodeAudio(file);
    const rate = Math.max(0.25, Math.min(4, Number(o.rate ?? 1.25)));
    const OfflineCtx = window.OfflineAudioContext;
    const length = Math.max(1, Math.floor(buffer.duration / rate) * buffer.sampleRate);
    const offline = new OfflineCtx(buffer.numberOfChannels, length, buffer.sampleRate);
    const source = offline.createBufferSource();
    source.buffer = buffer;
    source.playbackRate.value = rate;
    source.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    const blob = encodeWav(rendered, 0, 0);
    return {
      files: [{ name: `${baseName(file.name)}-${rate}x.wav`, blob }],
      info: [{ label: "Speed", value: `${rate}× · ${fmtDuration(buffer.duration)} → ${fmtDuration(rendered.duration)}` }],
    };
  }

  if (tool === "audio-reverse" || tool === "reverse-audio") {
    const buffer = await decodeAudio(file);
    const len = buffer.length;
    const chans: Float32Array[] = [];
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const src = buffer.getChannelData(c);
      const dst = new Float32Array(len);
      for (let i = 0; i < len; i++) dst[i] = src[len - 1 - i];
      chans.push(dst);
    }
    const out = new AudioBuffer({ numberOfChannels: buffer.numberOfChannels, length: len, sampleRate: buffer.sampleRate });
    for (let c = 0; c < buffer.numberOfChannels; c++) out.getChannelData(c).set(chans[c]);
    const blob = encodeWav(out, 0, 0);
    return {
      files: [{ name: `${baseName(file.name)}-reversed.wav`, blob }],
      info: [{ label: "Reversed", value: `Original ${fmtDuration(buffer.duration)} -> Reversed ${fmtDuration(out.duration)}` }],
    };
  }

  if (tool === "audio-volume") {
    const buffer = await decodeAudio(file);
    const gain = Math.max(0, Math.min(2, Number(o.volume ?? 1)));
    const OfflineCtx = window.OfflineAudioContext;
    const offline = new OfflineCtx(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
    const source = offline.createBufferSource();
    source.buffer = buffer;
    const g = offline.createGain();
    g.gain.value = gain;
    source.connect(g);
    g.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    const blob = encodeWav(rendered, 0, 0);
    return {
      files: [{ name: `${baseName(file.name)}-${gain}x.wav`, blob }],
      info: [{ label: "Volume", value: `${gain}x ${fmtDuration(buffer.duration)} -> ${fmtDuration(rendered.duration)}` }],
    };
  }

  if (tool === "normalize-audio" || tool === "audio-normalize") {
    const buffer = await decodeAudio(file);
    const OfflineCtx = window.OfflineAudioContext;
    let peak = 0;
    for (let c = 0; c < buffer.numberOfChannels; c++) {
      const d = buffer.getChannelData(c);
      for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
    }
    const offline = new OfflineCtx(buffer.numberOfChannels, buffer.length, buffer.sampleRate);
    const source = offline.createBufferSource();
    source.buffer = buffer;
    const g = offline.createGain();
    g.gain.value = peak > 0 ? 0.9 / peak : 1;
    source.connect(g);
    g.connect(offline.destination);
    source.start();
    const rendered = await offline.startRendering();
    const blob = encodeWav(rendered, 0, 0);
    return {
      files: [{ name: `${baseName(file.name)}-normalized.wav`, blob }],
      info: [{ label: "Peak", value: peak.toFixed(4) }],
    };
  }

  if (tool === "stereo-to-mono" || tool === "audio-mono") {
    const buffer = await decodeAudio(file);
    const len = buffer.length;
    const dst = new Float32Array(len);
    const n = Math.max(1, buffer.numberOfChannels);
    for (let i = 0; i < len; i++) { let acc = 0; for (let c = 0; c < n; c++) acc += buffer.getChannelData(c)[i]; dst[i] = acc / n; }
    const out = new AudioBuffer({ numberOfChannels: 1, length: len, sampleRate: buffer.sampleRate });
    out.getChannelData(0).set(dst);
    const blob = encodeWav(out, 0, 0);
    return {
      files: [{ name: `${baseName(file.name)}-mono.wav`, blob }],
      info: [{ label: "Channels", value: "stereo -> mono" }],
    };
  }

  // audio-waveform
  const buffer = await decodeAudio(file);
  const width = Math.max(200, Math.min(4000, Number(o.width ?? 1200)));
  const height = Math.max(60, Math.min(1200, Number(o.height ?? 240)));
  const mixed = new Float32Array(buffer.length);
  for (let c = 0; c < buffer.numberOfChannels; c++) {
    const data = buffer.getChannelData(c);
    for (let i = 0; i < buffer.length; i++) mixed[i] += data[i] / buffer.numberOfChannels;
  }
  const canvas = drawTo(width, height, (ctx) => {
    ctx.fillStyle = String(o.bg ?? "#141416");
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = String(o.color ?? "#ff4d00");
    const per = Math.max(1, Math.floor(buffer.length / width));
    const mid = height / 2;
    for (let x = 0; x < width; x++) {
      let peak = 0;
      const from = x * per;
      const to = Math.min(buffer.length, from + per);
      for (let i = from; i < to; i += 8) {
        const a = Math.abs(mixed[i]);
        if (a > peak) peak = a;
      }
      const barH = Math.max(1, peak * mid * 0.96);
      ctx.fillRect(x, mid - barH, 1, barH * 2);
    }
  });
  const blob = await canvasBlob(canvas, "image/png");
  return {
    files: [{ name: `${baseName(file.name)}-waveform.png`, blob }],
    preview: URL.createObjectURL(blob),
    info: [{ label: "Duration", value: fmtDuration(buffer.duration) }],
  };
}

const FILE_TOOLS = new Set([
  "file-inspector",
  "file-type-detector",
  "checksum",
  "file-size-analyzer",
  "zip-create",
  "file-to-base64",
  "checksum-compare",
  "duplicate-finder",
  "hex-viewer",
  "file-hash",
  "batch-rename",
  "folder-inspector",
]);

const ZIP_BROWSER_TOOLS = new Set(["zip-extract", "zip-browser"]);

const SOCIAL_TOOLS = new Set([
  "social-image-maker",
  "instagram-post",
  "instagram-story",
  "x-post-image",
  "linkedin-post-image",
  "youtube-thumbnail",
  "og-image",
]);

const MEDIA_TOOLS = new Set([
  "audio-info",
  "audio-inspector",
  "video-info",
  "video-inspector",
  "video-thumbnail",
  "audio-trim",
  "audio-trimmer",
  "audio-waveform",
  "audio-speed",
  "audio-reverse",
  "reverse-audio",
  "audio-volume",
  "normalize-audio",
  "audio-normalize",
  "stereo-to-mono",
  "audio-mono",
]);

const IMAGE_TOOLS = new Set([
  "image-compress",
  "image-convert",
  "image-resize",
  "image-crop",
  "image-rotate",
  "photo-editor",
  "grayscale-image",
  "invert-image",
  "sepia-filter",
  "blur-image",
  "pixelate-image",
  "image-watermark",
  "image-dimensions",
  "remove-metadata",
  "favicon-generator",
  "image-split",
  "color-extractor",
  "image-to-base64",
  "meme-generator",
  "duotone-image",
  "color-blind-simulator",
  "sharpen-image",
  "vignette-image",
  "image-to-size",
  "image-to-ascii",
  "image-flip",
  "image-filters",
  "add-text-to-image",
  "image-metadata",
  "image-viewer",
  "batch-images",
  "profile-picture-maker",
  // internal aliases
  "flip-image",
  "image-filter",
  "add-caption",
]);

export async function runProcessor(tool: string, files: File[], opts: Record<string, any>): Promise<ToolResult> {
  if (tool === "images-to-pdf") return imagesToPdf(files, opts);
  if (tool.startsWith("pdf-")) return processPdf(tool, files, opts);
  if (ZIP_BROWSER_TOOLS.has(tool)) return processZip(tool, files, opts);
  if (FILE_TOOLS.has(tool)) return processFile(tool, files, opts);
  if (SOCIAL_TOOLS.has(tool)) return processSocial(tool, files, opts);
  if (MEDIA_TOOLS.has(tool)) return processMedia(tool, files, opts);
  if (IMAGE_TOOLS.has(tool)) return processImage(tool, files, opts);
  throw new Error(`No local processor is registered for “${tool}”.`);
}

export function downloadBlob(blob: Blob, name: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

export async function zipResults(files: OutFile[]): Promise<Blob> {
  const { zipSync } = await import("fflate");
  const entries: Record<string, Uint8Array> = {};
  for (const f of files) entries[f.name] = new Uint8Array(await f.blob.arrayBuffer());
  return bytesBlob(zipSync(entries), "application/zip");
}
