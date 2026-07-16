from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from solver import solve

# OR-Tools' native engine JITs on its first few invocations in a process,
# adding multi-second latency to whichever request happens to be first.
# Absorb that cost at startup instead of on a real user's request.
_WARMUP_MATRIX = [[0, 1, 1], [1, 0, 1], [1, 1, 0]]


@asynccontextmanager
async def lifespan(app: FastAPI):
    solve(_WARMUP_MATRIX, 0, True)
    solve(_WARMUP_MATRIX, 0, False)
    yield


app = FastAPI(title="route-optimizer-solver", lifespan=lifespan)


class SolveRequest(BaseModel):
    model_config = ConfigDict(populate_by_name=True)

    matrix: list[list[float]]
    start: int
    round_trip: bool = Field(alias="roundTrip")


class SolveResponse(BaseModel):
    order: list[int]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/solve", response_model=SolveResponse)
def solve_route(request: SolveRequest):
    n = len(request.matrix)

    if n < 2:
        raise HTTPException(status_code=400, detail="At least 2 stops are required.")
    if any(len(row) != n for row in request.matrix):
        raise HTTPException(status_code=400, detail="Matrix must be square.")
    if not (0 <= request.start < n):
        raise HTTPException(status_code=400, detail="start index out of range.")

    int_matrix = [[round(value) for value in row] for row in request.matrix]

    try:
        order = solve(int_matrix, request.start, request.round_trip)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Solver failed: {exc}") from exc

    if len(order) != n or len(set(order)) != n:
        raise HTTPException(status_code=500, detail="Solver returned an invalid order.")

    return SolveResponse(order=order)
