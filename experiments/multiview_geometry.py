#!/usr/bin/env python3
"""The same synthetic two-camera rig used in multiview.html (Python standard library)."""

import argparse
import json
import math
from pathlib import Path


def load_fixture():
    source = Path(__file__).with_name("multiview-fixture.js").read_text(encoding="utf-8")
    assignment, separator, data = source.partition("=")
    if not separator or assignment.strip() != "window.MULTIVIEW_FIXTURE":
        raise ValueError("Invalid multiview fixture")
    return json.loads(data.strip().rstrip(";"))


def dot(a, b):
    return sum(x * y for x, y in zip(a, b))


def calibrate(fixture, left_yaw_error):
    delta = math.radians(left_yaw_error)
    cameras = []
    for camera in fixture["cameras"]:
        cosine, sine = camera["cos_sin"]
        if camera["id"] == "left":
            cosine, sine = (
                cosine * math.cos(delta) - sine * math.sin(delta),
                sine * math.cos(delta) + cosine * math.sin(delta),
            )
        rotation = [(sine, -cosine, 0), (0, 0, -1), (cosine, sine, 0)]
        center = camera["center"]
        cameras.append({
            **camera,
            "R_ce": rotation,
            "t_ce": [-dot(row, center) for row in rotation],
        })
    return cameras


def in_frame(uv, image):
    u, v = uv
    return 0 < u < image["width"] and 0 < v < image["height"]


def project(point, camera, fixture):
    image = fixture["image"]
    x, y, depth = (
        dot(row, point) + shift for row, shift in zip(camera["R_ce"], camera["t_ce"])
    )
    if depth <= fixture["epsilon"]:
        return {"uv": [None, None], "depth": depth, "valid": False}
    uv = (image["fx"] * x / depth + image["cx"], image["fy"] * y / depth + image["cy"])
    return {"uv": uv, "depth": depth, "valid": in_frame(uv, image)}


def backproject(uv, depth, camera, fixture):
    image = fixture["image"]
    p_camera = (
        (uv[0] - image["cx"]) / image["fx"] * depth,
        (uv[1] - image["cy"]) / image["fy"] * depth,
        depth,
    )
    # Each column of R_ce is one row of its inverse (an orthonormal rotation).
    point = tuple(c + dot(column, p_camera) for c, column in zip(camera["center"], zip(*camera["R_ce"])))
    roi = fixture["roi"]
    mask = in_frame(uv, image) and depth > fixture["epsilon"] and all(
        low <= value <= high for low, value, high in zip(roi["min"], point, roi["max"])
    )
    return {"point": point, "valid": mask}


