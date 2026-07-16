export interface Stop {
  id: string;
  label: string;
  lat: number;
  lng: number;
}

export interface GeocodeResult {
  label: string;
  lat: number;
  lng: number;
}

export interface RouteLeg {
  fromId: string;
  toId: string;
  durationSec: number;
  distanceMeters: number;
}

export interface RouteGeometry {
  type: "LineString";
  coordinates: [number, number][];
}

export interface OptimizeResult {
  order: string[];
  totalDurationSec: number;
  totalDistanceMeters: number;
  legs: RouteLeg[];
  geometry: RouteGeometry;
}

export type ApiErrorCode =
  | "INVALID_STOPS"
  | "INVALID_QUERY"
  | "GEOCODE_FAILED"
  | "NO_RESULTS"
  | "OSRM_UNAVAILABLE"
  | "UNREACHABLE_STOP"
  | "SOLVER_FAILED"
  | "TIMEOUT";

export interface ApiError {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: unknown;
  };
}
