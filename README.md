# Kitforge

A toolbox for everyday file work — images, PDFs, data, code, text and more — where every tool runs
entirely in your browser. Open a file, do the job, close the tab. Nothing is uploaded, nothing needs
an account, and there are no ads or watermarks.

There are 548 tools across 12 categories:

- **Images** — compress, convert, resize, crop, rotate, filters, watermark, favicons
- **PDF** — merge, split, rotate, reorder, page numbers, watermark, images to PDF
- **Data** — CSV/JSON/YAML conversion, CSV cleanup, sorting, filtering
- **Developer** — formatters, minifiers, encoders, SQL and JSON tools
- **Text** — counters, case converter, sort/dedupe lines, slug generator, lorem ipsum
- **Design** — colour converter, palette generator, gradients, contrast checker
- **Files** — inspect, identify by signature, checksums, ZIP create/extract
- **Utilities** — unit converters, percentage, loan, tip, age, random tools
- **Business** — invoice, receipt and quote generators, margin and ROI calculators
- **Social** — correctly sized images for Instagram, X, LinkedIn, YouTube and link previews
- **Security** — password/passphrase generators, hashes, UUIDs, JWT decoder, QR codes
- **Media** — audio/video info, video thumbnails, audio trim and waveform

## Run it locally

```bash
pnpm install
pnpm dev        # http://localhost:3000
```

Production build:

```bash
pnpm build      # runs `next build --webpack`
pnpm start
```

## How it works

The tools sit in a typed registry (`src/lib/tools/`). Text and data tools are pure functions shared
across pages; file tools use browser APIs only — Canvas for images, Web Crypto for hashing,
`pdf-lib` for PDFs, `fflate` for ZIP, and the media element / Web Audio APIs for audio and video.
Because there is no backend, the whole site is static and can be hosted anywhere.

Deliberate choices:

- No accounts, no analytics scripts, no ad slots
- If a tool is listed, it works — no "coming soon" pages
- Mobile-first, and everything works in Chrome, Safari, Firefox and Edge

## Stack

Next.js 16 · React 19 · TypeScript · Tailwind CSS · pdf-lib · fflate · papaparse · js-yaml · qrcode

## Deploy

Deployed on Netlify from `main` (build command `pnpm build`, output `.next` via the official
Next.js runtime). Any other static host that supports Next.js works too. Set `NEXT_PUBLIC_SITE_URL`
if you want sitemap/canonical URLs to use your own domain.
