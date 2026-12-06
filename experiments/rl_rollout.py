"""Reproduce the website's five-transition GAE comparison using the standard library."""

import argparse
import json
from pathlib import Path


def load_fixture():
    source = Path(__file__).with_name("rl-rollout-fixture.js").read_text(encoding="utf-8")
    assignment = source.split("=", maxsplit=1)[1].strip()
    return json.loads(assignment.removesuffix(";"))


def solve(steps, gamma, trace_lambda, boundary, rule):
    rows = []
    for step in steps:
        end = boundary if step["end"] == "boundary" else step["end"]
        terminated = end == "terminated"
        truncated = end == "truncated"
        bootstrap = int(not terminated and not (truncated and rule == "drop-bootstrap"))
        carry = int(not terminated and (not truncated or rule == "cross-reset"))
        delta = step["reward"] + gamma * bootstrap * step["nextValue"] - step["value"]
        rows.append(dict(step, end=end, bootstrap=bootstrap, carry=carry, delta=delta))

    following = 0.0
    for row in reversed(rows):
        row["advantage"] = row["delta"] + gamma * trace_lambda * row["carry"] * following
        row["target"] = row["value"] + row["advantage"]
        following = row["advantage"]
    return rows


def unit_interval(raw):
    value = float(raw)
    if not 0 <= value <= 1:
        raise argparse.ArgumentTypeError("expected a number between 0 and 1")
    return value


def main():
    fixture = load_fixture()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--gamma", type=unit_interval, default=fixture["gamma"])
    parser.add_argument("--lambda", dest="trace_lambda", type=unit_interval, default=fixture["lambda"])
    parser.add_argument("--boundary", choices=("truncated", "terminated"), default="truncated")
    parser.add_argument("--rule", choices=("correct", "drop-bootstrap", "cross-reset"), default="correct")
    parser.add_argument("--json", action="store_true", help="emit each transition and computed fields")
    args = parser.parse_args()
    rows = solve(fixture["steps"], args.gamma, args.trace_lambda, args.boundary, args.rule)
    if args.json:
        print(json.dumps(rows, ensure_ascii=False, indent=2))
        return
    print("t   transition end          b c      delta          A     target")
    for i, row in enumerate(rows):
        print(
            f"{i:<3} {row['state']}->{row['nextState']:<8} {row['end']:<12} "
            f"{row['bootstrap']} {row['carry']}  {row['delta']:>9.5f}  "
            f"{row['advantage']:>9.5f}  {row['target']:>9.5f}"
        )


if __name__ == "__main__":
    main()
