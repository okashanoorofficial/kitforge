import { chk, num, sel, textTool, genTool, tool, txt } from "./helpers";
import type { Tool } from "./types";
import { caesar, rot13, utf8b64 } from "./str";

const WORDS = "amber anchor apple arrow atlas autumn baker bamboo beacon birch bishop bison blanket bloom boulder breeze bridge bronze brook cabin cactus candle canyon carbon cedar chalk cherry cinder clover cobalt comet copper coral cotton crane creek crystal dawn delta desert drift eagle earth ember emerald falcon feather fern field finch flint forest frost garnet glacier granite grove harbor hazel heron hollow indigo iron island ivory jade jasper jungle kettle lagoon lantern lark lava lemon lilac linen lunar maple marble meadow mesa mint mist moss nectar nickel north nova oak oasis ocean onyx opal orchard otter pearl pebble pepper pine planet plum prairie prism quartz quill rain raven reed ridge river robin rover ruby sage sand sapphire scarlet shadow shell silver sky slate snow solar sparrow spruce star steel stone storm summit sunset swift thistle thunder tide timber topaz trail tulip tundra umber valley vapor velvet violet walnut wave willow wind winter wolf zephyr zinc".split(" ");

const rand = (n: number) => {
  const a = new Uint32Array(n);
  crypto.getRandomValues(a);
  return Array.from(a);
};
const pick = <T,>(arr: T[]) => arr[rand(1)[0] % arr.length];

