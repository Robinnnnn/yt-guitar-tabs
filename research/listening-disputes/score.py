"""Score normalized evidence offline, or build evidence from the frozen listening experiment."""

import argparse
import json
from collections import Counter, defaultdict
from decimal import Decimal
from pathlib import Path

ARMS = ("direct", "comparison", "swapped")
POLICIES = ("direct", "comparison", "swapped", "agreement", "probability")
DESCRIPTIONS = {
    "direct": "Original only",
    "comparison": "First preview order",
    "swapped": "Reversed preview order",
    "agreement": "Both orders agree",
    "probability": "Both orders agree with probability rule",
}
GEMINI = "google/gemini-decision-1"


def read(path):
    return json.loads(path.read_text())


def write(path, data):
    path.write_text(json.dumps(data, indent=2, allow_nan=False) + "\n")


def normalized(row, arm, first_includes):
    choice = row.get("choice")
    if row.get("status", 200) != 200 or row.get("api_error"):
        return {"answer": "error"}
    if not choice:
        return {"answer": "invalid"}
    choice = choice.lower()
    includes = first_includes.lower()
    if arm == "swapped":
        includes = {"a": "b", "b": "a"}[includes]
    if row.get("included"):
        assert row["included"].lower() == includes
    if choice == "unclear":
        value = None
    elif arm == "direct" and choice in ("present", "absent"):
        value = choice == "present"
    elif arm != "direct" and choice in ("a", "b"):
        value = choice == includes
    else:
        return {"answer": "invalid"}
    assert row["present"] is value
    answer = {
        "answer": "unclear" if value is None else ("present" if value else "absent"),
        "choice": choice,
    }
    if row.get("probabilities"):
        answer["probabilities"] = {k.lower(): v for k, v in row["probabilities"].items()}
    return answer


def evidence(root):
    corpus = read(root / "corpus/cases.json")["cases"]
    answers = read(root / "corpus/answers.json")
    audit = read(root / "corpus/source-audit.json")
    media = {r["id"]: r for r in read(root / "media/manifest.json")["cases"]}
    media.update({r["id"]: r for r in read(root / "media/pilot.json")["cases"]})
    controls = read(root / "media/pilot-key.json")
    shared = {}
    for case in sorted(corpus, key=lambda c: (c["time"], c["id"])):
        if case["scored"]:
            shared.setdefault((case["recording"], case["gaps_present"]), case["id"])
    cases = {}
    for case in corpus:
        idx = case["id"]
        info = {
            k: case[k]
            for k in ("dataset", "recording", "player", "time", "pitch", "gaps_present", "scored")
        }
        info.update(
            shared=idx in shared.values(),
            first_includes=media[idx]["first_includes"],
            recorded_video=bool(case["video"]),
            target_duration_s=case["target"]["end"] - case["time"],
        )
        if case["scored"]:
            info.update(reference=answers[idx])
            info["backing_already_rings"] = any(
                n["pitch"] == case["pitch"] and n["start"] < case["time"] < n["end"]
                for n in case["notes"]
            )
        cases[idx] = info
    for idx, label in controls.items():
        cases[idx] = {
            "dataset": "Synthetic control",
            "scored": False,
            "target_present": label,
            "first_includes": media[idx]["first_includes"],
        }
    results = defaultdict(lambda: defaultdict(dict))
    families = {}
    decisions_outputs = [
        p
        for p in (root / "queries").glob("*.json")
        if p.stem == "pilot" or p.stem == "results" or p.stem.startswith(("pilot-", "results-"))
    ]

    def store(model, idx, arm, reply):
        if idx not in cases or arm not in ARMS:
            raise ValueError(f"Unexpected case or arm {idx} {arm}")
        value = normalized(reply, arm, cases[idx]["first_includes"])
        amount = reply.get("response_cost", reply.get("cost"))
        elapsed = reply.get("elapsed", reply.get("seconds"))
        if amount is not None:
            value["charged_usd"] = str(amount)
        if elapsed is not None:
            value["request_seconds"] = round(elapsed, 4)
        old = results[model][idx].get(arm)
        if old and old != value:
            raise ValueError(f"Differing repeated outputs for {model}, {idx}, {arm}")
        results[model][idx][arm] = value

    for path in sorted(decisions_outputs):
        batch = read(path)
        if not isinstance(batch, dict) or not {"cases", "model"} <= set(batch):
            continue
        model = batch["model"]
        families[model] = "Decisions"
        for idx, arms in batch["cases"].items():
            for arm, row in arms.items():
                store(model, idx, arm, row)
        for key in batch.get("errors", {}):
            idx, arm = key.split()
            if arm not in results[model][idx]:
                store(model, idx, arm, {"api_error": True})
    for path in sorted((root / "chat/results").glob("*/*.json")):
        row = read(path)
        model = row["model"]
        families[model] = "Chat"
        if row.get("error") not in (None, "", "{}", {}):
            row["api_error"] = True
        store(model, row["case"], row["arm"], row)
    sources = {r: {k: v for k, v in a.items() if not k.endswith("_file")} for r, a in audit.items()}
    return {
        "cases": cases,
        "sources": sources,
        "models": dict(sorted(families.items())),
        "predictions": results,
    }


