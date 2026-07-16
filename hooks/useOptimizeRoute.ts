"use client";

import { useCallback, useState } from "react";
import type { ApiError, OptimizeResult, Stop } from "@/lib/types";

type Status = "idle" | "loading" | "success" | "error";

function stopsSignature(stops: Stop[], startId: string, roundTrip: boolean): string {
  return JSON.stringify({
    startId,
    roundTrip,
    stops: stops.map((stop) => ({ id: stop.id, lat: stop.lat, lng: stop.lng })),
  });
}

export function useOptimizeRoute() {
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<OptimizeResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signature, setSignature] = useState<string | null>(null);

  const optimize = useCallback(
    async (stops: Stop[], startId: string, roundTrip: boolean) => {
      setStatus("loading");
      setError(null);
      try {
        const response = await fetch("/api/optimize", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stops, startId, roundTrip }),
        });
        const body = (await response.json()) as OptimizeResult | ApiError;

        if ("error" in body) {
          setStatus("error");
          setError(body.error.message);
          return;
        }

        setResult(body);
        setSignature(stopsSignature(stops, startId, roundTrip));
        setStatus("success");
      } catch {
        setStatus("error");
        setError("We couldn't reach the server. Check your connection and try again.");
      }
    },
    [],
  );

  const isStale = useCallback(
    (stops: Stop[], startId: string, roundTrip: boolean) =>
      result !== null && signature !== stopsSignature(stops, startId, roundTrip),
    [result, signature],
  );

  return { status, result, error, optimize, isStale };
}
