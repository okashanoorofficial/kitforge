import { num, sel, textTool, genTool, tool, txt } from "./helpers";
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
];
