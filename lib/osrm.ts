import type { Stop, RouteGeometry } from "./types";

const OSRM_BASE_URL = process.env.OSRM_BASE_URL ?? "https://router.project-osrm.org";
const REQUEST_TIMEOUT_MS = 8000;

export class OsrmTimeoutError extends Error {}
export class OsrmServiceError extends Error {}
export class UnreachableStopError extends Error {
  constructor(public readonly stopIndex: number) {
    super(`No road route could be found for stop index ${stopIndex}.`);
  }
}

function coordsParam(stops: Stop[]): string {
  return stops.map((stop) => `${stop.lng},${stop.lat}`).join(";");
}

async function fetchJson(url: string): Promise<unknown> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url, { signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new OsrmTimeoutError("Routing service timed out.");
    }
    throw new OsrmServiceError("Could not reach the routing service.");
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new OsrmServiceError(`Routing service returned an error (${response.status}).`);
  }

  return response.json();
}

interface OsrmTableResponse {
  code: string;
  durations: (number | null)[][];
  distances: (number | null)[][];
}

function findUnreachableStopIndex(matrix: (number | null)[][]): number {
  const n = matrix.length;
  for (let i = 0; i < n; i++) {
    const rowAllNull = matrix[i].every((value, j) => j === i || value === null);
    if (rowAllNull) return i;
  }
  for (let j = 0; j < n; j++) {
    const colAllNull = matrix.every((row, i) => i === j || row[j] === null);
    if (colAllNull) return j;
  }
  return -1;
}

export async function buildDurationMatrix(
  stops: Stop[],
): Promise<{ durations: number[][]; distances: number[][] }> {
  const url = `${OSRM_BASE_URL}/table/v1/driving/${coordsParam(stops)}?annotations=duration,distance`;
  const data = (await fetchJson(url)) as OsrmTableResponse;

  if (data.code !== "Ok") {
    throw new OsrmServiceError(`Routing service could not build a travel-time matrix (${data.code}).`);
  }

  const hasUnreachablePair = data.durations.some((row, i) =>
    row.some((value, j) => i !== j && value === null),
  );
  if (hasUnreachablePair) {
    throw new UnreachableStopError(findUnreachableStopIndex(data.durations));
  }

  return {
    durations: data.durations as number[][],
    distances: data.distances as number[][],
  };
}

interface OsrmRouteResponse {
  code: string;
  routes: { geometry: RouteGeometry }[];
}

export async function getRouteGeometry(orderedStops: Stop[]): Promise<RouteGeometry> {
  const url = `${OSRM_BASE_URL}/route/v1/driving/${coordsParam(orderedStops)}?overview=full&geometries=geojson`;
  const data = (await fetchJson(url)) as OsrmRouteResponse;

  if (data.code !== "Ok" || data.routes.length === 0) {
    throw new OsrmServiceError(`Routing service could not build a route (${data.code}).`);
  }

  return data.routes[0].geometry;
}
