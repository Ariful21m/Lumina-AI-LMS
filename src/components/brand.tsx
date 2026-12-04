import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  className,
  size = 32,
  withWordmark = true,
  href = "/",
}: {
  className?: string;
  size?: number;
  withWordmark?: boolean;
  href?: string | null;
}) {
  const mark = (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span
        className="relative inline-grid place-items-center rounded-xl brand-gradient text-white shadow-sm"
        style={{ width: size, height: size }}
        aria-hidden
      >
        <LumeGlyph size={size * 0.58} />
      </span>
      {withWordmark && (
        <span className="text-lg font-bold tracking-tight">Lumina</span>
      )}
    </span>
  );
  if (href === null) return mark;
  return (
    <Link href={href} className="inline-flex">
      {mark}
    </Link>
  );
}

function LumeGlyph({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2.5c1.6 3.2 3.3 4.9 6.5 6.5-3.2 1.6-4.9 3.3-6.5 6.5-1.6-3.2-3.3-4.9-6.5-6.5C8.7 7.4 10.4 5.7 12 2.5Z"
        fill="white"
      />
      <circle cx="17.5" cy="17.5" r="2.2" fill="white" opacity="0.9" />
    </svg>
  );
}
