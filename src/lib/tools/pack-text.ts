import { sel, num, txt, chk, area, textTool, genTool } from "./helpers";
import type { Tool } from "./types";
import {
  words, sentences, paragraphs, lines, readingTime, convertCase, slugify, dedupeLines,
  sortLines, reverseLines, removeEmptyLines, trimLines, collapseSpaces, extractUrls,
  extractEmails, extractHashtags, lineNumbers, addPrefixSuffix, wrapText, stripHtml,
  removePunctuation, removeNumbers, removeLinesContaining, keepLinesContaining, shuffle,
  sortWords, uniqueWords, wordFrequency, acronym, numberToWords, toRoman, truncate,
} from "./str";

const MARKER = "\u0000";

export const textTools: Tool[] = [
  textTool("word-counter", "Word Counter", "text", {
    tagline: "Words, characters, sentences and reading time as you type.",
    summary: "Count words, characters, sentences, paragraphs and reading time for any text, live and offline.",
    keywords: ["word count", "character count", "reading time"],
    placeholder: "Paste or type your text…",
    run: (s) => {
      const w = words(s).length;
      const r = readingTime(s);
      return [
        `Words            ${w}`,
        `Characters       ${s.length}`,
        `Characters (no spaces) ${s.replace(/\s/g, "").length}`,
        `Sentences        ${sentences(s).length}`,
        `Paragraphs       ${paragraphs(s).length}`,
        `Lines            ${lines(s).filter((l) => l.trim()).length}`,
        `Reading time     ${r.minutes} min`,
        `Speaking time    ${Math.max(1, Math.round(w / 130))} min`,
      ].join("\n");
    },
  }),

  textTool("character-counter", "Character Counter", "text", {
    tagline: "Characters with and without spaces, plus byte size.",
    summary: "Count characters with and without spaces and see the UTF-8 byte size of your text.",
    keywords: ["character counter", "letter count", "bytes"],
    run: (s) => `Characters  ${s.length}\nNo spaces   ${s.replace(/\s/g, "").length}\nBytes       ${new TextEncoder().encode(s).length}\nWords       ${words(s).length}`,
  }),

  textTool("case-converter", "Case Converter", "text", {
    tagline: "UPPER, lower, Title, Sentence, camelCase, snake_case and more.",
    summary: "Convert text between upper case, lower case, title case, sentence case, camelCase, snake_case, kebab-case and other styles.",
    keywords: ["uppercase", "lowercase", "title case", "camelcase", "snake case"],
    options: [sel("mode", "Case", "title", [
      ["upper", "UPPER CASE"], ["lower", "lower case"], ["title", "Title Case"],
      ["sentence", "Sentence case"], ["camel", "camelCase"], ["pascal", "PascalCase"],
      ["snake", "snake_case"], ["kebab", "kebab-case"], ["constant", "CONSTANT_CASE"],
      ["dot", "dot.case"], ["alternating", "aLtErNaTiNg"], ["inverse", "iNVERSE"],
    ])],
    run: (s, o) => convertCase(s, o.mode),
  }),

  textTool("remove-duplicate-lines", "Remove Duplicate Lines", "text", {
    tagline: "Keep one copy of every repeated line.",
    summary: "Remove duplicate lines from a list while keeping the original order.",
    keywords: ["dedupe lines", "unique lines"],
    options: [chk("keepLast", "Keep the last copy", false), chk("ci", "Ignore case", false)],
    run: (s, o) => dedupeLines(s, o.keepLast, o.ci),
  }),

  textTool("sort-lines", "Sort Lines", "text", {
    tagline: "Alphabetical, natural, by length or shuffled.",
    summary: "Sort lines alphabetically, in reverse, by length, naturally or randomly.",
    keywords: ["sort list", "alphabetize", "sort text"],
    options: [sel("mode", "Order", "az", [["az", "A → Z"], ["za", "Z → A"], ["length", "By length"], ["natural", "Natural (1, 2, 10)"], ["random", "Random"]])],
    run: (s, o) => sortLines(s, o.mode),
  }),

  textTool("reverse-lines", "Reverse Lines", "text", {
    tagline: "Flip a list so the last line comes first.",
    summary: "Reverse the order of lines in a list, one line at a time.",
    keywords: ["reverse list", "flip lines"],
    run: (s) => reverseLines(s),
  }),

  textTool("remove-empty-lines", "Remove Empty Lines", "text", {
    tagline: "Drop blank lines and tidy the list.",
    summary: "Remove blank and whitespace-only lines from text.",
    keywords: ["blank lines", "empty lines"],
    options: [chk("trim", "Trim spaces around each line", true)],
    run: (s, o) => removeEmptyLines(s, o.trim),
  }),

  textTool("trim-lines", "Trim Lines", "text", {
    tagline: "Strip leading and trailing spaces on every line.",
    summary: "Remove leading and trailing whitespace from each line without touching the content.",
    keywords: ["trim whitespace", "remove spaces"],
    run: (s) => trimLines(s),
  }),

  textTool("remove-extra-spaces", "Remove Extra Spaces", "text", {
    tagline: "Collapse double spaces and runaway blank lines.",
    summary: "Collapse repeated spaces, tabs and excess blank lines into clean spacing.",
    keywords: ["double spaces", "tidy text"],
    run: (s) => collapseSpaces(s),
  }),

  textTool("extract-urls", "Extract URLs", "text", {
    tagline: "Pull every link out of a page or message.",
    summary: "Extract every http and https URL from a block of text, one per line.",
    keywords: ["extract links", "url list"],
    run: (s) => extractUrls(s),
  }),

  textTool("extract-emails", "Extract Emails", "text", {
    tagline: "Find every email address in one pass.",
    summary: "Extract and deduplicate every email address found in text.",
    keywords: ["email extractor", "find emails"],
    run: (s) => extractEmails(s),
  }),

  textTool("extract-hashtags", "Extract Hashtags", "text", {
    tagline: "Collect the #tags from a post or caption.",
    summary: "Collect every hashtag in a caption, remove duplicates and list them one per line.",
    keywords: ["hashtags", "tags from caption"],
    run: (s) => extractHashtags(s),
  }),

  textTool("line-numbers", "Add Line Numbers", "text", {
    tagline: "Number each line, with padding and a custom start.",
    summary: "Add line numbers to text with a custom starting number, zero padding and separator.",
    keywords: ["number lines", "line numbering"],
    options: [num("start", "Start at", 1), num("pad", "Zero-pad width (0 = auto)", 0), txt("sep", "Separator", ". ")],
    run: (s, o) => lineNumbers(s, o.start, o.pad, o.sep),
  }),

  textTool("add-prefix-suffix", "Add Prefix & Suffix", "text", {
    tagline: "Wrap every line with text on both ends.",
    summary: "Add a prefix and suffix to every line, ideal for quotes, SQL values or CSV fields.",
    keywords: ["prefix lines", "suffix lines", "wrap lines"],
    options: [txt("prefix", "Prefix", ""), txt("suffix", "Suffix", ""), chk("skipEmpty", "Skip empty lines", true)],
    run: (s, o) => addPrefixSuffix(s, o.prefix, o.suffix, o.skipEmpty),
  }),

  textTool("wrap-text", "Wrap Text", "text", {
    tagline: "Hard-wrap paragraphs at a set width — or unwrap them.",
    summary: "Wrap long paragraphs at a chosen character width, or unwrap hard line breaks back into flowing text.",
    keywords: ["wrap text", "unwrap", "line width"],
    options: [num("width", "Width", 80, { min: 10, max: 400 }), sel("mode", "Mode", "wrap", [["wrap", "Wrap"], ["unwrap", "Unwrap"]])],
    run: (s, o) => wrapText(s, o.width, o.mode),
  }),

  textTool("slugify", "Slug Generator", "text", {
    tagline: "Turn a title into a clean URL slug.",
    summary: "Turn titles and sentences into clean, lowercase URL slugs with your choice of separator.",
    keywords: ["slug", "url slug", "permalink"],
    options: [sel("sep", "Separator", "-", [["-", "hyphen (-)"], ["_", "underscore (_)"]])],
    run: (s, o) => s.split(/\n/).map((l) => slugify(l, o.sep)).filter(Boolean).join("\n"),
  }),

  genTool("lorem-ipsum", "Lorem Ipsum Generator", "text", {
    tagline: "Placeholder paragraphs, words or sentences.",
    summary: "Generate lorem ipsum placeholder text by paragraph, sentence or word count.",
    keywords: ["lorem ipsum", "placeholder text", "dummy text"],
    options: [sel("unit", "Unit", "paragraphs", [["paragraphs", "Paragraphs"], ["sentences", "Sentences"], ["words", "Words"]]), num("count", "How many", 3, { min: 1, max: 50 }), chk("start", "Start with “Lorem ipsum…”", true)],
    generate: (o) => {
      const bank = "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum eu fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum".split(" ");
      const sent = () => { const n = 8 + Math.floor(Math.random() * 10); const w = Array.from({ length: n }, () => bank[Math.floor(Math.random() * bank.length)]); return w[0][0].toUpperCase() + w.join(" ").slice(1) + "."; };
      if (o.unit === "words") return Array.from({ length: o.count }, () => bank[Math.floor(Math.random() * bank.length)]).join(" ");
      if (o.unit === "sentences") return Array.from({ length: o.count }, sent).join(" ");
      return Array.from({ length: o.count }, () => Array.from({ length: 3 + Math.floor(Math.random() * 3) }, sent).join(" ")).join("\n\n");
    },
  }),

  textTool("reverse-text", "Reverse Text", "text", {
    tagline: "Reverse characters, words or the whole block.",
    summary: "Reverse text character by character or word by word.",
    keywords: ["reverse string", "backwards text"],
    options: [sel("mode", "Reverse", "chars", [["chars", "Characters"], ["words", "Word order"]])],
    run: (s, o) => (o.mode === "words" ? s.split(/(\s+)/).reverse().join("") : [...s].reverse().join("")),
  }),

  textTool("text-cleaner", "Text Cleaner", "text", {
    tagline: "Strip HTML, control characters and messy spacing in one go.",
    summary: "Clean pasted text by removing HTML tags, control characters and extra spacing.",
    keywords: ["clean text", "strip formatting"],
    options: [chk("html", "Remove HTML tags", true), chk("spaces", "Collapse spaces", true), chk("empty", "Remove empty lines", true)],
    run: (s, o) => {
      let out = s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
      if (o.html) out = stripHtml(out);
      if (o.spaces) out = out.replace(/[ \t]+/g, " ");
      if (o.empty) out = removeEmptyLines(out, true);
      return out.trim();
    },
  }),

  textTool("find-replace", "Find & Replace", "text", {
    tagline: "Replace text with plain or regex matching.",
    summary: "Find and replace text, with optional regular expressions and case-insensitive matching.",
    keywords: ["find replace", "regex replace"],
    options: [txt("find", "Find", ""), txt("replace", "Replace with", ""), chk("regex", "Use regular expression", false), chk("ci", "Ignore case", true)],
    placeholder: "The text to edit…",
    run: (s, o) => {
      if (!o.find) return s;
      try {
        const flags = "g" + (o.ci ? "i" : "");
        return s.replace(o.regex ? new RegExp(o.find, flags) : new RegExp(o.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), flags), o.replace);
      } catch (e) {
        return "Invalid pattern: " + (e as Error).message;
      }
    },
  }),

  textTool("remove-punctuation", "Remove Punctuation", "text", {
    tagline: "Drop commas, quotes and symbols, keep the words.",
    summary: "Remove punctuation marks from text while keeping letters, numbers and spacing.",
    keywords: ["strip punctuation", "remove symbols"],
    run: (s) => removePunctuation(s),
  }),

  textTool("remove-numbers", "Remove Numbers", "text", {
    tagline: "Delete digits and leave the rest intact.",
    summary: "Remove every digit from text, useful for cleaning mixed lists and captions.",
    keywords: ["remove digits", "strip numbers"],
    run: (s) => removeNumbers(s),
  }),

  textTool("remove-lines-containing", "Remove Lines Containing", "text", {
    tagline: "Delete rows that match a word.",
    summary: "Remove every line that contains a word or phrase you choose.",
    keywords: ["filter lines", "delete matching lines"],
    options: [txt("q", "Contains", ""), chk("ci", "Ignore case", true)],
    run: (s, o) => removeLinesContaining(s, o.q, o.ci),
  }),

  textTool("keep-lines-containing", "Keep Lines Containing", "text", {
    tagline: "Keep only the rows that match.",
    summary: "Keep only the lines that contain a word or phrase, and drop everything else.",
    keywords: ["filter lines", "grep lines"],
    options: [txt("q", "Contains", ""), chk("ci", "Ignore case", true)],
    run: (s, o) => keepLinesContaining(s, o.q, o.ci),
  }),

  textTool("shuffle-lines", "Shuffle Lines", "text", {
    tagline: "Randomise the order of a list.",
    summary: "Shuffle lines into a random order, useful for draw order and test data.",
    keywords: ["randomise list", "shuffle"],
    run: (s) => shuffle(lines(s)).join("\n"),
  }),

  textTool("sort-words", "Sort Words", "text", {
    tagline: "Alphabetise individual words inside the text.",
    summary: "Sort every word in a block of text alphabetically and output a clean list.",
    keywords: ["sort words", "alphabetize words"],
    run: (s) => sortWords(s),
  }),

  textTool("unique-words", "Unique Words", "text", {
    tagline: "Deduplicate words while keeping order.",
    summary: "Remove repeated words and keep a single copy of each in first-seen order.",
    keywords: ["dedupe words", "unique words"],
    options: [chk("ci", "Ignore case", true)],
    run: (s, o) => uniqueWords(s, o.ci),
  }),

  textTool("word-frequency", "Word Frequency", "text", {
    tagline: "Rank the words a text uses most.",
    summary: "Count how often each word appears and list the most frequent ones with counts.",
    keywords: ["word count", "frequency analysis"],
    options: [num("top", "Show top", 20, { min: 5, max: 200 })],
    run: (s, o) => wordFrequency(s, o.top),
  }),

  textTool("acronym-generator", "Acronym Generator", "text", {
    tagline: "Turn a phrase into initials.",
    summary: "Build an acronym from the first letter of every word in a phrase.",
    keywords: ["acronym", "initials"],
    options: [txt("sep", "Separator", "")],
    run: (s, o) => acronym(s, o.sep),
  }),

  textTool("number-to-words", "Number to Words", "text", {
    tagline: "Write numbers out in English words.",
    summary: "Convert digits into English words, for invoices, cheques and contracts.",
    keywords: ["number to words", "spell numbers"],
    run: (s) => s.split(/\n/).map((l) => { const n = Number(l.trim()); return Number.isFinite(n) && l.trim() !== "" ? numberToWords(n) : l; }).join("\n"),
  }),

  textTool("roman-numerals", "Roman Numerals", "text", {
    tagline: "Convert numbers to Roman numerals and back.",
    summary: "Convert between Arabic numbers and Roman numerals.",
    keywords: ["roman numerals", "convert roman"],
    options: [sel("mode", "Direction", "to", [["to", "Number → Roman"], ["from", "Roman → Number"]])],
    run: (s, o) => {
      if (o.mode === "to") return s.split(/\n/).map((l) => { const n = Number(l.trim()); return l.trim() !== "" && Number.isFinite(n) ? toRoman(n) : l; }).join("\n");
      const vals: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
      return s.split(/\n/).map((l) => {
        const t = l.trim().toUpperCase();
        if (!t || /[^IVXLCDM]/.test(t)) return l;
        let n = 0;
        for (let i = 0; i < t.length; i++) n += vals[t[i]] < (vals[t[i + 1]] ?? 0) ? -vals[t[i]] : vals[t[i]];
        return String(n);
      }).join("\n");
    },
  }),

  textTool("reading-time", "Reading Time", "text", {
    tagline: "How long will it take to read or speak?",
    summary: "Estimate reading and speaking time from word count, at adjustable speeds.",
    keywords: ["reading time", "speaking time"],
    options: [num("wpm", "Reading speed (words/min)", 220, { min: 80, max: 500 })],
    run: (s, o) => {
      const r = readingTime(s, o.wpm);
      return `Words      ${r.words}\nReading    ${r.minutes} min (${o.wpm} wpm)\nSpeaking   ${Math.max(1, Math.round(r.words / 130))} min (130 wpm)\nCharacters ${s.length}`;
    },
  }),

  textTool("count-sentences", "Sentence Counter", "text", {
    tagline: "Count sentences and average sentence length.",
    summary: "Count sentences and calculate average words per sentence.",
    keywords: ["sentence counter", "sentence length"],
    run: (s) => { const n = sentences(s).length; const w = words(s).length; return `Sentences      ${n}\nWords          ${w}\nAvg. length    ${n ? (w / n).toFixed(1) : 0} words`; },
  }),

  textTool("count-paragraphs", "Paragraph Counter", "text", {
    tagline: "Count paragraphs and lines.",
    summary: "Count paragraphs and non-empty lines in a document.",
    keywords: ["paragraph counter", "line counter"],
    run: (s) => `Paragraphs  ${paragraphs(s).length}\nLines       ${lines(s).filter((l) => l.trim()).length}\nEmpty lines ${lines(s).filter((l) => !l.trim()).length}`,
  }),

  textTool("remove-line-breaks", "Remove Line Breaks", "text", {
    tagline: "Join lines into one flowing paragraph.",
    summary: "Remove hard line breaks and join lines into a single paragraph.",
    keywords: ["remove line breaks", "join lines"],
    options: [sel("sep", "Replace with", "space", [["space", "A space"], ["none", "Nothing"], ["comma", "Comma + space"]])],
    run: (s, o) => lines(s).map((l) => l.trim()).filter(Boolean).join(o.sep === "none" ? "" : o.sep === "comma" ? ", " : " "),
  }),

  genTool("text-repeater", "Text Repeater", "text", {
    tagline: "Repeat a phrase N times.",
    summary: "Repeat any text a chosen number of times with an optional separator.",
    keywords: ["repeat text", "duplicate text"],
    options: [num("count", "Times", 5, { min: 1, max: 500 }), txt("sep", "Separator", "\n"), area("text", "Text", "hello")],
    generate: (o) => Array.from({ length: o.count }, () => o.text).join(o.sep),
  }),

  textTool("text-splitter", "Text Splitter", "text", {
    tagline: "Cut text into chunks of a set size.",
    summary: "Split long text into evenly sized chunks by character count, one per line.",
    keywords: ["split text", "chunks"],
    options: [num("size", "Chunk size", 1000, { min: 10, max: 100000 }), chk("words", "Split on word boundaries", true)],
    run: (s, o) => {
      const out: string[] = [];
      let rest = s;
      while (rest.length > o.size) {
        let cut = o.size;
        if (o.words) { const sp = rest.lastIndexOf(" ", o.size); if (sp > o.size * 0.5) cut = sp; }
        out.push(rest.slice(0, cut).trim());
        rest = rest.slice(cut).trimStart();
      }
      if (rest) out.push(rest);
      return out.join("\n\n---\n\n");
    },
  }),

  textTool("truncate-text", "Truncate Text", "text", {
    tagline: "Shorten each line to a maximum length.",
    summary: "Trim each line to a maximum number of characters and add an optional ellipsis.",
    keywords: ["truncate", "shorten text"],
    options: [num("len", "Max length", 120, { min: 5, max: 5000 }), txt("end", "End with", "…")],
    run: (s, o) => lines(s).map((l) => truncate(l, o.len, o.end)).join("\n"),
  }),

  genTool("random-line-picker", "Random Line Picker", "text", {
    tagline: "Draw one line from a list.",
    summary: "Pick a random line from a list, useful for giveaways and standup order.",
    keywords: ["random picker", "raffle"],
    options: [area("list", "One option per line", "A\nB\nC")],
    generate: (o) => { const l = lines(o.list).filter((x) => x.trim()); return l.length ? l[Math.floor(Math.random() * l.length)] : ""; },
  }),

  textTool("morse-code", "Morse Code", "text", {
    tagline: "Translate text to Morse and back.",
    summary: "Encode text to Morse code or decode Morse back to readable text.",
    keywords: ["morse code", "encode morse"],
    options: [sel("mode", "Direction", "to", [["to", "Text → Morse"], ["from", "Morse → Text"]])],
    run: (s, o) => {
      const map: Record<string, string> = { A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..", M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-", Y: "-.--", Z: "--..", "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.", ".": ".-.-.-", ",": "--..--", "?": "..--..", "'": ".----.", "!": "-.-.--", "/": "-..-.", "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...", ";": "-.-.-.", "=": "-...-", "+": ".-.-.", "-": "-....-", "_": "..--.-", '"': ".-..-.", "@": ".--.-." };
      if (o.mode === "to") return s.toUpperCase().split("").map((c) => (c === " " ? "/" : map[c] ?? c)).join(" ");
      const rev = Object.fromEntries(Object.entries(map).map(([k, v]) => [v, k]));
      return s.trim().split(/\s+/).map((c) => (c === "/" ? " " : rev[c] ?? c)).join("");
    },
  }),

  textTool("text-to-html", "Text to HTML", "text", {
    tagline: "Turn plain lines into paragraphs and list items.",
    summary: "Convert plain text into clean HTML paragraphs, with optional list output.",
    keywords: ["text to html", "paragraphs"],
    options: [sel("mode", "Output", "paragraphs", [["paragraphs", "Paragraphs"], ["list", "List items"]])],
    run: (s, o) => (o.mode === "list"
      ? lines(s).filter((l) => l.trim()).map((l) => `  <li>${l.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</li>`).join("\n")
      : paragraphs(s).map((p) => `  <p>${p.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;")}</p>`).join("\n")),
  }),
];
