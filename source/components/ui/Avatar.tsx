"use client";
import { useState } from "react";
import { cn } from "@/source/lib/cn";
import { initials } from "@/source/lib/format";
import { cloudinaryUrl } from "@/source/lib/image";

export type AvatarProps = {
  src?: string | null;
  name: string;
  /** Pixel size, 24–160. Default 40. */
  size?: number;
  className?: string;
  /** Decorative when the name is next to it (default true). */
  decorative?: boolean;
};

/**
 * Round avatar with an initials fallback on `leaf-soft`.
 *
 *   <Avatar src={user.avatar} name={user.name} size={32} />
 */
export function Avatar({ src, name, size = 40, className, decorative = true }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  const show = !!src && !failed;
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : name}
      aria-hidden={decorative || undefined}
      className={cn(
        "relative inline-flex shrink-0 select-none items-center justify-center overflow-hidden rounded-full bg-leaf-soft font-semibold text-leaf",
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.38)) }}
    >
      {/* Initials as generated content: the avatar is decorative inside named
          controls ("Account menu for …"), so it adds no text to their name. */}
      <span aria-hidden data-initials={initials(name)} className="before:content-[attr(data-initials)]" />
      {show && (
        <img
          src={cloudinaryUrl(src, { w: size * 2, ar: "1:1" })}
          alt=""
          width={size}
          height={size}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  );
}

export default Avatar;
