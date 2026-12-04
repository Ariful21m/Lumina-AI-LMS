import { cn, initials, colorFromString } from "@/lib/utils";

export function Avatar({
  name,
  src,
  size = 36,
  className,
}: {
  name: string;
  src?: string | null;
  size?: number;
  className?: string;
}) {
  const dim = { width: size, height: size };
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={src}
        alt={name}
        style={dim}
        className={cn("rounded-full object-cover", className)}
      />
    );
  }
  return (
    <span
      style={{ ...dim, background: colorFromString(name), fontSize: size * 0.4 }}
      className={cn(
        "inline-flex items-center justify-center rounded-full font-semibold text-white shrink-0",
        className,
      )}
    >
      {initials(name)}
    </span>
  );
}
