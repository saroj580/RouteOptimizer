import { NextResponse } from "next/server";
import { geocodeQuerySchema } from "@/lib/validation";
import {
  searchAddress,
  GeocodeServiceError,
  GeocodeTimeoutError,
} from "@/lib/geocode";
import type { ApiError } from "@/lib/types";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("INVALID_QUERY", "Request body must be JSON.", 400);
  }

  const parsed = geocodeQuerySchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      "INVALID_QUERY",
      "Enter at least 3 characters to search for an address.",
      400,
      parsed.error.flatten(),
    );
  }

  try {
    const results = await searchAddress(parsed.data.query);
    if (results.length === 0) {
      return errorResponse(
        "NO_RESULTS",
        "We couldn't find that address. Try being more specific.",
        200,
      );
    }
    return NextResponse.json({ results });
  } catch (err) {
    if (err instanceof GeocodeTimeoutError) {
      return errorResponse(
        "TIMEOUT",
        "That's taking longer than expected. Try again.",
        504,
      );
    }
    if (err instanceof GeocodeServiceError) {
      return errorResponse(
        "GEOCODE_FAILED",
        "We couldn't search for that address right now. Try again.",
        502,
      );
    }
    return errorResponse(
      "GEOCODE_FAILED",
      "Something went wrong searching for that address.",
      500,
    );
  }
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
