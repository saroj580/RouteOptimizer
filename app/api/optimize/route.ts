import { NextResponse } from "next/server";
import { optimizeRequestSchema } from "@/lib/validation";
import {
  buildDurationMatrix,
  getRouteGeometry,
  OsrmServiceError,
  OsrmTimeoutError,
  UnreachableStopError,
} from "@/lib/osrm";
import {
  solveRouteOrder,
  SolverServiceError,
  SolverTimeoutError,
} from "@/lib/solverClient";
import type { ApiError, OptimizeResult, RouteLeg, Stop } from "@/lib/types";
import { getCachedOptimizeResult, setCachedOptimizeResult } from "@/lib/optimizeCache";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("INVALID_STOPS", "Request body must be JSON.", 400);
  }

  const parsed = optimizeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      "INVALID_STOPS",
      "Check your stops and try again.",
      400,
      parsed.error.flatten(),
    );
  }

  const { stops, startId, roundTrip } = parsed.data;
  const startIndex = stops.findIndex((stop) => stop.id === startId);

  const cached = getCachedOptimizeResult(stops, startId, roundTrip);
  if (cached) {
    return NextResponse.json(cached);
  }

  try {
    const { durations, distances } = await buildDurationMatrix(stops);
    const order = await solveRouteOrder(durations, startIndex, roundTrip);

    const orderedStops = order.map((index) => stops[index]);
    const legs = buildLegs(order, orderedStops, durations, distances, roundTrip);
    const totalDurationSec = legs.reduce((sum, leg) => sum + leg.durationSec, 0);
    const totalDistanceMeters = legs.reduce((sum, leg) => sum + leg.distanceMeters, 0);

    const geometryStops = roundTrip ? [...orderedStops, orderedStops[0]] : orderedStops;
    const geometry = await getRouteGeometry(geometryStops);

    const result: OptimizeResult = {
      order: orderedStops.map((stop) => stop.id),
      totalDurationSec,
      totalDistanceMeters,
      legs,
      geometry,
    };

    setCachedOptimizeResult(stops, startId, roundTrip, result);
    return NextResponse.json(result);
  } catch (err) {
    return handleError(err, stops);
  }
}

function buildLegs(
  order: number[],
  orderedStops: Stop[],
  durations: number[][],
  distances: number[][],
  roundTrip: boolean,
): RouteLeg[] {
  const legs: RouteLeg[] = [];
  const legCount = roundTrip ? order.length : order.length - 1;

  for (let i = 0; i < legCount; i++) {
    const fromIndex = order[i];
    const toIndex = order[(i + 1) % order.length];
    legs.push({
      fromId: orderedStops[i].id,
      toId: orderedStops[(i + 1) % orderedStops.length].id,
      durationSec: durations[fromIndex][toIndex],
      distanceMeters: distances[fromIndex][toIndex],
    });
  }

  return legs;
}

function handleError(err: unknown, stops: { id: string; label: string }[]) {
  if (err instanceof UnreachableStopError) {
    const stop = stops[err.stopIndex];
    const label = stop ? stop.label : "one of your stops";
    return errorResponse(
      "UNREACHABLE_STOP",
      `We couldn't find a road route to "${label}". Try adjusting the pin.`,
      422,
    );
  }
  if (err instanceof OsrmTimeoutError || err instanceof SolverTimeoutError) {
    return errorResponse(
      "TIMEOUT",
      "That's taking longer than expected. Try again.",
      504,
    );
  }
  if (err instanceof OsrmServiceError) {
    return errorResponse(
      "OSRM_UNAVAILABLE",
      "We couldn't calculate travel times right now. Try again.",
      502,
    );
  }
  if (err instanceof SolverServiceError) {
    return errorResponse(
      "SOLVER_FAILED",
      "We couldn't work out the best order for your stops. Try again.",
      502,
    );
  }
  return errorResponse(
    "SOLVER_FAILED",
    "Something went wrong optimizing your route.",
    500,
  );
}

function errorResponse(
  code: ApiError["error"]["code"],
  message: string,
  status: number,
  details?: unknown,
) {
  const body: ApiError = { error: { code, message, details } };
  return NextResponse.json(body, { status });
}
