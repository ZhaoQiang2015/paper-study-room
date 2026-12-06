"""Run the study site's exact examples with Python 3.9+ and the standard library."""

import argparse
import json
from math import floor, isclose
from pathlib import Path


def bellman(data, _rule):
    go = data["gamma"] * data["probability"] * data["prize"]
    stop = data["immediate"]
    if isclose(go, stop, rel_tol=0, abs_tol=1e-9):
        action = "tie"
    else:
        action = "go" if go > stop else "stop"
    return {"answer": action, "go": go, "stop": stop, "policyValue": (go + stop) / 2}


def dqn_target(data, rule):
    next_best = max(data["nextQ"])
    terminal = data["terminated"] or (rule == "combined" and data["truncated"])
    bootstrap = int(not terminal)
    target = data["reward"] + data["gamma"] * bootstrap * next_best
    chosen_q = data["currentQ"][data["action"]]
    return {"answer": target, "target": target, "chosenQ": chosen_q,
            "bootstrap": bootstrap, "tdError": target - chosen_q}


def gae_mask(data, rule):
    terminated, truncated = data["terminated"], data["truncated"]
    episode_ended = terminated or truncated
    bootstrap = int(not (episode_ended if rule == "combined" else terminated))
    carry = int(not (terminated if rule == "terminated-only" else episode_ended))
    delta = data["reward"] + data["gamma"] * bootstrap * data["nextValue"] - data["value"]
    advantage = delta + data["gamma"] * data["lambda"] * carry * data["nextAdvantage"]
    return {"answer": advantage, "bootstrap": bootstrap, "carry": carry,
            "delta": delta, "advantage": advantage, "target": data["value"] + advantage}


def tensor_stride(data, _rule):
    offset = data["offset"]
    for index, stride in zip(data["index"], data["strides"]):
        offset += index * stride
    return {"answer": offset, "offset": offset, "baseOffset": data["offset"]}


def cuda_sector(data, _rule):
    byte_count, sector_bytes = data["elementBytes"], data["sectorBytes"]
    touched_bytes = set()
    for lane in range(data["lanes"]):
        address = (data["offset"] + lane * data["stride"]) * byte_count
        touched_bytes.update(range(address, address + byte_count))
    sectors = {address // sector_bytes for address in touched_bytes}
    return {"answer": len(sectors), "sectors": len(sectors), "uniqueBytes": len(touched_bytes),
            "sectorBytes": len(sectors) * sector_bytes}


def camera_projection(data, _rule):
    x, y, z = data["point"]
    if z <= 0:
        return {"answer": "behind", "u": None, "v": None, "depth": z}
    fx, fy, cx, cy = data["intrinsics"]
    width, height = data["size"]
    u = fx * x / z + cx
    v = fy * y / z + cy
    visible = 0 < u < width and 0 < v < height
    return {"answer": "visible" if visible else "outside", "u": u, "v": v, "depth": z}


def gaussian_alpha(data, _rule):
    near, far = data["nearAlpha"], data["farAlpha"]
    far_weight = (1 - near) * far
    return {"answer": far_weight, "nearWeight": near, "farWeight": far_weight,
            "transmittance": (1 - near) * (1 - far)}


def mean_flow(data, _rule):
    base, curvature = data["base"], data["curvature"]
    time, target_time = data["time"], data["targetTime"]
    z_t = base + curvature * time**2
    average = curvature * (time + target_time)
    instant = 2 * curvature * time
    gap = time - target_time
    exact = z_t - gap * average
    return {"answer": exact, "target": exact, "average": average, "instant": instant,
            "euler": z_t - gap * instant}


def detr_assignment(data, _rule):
    a, b = data["costA"], data["costB"]
    total, qa, qb = min((ca + cb, i, j) for i, ca in enumerate(a)
                        for j, cb in enumerate(b) if i != j)
    return {"answer": total, "qA": qa, "qB": qb, "total": total}


def bev_splat(data, _rule):
    ox, oy = data["origin"]
    nx, ny = data["shape"]
    pooled = outside = retained = 0
    for x, y, weight in data["points"]:
        col, row = floor((x-ox)/data["cell"]), floor((y-oy)/data["cell"])
        if not (0 <= col < nx and 0 <= row < ny):
            outside += weight
            continue
        retained += weight
        if [col, row] == data["target"]:
            pooled += weight
    return {"answer": pooled, "pooled": pooled, "retained": retained, "outside": outside}


SOLVERS = {
    "detr-assignment": detr_assignment, "bev-splat": bev_splat,
    "bellman": bellman, "dqn-target": dqn_target, "gae-mask": gae_mask,
    "tensor-stride": tensor_stride, "cuda-sector": cuda_sector,
    "camera-projection": camera_projection, "gaussian-alpha": gaussian_alpha, "mean-flow": mean_flow,
}


def load_cases():
    source = Path(__file__).with_name("practice_cases.js").read_text(encoding="utf-8")
    return json.loads(source.split("=", 1)[1].strip().removesuffix(";"))


def matches(actual, expected):
    if isinstance(expected, str):
        return actual == expected
    return isclose(actual, expected, abs_tol=1e-9, rel_tol=1e-9)


def run(task, case, rule="split"):
    result = SOLVERS[task](case["input"], rule)
    return {
        "task": task, "case": case["id"], "result": result,
        "expected": case["expected"], "passed": matches(result["answer"], case["expected"]),
    }


def main():
    cases = load_cases()
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("task", nargs="?", choices=("all", *SOLVERS), default="all")
    parser.add_argument("--case", help="select a fixture by its ID")
    parser.add_argument("--rule", choices=("split", "combined", "terminated-only"), default="split",
                        help="episode mask rule to compare")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    if args.case and args.task == "all":
        parser.error("--case requires a specific task")
    alternate_rules = {"dqn-target": {"combined"}, "gae-mask": {"combined", "terminated-only"}}
    if args.rule != "split" and args.rule not in alternate_rules.get(args.task, ()):
        parser.error("this --rule is not available for the selected task")

    tasks = cases if args.task == "all" else {args.task: cases[args.task]}
    reports = [run(task, case, args.rule) for task, rows in tasks.items() for case in rows
               if not args.case or case["id"] == args.case]
    if not reports:
        parser.error("case not found")
    if args.json:
        print(json.dumps(reports, ensure_ascii=False, indent=2))
    else:
        for report in reports:
            mark = "PASS" if report["passed"] else "DIFF"
            print(f"{mark:4}  {report['task']:<18} {report['case']:<13}"
                  f" result={report['result']} expected={report['expected']}")
    if not all(report["passed"] for report in reports):
        raise SystemExit(1)


if __name__ == "__main__":
    main()
