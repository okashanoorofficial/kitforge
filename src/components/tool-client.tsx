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

  if (tool.kind !== "custom") return <ToolRunner key={tool.slug} tool={tool} />;

  const accept =
    tool.ui === "pdf" || tool.slug.startsWith("pdf")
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
          key={tool.slug}
          slug={tool.slug}
          name={tool.name}
          accept={accept}
          multi={!!tool.multi}
          options={tool.options}
          allowNoFile={tool.ui === "social"}
        />
      );
    case "doc":
      return <DocTool key={tool.slug} slug={tool.slug} name={tool.name} options={tool.options} />;
    case "qr":
      return <QrTool key={tool.slug} />;
    case "hash":
      return <HashTool key={tool.slug} />;
    case "jwt":
      return <JwtTool key={tool.slug} />;
    case "base64image":
      return <Base64ImageTool key={tool.slug} />;
    case "placeholder":
      return <PlaceholderTool key={tool.slug} options={tool.options} />;
    case "hmac":
      return <HmacTool key={tool.slug} />;
    case "totp":
      return <TotpTool key={tool.slug} />;
    case "aes":
      return <AesTool key={tool.slug} initialMode={tool.slug === "decrypt-text" ? "decrypt" : "encrypt"} />;
    case "base64file":
      return <Base64FileTool key={tool.slug} />;
    default:
      return <ToolRunner key={tool.slug} tool={tool} />;
  }
}
