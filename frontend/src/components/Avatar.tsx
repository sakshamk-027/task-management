import clsx from "clsx";

const COLORS = [
  "bg-[#5b8def]",
  "bg-[#43c293]",
  "bg-[#b48cf2]",
  "bg-[#f5a524]",
  "bg-[#ef4444]",
  "bg-[#22d3ee]",
  "bg-[#f472b6]",
];

function colorFor(seed: string) {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return COLORS[h % COLORS.length];
}

function initials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export function Avatar({
  name,
  seed,
  size = "sm",
  title,
}: {
  name: string;
  seed?: string;
  size?: "sm" | "md";
  title?: string;
}) {
  const cls = size === "md" ? "w-7 h-7 text-xs" : "w-5 h-5 text-[10px]";
  return (
    <span
      title={title ?? name}
      className={clsx(
        "inline-flex items-center justify-center rounded-full font-medium text-white shrink-0",
        cls,
        colorFor(seed ?? name),
      )}
    >
      {initials(name)}
    </span>
  );
}
