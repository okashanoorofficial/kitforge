"use client";

import {
  Image as ImageIcon, FileText, Database, Terminal, Type, Palette, Folder,
  Calculator, Briefcase, Share2, Shield, Play, type LucideIcon,
} from "lucide-react";

const map: Record<string, LucideIcon> = {
  image: ImageIcon,
  "file-text": FileText,
  database: Database,
  terminal: Terminal,
  type: Type,
  palette: Palette,
  folder: Folder,
  calculator: Calculator,
  briefcase: Briefcase,
  "share-2": Share2,
  shield: Shield,
  play: Play,
};

export function CategoryIcon({ name, className }: { name: string; className?: string }) {
  const Icon = map[name] ?? Folder;
  return <Icon className={className} strokeWidth={1.75} />;
}
