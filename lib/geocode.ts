import type { GeocodeResult } from "./types";

const NOMINATIM_SEARCH_URL = "https://nominatim.openstreetmap.org/search";
const REQUEST_TIMEOUT_MS = 5000;
const MAX_RESULTS = 5;

interface NominatimResult {
  display_name: string;
  lat: string;
  lon: string;
}

export class GeocodeTimeoutError extends Error {}
export class GeocodeServiceError extends Error {}

export async function searchAddress(query: string): Promise<GeocodeResult[]> {
  const url = new URL(NOMINATIM_SEARCH_URL);
  url.searchParams.set("q", query);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", String(MAX_RESULTS));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, {
      signal: controller.signal,
      headers: {
        "User-Agent": "route-optimizer/1.0 (delivery route planning app)",
        Accept: "application/json",
      },
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new GeocodeTimeoutError("Address search timed out.");
    }
    throw new GeocodeServiceError("Could not reach the address search service.");
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new GeocodeServiceError(
      `Address search service returned an error (${response.status}).`,
    );
  }

  const data: unknown = await response.json();
  if (!Array.isArray(data)) {
    throw new GeocodeServiceError("Address search returned an unexpected response.");
  }

  return (data as NominatimResult[])
    .map((result) => {
      const lat = Number(result.lat);
      const lng = Number(result.lon);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
      return { label: result.display_name, lat, lng };
    })
    .filter((result): result is GeocodeResult => result !== null);
}