def strong(row):
    probs = {k: Decimal(str(p)) for k, p in row.get("probabilities", {}).items()}
    chosen = row.get("choice")
    if chosen not in probs or len(probs) < 2:
        return False
    runner_up = max(p for k, p in probs.items() if k != chosen)
    return probs[chosen] >= Decimal(".5") and probs[chosen] - runner_up >= Decimal(".1")


def verdict(arms, policy):
    def get(arm):
        return arms.get(arm, {"answer": "missing"})

    if policy in ARMS:
        return get(policy)["answer"]
    first, swapped = get("comparison"), get("swapped")
    x, y = first["answer"], swapped["answer"]
    for unavailable in ("error", "invalid", "missing", "unclear"):
        if unavailable in (x, y):
            return unavailable
    if x != y:
        return "disagree"
    if policy == "probability" and not (strong(first) and strong(swapped)):
        return "below_probability"
    return x


def aggregate(cases, predictions, ids, policy, clock):
    c = Counter()
    usd = Decimal(0)
    seconds = 0.0
    billed = 0
    needed = (policy,) if policy in ARMS else ("comparison", "swapped")
    for idx in ids:
        info = cases[idx]
        answer = info["reference"][clock]
        gt = answer["present"]
        gaps = info["gaps_present"]
        arms = predictions.get(idx, {})
        for arm in needed:
            receipt = arms.get(arm, {})
            if "charged_usd" in receipt:
                usd += Decimal(receipt["charged_usd"])
                billed += 1
            seconds += receipt.get("request_seconds", 0.0)
        first, swapped = [verdict(arms, a) for a in ("comparison", "swapped")]
        clear = ("present", "absent")
        for a in ("comparison", "swapped"):
            letter = arms.get(a, {}).get("choice")
            if letter in ("a", "b"):
                c[a + "_chose_" + letter] += 1
        if first in clear and swapped in clear:
            c["both_orders_clear"] += 1
            c["clear_order_flips"] += first != swapped
        if "unclear" in (first, swapped) and (first in clear or swapped in clear):
            c["clear_unclear_switches"] += 1
        result = verdict(arms, policy)
        usable = result in clear
        chosen = result == "present" if usable else gaps
        direct = verdict(arms, "direct")
        direct_choice = direct == "present" if direct in clear else gaps
        c["n"] += 1
        c["gaps_correct"] += gaps == gt
        c["basic_pitch_correct"] += gaps != gt
        c["reference_positive"] += gt
        c["reference_near_unmatched"] += answer["ambiguous_within_150ms"]
        c["clock_changes_presence"] += (
            gt != info["reference"]["raw" if clock == "primary" else "primary"]["present"]
        )
        c["usable"] += usable
        if not usable:
            c["fallback_" + result] += 1
        c["fallback"] += not usable
        c["fixed"] += chosen == gt and gaps != gt
        c["spoiled"] += chosen != gt and gaps == gt
        c["correct"] += chosen == gt
        c["changed_vs_gaps"] += chosen != gaps
        c["usable_correct"] += usable and chosen == gt
        c["fixed_vs_direct"] += chosen == gt and direct_choice != gt
        c["spoiled_vs_direct"] += chosen != gt and direct_choice == gt
    assert c["correct"] == c["gaps_correct"] + c["fixed"] - c["spoiled"]
    assert c["n"] == c["usable"] + c["fallback"] == c["gaps_correct"] + c["basic_pitch_correct"]
    assert c["changed_vs_gaps"] == c["fixed"] + c["spoiled"]
    return {
        **c,
        "reported_charges": billed,
        "charged_usd": str(usd),
        "request_seconds": round(seconds, 3),
    }


