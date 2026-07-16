"use client";

import { useCallback, useState } from "react";
import { MAX_STOPS } from "@/lib/validation";
import type { Stop } from "@/lib/types";

function createId() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : `stop-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function useRouteStops() {
  const [stops, setStops] = useState<Stop[]>([]);

  const isFull = stops.length >= MAX_STOPS;

  const addStop = useCallback(
    (stop: Omit<Stop, "id">): boolean => {
      let added = false;
      setStops((current) => {
        if (current.length >= MAX_STOPS) return current;
        added = true;
        return [...current, { ...stop, id: createId() }];
      });
      return added;
    },
    [],
  );

  const removeStop = useCallback((id: string) => {
    setStops((current) => current.filter((stop) => stop.id !== id));
  }, []);

  const moveStop = useCallback((id: string, lat: number, lng: number) => {
    setStops((current) =>
      current.map((stop) => (stop.id === id ? { ...stop, lat, lng } : stop)),
    );
  }, []);

  return { stops, isFull, addStop, removeStop, moveStop };
}
