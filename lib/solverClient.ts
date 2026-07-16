const SOLVER_SERVICE_URL = process.env.SOLVER_SERVICE_URL ?? "http://127.0.0.1:8000";
const REQUEST_TIMEOUT_MS = 5000;

export class SolverTimeoutError extends Error {}
export class SolverServiceError extends Error {}

interface SolveResponse {
  order: number[];
}

export async function solveRouteOrder(
  matrix: number[][],
  start: number,
  roundTrip: boolean,
): Promise<number[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(`${SOLVER_SERVICE_URL}/solve`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ matrix, start, roundTrip }),
      signal: controller.signal,
    });
  } catch (err) {
    if (err instanceof Error && err.name === "AbortError") {
      throw new SolverTimeoutError("Route solver timed out.");
    }
    throw new SolverServiceError("Could not reach the route solver.");
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    throw new SolverServiceError(`Route solver returned an error (${response.status}).`);
  }

  const data = (await response.json()) as SolveResponse;
  return data.order;
}
