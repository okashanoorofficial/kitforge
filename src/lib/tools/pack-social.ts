import { area, chk, colorOpt, num, sel, textTool, genTool, tool, txt } from "./helpers";
import type { Tool } from "./types";

const makeSocial = (slug: string, name: string, tagline: string, summary: string, preset: string, w: number, h: number): Tool =>
  tool(slug, name, "social", {
    tagline,
    summary,
    keywords: [name.toLowerCase(), `${w}x${h}`, "social image"],
    worksWith: ["image"],
    kind: "custom",
    ui: "social",
    options: [
      sel("preset", "Size", preset, [
        ["instagram-post", "Instagram post 1080×1080"],
        ["instagram-story", "Instagram story 1080×1920"],
        ["x-post", "X post 1600×900"],
        ["linkedin-post", "LinkedIn post 1200×627"],
        ["youtube-thumb", "YouTube thumbnail 1280×720"],
        ["og-image", "Open Graph 1200×630"],
        ["custom", "Custom size"],
      ]),
      num("width", "Width", w, { min: 200, max: 4000 }),
      num("height", "Height", h, { min: 200, max: 4000 }),
      txt("headline", "Headline", name.replace(" Maker", "").replace(" Image", "")),
      txt("sub", "Subline", "Made in the browser"),
      txt("bg", "Background", "#ff4d00"),
      sel("fit", "Image fit", "cover", [["cover", "Cover"], ["contain", "Contain"]]),
    ],
  });