export const securityTools: Tool[] = [
  genTool("password-generator", "Password Generator", "security", {
    tagline: "Strong random passwords with an entropy estimate.",
    summary: "Generate strong random passwords with your choice of length, symbols and character sets, plus an entropy estimate.",
    keywords: ["password generator", "strong password"],
    worksWith: ["none"],
    options: [
      num("length", "Length", 20, { min: 4, max: 128 }),
      chk("upper", "Uppercase (A–Z)", true),
      chk("lower", "Lowercase (a–z)", true),
      chk("digits", "Digits (0–9)", true),
      chk("symbols", "Symbols (!@#$…)", true),
      chk("avoid", "Avoid look-alikes (Il1O0)", false),
      num("count", "How many", 1, { min: 1, max: 40 }),
    ],
    generate: (o) => {
      let up = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", lo = "abcdefghijklmnopqrstuvwxyz", di = "0123456789", sy = "!@#$%^&*()-_=+[]{};:,.?/";
      if (o.avoid) { up = up.replace(/[IO]/g, ""); lo = lo.replace(/[lo]/g, ""); di = di.replace(/[01]/g, ""); }
      const pool = (o.upper ? up : "") + (o.lower ? lo : "") + (o.digits ? di : "") + (o.symbols ? sy : "");
      if (!pool) return "Select at least one character set.";
      const out = Array.from({ length: o.count }, () => {
        const bytes = new Uint32Array(o.length);
        crypto.getRandomValues(bytes);
        let p = "";
        for (const b of bytes) p += pool[b % pool.length];
        return p;
      });
      const bits = Math.round(o.length * Math.log2(pool.length));
      return out.join("\n") + (o.count === 1 ? `\n\nEntropy  ≈ ${bits} bits` : "");
    },
  }),

  genTool("passphrase-generator", "Passphrase Generator", "security", {
    tagline: "Memorable multi-word passphrases.",
    summary: "Generate memorable passphrases from a large word list, with custom separators and capitalisation.",
    keywords: ["passphrase", "diceware"],
    worksWith: ["none"],
    options: [num("words", "Words", 4, { min: 2, max: 12 }), sel("sep", "Separator", "-", [["-", "hyphen"], [" ", "space"], [".", "dot"], ["_", "underscore"], ["", "none"]]), chk("caps", "Capitalise words", false), chk("number", "Add a number", true), num("count", "How many", 1, { min: 1, max: 20 })],
    generate: (o) => {
      const out = Array.from({ length: o.count }, () => {
        const parts = Array.from({ length: o.words }, () => { const w = pick(WORDS); return o.caps ? w[0].toUpperCase() + w.slice(1) : w; });
        if (o.number) parts[parts.length - 1] += String(rand(1)[0] % 100).padStart(2, "0");
        return parts.join(o.sep);
      });
      return out.join("\n");
    },
  }),

  genTool("random-string", "Random String Generator", "security", {
    tagline: "Random strings from any character set.",
    summary: "Generate random strings with a custom alphabet, length and prefix.",
    keywords: ["random string", "random id"],
    worksWith: ["none"],
    options: [num("length", "Length", 16, { min: 1, max: 256 }), sel("alphabet", "Alphabet", "alnum", [["alnum", "Letters + numbers"], ["alpha", "Letters only"], ["lower", "Lowercase"], ["num", "Numbers"], ["hex", "Hex"], ["base58", "Base58"], ["custom", "Custom"]]) , txt("custom", "Custom alphabet", ""), txt("prefix", "Prefix", ""), num("count", "How many", 1, { min: 1, max: 100 })],
    generate: (o) => {
      const sets: Record<string, string> = { alnum: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789", alpha: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz", lower: "abcdefghijklmnopqrstuvwxyz", num: "0123456789", hex: "0123456789abcdef", base58: "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz" };
      const pool = (o.alphabet === "custom" ? o.custom : sets[o.alphabet]) || sets.alnum;
      return Array.from({ length: o.count }, () => {
        const b = new Uint32Array(o.length); crypto.getRandomValues(b);
        let s = ""; for (const x of b) s += pool[x % pool.length];
        return o.prefix + s;
      }).join("\n");
    },
  }),

  genTool("secret-key", "Secret Key Generator", "security", {
    tagline: "256-bit keys as hex, Base64 or Base64URL.",
    summary: "Generate cryptographically random secret keys and export them as hex, Base64 or Base64URL.",
    keywords: ["secret key", "api key", "random key"],
    worksWith: ["none"],
    options: [sel("size", "Key size", "32", [["16", "128-bit"], ["24", "192-bit"], ["32", "256-bit"], ["64", "512-bit"]]), sel("format", "Format", "hex", [["hex", "Hex"], ["base64", "Base64"], ["base64url", "Base64URL"]]), num("count", "How many", 1, { min: 1, max: 20 })],
    generate: (o) => {
      const bytes = new Uint8Array(Number(o.size));
      return Array.from({ length: o.count }, () => {
        crypto.getRandomValues(bytes);
        if (o.format === "hex") return Array.from(bytes).map((b) => b.toString(16).padStart(2, "0")).join("");
        let bin = ""; bytes.forEach((b) => (bin += String.fromCharCode(b)));
        const b64 = btoa(bin);
        return o.format === "base64url" ? b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : b64;
      }).join("\n");
    },
  }),

  genTool("pin-generator", "PIN Generator", "security", {
    tagline: "Random numeric PINs.",
    summary: "Generate random numeric PINs of any length, with optional unique digits.",
    keywords: ["pin generator", "numeric pin"],
    worksWith: ["none"],
    options: [num("length", "Length", 6, { min: 3, max: 16 }), chk("unique", "No repeated digits", false), num("count", "How many", 1, { min: 1, max: 50 })],
    generate: (o) => Array.from({ length: o.count }, () => {
      if (o.unique) return [..."0123456789"].sort(() => Math.random() - 0.5).slice(0, Math.min(10, o.length)).join("");
      const b = new Uint32Array(o.length); crypto.getRandomValues(b);
      return Array.from(b).map((x) => x % 10).join("");
    }).join("\n"),
  }),

  genTool("otp-generator", "OTP Generator", "security", {
    tagline: "6-digit one-time codes for testing.",
    summary: "Generate random one-time passcodes for testing two-factor flows.",
    keywords: ["otp generator", "2fa code", "one time password"],
    worksWith: ["none"],
    options: [num("digits", "Digits", 6, { min: 4, max: 10 }), num("count", "How many", 5, { min: 1, max: 100 })],
    generate: (o) => Array.from({ length: o.count }, () => {
      const b = new Uint32Array(o.digits); crypto.getRandomValues(b);
      return Array.from(b).map((x) => x % 10).join("");
    }).join("\n"),
  }),

  genTool("uuid-generator", "UUID Generator", "security", {
    tagline: "RFC 4122 version 4 UUIDs.",
    summary: "Generate random version 4 UUIDs, one per line, ready to copy into code or a database.",
    keywords: ["uuid", "guid", "uuid v4"],
    worksWith: ["none"],
    options: [num("count", "How many", 5, { min: 1, max: 100 }), chk("upper", "Uppercase", false), chk("braces", "Wrap in braces", false)],
    generate: (o) => Array.from({ length: o.count }, () => {
      const u = typeof crypto.randomUUID === "function" ? crypto.randomUUID() : (() => {
        const b = crypto.getRandomValues(new Uint8Array(16));
        b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
        const h = Array.from(b).map((x) => x.toString(16).padStart(2, "0")).join("");
        return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
      })();
      const v = o.upper ? u.toUpperCase() : u;
      return o.braces ? `{${v}}` : v;
    }).join("\n"),
  }),

  genTool("nanoid-generator", "Nano ID Generator", "security", {
    tagline: "Short, URL-safe random IDs.",
    summary: "Generate short, URL-safe Nano ID style identifiers with a custom length and alphabet.",
    keywords: ["nanoid", "short id", "url safe id"],
    worksWith: ["none"],
    options: [num("length", "Length", 21, { min: 4, max: 64 }), txt("alphabet", "Alphabet", "useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict"), num("count", "How many", 5, { min: 1, max: 100 })],
    generate: (o) => {
      const a = o.alphabet || "abcdefghijklmnopqrstuvwxyz0123456789";
      return Array.from({ length: o.count }, () => {
        const b = new Uint32Array(o.length); crypto.getRandomValues(b);
        return Array.from(b).map((x) => a[x % a.length]).join("");
      }).join("\n");
    },
  }),

  textTool("password-strength", "Password Strength", "security", {
    tagline: "Estimate entropy and how long a crack would take.",
    summary: "Estimate password strength from length and character sets, with a rough offline cracking time.",
    keywords: ["password strength", "entropy"],
    worksWith: ["text"],
    placeholder: "Type a password to test…",
    run: (s) => {
      if (!s) return "Type a password.";
      const sets: [RegExp, number][] = [[/[a-z]/, 26], [/[A-Z]/, 26], [/[0-9]/, 10], [/[^a-zA-Z0-9]/, 33]];
      let pool = 0; const used: string[] = [];
      for (const [re, n] of sets) if (re.test(s)) { pool += n; used.push(String(n)); }
      const bits = Math.round(s.length * Math.log2(pool || 1));
      const guesses = Math.pow(2, bits);
      const seconds = guesses / 1e10;
      const human = seconds < 60 ? `${seconds.toFixed(1)} seconds` : seconds < 3600 ? `${(seconds / 60).toFixed(0)} minutes` : seconds < 86400 ? `${(seconds / 3600).toFixed(0)} hours` : seconds < 3.15e7 ? `${(seconds / 86400).toFixed(0)} days` : seconds < 3.15e10 ? `${(seconds / 3.15e7).toFixed(0)} years` : "longer than the sun will burn";
      return `Length        ${s.length}\nPool size     ${pool} symbols (${used.join(" + ")})\nEntropy       ${bits} bits\nStrength      ${bits < 40 ? "weak" : bits < 60 ? "fair" : bits < 80 ? "strong" : "excellent"}\nOffline time  ~${human} at 10 billion guesses/s`;
    },
  }),

  textTool("text-redactor", "Text Redactor", "security", {
    tagline: "Black out emails, phones, cards and names.",
    summary: "Redact email addresses, phone numbers, card numbers and long IDs from text before you share it.",
    keywords: ["redact text", "hide personal data"],
    worksWith: ["text"],
    options: [chk("emails", "Emails", true), chk("phones", "Phone numbers", true), chk("cards", "Card numbers", true), chk("ids", "Long numbers / IDs", false), txt("mask", "Replacement", "[redacted]")],
    run: (s, o) => {
      let out = s;
      if (o.emails) out = out.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, o.mask);
      if (o.phones) out = out.replace(/(?:\+?\d{1,3}[ -]?)?(?:\(?\d{2,4}\)?[ -]?){2,5}\d{2,4}/g, (m) => (m.replace(/\D/g, "").length >= 7 ? o.mask : m));
      if (o.cards) out = out.replace(/\b(?:\d[ -]?){13,19}\b/g, o.mask);
      if (o.ids) out = out.replace(/\b[A-Z0-9]{12,}\b/g, o.mask);
      return out;
    },
  }),

  textTool("url-cleaner", "URL Cleaner", "security", {
    tagline: "Strip utm_, fbclid, gclid and other tracking.",
    summary: "Remove tracking parameters like utm_*, fbclid and gclid from one or many links.",
    keywords: ["remove utm", "clean url", "strip tracking"],
    worksWith: ["text"],
    options: [chk("keepOthers", "Keep non-tracking params", true)],
    run: (s, o) => {
      const junk = /^(utm_|fbclid|gclid|dclid|msclkid|yclid|igshid|mc_cid|mc_eid|_ga|ref|ref_src|ref_url|vero_conv|vero_id|wickedid|oly_anon_id|oly_enc_id|s_kwcid|twclid|ttclid|li_fat_id|gbraid|wbraid)$/i;
      return s.split(/\s+/).filter(Boolean).map((u) => {
        try {
          const url = new URL(u);
          if (!o.keepOthers) { url.search = ""; }
          else {
            const params = [...url.searchParams.entries()].filter(([k]) => !junk.test(k));
            url.search = "";
            params.forEach(([k, v]) => url.searchParams.append(k, v));
          }
          return url.toString();
        } catch { return u; }
      }).join("\n");
    },
  }),

  textTool("caesar-cipher", "Caesar Cipher", "security", {
    tagline: "Shift letters by any amount, both ways.",
    summary: "Encode or decode text with a Caesar shift cipher.",
    keywords: ["caesar cipher", "shift cipher"],
    worksWith: ["text"],
    options: [num("shift", "Shift", 3, { min: -25, max: 25 }), sel("mode", "Mode", "encode", [["encode", "Encode"], ["decode", "Decode"]])],
    run: (s, o) => caesar(s, o.mode === "decode" ? -o.shift : o.shift),
  }),

  textTool("rot13", "ROT13", "security", {
    tagline: "The classic 13-letter rotation.",
    summary: "Encode or decode text with ROT13, which is its own inverse.",
    keywords: ["rot13", "rotate letters"],
    worksWith: ["text"],
    run: (s) => rot13(s),
  }),

  textTool("basic-auth", "Basic Auth Header", "security", {
    tagline: "Build an Authorization header from a user and password.",
    summary: "Encode a username and password into a Basic Authorization header value.",
    keywords: ["basic auth", "authorization header"],
    worksWith: ["text"],
    options: [txt("user", "Username", ""), txt("pass", "Password", "")],
    run: (_, o) => `Authorization: Basic ${utf8b64(`${o.user}:${o.pass}`)}`,
  }),

  tool("hash-generator", "Hash Generator", "security", {
    tagline: "SHA-1, SHA-256, SHA-384 and SHA-512.",
    summary: "Hash text with the Web Crypto API and compare SHA-1, SHA-256, SHA-384 and SHA-512 output.",
    keywords: ["sha256", "hash generator"],
    worksWith: ["text"],
    kind: "custom",
    ui: "hash",
  }),

  tool("jwt-decoder", "JWT Decoder", "security", {
    tagline: "Read a token's header and claims.",
    summary: "Decode a JSON Web Token header and payload locally, with expiry highlighted.",
    keywords: ["jwt decoder", "decode jwt"],
    worksWith: ["text", "code"],
    kind: "custom",
    ui: "jwt",
    also: ["developer"],
  }),

  tool("qr-code-generator", "QR Code Generator", "security", {
    tagline: "Links, text, Wi-Fi and contacts as a QR code.",
    summary: "Generate a QR code for a link, text, Wi-Fi network or contact and download it as PNG or SVG.",
    keywords: ["qr code", "qr generator"],
    worksWith: ["none"],
    kind: "custom",
    ui: "qr",
    also: ["utilities", "business"],
  }),
];
