"use client";

import type { Stop } from "@/lib/types";

interface StopListProps {
  stops: Stop[];
  startId: string | null;
  onRemoveStop: (id: string) => void;
  onSetStart: (id: string) => void;
}

export default function StopList({
  stops,
  startId,
  onRemoveStop,
  onSetStart,
}: StopListProps) {
  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Your stops</h2>
        <span className="text-xs text-muted">{stops.length} / 10</span>
      </div>

      {stops.length === 0 ? (
        <p className="mt-1 text-sm text-muted">
          Stops you add will show up here.
        </p>
      ) : (
        <ul className="mt-3 flex flex-col gap-2">
          {stops.map((stop, index) => {
            const isStart = stop.id === startId;
            return (
              <li
                key={stop.id}
                className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-2"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-white">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm">
                  {stop.label}
                </span>
                {isStart ? (
                  <span className="shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                    Start
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onSetStart(stop.id)}
                    className="shrink-0 cursor-pointer text-xs font-medium text-muted hover:text-primary"
                  >
                    Set as start
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemoveStop(stop.id)}
                  aria-label={`Remove ${stop.label}`}
                  className="shrink-0 cursor-pointer text-xs font-medium text-muted hover:text-error"
                >
                  Remove
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