def strata(cases, ids):
    pools = defaultdict(list)
    for i in ids:
        c = cases[i]
        if c["dataset"] in ("GuitarTECHS", "GuitarSet"):
            pools[("group", "Pickup benchmarks")].append(i)
            pools[("direction", "GAPS only" if c["gaps_present"] else "Basic Pitch only")].append(i)
            pools[
                (
                    "sustain",
                    "Shared backing already rings"
                    if c["backing_already_rings"]
                    else "No ringing target in shared backing",
                )
            ].append(i)
        pools[("dataset", c["dataset"])].append(i)
        pools[("recording", c["recording"])].append(i)
    return pools


def scoring(data):
    cases = data["cases"]
    scores = []
    diagnostics = []
    routes = []
    for model, family in data["models"].items():
        preds = data["predictions"].get(model, {})
        scored = {i for i in cases if cases[i]["scored"]}
        selected = {i for i in scored if cases[i]["shared"]}
        scope = scored if model == GEMINI else selected
        samples = (
            [("full", scored), ("shared", selected)] if model == GEMINI else [("shared", selected)]
        )
        if model == data.get("confirmation_model"):
            holdout = {
                i for i in scored - selected if cases[i]["dataset"] in ("GuitarSet", "GuitarTECHS")
            }
            samples.append(("confirmation", holdout))
        expected_ids = scope | {i for i, c in cases.items() if not c["scored"]}
        states = Counter(verdict(preds.get(i, {}), a) for i in sorted(expected_ids) for a in ARMS)
        if model == data.get("confirmation_model"):
            states.update(verdict(preds.get(i, {}), a) for i in sorted(holdout) for a in ARMS)
        routes.append(
            {"model": model, "expected_calls": sum(states.values()), "outcomes": dict(states)}
        )
        for label, ids in samples:
            for (kind, name), group in strata(cases, sorted(ids)).items():
                for pol in POLICIES:
                    if pol == "probability" and family != "Decisions":
                        continue
                    clocks = (
                        ("primary", "raw")
                        if name in ("GuitarTECHS", "Pickup benchmarks")
                        else ("primary",)
                    )
                    for clock in clocks:
                        totals = aggregate(cases, preds, group, pol, clock)
                        scores.append(
                            dict(
                                sample=label,
                                model=model,
                                level=kind,
                                group=name,
                                policy=pol,
                                clock=clock,
                                **totals,
                            )
                        )
        for i, c in cases.items():
            if c["scored"]:
                continue
            arms = preds.get(i, {})
            row = {"model": model, "id": i, "kind": c["dataset"]}
            if c["dataset"] != "Synthetic control":
                row["recording"] = c["recording"]
                row["time"] = c["time"]
                row["pitch"] = c["pitch"]
            if "target_present" in c:
                row["expected"] = "present" if c["target_present"] else "absent"
            for arm in POLICIES:
                if arm != "probability" or family == "Decisions":
                    row[arm] = verdict(arms, arm)
            diagnostics.append(row)
    return {"scores": scores, "diagnostics": diagnostics, "route_outcomes": routes}


