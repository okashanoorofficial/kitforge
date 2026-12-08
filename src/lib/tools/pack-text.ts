import { sel, num, txt, chk, area, textTool, genTool } from "./helpers";
import type { Tool } from "./types";
import {
  words, sentences, paragraphs, lines, readingTime, convertCase, slugify, dedupeLines, type CaseMode,
  sortLines, reverseLines, removeEmptyLines, trimLines, collapseSpaces, extractUrls,
  extractEmails, extractHashtags, lineNumbers, addPrefixSuffix, wrapText, stripHtml,
  removePunctuation, removeNumbers, removeLinesContaining, keepLinesContaining, shuffle,
  sortWords, uniqueWords, wordFrequency, acronym, numberToWords, toRoman, truncate,
} from "./str";

const MARKER = "\u0000";

const caseTool = (slug: string, name: string, mode: CaseMode, tagline: string, summary: string, keywords: string[]): Tool =>
  textTool(slug, name, "text", { tagline, summary, keywords, run: (s) => convertCase(s, mode) });

const countSyllables = (raw: string): number => {
  const w = raw.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  let count = 0;
  let prevVowel = false;
  for (const ch of w) {
    const v = "aeiouy".includes(ch);
    if (v && !prevVowel) count++;
    prevVowel = v;
  }
  if (w.endsWith("e") && count > 1 && !(w.endsWith("le") && w.length > 2 && !"aeiouy".includes(w[w.length - 3]))) count--;
  return Math.max(1, count);
};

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

  caseTool("uppercase-text", "Uppercase Converter", "upper", "Turn every letter into a capital.", "Convert text to ALL CAPS instantly, for headings, labels and shouting politely.", ["uppercase", "all caps", "capital letters"]),
  caseTool("lowercase-text", "Lowercase Converter", "lower", "Turn every letter small.", "Convert text to lowercase instantly.", ["lowercase", "small letters"]),
  caseTool("title-case-converter", "Title Case Converter", "title", "Capitalise the first letter of every word.", "Convert text to Title Case, the way headlines and book titles are usually written.", ["title case", "capitalize words"]),
  caseTool("sentence-case-converter", "Sentence Case Converter", "sentence", "Capitalise only sentence starts.", "Convert text to sentence case — first letter of each sentence capitalised, the rest lowered.", ["sentence case", "capitalize sentences"]),
  caseTool("camel-case-converter", "camelCase Converter", "camel", "For variable names that read like sentences.", "Convert text or a phrase into camelCase for JavaScript variables and JSON keys.", ["camelcase", "camel case", "variable name"]),
  caseTool("pascal-case-converter", "PascalCase Converter", "pascal", "For class and component names.", "Convert text into PascalCase for class names, components and types.", ["pascalcase", "pascal case"]),
  caseTool("snake-case-converter", "snake_case Converter", "snake", "For Python variables and database columns.", "Convert text into snake_case with underscores.", ["snake case", "snake_case", "underscore case"]),
  caseTool("kebab-case-converter", "kebab-case Converter", "kebab", "For URLs, files and CSS classes.", "Convert text into kebab-case with hyphens, the usual shape for URLs and file names.", ["kebab case", "kebab-case", "hyphen case"]),

  textTool("readability-score", "Readability Score", "text", {
    tagline: "Flesch reading ease and grade level for any text.",
    summary: "Score how easy a text is to read with the Flesch Reading Ease and Flesch–Kincaid grade level formulas.",
    keywords: ["readability", "flesch score", "grade level"],
    run: (s) => {
      const ws = words(s);
      const ss = Math.max(1, sentences(s).length);
      const sy = ws.reduce((n, w) => n + countSyllables(w), 0);
      if (!ws.length) return "Paste some text to score it.";
      const ease = 206.835 - 1.015 * (ws.length / ss) - 84.6 * (sy / ws.length);
      const grade = 0.39 * (ws.length / ss) + 11.8 * (sy / ws.length) - 15.59;
      const band = ease >= 90 ? "Very easy — grade 5 level" : ease >= 80 ? "Easy — grade 6" : ease >= 70 ? "Fairly easy — grade 7" : ease >= 60 ? "Standard — grade 8–9" : ease >= 50 ? "Fairly difficult — grade 10–12" : ease >= 30 ? "Difficult — college level" : "Very difficult — academic level";
      return [
        `Flesch reading ease   ${ease.toFixed(1)} / 100`,
        `Grade level           ${Math.max(0, grade).toFixed(1)}`,
        `Reading level         ${band}`,
        "",
        `Words                 ${ws.length}`,
        `Sentences             ${ss}`,
        `Syllables             ${sy}`,
        `Avg. words/sentence   ${(ws.length / ss).toFixed(1)}`,
        `Avg. syllables/word   ${(sy / ws.length).toFixed(2)}`,
      ].join("\n");
    },
  }),

  textTool("syllable-counter", "Syllable Counter", "text", {
    tagline: "Count syllables in words or a whole passage.",
    summary: "Count syllables using English vowel patterns, with totals and averages for longer text.",
    keywords: ["syllable counter", "count syllables"],
    run: (s) => {
      const ws = words(s);
      if (!ws.length) return "Paste some text first.";
      const total = ws.reduce((n, w) => n + countSyllables(w), 0);
      const multi = ws.filter((w) => countSyllables(w) >= 3).length;
      return `Words               ${ws.length}\nSyllables           ${total}\nAvg. per word       ${(total / ws.length).toFixed(2)}\n3+ syllable words   ${multi}`;
    },
  }),

  textTool("character-frequency", "Character Frequency", "text", {
    tagline: "Which characters does your text use most?",
    summary: "Count every character in your text and rank them by frequency with percentages.",
    keywords: ["character frequency", "letter frequency", "character count"],
    options: [chk("spaces", "Include spaces and newlines", false)],
    run: (s, o) => {
      const counts = new Map<string, number>();
      for (const ch of [...s]) {
        if (!o.spaces && /\s/.test(ch)) continue;
        counts.set(ch, (counts.get(ch) ?? 0) + 1);
      }
      const total = [...counts.values()].reduce((a, b) => a + b, 0) || 1;
      const show = (ch: string) => (ch === "\n" ? "\\n" : ch === "\t" ? "\\t" : ch === " " ? "space" : ch);
      return [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([ch, n]) => `${String(show(ch)).padEnd(8)} ${String(n).padStart(6)}  ${((n / total) * 100).toFixed(1)}%`)
        .join("\n");
    },
  }),

  textTool("vowel-counter", "Vowel Counter", "text", {
    tagline: "Count a, e, i, o, u and the consonants between them.",
    summary: "Count vowels individually and in total, plus consonants, digits and punctuation.",
    keywords: ["vowel counter", "count vowels"],
    run: (s) => {
      const counts: Record<string, number> = { a: 0, e: 0, i: 0, o: 0, u: 0 };
      let consonants = 0;
      let digits = 0;
      for (const ch of s.toLowerCase()) {
        if (ch in counts) counts[ch]++;
        else if (/[a-z]/.test(ch)) consonants++;
        else if (/[0-9]/.test(ch)) digits++;
      }
      const vowels = Object.values(counts).reduce((a, b) => a + b, 0);
      return [
        `a  ${counts.a}`, `e  ${counts.e}`, `i  ${counts.i}`, `o  ${counts.o}`, `u  ${counts.u}`,
        `Vowels total     ${vowels}`,
        `Consonants       ${consonants}`,
        `Digits           ${digits}`,
      ].join("\n");
    },
  }),

  textTool("extract-numbers", "Extract Numbers", "text", {
    tagline: "Pull every number out of a block of text.",
    summary: "Extract integers and decimals from text, one per line, with an optional de-duplication.",
    keywords: ["extract numbers", "numbers from text"],
    options: [chk("dedupe", "Remove duplicates", false)],
    run: (s, o) => {
      const found = s.match(/-?\d+(?:\.\d+)?/g) ?? [];
      return (o.dedupe ? Array.from(new Set(found)) : found).join("\n");
    },
  }),

  textTool("extract-mentions", "Extract Mentions", "text", {
    tagline: "Collect @handles from a post or thread.",
    summary: "Extract @mentions from a caption or thread and list each handle once.",
    keywords: ["extract mentions", "find handles", "@mentions"],
    run: (s) => {
      const found = s.match(/(?<![\w@])@[\p{L}\p{N}_]{1,30}/gu) ?? [];
      return Array.from(new Set(found)).join("\n");
    },
  }),

  textTool("remove-stopwords", "Remove Stop Words", "text", {
    tagline: "Strip common filler words from English text.",
    summary: "Remove common English stop words (the, and, is, of…) and return clean flowing text.",
    keywords: ["stopwords", "remove filler words"],
    run: (s) => {
      const stop = new Set("a an the and or but if while of at by for with about against between into through during before after above below to from up down in out on off over under again further then once here there when where why how all any both each few more most other some such no nor not only own same so than too very can will just should now i you he she it we they me him her us them my your his its our their this that these those am is are was were be been being have has had having do does did doing would could shall may might must as also".split(" "));
      return words(s)
        .filter((w) => !stop.has(w.toLowerCase().replace(/[.'’]/g, "")))
        .join(" ");
    },
  }),

  textTool("delimiter-splitter", "Split by Delimiter", "text", {
    tagline: "Turn a comma- or pipe-joined string into lines.",
    summary: "Split a long string into one item per line using any delimiter you choose.",
    keywords: ["split by comma", "delimiter splitter", "string to lines"],
    options: [txt("delim", "Delimiter", ",")],
    placeholder: "apple, banana , cherry…",
    run: (s, o) => s.split(String(o.delim || ",")).map((x) => x.trim()).filter((x) => x.length > 0).join("\n"),
  }),

  textTool("join-lines", "Join Lines", "text", {
    tagline: "Join a list back into one line or sentence.",
    summary: "Join lines with a space, comma, semicolon or your own separator.",
    keywords: ["join lines", "combine lines", "list to sentence"],
    options: [sel("sep", "Join with", "space", [["space", "Space"], ["comma", ", "], ["semicolon", "; "], ["pipe", " | "], ["none", "Nothing"], ["custom", "Custom"]]), txt("custom", "Custom separator", " + ")],
    run: (s, o) => {
      const sep = o.sep === "space" ? " " : o.sep === "comma" ? ", " : o.sep === "semicolon" ? "; " : o.sep === "pipe" ? " | " : o.sep === "none" ? "" : String(o.custom ?? " ");
      return lines(s).map((l) => l.trim()).filter(Boolean).join(sep);
    },
  }),

  textTool("lines-to-csv", "Lines to CSV", "text", {
    tagline: "One line of text becomes one CSV cell.",
    summary: "Turn a list of lines into a single-column CSV with proper quoting, ready for spreadsheets.",
    keywords: ["lines to csv", "list to csv"],
    options: [txt("header", "Header (optional)", "")],
    run: (s, o) => {
      const q = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
      const rows = lines(s);
      const head = String(o.header ?? "").trim() ? q(String(o.header)) + "\n" : "";
      return head + rows.map(q).join("\n");
    },
  }),

  textTool("list-formatter", "List Formatter", "text", {
    tagline: "Bullets, numbers or checkboxes for any list.",
    summary: "Format lines as a bulleted, numbered, dashed or checkbox list with optional indentation.",
    keywords: ["list formatter", "bullet list", "numbered list"],
    options: [
      sel("style", "Style", "bullet", [["bullet", "• Bullet"], ["number", "1. Numbered"], ["dash", "- Dash"], ["check", "- [ ] Checkbox"]]),
      num("indent", "Indent spaces", 0, { min: 0, max: 8 }),
    ],
    run: (s, o) => {
      const pad = " ".repeat(Number(o.indent ?? 0));
      return lines(s)
        .filter((l) => l.trim())
        .map((l, i) => {
          const mark = o.style === "number" ? `${i + 1}. ` : o.style === "dash" ? "- " : o.style === "check" ? "- [ ] " : "• ";
          return pad + mark + l.trim();
        })
        .join("\n");
    },
  }),

  textTool("indent-text", "Indent Text", "text", {
    tagline: "Add a level of indentation to every line.",
    summary: "Indent every line by a chosen number of spaces or one tab — handy for code blocks and quotes.",
    keywords: ["indent text", "block quote", "add indentation"],
    options: [
      sel("unit", "Indent with", "spaces", [["spaces", "Spaces"], ["tab", "Tab"]]),
      num("size", "Spaces", 4, { min: 1, max: 12 }),
      chk("skipEmpty", "Skip empty lines", true),
    ],
    run: (s, o) => {
      const pad = o.unit === "tab" ? "\t" : " ".repeat(Number(o.size ?? 4));
      return lines(s).map((l) => (o.skipEmpty && !l.trim() ? l : pad + l)).join("\n");
    },
  }),

  textTool("unindent-text", "Remove Indentation", "text", {
    tagline: "Strip the shared indent from every line.",
    summary: "Remove the common leading indentation from all lines, like unindenting pasted code.",
    keywords: ["unindent", "remove indent", "dedent"],
    run: (s) => {
      const ls = lines(s);
      const indents = ls.filter((l) => l.trim()).map((l) => l.match(/^[ \t]*/)?.[0] ?? "");
      if (!indents.length) return s;
      let common = indents[0];
      for (const ind of indents.slice(1)) {
        let i = 0;
        while (i < common.length && i < ind.length && common[i] === ind[i]) i++;
        common = common.slice(0, i);
      }
      return ls.map((l) => (l.startsWith(common) ? l.slice(common.length) : l)).join("\n");
    },
  }),

  textTool("text-diff", "Text Diff", "text", {
    tagline: "See exactly what changed between two texts.",
    summary: "Compare two texts line by line. Separate them with a line containing only --- and get a marked diff.",
    keywords: ["diff", "compare text", "text diff", "changes"],
    placeholder: "Old text…\n---\nNew text…",
    run: (s) => {
      const marker = s.split(/^---$/m);
      if (marker.length < 2) return "Put the old text first, then a line with just ---, then the new text.";
      const oldL = lines(marker[0]);
      const newL = lines(marker.slice(1).join("---"));
      const out: string[] = [];
      if (oldL.length * newL.length > 4_000_000) {
        const oldSet = new Map<string, number>();
        oldL.forEach((l) => oldSet.set(l, (oldSet.get(l) ?? 0) + 1));
        const newSet = new Map<string, number>();
        newL.forEach((l) => newSet.set(l, (newSet.get(l) ?? 0) + 1));
        for (const [l, n] of oldSet) {
          const extra = n - (newSet.get(l) ?? 0);
          if (extra > 0) out.push(`- ${l}`);
        }
        for (const [l, n] of newSet) {
          const extra = n - (oldSet.get(l) ?? 0);
          if (extra > 0) out.push(`+ ${l}`);
        }
        return out.length ? "(large input — set-based summary)\n" + out.join("\n") : "No differences.";
      }
      const n = oldL.length;
      const m = newL.length;
      const dp = new Uint32Array((n + 1) * (m + 1));
      for (let i = n - 1; i >= 0; i--) {
        for (let j = m - 1; j >= 0; j--) {
          dp[i * (m + 1) + j] = oldL[i] === newL[j]
            ? dp[(i + 1) * (m + 1) + j + 1] + 1
            : Math.max(dp[(i + 1) * (m + 1) + j], dp[i * (m + 1) + j + 1]);
        }
      }
      let i = 0;
      let j = 0;
      let added = 0;
      let removed = 0;
      while (i < n && j < m) {
        if (oldL[i] === newL[j]) { out.push(`  ${oldL[i]}`); i++; j++; }
        else if (dp[(i + 1) * (m + 1) + j] >= dp[i * (m + 1) + j + 1]) { out.push(`- ${oldL[i]}`); removed++; i++; }
        else { out.push(`+ ${newL[j]}`); added++; j++; }
      }
      while (i < n) { out.push(`- ${oldL[i]}`); removed++; i++; }
      while (j < m) { out.push(`+ ${newL[j]}`); added++; j++; }
      return `${added} added, ${removed} removed\n\n` + out.join("\n");
    },
  }),

  textTool("word-length-counter", "Word Length Counter", "text", {
    tagline: "Histogram of word lengths in a text.",
    summary: "Count how many words have each length, from 1 letter to the longest word.",
    keywords: ["word length", "word histogram"],
    run: (s) => {
      const ws = words(s);
      if (!ws.length) return "Paste some text first.";
      const hist = new Map<number, number>();
      for (const w of ws) hist.set(w.length, (hist.get(w.length) ?? 0) + 1);
      const max = Math.max(...hist.keys());
      const rows = Array.from({ length: max }, (_, i) => i + 1)
        .map((len) => `${String(len).padStart(2)} letters  ${String(hist.get(len) ?? 0).padStart(5)}  ${"█".repeat(Math.min(40, hist.get(len) ?? 0))}`)
        .join("\n");
      return `${rows}\n\nAverage length  ${(ws.reduce((a, w) => a + w.length, 0) / ws.length).toFixed(2)}`;
    },
  }),

  textTool("remove-diacritics", "Remove Diacritics", "text", {
    tagline: "Turn café into cafe, naïve into naive.",
    summary: "Strip accents and diacritic marks from text, converting letters like é, ü and ñ to their base forms.",
    keywords: ["remove accents", "strip diacritics", "unaccent"],
    run: (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
  }),

  textTool("shuffle-words", "Shuffle Words", "text", {
    tagline: "Randomise the order of words.",
    summary: "Shuffle every word in a text into a random order.",
    keywords: ["shuffle words", "random word order"],
    run: (s) => {
      const ws = words(s);
      for (let i = ws.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [ws[i], ws[j]] = [ws[j], ws[i]];
      }
      return ws.join(" ");
    },
  }),

  textTool("sort-sentences", "Sort Sentences", "text", {
    tagline: "Alphabetise the sentences of a paragraph.",
    summary: "Split text into sentences, sort them alphabetically and join them back together.",
    keywords: ["sort sentences", "alphabetize sentences"],
    run: (s) => sentences(s).map((x) => x.trim()).filter(Boolean).sort((a, b) => a.localeCompare(b)).join(" "),
  }),

  genTool("random-word-generator", "Random Word Generator", "text", {
    tagline: "Random English words for writing prompts and tests.",
    summary: "Generate random common English words, with optional capitalisation and a minimum length.",
    keywords: ["random word", "word generator", "writing prompt"],
    options: [
      num("count", "How many", 10, { min: 1, max: 200 }),
      num("minLength", "Minimum letters", 3, { min: 1, max: 12 }),
      chk("caps", "Capitalise first letter", false),
      sel("sep", "Separator", "space", [["space", "Space"], ["newline", "New lines"], ["comma", "Commas"]]),
    ],
    generate: (o) => {
      const bank = "amber anchor apple arrow atlas autumn baker bamboo beacon birch bishop bison blanket bloom boulder breeze bridge bronze brook cabin cactus candle canyon carbon cedar chalk cherry cinder clover cobalt comet copper coral cotton crane creek crystal dawn delta desert drift eagle earth ember emerald falcon feather fern field finch flint forest frost garnet glacier granite grove harbor hazel heron hollow indigo iron island ivory jade jasper jungle kettle lagoon lantern lark lava lemon lilac linen lunar maple marble meadow mesa mint mist moss nectar nickel north nova oak oasis ocean onyx opal orchard otter pearl pebble pepper pine planet plum prairie prism quartz quill rain raven reed ridge river robin rover ruby sage sand sapphire scarlet shadow shell silver sky slate snow solar sparrow spruce star steel stone storm summit sunset swift thistle thunder tide timber topaz trail tulip tundra umber valley vapor velvet violet walnut wave willow wind winter wolf zephyr zinc window garden market silver copper window fabric meadow harbor lantern".split(" ");
      const pool = bank.filter((w) => w.length >= Number(o.minLength ?? 3));
      const picked = Array.from({ length: o.count }, () => {
        const w = pool[Math.floor(Math.random() * pool.length)] ?? "word";
        return o.caps ? w[0].toUpperCase() + w.slice(1) : w;
      });
      const sep = o.sep === "newline" ? "\n" : o.sep === "comma" ? ", " : " ";
      return picked.join(sep);
    },
  }),

  textTool("words-by-length", "Words by Length", "text", {
    tagline: "Filter a text down to words in a length range.",
    summary: "Extract words whose length falls between a minimum and maximum, one per line — handy for word games and puzzles.",
    keywords: ["words by length", "filter words by length"],
    options: [num("min", "Minimum letters", 3, { min: 1, max: 30 }), num("max", "Maximum letters", 5, { min: 1, max: 40 }), chk("dedupe", "Remove duplicates", true)],
    run: (s, o) => {
      const all = words(s).filter((w) => w.length >= Number(o.min) && w.length <= Number(o.max));
      return (o.dedupe ? Array.from(new Set(all.map((w) => w.toLowerCase()))) : all).join("\n");
    },
  }),

  textTool("find-word", "Find Word Positions", "text", {
    tagline: "Every occurrence of a word, with line and column.",
    summary: "Find all occurrences of a word or phrase in a text and report the line, column and offset of each one.",
    keywords: ["find word", "word positions", "occurrences"],
    options: [txt("word", "Word or phrase", ""), chk("ci", "Ignore case", true), chk("whole", "Whole words only", false)],
    run: (s, o) => {
      const needle = String(o.word ?? "");
      if (!needle) return "Type the word to find in the options above.";
      const hay = o.ci ? s.toLowerCase() : s;
      const ndl = o.ci ? needle.toLowerCase() : needle;
      const hits: string[] = [];
      let from = 0;
      for (;;) {
        const idx = hay.indexOf(ndl, from);
        if (idx < 0) break;
        if (o.whole) {
          const before = idx > 0 ? hay[idx - 1] : " ";
          const after = hay[idx + needle.length] ?? " ";
          if (/[\p{L}\p{N}_]/u.test(before) || /[\p{L}\p{N}_]/u.test(after)) { from = idx + 1; continue; }
        }
        const upto = s.slice(0, idx);
        const lineNo = upto.split("\n").length;
        const col = idx - upto.lastIndexOf("\n");
        hits.push(`line ${lineNo}, col ${col} (offset ${idx})`);
        from = idx + Math.max(1, needle.length);
        if (hits.length > 500) { hits.push("… (first 500 shown)"); break; }
      }
      return hits.length ? `${hits.length} occurrence${hits.length === 1 ? "" : "s"} of "${needle}"\n\n` + hits.join("\n") : `No occurrences of "${needle}".`;
    },
  }),

  textTool("duplicate-marker", "Duplicate Line Marker", "text", {
    tagline: "Flag the lines that appear more than once.", 
    summary: "Mark every line that is duplicated in your list with a prefix, keeping order and all lines visible.",
    keywords: ["mark duplicates", "duplicate lines flag"],
    options: [txt("marker", "Marker prefix", "◆ "), chk("ci", "Ignore case when matching", false)],
    run: (s, o) => {
      const counts = new Map<string, number>();
      for (const l of lines(s)) {
        const k = o.ci ? l.toLowerCase() : l;
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
      const marker = String(o.marker ?? "◆ ");
      return lines(s).map((l) => ((counts.get(o.ci ? l.toLowerCase() : l) ?? 0) > 1 ? marker + l : l)).join("\n");
    },
  }),

  textTool("amount-in-words", "Amount in Words", "text", {
    tagline: "Numbers spelled out in English.",
    summary: "Turn any number into its English words — for cheques, bank forms and card numbers.",
    keywords: ["amount in words", "number to words", "spell number", "words number"],
    worksWith: ["text"],
    options: [num("amount", "Amount", 1234)],
    run: (_s, o) => numberToWords(Number(o.amount) || 0),
  }),

  textTool("smart-quotes", "Smart Quotes", "text", {
    tagline: "Straight quotes to curly quotes, done properly.",
    summary: "Convert straight ASCII quotes into typographic curly quotes and bend apostrophes the way professional editors do.",
    keywords: ["smart quotes", "curly quotes", "typographic quotes", "smart punctuation"],
    worksWith: ["text"],
    options: [chk("apostrophe", "Bend apostrophes", true)],
    run: (s, o) => s.replace(/"/g, "“").replace(/'/g, o.apostrophe === false ? "'" : "’"),
  }),

  textTool("strikethrough-text", "Strikethrough Text", "text", {
    tagline: "Wrap text in markdown strikethrough.",
    summary: "Turn plain text into ~~strikethrough~~ markdown so it renders in every markdown editor.",
    keywords: ["strikethrough", "strikethrough text", "delete text", "markdown strike"],
    worksWith: ["text"],
    options: [chk("double", "Use double tilde (GFM style)", true)],
    run: (s) => `~~${s.trim()}~~`,
  }),

  textTool("strip-html-tags", "Strip HTML Tags", "text", {
    tagline: "Plain text from any HTML string.",
    summary: "Remove HTML tags and decode common entities so you get clean copy-paste text.",
    keywords: ["strip html", "html tags", "html to text", "plain text"],
    worksWith: ["text", "code"],
    options: [chk("decode", "Decode HTML entities", true)],
    run: (s, o) => {
      const withoutTags = s.replace(/<[^>]*>/g, "");
      const decoded = o.decode === false ? withoutTags : withoutTags.replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      return decoded.trim();
    },
  }),

  textTool("line-counter", "Line Counter", "text", {
    tagline: "Counts lines, blanks and extremes.",
    summary: "Count total lines, blank lines and the longest, shortest and average line in your text.",
    keywords: ["line counter", "line count", "count lines", "text stats"],
    worksWith: ["text"],
    options: [chk("trim", "Ignore blank lines", true)],
    run: (s, o) => {
      const ls = lines(s);
      const arr = o.trim === false ? ls : ls.filter((l) => l.trim());
      const nums = arr.map((l) => l.trim().length).filter((n) => n > 0);
      const avg = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
      const longest = nums.length ? Math.max(...nums) : 0;
      const shortest = nums.length ? Math.min(...nums) : 0;
      return [
        `Total lines        ${ls.length}`,
        `Content lines      ${arr.length}`,
        `Blank lines        ${ls.length - arr.length}`,
        `Longest line       ${longest}`,
        `Shortest line      ${shortest}`,
        `Average line       ${avg.toFixed(1)}`,
      ].join("\n");
    },
  }),

  textTool("text-analyzer", "Text Analyzer", "text", {
    tagline: "Readability signals, density and speaking time.",
    summary: "Break any text into word, sentence, reading-time and lexical-density stats with top words.",
    keywords: ["text analyzer", "readability", "text stats", "reading level", "linguistics"],
    worksWith: ["text"],
    options: [num("wpm", "Reading speed (wpm)", 220, { min: 120, max: 400 })],
    run: (s, o) => {
      const ws = words(s);
      const stops = new Set(["the", "a", "an", "and", "or", "but", "if", "then", "else", "for", "of", "to", "in", "on", "with", "at", "by", "from", "as", "is", "are", "was", "were", "be", "been", "it", "this", "that", "these", "those", "i", "you", "he", "she", "we", "they", "not", "no", "yes", "so", "than", "too"]);
      const content = stops.size ? ws.filter((w) => !stops.has(w.toLowerCase())) : ws;
      const avg = ws.length ? content.reduce((a, w) => a + w.length, 0) / content.length : 0;
      const freq = wordFrequency(s, 10);
      const spoken = Math.max(1, Math.round(ws.length / 130));
      return [
        `Words            ${ws.length}`,
        `Sentences        ${sentences(s).length}`,
        `Paragraphs       ${paragraphs(s).length}`,
        `Characters       ${s.length}`,
        `Avg word length  ${avg.toFixed(2)}`,
        `Lexical density  ${ws.length ? ((content.length / ws.length) * 100).toFixed(1) : "0"}%`,
        `Reading time     ${readingTime(s, Number(o.wpm) || 220)}`,
        `Speaking time    ${spoken} min`,
        ``,
        `Top words:`,
        freq,
      ].join("\n");
    },
  }),

  textTool("sort-numbers", "Sort Numbers", "text", {
    tagline: "Numbers in a list, sorted.",
    summary: "Sort any list of numbers ascending, descending, or by absolute value.",
    keywords: ["sort numbers", "number sorter", "numeric sort", "sort list"],
    worksWith: ["text"],
    options: [sel("mode", "Sort", "asc", [["asc", "Ascending"], ["desc", "Descending"], ["abs", "By absolute value"]])],
    run: (s, o) => {
      const nums = s.split(/[\s,;]+/).map((x) => Number(x.trim())).filter((n) => !Number.isNaN(n));
      if (!nums.length) return "No numbers found.";
      const list = o.mode === "desc" ? [...nums].sort((a, b) => b - a) : o.mode === "abs" ? [...nums].sort((a, b) => Math.abs(a) - Math.abs(b)) : [...nums].sort((a, b) => a - b);
      return list.map((n, i) => `${i + 1}.  ${n}`).join("\n");
    },
  }),

  textTool("phone-number-formatter", "Phone Number Formatter", "text", {
    tagline: "Clean numbers into E.164 and national format.",
    summary: "Strip formatting from any phone number and get it back as a clean E.164 international form.",
    keywords: ["phone formatter", "phone number", "phone format", "e164", "phone"],
    worksWith: ["text"],
    options: [txt("country", "Default country code", "+1")],
    run: (s, o) => {
      const digits = String(s).replace(/[^\d]/g, "");
      const cc = String(o.country ?? "+1").replace(/\D/g, "") || "1";
      const national = digits.startsWith(cc) ? digits.slice(cc.length) : digits;
      const intl = `+${cc}${national}`;
      return [
        `Digits         ${digits}`,
        `E.164           ${intl}`,
        `National        +${national}`,
      ].join("\n");
    },
  }),

  genTool("fancy-text-generator", "Fancy Text Generator", "text", {
    tagline: "Bold, italic, code, underline or fancy lettering.",
    summary: "Turn plain text into styled fancy text — bold, italic, underlined, code-styled or Unicode fancy lettering.",
    keywords: ["fancy text", "fancy font", "styled text", "bold text", "italic text", "fancy lettering"],
    worksWith: ["text"],
    options: [txt("text", "Text", "Hello World"), sel("style", "Style", "bold", [["bold", "Bold"], ["italic", "Italic"], ["underline", "Underline"], ["fancy", "Fancy lettering"], ["code", "Code"], ["strike", "Strikethrough"], ["smallcaps", "Small caps"]])],
    generate: (o) => {
      const t = String(o.text ?? "Hello");
      const style = String(o.style ?? "bold");
      const base = t;
      if (style === "bold") return `**${base}**`;
      if (style === "italic") return `*${base}*`;
      if (style === "underline") return `__${base}__`;
      if (style === "strike") return `~~${base}~~`;
      if (style === "code") return "`" + base + "`";
      if (style === "smallcaps") {
        const small: Record<string, string> = { a: "ᴀ", b: "ʙ", c: "ᴄ", d: "ᴅ", e: "ᴇ", f: "ꜰ", g: "ɢ", h: "ʜ", i: "ɪ", j: "ᴊ", k: "ᴋ", l: "ʟ", m: "ᴍ", n: "ɴ", o: "ᴏ", p: "ᴘ", q: "ǫ", r: "ʀ", s: "ꜱ", t: "ᴛ", u: "ᴜ", v: "ᴠ", w: "ᴡ", x: "x", y: "ʏ", z: "ᴢ" };
        return Array.from(base).map((ch) => (/[a-z]/.test(ch) ? small[ch] : ch.toUpperCase())).join("");
      }
      const out = Array.from(base).map((ch) => {
        const cp = ch.codePointAt(0) ?? 0;
        if (cp >= 65 && cp <= 90) return String.fromCodePoint(0x1d400 + (cp - 65) * 26);
        if (cp >= 97 && cp <= 122) return String.fromCodePoint(0x1d41a + (cp - 97) * 26);
        if (cp >= 48 && cp <= 57) return String.fromCodePoint(0x1d7ce + (cp - 48));
        return ch;
      });
      return out.join("");
    },
  }),

  textTool("duplicate-word-finder", "Duplicate Word Finder", "text", {
    tagline: "Words that show up more than once.",
    summary: "List every word in a text that repeats, with how many times it appears.",
    keywords: ["duplicate words", "repeated words", "word frequency", "word count"],
    worksWith: ["text"],
    options: [num("limit", "Max words to list", 20, { min: 1, max: 100 })],
    run: (s, o) => {
      const freq = new Map<string, number>();
      for (const w of words(s)) {
        const k = w.toLowerCase();
        freq.set(k, (freq.get(k) ?? 0) + 1);
      }
      const dupes = [...freq.entries()].filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]);
      const shown = dupes.slice(0, Number(o.limit) || 20);
      if (!shown.length) return "No repeated words found.";
      return [
        `${shown.length} repeated word${shown.length === 1 ? "" : "s"}:`,
        ...shown.map(([w, n]) => `  ${w}  ×${n}`),
      ].join("\n");
    },
  }),

  genTool("markdown-toc", "Markdown TOC Generator", "text", {
    tagline: "A table of contents from your headings.",
    summary: "Scan Markdown headings and generate a linked table of contents.",
    keywords: ["markdown toc", "table of contents", "markdown", "headings", "toc"],
    worksWith: ["text", "code"],
    options: [num("depth", "Max heading level", 3, { min: 1, max: 6 })],
    generate: (o) => {
      const src = String(o.text ?? "# Title\n\n## Section A\n\ntext\n\n### Deeper");
      const depth = Math.max(1, Math.min(6, Math.round(Number(o.depth) || 3)));
      const hs = src.split("\n").map((l) => l.match(/^(#{1,6})\s+(.*)/)).filter(Boolean) as string[][];
      const out: string[] = [];
      for (const [hashes, text] of hs) {
        const level = hashes.length;
        if (level > depth) continue;
        const id = text.toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
        out.push(`${"#".repeat(level)} ${text}  ->  #${id}`);
      }
      return out.length ? out.join("\n") : "No headings found.";
    },
  }),

  textTool("extract-phone-numbers", "Extract Phone Numbers", "text", {
    tagline: "Pull every phone number out of text.",
    summary: "Find all phone numbers in a block of text, local and international formats.",
    keywords: ["phone numbers", "extract phone", "phone extractor", "text to phone"],
    worksWith: ["text"],
    options: [txt("pattern", "Pattern override (blank = auto)", "")],
    run: (s, o) => {
      const src = String(o.pattern ?? "").trim();
      const re = src ? new RegExp(src) : /\+?[0-9][0-9\s().-]{7,}[0-9]/g;
      const found = String(s ?? "").match(re) ?? [];
      const uniq = [...new Set(found.map((f) => f.replace(/[\s().-]/g, "")))];
      if (!uniq.length) return "No phone numbers found.";
      return [
        `${uniq.length} number${uniq.length === 1 ? "" : "s"}:`,
        ...uniq.slice(0, 50).map((n, i) => `  ${i + 1}. +${n.replace(/^0/, "")}`),
      ].join("\n");
    },
  }),

  textTool("markdown-formatter", "Markdown Formatter", "text", {
    tagline: "Clean, consistent Markdown.",
    summary: "Normalise heading spacing, list markers and trailing whitespace in a Markdown document.",
    keywords: ["markdown formatter", "markdown lint", "markdown clean", "markdown"],
    worksWith: ["text", "code"],
    options: [chk("lists", "Normalise list markers", true)],
    run: (s, o) => {
      const lines = String(s ?? "").split("\n");
      const out: string[] = [];
      for (const l of lines) {
        const t = l.replace(/[ \t]+$/, "");
        if (/^\s*[-*+]/.test(t) && o.lists) out.push(t.replace(/^(\s*)[-*+]\s+/, "$1- "));
        else out.push(t);
      }
      let text = out.join("\n");
      if (text && !text.endsWith("\n")) text += "\n";
      return text;
    },
  }),

  textTool("sentence-counter", "Sentence Counter", "text", {
    tagline: "Count sentences in a text.",
    summary: "Count sentences, words and characters in a block of text.",
    keywords: ["sentence counter", "sentence count", "sentences", "text stats"],
    worksWith: ["text"],
    run: (s) => {
      const t = String(s ?? "").trim();
      if (!t) return "Nothing to count.";
      const sents = t.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter(Boolean);
      const words = t.split(/\s+/).filter(Boolean).length;
      const chars = t.replace(/\s/g, "").length;
      return [
        `Sentences     ${sents.length}`,
        `Words          ${words}`,
        `Characters     ${chars}`,
      ].join("\n");
    },
  }),

  textTool("paragraph-counter", "Paragraph Counter", "text", {
    tagline: "Count paragraphs in a text.",
    summary: "Count blocks of text separated by one or more blank lines.",
    keywords: ["paragraph counter", "paragraph count", "paragraphs", "text stats"],
    worksWith: ["text"],
    run: (s) => {
      const paras = String(s ?? "").split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
      const words = String(s ?? "").split(/\s+/).filter(Boolean).length;
      const chars = String(s ?? "").replace(/\s/g, "").length;
      return [
        `Paragraphs     ${paras.length}`,
        `Words          ${words}`,
        `Characters     ${chars}`,
      ].join("\n");
    },
  }),

  genTool("bold-text-generator", "Bold Text Generator", "text", {
    tagline: "Wrap text in Markdown bold.",
    summary: "Turn any phrase into bold Markdown text with double asterisks.",
    keywords: ["bold text", "markdown bold", "bold"],
    worksWith: ["text", "code"],
    options: [txt("text", "Text", "Ship it")],
    generate: (o) => `**${String(o.text ?? "")}**`,
  }),

  genTool("upside-down-text", "Upside Down Text Generator", "text", {
    tagline: "Flip text upside down.",
    summary: "Reverse a string character by character for upside down reads.",
    keywords: ["upside down", "flip text", "mirror text", "reversed"],
    worksWith: ["text"],
    options: [txt("text", "Text", "hello")],
    generate: (o) => String(o.text ?? "").split("").reverse().join(""),
  }),

  genTool("small-caps-text", "Small Caps Text Generator", "text", {
    tagline: "Small caps for headings.",
    summary: "Convert text into Unicode small capital letter forms.",
    keywords: ["small caps", "smallcaps", "small cap text", "uppercase"],
    worksWith: ["text"],
    options: [txt("text", "Text", "the quick brown fox")],
    generate: (o) => {
      const t = String(o.text ?? "");
      const out: string[] = [];
      for (const c of t) {
        const code = c.codePointAt(0) ?? 0;
        const lower = (code >= 65 && code <= 90 ? code + 32 : code);
        out.push((lower >= 65 && lower <= 90 || lower >= 97 && lower <= 122) ? String.fromCodePoint(0x1d00 + (lower - 97)) : c);
      }
      return out.join("");
    },
  }),


  textTool("trim-whitespace", "Trim Whitespace", "text", {
    tagline: "Strip extra spaces and blank lines.",
    summary: "Trim leading and trailing whitespace from every line, and collapse runs of blank lines.",
    keywords: ["trim whitespace", "strip spaces", "clean spaces", "whitespace", "trim"],
    worksWith: ["text"],
    options: [chk("lines", "Trim each line", true), chk("collapse", "Collapse blank lines", true)],
    run: (s, o) => {
      let out = String(s ?? "");
      if (o.lines) out = out.split("\n").map((l) => l.trim()).join("\n");
      if (o.collapse) out = out.replace(/\n{3,}/g, "\n\n");
      return out.trim();
    },
  }),

  textTool("markdown-link-extractor", "Markdown Link Extractor", "text", {
    tagline: "Pull every link out of Markdown.",
    summary: "Extract all [text](url) links from a Markdown document as a list.",
    keywords: ["markdown links", "extract links", "markdown link", "links"],
    worksWith: ["text", "code"],
    run: (s) => {
      const re = /\[([^\]]+)\]\(([^)]+)\)/g;
      const out: string[] = [];
      let m: RegExpExecArray | null;
      const src = String(s ?? "");
      while ((m = re.exec(src))) out.push(`${m[1]} -> ${m[2]}`);
      return out.length ? out.join("\n") : "No markdown links found.";
    },
  }),

  textTool("repeated-phrase-finder", "Repeated Phrase Finder", "text", {
    tagline: "Find phrases you keep repeating.",
    summary: "Spot repeated 2-5 word phrases in a text so you can tighten the writing.",
    keywords: ["repeated phrase", "repeated words", "writing", "duplicate phrases"],
    worksWith: ["text"],
    options: [num("size", "Phrase length (words)", 3, { min: 2, max: 6 }), num("min", "Minimum repeats", 2, { min: 2, max: 10 })],
    run: (s, o) => {
      const ws = String(s ?? "").toLowerCase().split(/\s+/).filter(Boolean);
      const size = Math.max(2, Math.min(6, Number(o.size) || 3));
      const min = Math.max(2, Number(o.min) || 2);
      const counts = new Map<string, number>();
      for (let i = 0; i <= ws.length - size; i++) {
        const k = ws.slice(i, i + size).join(" ");
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
      const hits = [...counts.entries()].filter(([, n]) => n >= min).sort((a, b) => b[1] - a[1]).slice(0, 30);
      if (!hits.length) return "No repeated phrases found.";
      return hits.map(([p, n]) => `${n}x  ${p}`).join("\n");
    },
  }),

  textTool("fancy-to-plain-text", "Fancy Text to Plain", "text", {
    tagline: "Strip decorative Unicode back to plain text.",
    summary: "Convert fancy Unicode letters (bold, italic, script, circled) back to normal ASCII text.",
    keywords: ["fancy text", "unicode to plain", "plain text", "normalize text"],
    worksWith: ["text"],
    run: (s) => {
      // NFKD decomposes many styled math letters; also strip combining marks
      return String(s ?? "").normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/[^\x00-\x7F\u00A0-\u024F]/g, (ch) => {
        const cp = ch.codePointAt(0) ?? 0;
        // Mathematical Alphanumeric Symbols block A-Z a-z mapping (simplified)
        if (cp >= 0x1D400 && cp <= 0x1D419) return String.fromCharCode(65 + (cp - 0x1D400));
        if (cp >= 0x1D41A && cp <= 0x1D433) return String.fromCharCode(97 + (cp - 0x1D41A));
        if (cp >= 0x1D434 && cp <= 0x1D44D) return String.fromCharCode(65 + (cp - 0x1D434));
        if (cp >= 0x1D44E && cp <= 0x1D467) return String.fromCharCode(97 + (cp - 0x1D44E));
        if (cp >= 0x1D7CE && cp <= 0x1D7D7) return String.fromCharCode(48 + (cp - 0x1D7CE));
        return ch;
      });
    },
  }),


  textTool("camel-case", "camelCase Converter", "text", {
    tagline: "words to camelCase.",
    summary: "Convert text into camelCase for variables and properties.",
    keywords: ["camelcase", "camel case", "case converter"],
    worksWith: ["text", "code"],
    run: (s) => {
      const parts = String(s ?? "").trim().split(/[^A-Za-z0-9]+/).filter(Boolean);
      return parts.map((p, i) => i === 0 ? p.toLowerCase() : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join("");
    },
  }),

  textTool("snake-case", "snake_case Converter", "text", {
    tagline: "Words to snake_case.",
    summary: "Convert text into snake_case for identifiers and filenames.",
    keywords: ["snake case", "snake_case", "case converter"],
    worksWith: ["text", "code"],
    run: (s) => String(s ?? "").trim().split(/[^A-Za-z0-9]+/).filter(Boolean).map((p) => p.toLowerCase()).join("_"),
  }),

  textTool("pascal-case", "PascalCase Converter", "text", {
    tagline: "Words to PascalCase.",
    summary: "Convert text into PascalCase for class and type names.",
    keywords: ["pascal case", "PascalCase", "case converter"],
    worksWith: ["text", "code"],
    run: (s) => String(s ?? "").trim().split(/[^A-Za-z0-9]+/).filter(Boolean).map((p) => p.charAt(0).toUpperCase() + p.slice(1).toLowerCase()).join(""),
  }),

  textTool("title-case-converter", "Title Case Converter", "text", {
    tagline: "Capitalize Every Important Word.",
    summary: "Convert text to Title Case for headings and titles.",
    keywords: ["title case", "capitalize", "headline case"],
    worksWith: ["text"],
    run: (s) => String(s ?? "").replace(/\w\S*/g, (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()),
  }),

  textTool("sentence-case", "Sentence case Converter", "text", {
    tagline: "Capitalize the first letter of each sentence.",
    summary: "Convert text to sentence case.",
    keywords: ["sentence case", "capitalize sentence"],
    worksWith: ["text"],
    run: (s) => String(s ?? "").toLowerCase().replace(/(^\s*[a-z])|([.!?]\s+[a-z])/g, (m) => m.toUpperCase()),
  }),

  textTool("constant-case", "CONSTANT_CASE Converter", "text", {
    tagline: "WORDS_TO_CONSTANT_CASE.",
    summary: "Convert text into CONSTANT_CASE for env vars and constants.",
    keywords: ["constant case", "screaming snake", "upper snake"],
    worksWith: ["text", "code"],
    run: (s) => String(s ?? "").trim().split(/[^A-Za-z0-9]+/).filter(Boolean).map((p) => p.toUpperCase()).join("_"),
  }),

  textTool("dot-case", "dot.case Converter", "text", {
    tagline: "words.to.dot.case.",
    summary: "Convert text into dot.case.",
    keywords: ["dot case", "dot.case"],
    worksWith: ["text", "code"],
    run: (s) => String(s ?? "").trim().split(/[^A-Za-z0-9]+/).filter(Boolean).map((p) => p.toLowerCase()).join("."),
  }),

  textTool("path-case", "path/case Converter", "text", {
    tagline: "words/to/path/case.",
    summary: "Convert text into path/case.",
    keywords: ["path case", "slash case"],
    worksWith: ["text", "code"],
    run: (s) => String(s ?? "").trim().split(/[^A-Za-z0-9]+/).filter(Boolean).map((p) => p.toLowerCase()).join("/"),
  }),

  textTool("line-break-formatter", "Line Break Formatter", "text", {
    tagline: "Control line breaks in text.",
    summary: "Remove line breaks, add them after sentences, or normalise them.",
    keywords: ["line break", "remove line breaks", "format lines"],
    worksWith: ["text"],
    options: [sel("mode", "Mode", "remove", [["remove", "Remove line breaks"], ["sentence", "Break after sentences"], ["collapse", "Collapse to single spaces"]])],
    run: (s, o) => {
      const t = String(s ?? "");
      if (o.mode === "sentence") return t.replace(/([.!?])\s+/g, "$1\n").trim();
      if (o.mode === "collapse") return t.replace(/\s+/g, " ").trim();
      return t.replace(/[\r\n]+/g, " ").replace(/\s+/g, " ").trim();
    },
  }),

  textTool("thread-splitter", "Thread Splitter", "text", {
    tagline: "Split long text into thread-sized chunks.",
    summary: "Break a long post into numbered chunks that fit a character limit.",
    keywords: ["thread splitter", "twitter thread", "split text", "thread"],
    worksWith: ["text"],
    options: [num("limit", "Characters per chunk", 280, { min: 50, max: 2000 })],
    run: (s, o) => {
      const limit = Math.max(50, Number(o.limit) || 280);
      const words = String(s ?? "").trim().split(/\s+/).filter(Boolean);
      const chunks: string[] = [];
      let cur = "";
      for (const w of words) {
        const next = cur ? cur + " " + w : w;
        if (next.length > limit && cur) { chunks.push(cur); cur = w; } else cur = next;
      }
      if (cur) chunks.push(cur);
      return chunks.map((c, i) => `${i + 1}/${chunks.length}\n${c}`).join("\n\n");
    },
  }),
];
