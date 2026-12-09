import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const SITE = process.env.NEXT_PUBLIC_SITE_URL ?? process.env.URL ?? "https://kitforgee.netlify.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: {
    default: "Kitforge — the browser toolbox for files, images, PDFs and code",
    template: "%s | Kitforge",
  },
  description:
    "A fast, private toolbox for images, PDFs, data, code and everyday files. Every tool runs in your browser, so nothing you open is uploaded.",
  applicationName: "Kitforge",
  keywords: ["online tools", "image compressor", "pdf tools", "json formatter", "developer tools", "browser tools"],
  authors: [{ name: "Okashanoor", url: "https://github.com/okashanoorofficial" }],
  creator: "Okashanoor",
  openGraph: {
    type: "website",
    siteName: "Kitforge",
    title: "Kitforge — the browser toolbox",
    description: "Files, images, PDFs, data and code. Every tool runs locally in your browser.",
    url: SITE,
  },
  twitter: {
    card: "summary_large_image",
    title: "Kitforge — the browser toolbox",
    description: "Files, images, PDFs, data and code. Every tool runs locally in your browser.",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#141414" },
    { media: "(prefers-color-scheme: light)", color: "#F2E7DC" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const themeScript = `(function(){try{var t=localStorage.getItem('kf-theme')||'light';document.documentElement.setAttribute('data-theme',t);}catch(e){document.documentElement.setAttribute('data-theme','light');}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[200] focus:rounded focus:bg-accent focus:px-3 focus:py-2 focus:text-black">
          Skip to content
        </a>
        <SiteHeader />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
