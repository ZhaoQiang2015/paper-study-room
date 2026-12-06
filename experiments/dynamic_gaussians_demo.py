"""Compare frozen and time-conditioned Gaussian centers for two calibrated views."""

import argparse
import json
from math import exp, isclose, isfinite

from multiview_geometry import calibrate, load_fixture, project


# World coordinates are forward, left, up. Moving right decreases world y.
TRACK = [(-0.1, (5.0, 1.2, 1.5)), (0.0, (5.0, 1.0, 1.5))]
TIME_VARIANCE = 0.04  # s^2
SPATIAL_COVARIANCE = ((0.04, 0.0, 0.0), (0.0, 0.32, 0.0), (0.0, 0.0, 0.09))
CROSS_COVARIANCE = (0.0, -0.08, 0.0)  # m*s


def causal_center(ordered_samples, target_s):
    """Use only positions at or before target_s, ordered by increasing time."""
    history = [(time, point) for time, point in ordered_samples if time <= target_s]
    if not history:
        raise ValueError("A past position is required")
    last_time, last = history[-1]
    if len(history) == 1:
        return last
    prev_time, prev = history[-2]
    age_ratio = (target_s - last_time) / (last_time - prev_time)
    return tuple(b + age_ratio * (b - a) for a, b in zip(prev, last))


def condition_on_time(center, mean_s, target_s, cov_xyz, cov_xyz_s, var_s):
    """Condition a fixed joint Gaussian over (x,y,z,time) at time target_s."""
    dt = target_s - mean_s
    position = tuple(m + k * dt / var_s for m, k in zip(center, cov_xyz_s))
    covariance = [
        [value - a * b / var_s for value, b in zip(row, cov_xyz_s)]
        for row, a in zip(cov_xyz, cov_xyz_s)
    ]
    temporal_weight = exp(-0.5 * dt**2 / var_s)
    return position, covariance, temporal_weight


def replay(target_ms):
    fixture = load_fixture()
    target_s = target_ms / 1000
    reference_s, frozen_point = TRACK[-1]
    causal_point = causal_center(TRACK, target_s)
    joint_point, covariance, weight = condition_on_time(
        frozen_point, reference_s, target_s,
        SPATIAL_COVARIANCE, CROSS_COVARIANCE, TIME_VARIANCE,
    )
    views = []
    for camera in calibrate(fixture, 0):
        frozen = project(frozen_point, camera, fixture)
        causal = project(causal_point, camera, fixture)
        joint = project(joint_point, camera, fixture)
        views.append({
            "camera": camera["id"], "frozen_uv": frozen["uv"],
            "causal_uv": causal["uv"], "joint_uv": joint["uv"],
            "causal_center_in_frame": causal["valid"],
            "delta_u_px": causal["uv"][0] - frozen["uv"][0],
        })
    return {
        "target_ms": target_ms, "history_ms": [time * 1000 for time, _ in TRACK],
        "causal_center_m": causal_point, "conditional_center_m": joint_point,
        "conditional_covariance_m2": covariance, "temporal_weight": weight, "views": views,
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--time-ms", type=float, default=100.0)
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    if not isfinite(args.time_ms) or not 0 <= args.time_ms <= 400:
        parser.error("--time-ms must be between 0 and 400")

    check = replay(100)
    assert isclose(check["views"][0]["delta_u_px"], 16.0)
    assert isclose(check["views"][1]["delta_u_px"], 27.049873, rel_tol=1e-7)
    assert isclose(check["conditional_covariance_m2"][1][1], 0.16)
    assert isclose(check["temporal_weight"], exp(-0.125))
    assert causal_center(TRACK, 0.1) == causal_center(TRACK + [(0.2, (5, 0.4, 1.5))], 0.1)
    assert all(isclose(a, b) for a, b in zip(check["causal_center_m"], check["conditional_center_m"]))

    report = replay(args.time_ms)
    if args.json:
        print(json.dumps(report, ensure_ascii=False))
        return
    for view in report["views"]:
        visible = "入画" if view["causal_center_in_frame"] else "出画"
        print(f"{view['camera']}: Δu = {view['delta_u_px']:.2f} px ({visible})")
    print(f"4D 高斯在查询时刻的权重系数 {report['temporal_weight']:.4f}")


if __name__ == "__main__":
    main()
