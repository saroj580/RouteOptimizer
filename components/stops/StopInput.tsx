"use client";

import { useState, type FormEvent } from "react";
import { manualStopInputSchema } from "@/lib/validation";
import type { ApiError, GeocodeResult, Stop } from "@/lib/types";
import Spinner from "@/components/ui/Spinner";

interface StopInputProps {
  isFull: boolean;
  onAddStop: (stop: Omit<Stop, "id">) => boolean;
}

export default function StopInput({ isFull, onAddStop }: StopInputProps) {
  const [mode, setMode] = useState<"search" | "coordinates">("search");

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [label, setLabel] = useState("");
  const [lat, setLat] = useState("");
  const [lng, setLng] = useState("");
  const [coordError, setCoordError] = useState<string | null>(null);

  async function handleSearch(event: FormEvent) {
    event.preventDefault();
    setSearchError(null);
    setResults([]);

    if (query.trim().length < 3) {
      setSearchError("Enter at least 3 characters to search for an address.");
      return;
    }

    setSearching(true);
    try {
      const response = await fetch("/api/geocode", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: query.trim() }),
      });
      const body = (await response.json()) as
        | { results: GeocodeResult[] }
        | ApiError;

      if ("error" in body) {
        setSearchError(body.error.message);
        return;
      }
      setResults(body.results);
    } catch {
      setSearchError("We couldn't reach the address search. Check your connection and try again.");
    } finally {
      setSearching(false);
    }
  }

  function handlePickResult(result: GeocodeResult) {
    const added = onAddStop(result);
    if (added) {
      setQuery("");
      setResults([]);
      setSearchError(null);
    }
  }

  function handleAddManual(event: FormEvent) {
    event.preventDefault();
    setCoordError(null);

    const parsed = manualStopInputSchema.safeParse({ label, lat, lng });
    if (!parsed.success) {
      setCoordError(parsed.error.issues[0]?.message ?? "Check the values you entered.");
      return;
    }

    const added = onAddStop(parsed.data);
    if (added) {
      setLabel("");
      setLat("");
      setLng("");
    }
  }

  if (isFull) {
    return (
      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold">Add a stop</h2>
        <p className="mt-1 text-sm text-warning">
          You&apos;ve reached the 10-stop limit for a single route. Remove a
          stop to add another.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold">Add a stop</h2>
        <button
          type="button"
          onClick={() => setMode(mode === "search" ? "coordinates" : "search")}
          className="cursor-pointer text-xs font-medium text-primary hover:underline"
        >
          {mode === "search" ? "Enter coordinates instead" : "Search by address instead"}
        </button>
      </div>

      {mode === "search" ? (
        <div className="mt-3">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search for an address"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={searching}
              className="flex w-24 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
            >
              {searching ? <Spinner /> : "Search"}
            </button>
          </form>

          {searchError && (
            <p className="mt-2 text-sm text-error">{searchError}</p>
          )}

          {results.length > 0 && (
            <ul className="mt-2 flex flex-col gap-1">
              {results.map((result, index) => (
                <li key={`${result.lat}-${result.lng}-${index}`}>
                  <button
                    type="button"
                    onClick={() => handlePickResult(result)}
                    className="w-full cursor-pointer rounded-lg border border-border bg-background px-3 py-2 text-left text-sm hover:border-primary"
                  >
                    {result.label}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <form onSubmit={handleAddManual} className="mt-3 flex flex-col gap-2">
          <input
            type="text"
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Stop name (e.g. Warehouse, 123 Main St)"
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
          />
          <div className="flex gap-2">
            <input
              type="text"
              inputMode="decimal"
              value={lat}
              onChange={(event) => setLat(event.target.value)}
              placeholder="Latitude"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
            <input
              type="text"
              inputMode="decimal"
              value={lng}
              onChange={(event) => setLng(event.target.value)}
              placeholder="Longitude"
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
            />
          </div>
          {coordError && <p className="text-sm text-error">{coordError}</p>}
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-primary px-3 py-2 text-sm font-medium text-white"
          >
            Add stop
          </button>
        </form>
      )}
    </div>
  );
}
