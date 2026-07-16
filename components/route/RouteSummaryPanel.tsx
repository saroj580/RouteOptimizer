"use client";

import type { OptimizeResult, Stop } from "@/lib/types";

interface RouteSummaryPanelProps {
  result: OptimizeResult;
  stops: Stop[];
  stale: boolean;
}

function formatDuration(totalSeconds: number): string {
  const minutes = Math.round(totalSeconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainingMinutes = minutes % 60;
  return remainingMinutes === 0 ? `${hours}h` : `${hours}h ${remainingMinutes}m`;
}

function formatDistance(meters: number): string {
  return `${(meters / 1000).toFixed(1)} km`;
}

export default function RouteSummaryPanel({
  result,
  stops,
  stale,
}: RouteSummaryPanelProps) {
  const stopById = new Map(stops.map((stop) => [stop.id, stop]));

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Route summary</h2>
        {stale && (
          <span className="text-xs font-medium text-warning">Out of date</span>
        )}
      </div>

      <div className="mt-2 flex items-baseline gap-6">
        <div>
          <p className="text-2xl font-bold text-foreground">
            {formatDuration(result.totalDurationSec)}
          </p>
          <p className="text-xs text-muted">total drive time</p>
        </div>
        <div>
          <p className="text-lg font-semibold text-foreground">
            {formatDistance(result.totalDistanceMeters)}
          </p>
          <p className="text-xs text-muted">total distance</p>
        </div>
      </div>

      <ul className="mt-3 flex flex-col gap-1.5">
        {result.legs.map((leg, index) => {
          const from = stopById.get(leg.fromId);
          const to = stopById.get(leg.toId);
          return (
            <li
              key={`${leg.fromId}-${leg.toId}-${index}`}
              className="flex items-center justify-between gap-2 text-sm"
            >
              <span className="min-w-0 flex-1 truncate text-muted">
                {from?.label ?? "Stop"} → {to?.label ?? "Stop"}
              </span>
              <span className="shrink-0 font-medium">
                {formatDuration(leg.durationSec)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
