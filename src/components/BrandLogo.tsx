"use client";

import React from "react";

interface BrandLogoProps {
  variant?: "horizontal" | "full" | "mark";
  size?: "sm" | "md" | "lg";
  subtitle?: string;
  label?: string;
  forceDark?: boolean;
  className?: string;
}

const MARK_BADGE_SIZES = {
  sm: "h-8 w-8 p-1 rounded-xl",
  md: "h-9 w-9 p-1.5 rounded-xl",
  lg: "h-11 w-11 p-1.5 rounded-2xl",
};

const FULL_LOGO_HEIGHTS = {
  sm: "h-9",
  md: "h-12",
  lg: "h-16",
};

export function BrandLogo({
  variant = "horizontal",
  size = "md",
  subtitle,
  label = "PIXSENDRA",
  forceDark = false,
  className = "",
}: BrandLogoProps) {
  if (variant === "full") {
    const heightClass = FULL_LOGO_HEIGHTS[size];
    return (
      <div className={`inline-flex flex-col items-start ${className}`}>
        {forceDark ? (
          <img
            src="/brand/pixsendra-logo-dark.png"
            alt={label}
            className={`${heightClass} w-auto object-contain select-none`}
          />
        ) : (
          <>
            <img
              src="/brand/pixsendra-logo-light.png"
              alt={label}
              className={`${heightClass} w-auto object-contain select-none dark:hidden`}
            />
            <img
              src="/brand/pixsendra-logo-dark.png"
              alt={label}
              className={`hidden ${heightClass} w-auto object-contain select-none dark:block`}
            />
          </>
        )}
        {subtitle && (
          <span className="mt-1 text-xs font-medium text-slate-500 dark:text-zinc-400">
            {subtitle}
          </span>
        )}
      </div>
    );
  }

  const badgeSize = MARK_BADGE_SIZES[size];
  const markBadge = (
    <span
      className={`inline-flex shrink-0 items-center justify-center bg-black shadow-sm ring-1 ring-slate-900/10 dark:ring-white/15 ${badgeSize}`}
    >
      <img
        src="/brand/pixsendra-mark-dark.png"
        alt={label}
        className="h-full w-full object-contain select-none"
      />
    </span>
  );

  if (variant === "mark") {
    return <span className={`inline-flex items-center ${className}`}>{markBadge}</span>;
  }

  return (
    <div className={`inline-flex items-center gap-2.5 ${className}`}>
      {markBadge}
      <div className="leading-tight">
        <div
          className={`font-extrabold tracking-[0.14em] ${
            size === "sm" ? "text-sm" : size === "lg" ? "text-lg" : "text-base"
          }`}
        >
          {label}
        </div>
        {subtitle && (
          <div className="text-[11px] font-medium tracking-normal text-slate-500 dark:text-zinc-400">
            {subtitle}
          </div>
        )}
      </div>
    </div>
  );
}
