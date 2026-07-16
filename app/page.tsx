"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useRouteStops } from "@/hooks/useRouteStops";
import { useOptimizeRoute } from "@/hooks/useOptimizeRoute";
import { MIN_STOPS_TO_OPTIMIZE } from "@/lib/validation";
import StopInput from "@/components/stops/StopInput";
import StopList from "@/components/stops/StopList";
import OptimizeButton from "@/components/route/OptimizeButton";
import RouteSummaryPanel from "@/components/route/RouteSummaryPanel";

const MapView = dynamic(() => import("@/components/map/MapView"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <p className="text-sm text-muted">Loading map…</p>
    </div>
  ),
});

export default function Home() {
  const { stops, isFull, addStop, removeStop, moveStop } = useRouteStops();
  const { status, result, error, optimize, isStale } = useOptimizeRoute();

  const [startId, setStartId] = useState<string | null>(null);
  const [roundTrip, setRoundTrip] = useState(true);

  const effectiveStartId = stops.some((stop) => stop.id === startId)
    ? startId
    : (stops[0]?.id ?? null);

  const canOptimize = stops.length >= MIN_STOPS_TO_OPTIMIZE && effectiveStartId !== null;
  const stale = effectiveStartId
    ? isStale(stops, effectiveStartId, roundTrip)
    : false;

  function handleOptimize() {
    if (!effectiveStartId) return;
    optimize(stops, effectiveStartId, roundTrip);
  }

  function handleRemoveStop(id: string) {
    removeStop(id);
    if (id === startId) setStartId(null);
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="flex items-center justify-between border-b border-border px-6 py-4">
        <div>
          <h1 className="text-lg font-semibold tracking-tight">
            Route Optimizer
          </h1>
          <p className="text-sm text-muted">
            Plan the fastest route for today&apos;s deliveries
          </p>
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-4 p-4 lg:flex-row">
        <section className="min-h-80 flex-1 overflow-hidden rounded-xl border border-border bg-surface lg:min-h-0">
          <MapView
            stops={stops}
            route={result}
            routeStale={stale}
            onMoveStop={moveStop}
            onRemoveStop={handleRemoveStop}
          />
        </section>

        <aside className="flex w-full flex-col gap-4 lg:w-96">
          <StopInput isFull={isFull} onAddStop={addStop} />
          <StopList
            stops={stops}
            startId={effectiveStartId}
            onRemoveStop={handleRemoveStop}
            onSetStart={setStartId}
          />

          <div className="rounded-xl border border-border bg-surface p-4">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={roundTrip}
                onChange={(event) => setRoundTrip(event.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Return to the starting stop
            </label>

            {stale && (
              <p className="mt-2 text-sm text-warning">
                Your stops changed. Recalculate for an up-to-date route.
              </p>
            )}
            {status === "error" && error && (
              <p className="mt-2 text-sm text-error">{error}</p>
            )}

            <div className="mt-3">
              <OptimizeButton
                disabled={!canOptimize}
                loading={status === "loading"}
                isStale={stale}
                onClick={handleOptimize}
              />
            </div>
          </div>

          {result && status === "success" && (
            <RouteSummaryPanel result={result} stops={stops} stale={stale} />
          )}
        </aside>
      </main>
    </div>
  );
}