export const socialTools: Tool[] = [
  makeSocial("social-image-maker", "Social Image Maker", "Post images for every platform, from one photo.",
    "Turn a photo into a correctly sized social image with a headline, background and safe area.", "instagram-post", 1080, 1080),
  makeSocial("instagram-post", "Instagram Post", "Square posts at 1080×1080.",
    "Create a square Instagram post at 1080×1080 from any photo, with a headline overlay.", "instagram-post", 1080, 1080),
  makeSocial("instagram-story", "Instagram Story", "Stories and Reels covers with safe areas.",
    "Create a vertical Instagram story at 1080×1920 with a safe area guide.", "instagram-story", 1080, 1920),
  makeSocial("x-post-image", "X / Twitter Post Image", "In-feed images at 1600×900.",
    "Create an in-feed image for X at 1600×900 that does not get cropped.", "x-post", 1600, 900),
  makeSocial("linkedin-post-image", "LinkedIn Post Image", "Feed images at 1200×627.",
    "Create a LinkedIn feed or article cover image at 1200×627.", "linkedin-post", 1200, 627),
  makeSocial("youtube-thumbnail", "YouTube Thumbnail", "Bold thumbnails at 1280×720.",
    "Create a YouTube thumbnail at 1280×720 with large readable text.", "youtube-thumb", 1280, 720),
  makeSocial("og-image", "Open Graph Image", "Link previews at 1200×630.",
    "Create a link preview image for websites and blogs at 1200×630.", "og-image", 1200, 630),

  textTool("social-character-counter", "Social Character Counter", "social", {
    tagline: "Live limits for X, Instagram, LinkedIn and more.",
    summary: "Count characters against the limits for X, Instagram, LinkedIn, TikTok, YouTube, SEO titles and SMS.",
    keywords: ["character limit", "twitter counter", "instagram caption limit"],
    worksWith: ["text"],
    run: (s) => {
      const limits: [string, number][] = [["X / Twitter", 280], ["Instagram caption", 2200], ["LinkedIn post", 3000], ["TikTok caption", 2200], ["YouTube title", 100], ["YouTube description", 5000], ["SEO title", 60], ["Meta description", 160], ["SMS", 160]];
      return limits.map(([n, l]) => `${n.padEnd(22)} ${String(s.length).padStart(5)} / ${l}  ${s.length > l ? "over by " + (s.length - l) : "ok"}`).join("\n");
    },
  }),

  textTool("caption-formatter", "Caption Formatter", "social", {
    tagline: "Instagram-safe line breaks and tidy hashtags.",
    summary: "Clean up a caption: normalise line breaks, trim spaces and group hashtags at the end.",
    keywords: ["caption formatter", "instagram caption", "hashtags"],
    worksWith: ["text"],
    options: [sel("breaks", "Line breaks", "double", [["single", "Single"], ["double", "Double (Instagram)"]]), sel("hashtags", "Hashtags", "end", [["end", "Move to the end"], ["keep", "Leave in place"], ["remove", "Remove"]])],
    run: (s, o) => {
      const tags = s.match(/#[\p{L}\p{N}_]+/gu) ?? [];
      let body = s.replace(/#[\p{L}\p{N}_]+/gu, "").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();
      const sep = o.breaks === "double" ? "\n\n" : "\n";
      body = body.split(/\n+/).map((l) => l.trim()).filter(Boolean).join(sep);
      if (o.hashtags === "remove") return body;
      if (o.hashtags === "end" && tags.length) return body + sep + Array.from(new Set(tags)).join(" ");
      return body + (o.hashtags === "keep" ? " " + tags.join(" ") : "");
    },
  }),

  genTool("hashtag-generator", "Hashtag Generator", "social", {
    tagline: "Build a hashtag set from a topic.",
    summary: "Generate a set of relevant hashtag variations from a topic or keyword, ready to paste into a caption.",
    keywords: ["hashtag generator", "tags for instagram"],
    worksWith: ["none"],
    options: [txt("topic", "Topic", "coffee"), num("count", "How many", 15, { min: 5, max: 30 })],
    generate: (o) => {
      const t = String(o.topic).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, "");
      if (!t) return "Enter a topic.";
      const words = [t, `${t}lover`, `${t}life`, `${t}daily`, `${t}gram`, `${t}time`, `${t}addict`, `${t}community`, `insta${t}`, `${t}ofinstagram`, `${t}lovers`, `best${t}`, `${t}inspo`, `${t}aesthetic`, `${t}shop`, `my${t}`, `${t}today`, `${t}vibes`, `${t}world`, `daily${t}`];
      return Array.from(new Set(words)).slice(0, o.count).map((w) => "#" + w).join(" ");
    },
  }),

  tool("profile-picture-maker", "Profile Picture Maker", "social", {
    tagline: "Square or round avatars from any photo.",
    summary: "Crop any photo into a square profile picture at 512×512, ready for social profiles.",
    keywords: ["profile picture", "avatar maker"],
    worksWith: ["image"],
    kind: "custom",
    ui: "image",
    options: [num("width", "Size", 512, { min: 64, max: 2048 }), num("height", "Size", 512, { min: 64, max: 2048 })],
  }),

  genTool("link-in-bio-generator", "Link in Bio Generator", "social", {
    tagline: "A single self-contained page for all your links.",
    summary: "Build a standalone link-in-bio HTML page from your name, bio and links — save it, host it anywhere, share the URL from your profiles.",
    keywords: ["link in bio", "links page", "linktree alternative"],
    worksWith: ["none"],
    options: [
      txt("name", "Name", "Okashanoor"),
      txt("bio", "Bio", "Student developer from Pakistan. Building small tools for the web."),
      area("links", "Links (Label | URL, one per line)", "GitHub | https://github.com/okashanoorofficial\nKitforge | https://github.com/okashanoorofficial/kitforge"),
      colorOpt("bg", "Background", "#09090a"),
      colorOpt("fg", "Text colour", "#f3f0e9"),
      colorOpt("accent", "Accent", "#ff4d00"),
    ],
    generate: (o) => {
      const esc = (v: string) => v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
      const links = String(o.links ?? "").split("\n").filter((l) => l.trim()).map((l) => {
        const parts = l.split("|").map((x) => x.trim());
        return parts.length > 1 ? { label: parts[0], url: parts.slice(1).join("|") } : { label: parts[0], url: parts[0] };
      });
      const buttons = links.map((l) => `      <a class="link" href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(l.label)}</a>`).join("\n");
      const initial = esc((String(o.name ?? "K").trim()[0] ?? "K").toUpperCase());
      return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(String(o.name ?? ""))} — Links</title>
<style>
  * { box-sizing: border-box; margin: 0; }
  body { background: ${o.bg}; color: ${o.fg}; font-family: system-ui, -apple-system, sans-serif; min-height: 100vh; display: flex; justify-content: center; padding: 48px 20px; }
  main { width: 100%; max-width: 420px; text-align: center; }
  .avatar { width: 84px; height: 84px; margin: 0 auto 16px; border-radius: 50%; background: ${o.accent}; color: #fff; display: flex; align-items: center; justify-content: center; font-size: 34px; font-weight: 700; }
  h1 { font-size: 22px; letter-spacing: -0.02em; }
  p.bio { margin-top: 8px; font-size: 14px; line-height: 1.55; opacity: .75; }
  .links { margin-top: 28px; display: flex; flex-direction: column; gap: 12px; }
  a.link { display: block; padding: 14px 18px; border: 1px solid rgba(128,128,128,.35); border-radius: 12px; color: inherit; text-decoration: none; font-weight: 600; font-size: 15px; transition: transform .16s ease, border-color .16s ease; }
  a.link:hover { transform: translateY(-2px); border-color: ${o.accent}; }
  footer { margin-top: 32px; font-size: 12px; opacity: .45; }
</style>
</head>
<body>
  <main>
    <div class="avatar">${initial}</div>
    <h1>${esc(String(o.name ?? ""))}</h1>
    <p class="bio">${esc(String(o.bio ?? ""))}</p>
    <div class="links">
${buttons}
    </div>
    <footer>Built with kitforge</footer>
  </main>
</body>
</html>`;
    },
  }),

  genTool("youtube-title-generator", "YouTube Title Generator", "social", {
    tagline: "Punchy title ideas from one topic.", 
    summary: "Generate YouTube title ideas around a topic, in curious, how-to, list or mistake-myth styles.",
    keywords: ["youtube title generator", "video title ideas"],
    worksWith: ["none"],
    options: [
      txt("topic", "Topic", "learning to code"),
      sel("style", "Style", "curious", [["curious", "Curious"], ["howto", "How-to"], ["list", "List"], ["mistakes", "Mistakes & myths"], ["beginner", "Beginner friendly"]]),
      num("count", "How many", 8, { min: 3, max: 12 }),
    ],
    generate: (o) => {
      const t = String(o.topic ?? "").trim() || "your topic";
      const banks: Record<string, string[]> = {
        curious: [`Why ${t} is harder than you think`, `I tried ${t} for 30 days — here's what happened`, `The truth about ${t} nobody talks about`, `What ${t} pros know that you don't`, `Is ${t} actually worth it?`, `${t}: the honest beginner's take`],
        howto: [`How to start ${t} (step-by-step for beginners)`, `${t} in 10 minutes: the essentials`, `A practical guide to ${t}`, `How I learned ${t} from zero`, `The simplest way to get good at ${t}`],
        list: [`7 ${t} mistakes beginners make`, `5 ${t} tips I wish I knew earlier`, `10 ${t} resources worth your time`, `3 ${t} habits that change everything`, `9 things about ${t} that surprised me`],
        mistakes: [`Stop doing these ${t} mistakes`, `Myths about ${t} (debunked)`, `Why your ${t} approach isn't working`, `${t} mistakes I made so you don't have to`],
        beginner: [`${t} for complete beginners — start here`, `Your first week of ${t}: a gentle plan`, `${t} explained simply`, `Beginner-friendly ${t} walkthrough`],
      };
      const pool = banks[String(o.style ?? "curious")] ?? banks.curious;
      const shuffled = [...pool].sort(() => Math.random() - 0.5);
      return shuffled.slice(0, Math.min(Number(o.count ?? 8), shuffled.length)).map((s, i) => `${i + 1}. ${s}`).join("\n");
    },
  }),

  textTool("thread-formatter", "Thread Formatter", "social", {
    tagline: "Split long text into numbered social posts.", 
    summary: "Break paragraphs into numbered posts that fit a character limit (like X's 280), numbered 1/n, 2/n…",
    keywords: ["thread formatter", "twitter thread", "split posts"],
    worksWith: ["text"],
    options: [num("limit", "Characters per post", 280, { min: 50, max: 5000 })],
    run: (s, o) => {
      const limit = Math.max(40, Number(o.limit ?? 280));
      const budget = Math.max(20, limit - 10);
      const sentences = s.match(/[^.!?\n]+[.!?]+|[^.!?\n]+$/g) ?? [s];
      const pieces: string[] = [];
      let cur = "";
      const push = () => { if (cur.trim()) pieces.push(cur.trim()); cur = ""; };
      for (const raw of sentences) {
        let sent = raw.trim();
        if (!sent) continue;
        if (sent.length > budget) {
          push();
          for (const w of sent.split(/\s+/)) {
            if ((cur + " " + w).trim().length > budget && cur) push();
            cur = (cur + " " + w).trim();
          }
          continue;
        }
        if ((cur + " " + sent).trim().length > budget && cur) push();
        cur = (cur + " " + sent).trim();
      }
      push();
      if (!pieces.length) return "";
      const total = pieces.length;
      return pieces.map((p, i) => `${i + 1}/${total} ${p}`).join("\n\n");
    },
  }),

  genTool("social-media-sizes", "Social Media Sizes", "social", {
    tagline: "Current image sizes for every platform, in one list.", 
    summary: "A searchable cheat sheet of post, story, profile and cover image sizes for Instagram, X, LinkedIn, YouTube, TikTok, Facebook and Pinterest.",
    keywords: ["social media sizes", "image sizes cheat sheet", "post dimensions"],
    worksWith: ["none"],
    options: [txt("search", "Search platform or type", "")],
    generate: (o) => {
      const rows: [string, string, string][] = [
        ["Instagram", "Post (square)", "1080 × 1080"],
        ["Instagram", "Post (portrait)", "1080 × 1350"],
        ["Instagram", "Story / Reel", "1080 × 1920"],
        ["Instagram", "Profile photo", "320 × 320"],
        ["X (Twitter)", "Post image", "1600 × 900"],
        ["X (Twitter)", "Header", "1500 × 500"],
        ["X (Twitter)", "Profile photo", "400 × 400"],
        ["LinkedIn", "Post / article image", "1200 × 627"],
        ["LinkedIn", "Cover (personal)", "1584 × 396"],
        ["LinkedIn", "Profile photo", "400 × 400"],
        ["YouTube", "Thumbnail", "1280 × 720"],
        ["YouTube", "Channel banner", "2560 × 1440"],
        ["YouTube", "Profile photo", "800 × 800"],
        ["TikTok", "Video", "1080 × 1920"],
        ["TikTok", "Profile photo", "200 × 200"],
        ["Facebook", "Post image", "1200 × 630"],
        ["Facebook", "Cover (desktop)", "820 × 312"],
        ["Facebook", "Profile photo", "720 × 720"],
        ["Pinterest", "Pin", "1000 × 1500"],
        ["Pinterest", "Profile photo", "165 × 165"],
        ["Link preview (OG)", "Open Graph / Twitter card", "1200 × 630"],
        ["WhatsApp", "Status", "1080 × 1920"],
      ];
      const q = String(o.search ?? "").toLowerCase();
      const hits = rows.filter(([p, t]) => !q || p.toLowerCase().includes(q) || t.toLowerCase().includes(q));
      if (!hits.length) return "No sizes match that search.";
      return hits.map(([p, t, s]) => `${p.padEnd(18)} ${t.padEnd(28)} ${s}`).join("\n") + "\n\nPlatforms adjust sizes occasionally — if an upload crops, check the platform's current spec.";
    },
  }),

  textTool("hashtag-formatter", "Hashtag Formatter", "social", {
    tagline: "Clean, consistent hashtags.",
    summary: "Normalise a raw hashtag pile into a tidy lowercase list with single hashes and no repeats.",
    keywords: ["hashtag formatter", "hashtag", "social", "twitter"],
    worksWith: ["text"],
    options: [sel("style", "Style", "clean", [["clean", "Clean lowercase"], ["caps", "Platform caps"], ["camel", "Camel case"]])],
    run: (s, o) => {
      const tags = String(s).toUpperCase().split(/[^A-Za-z0-9_]+/).filter(Boolean);
      const norm = (list: string[]) => {
        const seen = new Set<string>();
        const out: string[] = [];
        for (const t of list) { const k = String(t).replace(/^#+/, "").toLowerCase(); if (!k || seen.has(k)) continue; seen.add(k); out.push("#" + k); }
        return out.join(" ");
      };
      const all = String(s).toUpperCase().split(/[^A-Za-z0-9_]+/).filter(Boolean);
      const lowered = String(s).toLowerCase().split(/[^a-z0-9_]+/).filter(Boolean);
      const camel = String(s).split(/[^A-Za-z0-9]+/).filter(Boolean).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
      if (o.style === "camel") return norm(camel);
      return norm(o.style === "caps" ? all : lowered);
    },
  }),


  genTool("caption-formatter", "Caption Formatter", "social", {
    tagline: "Clean up captions before posting.",
    summary: "Trim whitespace, normalise line breaks and tidy a social caption.",
    keywords: ["caption formatter", "caption", "instagram caption", "social"],
    worksWith: ["text"],
    options: [txt("caption", "Caption", "Hello world\n\n\n\n#tag"), chk("trim", "Trim extra blank lines", true)],
    generate: (o) => {
      let t = String(o.caption ?? "");
      if (o.trim) t = t.replace(/\n{3,}/g, "\n\n");
      return t.trim();
    },
  }),
];
