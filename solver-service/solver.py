from ortools.constraint_solver import pywrapcp, routing_enums_pb2

# GUIDED_LOCAL_SEARCH runs for the full time budget regardless of instance
# size (it doesn't stop early on proving optimality). This app is hard-capped
# at <=10 stops (see prd.md), a size OR-Tools solves in well under 100ms, so
# a short budget here is a search-quality/latency tradeoff, not a shortcut:
# there's no meaningful improvement left to find in the remaining time.
SOLVE_TIME_LIMIT_MS = 300


def _search_parameters():
    params = pywrapcp.DefaultRoutingSearchParameters()
    params.first_solution_strategy = (
        routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC
    )
    params.local_search_metaheuristic = (
        routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH
    )
    params.time_limit.FromMilliseconds(SOLVE_TIME_LIMIT_MS)
    return params


def solve(matrix: list[list[int]], start: int, round_trip: bool) -> list[int]:
    """Return the optimal visiting order (list of original node indices).

    round_trip=True solves a closed-tour TSP starting and ending at `start`.
    round_trip=False solves an open path starting at `start` and ending at
    whichever node is cheapest to finish on, using a zero-cost virtual end
    depot (the standard OR-Tools trick for open-path routing).
    """
    if round_trip:
        return _solve_closed(matrix, start)
    return _solve_open(matrix, start)


def _solve_closed(matrix: list[list[int]], start: int) -> list[int]:
    n = len(matrix)
    manager = pywrapcp.RoutingIndexManager(n, 1, start)
    routing = pywrapcp.RoutingModel(manager)

    def distance_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return matrix[from_node][to_node]

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    solution = routing.SolveWithParameters(_search_parameters())
    if solution is None:
        raise RuntimeError("no solution found")

    order = []
    index = routing.Start(0)
    while not routing.IsEnd(index):
        order.append(manager.IndexToNode(index))
        index = solution.Value(routing.NextVar(index))
    return order


def _solve_open(matrix: list[list[int]], start: int) -> list[int]:
    n = len(matrix)
    virtual_end = n

    def ext_distance(i: int, j: int) -> int:
        if i == virtual_end or j == virtual_end:
            return 0
        return matrix[i][j]

    manager = pywrapcp.RoutingIndexManager(n + 1, 1, [start], [virtual_end])
    routing = pywrapcp.RoutingModel(manager)

    def distance_callback(from_index, to_index):
        from_node = manager.IndexToNode(from_index)
        to_node = manager.IndexToNode(to_index)
        return ext_distance(from_node, to_node)

    transit_callback_index = routing.RegisterTransitCallback(distance_callback)
    routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

    solution = routing.SolveWithParameters(_search_parameters())
    if solution is None:
        raise RuntimeError("no solution found")

    order = []
    index = routing.Start(0)
    while not routing.IsEnd(index):
        node = manager.IndexToNode(index)
        if node != virtual_end:
            order.append(node)
        index = solution.Value(routing.NextVar(index))
    return order
