"use client";

import { GraduationCap } from "lucide-react";
import { startSellerLearningTour } from "@/components/seller/SellerLearningTour";
import type { SellerTourId } from "@/lib/seller-learning";

export function SellerLearnButton({
  compact = false,
  onDark = false,
  tour = "hub",
  label = "Learn dashboard",
}: {
  compact?: boolean;
  onDark?: boolean;
  tour?: SellerTourId;
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => startSellerLearningTour(tour)}
      className={
        compact
          ? onDark
            ? "inline-flex items-center gap-1.5 text-xs font-semibold text-violet-200 hover:text-white"
            : "inline-flex items-center gap-1.5 text-xs font-semibold text-[#5c59e8] hover:underline"
          : "inline-flex items-center gap-2 rounded-lg border border-[#5c59e8] bg-white px-3 py-2 text-sm font-semibold text-[#5c59e8] hover:bg-[#5c59e8]/5"
      }
    >
      <GraduationCap size={compact ? 14 : 16} />
      {label}
    </button>
  );
}
