"use client";

// Small exercise photo that gently cross-fades between the start and end
// positions, so the movement reads at a glance without a tap. With a single
// image it simply shows that image. Respects reduced-motion (see .demo-flip).
export function DemoThumb({
  start,
  end,
  alt,
  size = 56,
  className = "",
}: {
  start: string;
  end?: string;
  alt: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`relative block shrink-0 overflow-hidden rounded-[12px] border border-border bg-surface-2 ${className}`}
      style={{ width: size, height: size }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={start}
        alt={alt}
        className="absolute inset-0 h-full w-full object-cover"
        loading="lazy"
        decoding="async"
      />
      {end && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={end}
          alt=""
          aria-hidden
          className="demo-flip absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          decoding="async"
        />
      )}
    </span>
  );
}
