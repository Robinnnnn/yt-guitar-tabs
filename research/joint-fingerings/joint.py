"""Offline replay: select consistent Gemini fingering changes across overlapping notes."""
from collections import defaultdict
from itertools import combinations

def overlap(left, right):
    return left["start"] < right["end"] and right["start"] < left["end"]

def solve(notes, votes, mode):
    if mode not in {"greedy", "strict", "linked"}:
        raise ValueError(mode)
    candidates = {i: v for i, v in votes.items() if mode == "linked" or v["strength"] == "strong"}
    # Each graph edge records whether a change requires or excludes another change.
    required = defaultdict(set)
    excluded = defaultdict(set)
    supporters = defaultdict(set)
    blocked = set()
    graph = {i: set() for i in candidates}
    active = []
    for i in sorted(range(len(notes)), key=lambda j: (notes[j]["start"], j)):
        n = notes[i]
        active = [j for j in active if notes[j]["end"] > n["start"]]
        for j in active:
            m = notes[j]
            if not overlap(n, m):
                continue
            if n["string"] == m["string"]:
                raise ValueError(f"Baseline already overlaps on string {n['string']} at notes {j}, {i}")
            for mover, occupant in ((i, j), (j, i)):
                if mover in candidates and candidates[mover]["string"] == notes[occupant]["string"]:
                    if occupant not in candidates:
                        blocked.add(mover)
                    else:
                        required[mover].add(occupant)
                        if candidates[mover]["strength"] == "strong":
                            supporters[occupant].add(mover)
                        graph[mover].add(occupant)
                        graph[occupant].add(mover)
            if i in candidates and j in candidates and candidates[i]["string"] == candidates[j]["string"]:
                excluded[i].add(j)
                excluded[j].add(i)
                graph[i].add(j)
                graph[j].add(i)
        active.append(i)
    if mode == "greedy":
        accepted = set()
        for i in sorted(candidates, key=lambda j: (notes[j]["start"], j)):
            if i not in blocked and required[i] <= accepted and not excluded[i] & accepted:
                accepted.add(i)
        return accepted

    # A move into a fixed or unreachable note cannot become feasible through grouping.
    while True:
        more = {i for i in candidates if required[i] & blocked or
                (candidates[i]["strength"] == "weak" and not supporters[i] - blocked)}
        if more <= blocked:
            break
        blocked.update(more)
    pending = set(candidates) - blocked
    accepted = set()
    while pending:
        stack = [min(pending)]
        component = set()
        while stack:
            i = stack.pop()
            if i not in pending:
                continue
            pending.remove(i)
            component.add(i)
            stack.extend(graph[i] & pending)
        best_set = ()
        best_weight = 0
        for length in range(1, len(component) + 1):
            for subset in combinations(sorted(component), length):
                chosen = set(subset)
                if any(not required[i] <= chosen or excluded[i] & chosen or
                       (candidates[i]["strength"] == "weak" and not supporters[i] & chosen)
                       for i in subset):
                    continue
                weight = sum(round(candidates[i]["margin"] * 10**12) for i in subset
                             if candidates[i]["strength"] == "strong")
                if weight > best_weight:
                    best_set, best_weight = subset, weight
        accepted.update(best_set)
    return accepted