def md_table(head, rows):
    return ["| " + " | ".join(head) + " |", "|" + "|".join("---" for _ in head) + "|"] + [
        "| " + " | ".join(str(v) for v in row) + " |" for row in rows
    ]


def table_text(result):
    scores = result["scores"]
    docs = [
        "# Listening-test counts",
        "",
        "Each scored case asks whether a specific guitar pitch had a new attack. A fix changes a wrong GAPS decision to a correct one. A new mistake changes a correct GAPS decision to a wrong one. An unclear or unavailable answer keeps the GAPS decision. “Usable” counts cases in which the rule gives a clear answer, including cases where it agrees with GAPS. The final correct count equals the GAPS correct count plus fixes minus new mistakes.",
        "",
        "The pickup benchmarks use five acoustic GuitarSet performers and six electric Guitar-TECHS excerpts from one performer. The shared sample contains one case per available detector direction per recording. The complete Gemini Decisions sample contains up to three. Sky Guitar uses a performed instructional arrangement with timing checked against the audio. Its three sampled disputes come from a repeated E3 pattern.",
        "",
    ]

    def block(title, head, rows):
        docs.extend(["## " + title, ""] + md_table(head, rows) + [""])

    def lookup(**kw):
        return [r for r in scores if all(r[k] == v for k, v in kw.items())]

    def slug(name):
        return name.split("/")[-1]

    heads = [
        "Model",
        "Rule",
        "Checked",
        "GAPS correct",
        "Usable",
        "Fell back",
        "Fixed",
        "New mistakes",
        "Final correct",
    ]

    def values(r):
        return [
            slug(r["model"]),
            DESCRIPTIONS[r["policy"]],
            r["n"],
            r["gaps_correct"],
            r["usable"],
            r["fallback"],
            r["fixed"],
            r["spoiled"],
            r["correct"],
        ]

    panels = [("full", "Full pickup sample"), ("shared", "Shared pickup sample")]
    if any(r["sample"] == "confirmation" for r in scores):
        panels.append(("confirmation", "Reserved pickup cases"))
    for sample, summary in panels:
        rows = lookup(sample=sample, group="Pickup benchmarks", clock="primary")
        block(summary, heads, [values(r) for r in rows])
        order = [r for r in rows if r["policy"] == "comparison"]
        block(
            summary + " with previews reversed",
            [
                "Model",
                "Checked",
                "Both orders clear",
                "Reversed musical answer",
                "Changed between clear and unclear",
                "Chose A in first order",
                "Chose A in reversed order",
                "First order fixed vs original-only",
                "First order spoiled vs original-only",
            ],
            [
                [
                    slug(r["model"]),
                    r["n"],
                    r.get("both_orders_clear", 0),
                    r.get("clear_order_flips", 0),
                    r.get("clear_unclear_switches", 0),
                    r.get("comparison_chose_a", 0),
                    r.get("swapped_chose_a", 0),
                    r["fixed_vs_direct"],
                    r["spoiled_vs_direct"],
                ]
                for r in order
            ],
        )
    scopes = [sample for sample, _ in panels]
    for sample in scopes:
        rows = lookup(sample=sample, level="dataset", clock="primary")
        block(
            sample.capitalize() + " results for each source collection",
            ["Collection"] + heads,
            [[r["group"]] + values(r) for r in rows],
        )
    for sample in scopes:
        rows = lookup(sample=sample, group="GuitarTECHS", clock="raw")
        block(
            sample.capitalize() + " electric results on the original MIDI clock",
            heads,
            [
                values(r)
                for r in rows
                if r["policy"] in ("direct", "comparison", "agreement", "probability")
            ],
        )
    docs += [
        "The primary electric scores move reference MIDI onsets earlier using the independent waveform estimates for each recording. The table above preserves the original MIDI timestamps. All scores use exact pitch and one-to-one onset matching within 60 milliseconds. The model prompts ask about events within 100 milliseconds.",
        "",
    ]
    terms = {
        "present": "Present",
        "absent": "Absent",
        "unclear": "Unclear",
        "disagree": "Orders differed",
        "below_probability": "Below probability threshold",
        "error": "Provider error",
        "invalid": "Invalid response",
        "missing": "Missing response",
    }
    block(
        "Synthetic checks and Nocturne example",
        [
            "Model",
            "Case",
            "Known answer",
            "Original only",
            "First order",
            "Reversed order",
            "Both agree",
            "Probability rule",
        ],
        [
            [
                slug(r["model"]),
                r.get("recording", r["id"]),
                terms.get(r.get("expected"), "No independent label"),
                terms[r["direct"]],
                terms[r["comparison"]],
                terms[r["swapped"]],
                terms[r["agreement"]],
                terms.get(r.get("probability"), "—"),
            ]
            for r in result["diagnostics"]
        ],
    )
    block(
        "Response status across planned questions",
        ["Model", "Planned", "Clear", "Unclear", "Invalid format", "Provider errors", "Missing"],
        [
            [
                slug(r["model"]),
                r["expected_calls"],
                r["outcomes"].get("present", 0) + r["outcomes"].get("absent", 0),
                r["outcomes"].get("unclear", 0),
                r["outcomes"].get("invalid", 0),
                r["outcomes"].get("error", 0),
                r["outcomes"].get("missing", 0),
            ]
            for r in result["route_outcomes"]
        ],
    )
    docs += [
        "## Counts for each recording",
        "",
        "Each row reports one recording and model. The main decision rule uses the first preview order. USD and cumulative request seconds cover the first-order calls for that row. Concurrent request durations overlap. The machine-readable aggregates include every policy for each recording and separate totals by detector direction and by whether the backing already sustained the target pitch.",
        "",
    ]
    for sample in scopes:
        rows = lookup(sample=sample, level="recording", policy="comparison", clock="primary")
        docs += (
            ["### " + sample.capitalize() + " sample", ""]
            + md_table(
                [
                    "Recording",
                    "Model",
                    "Checked",
                    "GAPS correct",
                    "Usable",
                    "Fell back",
                    "Fixed",
                    "New mistakes",
                    "Final correct",
                    "USD",
                    "Request seconds",
                ],
                [
                    [r["group"]]
                    + values(r)[:1]
                    + values(r)[2:]
                    + [r["charged_usd"], r["request_seconds"]]
                    for r in rows
                ],
            )
            + [""]
        )
    return "\n".join(docs).rstrip() + "\n"


