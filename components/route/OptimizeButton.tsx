"use client";

import Spinner from "@/components/ui/Spinner";

interface OptimizeButtonProps {
  disabled: boolean;
  loading: boolean;
  isStale: boolean;
  onClick: () => void;
}

export default function OptimizeButton({
  disabled,
  loading,
  isStale,
  onClick,
}: OptimizeButtonProps) {
  const label = loading
    ? "Optimizing…"
    : isStale
      ? "Recalculate route"
      : "Optimize Route";

  const colorClasses = disabled
    ? "bg-primary opacity-50"
    : isStale
      ? "bg-warning hover:bg-warning/90"
      : "bg-primary hover:bg-primary-hover";

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || loading}
      className={`flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-3 text-sm font-semibold text-white transition-colors disabled:cursor-not-allowed ${colorClasses}`}
    >
      {loading && <Spinner />}
      {label}
    </button>
  );
}