def compare(fixture, yaw_error):
    cameras = calibrate(fixture, yaw_error)
    points = [query["point"] for query in fixture["queries"]]
    nominal = [project(points[0], camera, fixture) for camera in calibrate(fixture, 0)]
    image = fixture["image"]
    center = (image["cx"], image["cy"])
    intrinsics = [[image["fx"], 0, center[0]], [0, image["fy"], center[1]], [0, 0, 1]]

    # Use camera-major order inside batch 0. Keep B=1 explicit in returned arrays.
    query_views = [[project(point, camera, fixture) for point in points] for camera in cameras]
    ray_views = [
        [[backproject(uv, depth, camera, fixture) for depth in fixture["depths"]]
         for uv in (observed["uv"], center)]
        for camera, observed in zip(cameras, nominal)
    ]
    pillar_views = [
        [[project([*pillar["xy"], height], camera, fixture) for height in fixture["heights"]]
         for pillar in fixture["pillars"]]
        for camera in cameras
    ]

    observed = nominal[1]
    lifted = backproject(observed["uv"], observed["depth"], cameras[1], fixture)["point"]
    delta_uv = tuple(a - b for a, b in zip(query_views[1][0]["uv"], observed["uv"]))
    delta_xyz = tuple(a - b for a, b in zip(lifted, points[0]))

    return {
        "yaw_error_deg": yaw_error,
        "K": [[intrinsics for _ in cameras]],
        "T_ce": [[[
            [*row, shift] for row, shift in zip(camera["R_ce"], camera["t_ce"])
        ] + [[0, 0, 0, 1]] for camera in cameras]],
        "detr3d": {
            "uv": [[[p["uv"] for p in view] for view in query_views]],
            "depth": [[[p["depth"] for p in view] for view in query_views]],
            "mask": [[[p["valid"] for p in view] for view in query_views]],
        },
        "petr": {
            "xyz": [[[[p["point"] for p in ray] for ray in view] for view in ray_views]],
            "mask": [[[[p["valid"] for p in ray] for ray in view] for view in ray_views]],
        },
        "bevformer": {
            "uv": [[[[p["uv"] for p in pillar] for pillar in view] for view in pillar_views]],
            "mask": [[[[p["valid"] for p in pillar] for pillar in view] for view in pillar_views]],
        },
        "localization": {
            "observed_left_uv": observed["uv"],
            "projected_left_uv": query_views[1][0]["uv"],
            "lifted_left_point": lifted,
            "delta_uv": delta_uv,
            "delta_xyz": delta_xyz,
            "pixel_error": math.hypot(*delta_uv),
            "position_error_m": math.sqrt(dot(delta_xyz, delta_xyz)),
        },
    }


def verify_baseline(result):
    images = result["detr3d"]
    assert images["mask"][0] == [
        [True, True, False, False, False],
        [True, False, True, False, True],
    ]
    assert images["uv"][0][0][0] == (220, 230)
    assert images["uv"][0][0][4][0] == 0  # The strict test excludes u=0.
    assert images["uv"][0][0][3] == [None, None]
    assert math.isclose(images["uv"][0][1][0][0], 6560 / 13, abs_tol=1e-9)
    rays = result["petr"]
    for view, truth_bin in enumerate((3, 2)):
        target = rays["xyz"][0][view][0][truth_bin]
        assert math.dist(target, (8, 2, 0.5)) < 1e-9
    assert rays["mask"][0][1][0] == [True, True, True, True, False]
    pillars = result["bevformer"]
    assert pillars["mask"][0] == [
        [[True, True, True, True], [False, False, False, False]],
        [[True, True, True, False], [True, True, True, False]],
    ]
    for camera in range(2):
        assert pillars["uv"][0][camera][0][1] == images["uv"][0][camera][0]
    assert result["localization"]["position_error_m"] < 1e-9


def print_summary(result):
    for name, key in (("DETR3D", "detr3d"), ("PETR", "petr"), ("BEVFormer", "bevformer")):
        mask = result[key]["mask"][0]
        print(name, "mask", mask)
    report = result["localization"]
    print("左前相机 yaw 偏差", result["yaw_error_deg"], "deg")
    print("像素残差 (du,dv)", tuple(round(v, 6) for v in report["delta_uv"]), "px")
    print("反投影残差 (dx,dy,dz)", tuple(round(v, 6) for v in report["delta_xyz"]), "m")
    print("范数", round(report["pixel_error"], 6), "px /", round(report["position_error_m"], 6), "m")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--yaw-error", type=float, default=0, metavar="DEG", help="左前相机外参偏航偏差，范围 −3 到 +3°")
    parser.add_argument("--json", action="store_true", help="输出带 batch 轴的完整数值和掩码")
    args = parser.parse_args()
    if not -3 <= args.yaw_error <= 3:
        parser.error("--yaw-error 必须是 −3 到 +3 之间的有限值")
    fixture = load_fixture()
    baseline = compare(fixture, 0)
    verify_baseline(baseline)
    result = compare(fixture, args.yaw_error) if args.yaw_error else baseline
    if args.json:
        print(json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False))
    else:
        print_summary(result)


if __name__ == "__main__":
    main()