def main():
    p = argparse.ArgumentParser(description=__doc__)
    source = p.add_mutually_exclusive_group(required=True)
    source.add_argument(
        "--experiment",
        type=Path,
        help="Listening experiment root with corpus, media, queries and chat folders",
    )
    source.add_argument(
        "--evidence", type=Path, help="Portable public evidence JSON to rescore without inference"
    )
    p.add_argument("--output", type=Path, required=True)
    p.add_argument(
        "--confirmation-model",
        help="Model selected on the shared sample, if a confirmation was run",
    )
    args = p.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    if args.experiment:
        data = evidence(args.experiment)
        if args.confirmation_model:
            data["confirmation_model"] = args.confirmation_model
        write(args.output / "evidence.json", data)
    else:
        data = read(args.evidence)
    result = scoring(data)
    # Keep each machine-readable aggregate on one line to make individual rows easy to inspect.
    encoded = ["{"]
    for i, (key, rows) in enumerate(result.items()):
        encoded += [
            "  " + json.dumps(key) + ": [",
            ",\n".join(
                "    " + json.dumps(r, separators=(",", ":"), allow_nan=False) for r in rows
            ),
            "  ]" + ("," if i < len(result) - 1 else ""),
        ]
    (args.output / "aggregates.json").write_text("\n".join(encoded + ["}"]) + "\n")
    (args.output / "tables.md").write_text(table_text(result))


if __name__ == "__main__":
    main()
