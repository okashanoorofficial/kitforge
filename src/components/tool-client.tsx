"use client";

import { getTool } from "@/lib/tools";
import { ToolRunner } from "./tool-runner";
import { FileTool } from "./file-tool";
import { DocTool } from "./doc-tool";
import { QrTool } from "./qr-tool";
import { HashTool } from "./hash-tool";
import { JwtTool } from "./jwt-tool";
import { Base64ImageTool } from "./base64-image-tool";
import { PlaceholderTool } from "./placeholder-tool";
import { HmacTool } from "./hmac-tool";
import { TotpTool } from "./totp-tool";
import { AesTool } from "./aes-tool";
import { Base64FileTool } from "./base64-file-tool";

export function ToolClient({ slug }: { slug: string }) {
  const tool = getTool(slug);
  if (!tool) return null;

  if (tool.kind !== "custom") return <ToolRunner tool={tool} />;

  const accept =
    tool.ui === "pdf" || tool.slug.startsWith("pdf") || tool.slug === "images-to-pdf"
      ? "application/pdf"
      : tool.ui === "media"
        ? tool.worksWith.includes("video")
          ? "video/*"
          : "audio/*"
        : tool.ui === "zip"
          ? "*"
          : tool.ui === "unzip"
            ? ".zip,application/zip"
            : tool.ui === "image" || tool.ui === "social"
              ? "image/*"
              : "*";

  switch (tool.ui) {
    case "image":
    case "pdf":
    case "file":
    case "zip":
    case "unzip":
    case "social":
    case "media":
      return (
        <FileTool
          slug={tool.slug}
          name={tool.name}
          accept={accept}
          multi={!!tool.multi}
          options={tool.options}
          allowNoFile={tool.ui === "social"}
        />
      );
    case "doc":
      return <DocTool slug={tool.slug} name={tool.name} options={tool.options} />;
    case "qr":
      return <QrTool />;
    case "hash":
      return <HashTool />;
    case "jwt":
      return <JwtTool />;
    case "base64image":
      return <Base64ImageTool />;
    case "placeholder":
      return <PlaceholderTool options={tool.options} />;
    case "hmac":
      return <HmacTool />;
    case "totp":
      return <TotpTool />;
    case "aes":
      return <AesTool initialMode={tool.slug === "decrypt-text" ? "decrypt" : "encrypt"} />;
    case "base64file":
      return <Base64FileTool />;
    default:
      return <ToolRunner tool={tool} />;
  }
}
