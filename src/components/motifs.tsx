import type { CSSProperties } from "react";

/* A block-built house cat: 25 x 18 pixel grid. */
const CAT = [
  ".........................",
  "...##...............##...",
  "...####...........####...",
  "...#####.........#####...",
  "...######.......######...",
  "...###################...",
  "..#####################..",
  "..#####################..",
  "..####oo#########oo####..",
  "..####oo#########oo####..",
  "..#####################..",
  "..############o########..",
  "..#####################..",
  "...###################...",
  "....#################....",
  "....##..###...###..##....",
  "....##..###...###..##....",
  ".........................",
];

export function PixelCat({ className = "", label = "Pixel cat" }: { className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 25 18"
      className={className}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      fill="none"
    >
      {CAT.flatMap((row, y) =>
        row.split("").map((cell, x) => {
          if (cell === "#") {
            return <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />;
          }
          if (cell === "o") {
            return <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="var(--cream)" />;
          }
          return null;
        }),
      )}
    </svg>
  );
}

/* A little dithered square used as a corner stamp. */
export function PixelSquares({ className = "" }: { className?: string }) {
  const cells = [
    [0, 0], [2, 0], [4, 0],
    [1, 1], [3, 1],
    [0, 2], [2, 2], [4, 2],
    [1, 3], [3, 3], [4, 3],
    [0, 4], [2, 4],
  ];
  return (
    <svg viewBox="0 0 5 5" className={className} aria-hidden="true" shapeRendering="crispEdges">
      {cells.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="1" height="1" fill="currentColor" />
      ))}
    </svg>
  );
}

const BARS = [3, 1, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 4, 1, 2, 3, 1, 1, 2, 4, 1, 2, 1, 3, 1, 1, 4, 2, 1, 1, 3, 1, 2, 1, 4, 1, 1, 2, 3, 1];

export function Barcode({ className = "" }: { className?: string }) {
  return (
    <div className={`barcode ${className}`} aria-hidden="true">
      {BARS.map((w, i) => (
        <span key={i} style={{ width: `${w}px` } as CSSProperties} />
      ))}
    </div>
  );
}

export function Marquee({
  items,
  tone = "dark",
  duration = 34,
}: {
  items: string[];
  tone?: "dark" | "pink";
  duration?: number;
}) {
  const row = [...items, ...items];
  return (
    <div className={`marquee ${tone === "pink" ? "marquee-pink" : ""}`} aria-hidden="true">
      <div className="marquee-track" style={{ "--marquee-duration": `${duration}s` } as CSSProperties}>
        {row.map((item, i) => (
          <span key={i} className="marquee-item">
            {item}
            <span className="marquee-star">✳</span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function SectionLabel({ index, children }: { index: string; children: React.ReactNode }) {
  return (
    <p className="label flex items-center gap-2">
      <span className="inline-block size-1.5 bg-[var(--accent)]" />
      <span>{index}</span>
      <span className="text-ink-3">/</span>
      <span className="text-ink-2">{children}</span>
    </p>
  );
}
