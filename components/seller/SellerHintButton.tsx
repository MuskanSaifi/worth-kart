"use client";

import { useId, type ButtonHTMLAttributes } from "react";
import { notify } from "@/lib/notify";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  hint: string;
  toastOnHover?: boolean;
  tooltipAlign?: "center" | "left" | "right";
};

const toastedHints = new Set<string>();

/** Hover / focus pe tooltip + pehli baar notify (same hint session me ek baar). */
export function SellerHintButton({
  hint,
  toastOnHover = true,
  tooltipAlign = "center",
  className = "",
  children,
  onMouseEnter,
  onFocus,
  ...props
}: Props) {
  const tipId = useId();

  const showHint = () => {
    if (!toastOnHover || toastedHints.has(hint)) return;
    toastedHints.add(hint);
    notify.info(hint);
  };

  const pos =
    tooltipAlign === "right"
      ? "right-0 left-auto translate-x-0"
      : tooltipAlign === "left"
        ? "left-0 translate-x-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <span className="relative inline-flex group/hint" onMouseEnter={showHint}>
      <button
        type="button"
        {...props}
        className={className}
        aria-describedby={tipId}
        onMouseEnter={(e) => {
          showHint();
          onMouseEnter?.(e);
        }}
        onFocus={(e) => {
          showHint();
          onFocus?.(e);
        }}
      >
        {children}
      </button>
      <span
        id={tipId}
        role="tooltip"
        className={`pointer-events-none absolute z-30 bottom-full mb-2 hidden w-56 max-w-[min(14rem,calc(100vw-24px))] rounded-lg bg-[#1a1a2e] px-3 py-2 text-[11px] font-medium leading-snug text-white shadow-lg group-hover/hint:block group-focus-within/hint:block ${pos}`}
      >
        {hint}
        <span
          className={`absolute top-full border-4 border-transparent border-t-[#1a1a2e] ${
            tooltipAlign === "right"
              ? "right-4"
              : tooltipAlign === "left"
                ? "left-4"
                : "left-1/2 -translate-x-1/2"
          }`}
        />
      </span>
    </span>
  );
}
