"""Project Gaussians and measure a camera reprojection residual with Python 3.9+."""

import argparse
import json
from math import atan2, exp, hypot, isclose, sqrt
from pathlib import Path

from multiview_geometry import calibrate, dot, load_fixture


def load_scene():
    source = Path(__file__).with_name("slam-gs-fixture.js").read_text(encoding="utf-8")
    name, sep, data = source.partition("=")
    if not sep or name.strip() != "window.SLAM_GS_FIXTURE":
        raise ValueError("Invalid Gaussian fixture")
    return json.loads(data.strip().rstrip(";"))


def matmul(a, b):
    columns = list(zip(*b))
    return [[dot(row, col) for col in columns] for row in a]


def project_gaussian(gaussian, camera, shift, image, scene):
    rotation = camera["R_ce"]
    point = [g - c for g, c in zip(gaussian["center"], camera["center"])]
    x, y, z = [dot(row, point) for row in rotation]
    x -= shift  # Shift the camera center along its camera-right axis.
    result = {
        "id": gaussian["id"], "camera_xyz": [x, y, z],
        "uv": None, "cov2d": None, "ellipse": None,
        "center_visible": False, "overlap": False,
    }
    if z <= scene["near"]:
        return result

    fx, fy, cx, cy = (image[key] for key in ("fx", "fy", "cx", "cy"))
    u, v = fx * x / z + cx, fy * y / z + cy
    jacobian = [[fx / z, 0, -fx * x / z**2], [0, fy / z, -fy * y / z**2]]
    world_to_pixels = matmul(jacobian, rotation)
    cov = matmul(matmul(world_to_pixels, gaussian["covariance"]), zip(*world_to_pixels))
    a, b, d = cov[0][0] + scene["eps2d"], cov[0][1], cov[1][1] + scene["eps2d"]
    spread = hypot(a - d, 2 * b)
    radius_u = scene["cutoff"] * sqrt(a)
    radius_v = scene["cutoff"] * sqrt(d)
    result.update(
        uv=[u, v],
        cov2d=[a, b, d],
        ellipse=[sqrt((a + d + spread) / 2), sqrt((a + d - spread) / 2),
                 atan2(2 * b, a - d) / 2],
        center_visible=0 < u < image["width"] and 0 < v < image["height"],
        overlap=(u + radius_u > 0 and u - radius_u < image["width"] and
                 v + radius_v > 0 and v - radius_v < image["height"]),
    )
    return result


def composite(projected, gaussians, uv, reverse, scene):
    """Evaluate one pixel with a teaching 3-sigma cutoff and no early exit."""
    active = sorted(((p, g) for p, g in zip(projected, gaussians) if p["overlap"]),
                    key=lambda item: item[0]["camera_xyz"][2], reverse=reverse)
    rgb = [0.0, 0.0, 0.0]
    transmittance = 1.0
    layers = []
    for point, gaussian in active:
        a, b, d = point["cov2d"]
        du, dv = (q - p for q, p in zip(uv, point["uv"]))
        quadratic = (d * du**2 - 2 * b * du * dv + a * dv**2) / (a * d - b**2)
        alpha = gaussian["opacity"] * exp(-0.5 * quadratic) if quadratic <= scene["cutoff"]**2 else 0
        weight = transmittance * alpha
        rgb = [value + weight * color for value, color in zip(rgb, gaussian["color"])]
        layers.append({"id": gaussian["id"], "alpha": alpha, "weight": weight})
        transmittance *= 1 - alpha
    rgb = [value + transmittance * bg for value, bg in zip(rgb, scene["background"])]
    return {"rgb": rgb, "transmittance": transmittance, "layers": layers}


def scenario(camera_id, shift, reverse=False):
    calibration = load_fixture()
    camera = next(c for c in calibrate(calibration, 0) if c["id"] == camera_id)
    scene, image = load_scene(), calibration["image"]
    gaussians = scene["gaussians"]
    observed = project_gaussian(gaussians[0], camera, 0, image, scene)["uv"]
    projected = [project_gaussian(g, camera, shift, image, scene) for g in gaussians]
    anchor = projected[0]
    residual = [p - q for p, q in zip(anchor["uv"], observed)]
    jacobian = -image["fx"] / anchor["camera_xyz"][2]
    return {
        "camera": camera_id, "shift": shift, "reverse": reverse,
        "observed": observed, "residual": residual, "du_dshift": jacobian,
        "next_shift": shift - residual[0] / jacobian, "projected": projected,
        "pixel": composite(projected, gaussians, observed, reverse, scene),
    }


def checks():
    front = scenario("front", 0)
    assert front["observed"] == [240, 180]
    assert [p["camera_xyz"][2] for p in front["projected"]] == [5, 8, -2]
    assert [p["overlap"] for p in front["projected"]] == [True, True, False]
    for reverse, expected in ((False, (0.63, 0.28, 0.26)), (True, (0.375, 0.4, 0.53))):
        pixel = scenario("front", 0, reverse)["pixel"]
        assert all(isclose(a, b) for a, b in zip(pixel["rgb"], expected))
        assert isclose(pixel["transmittance"], 0.2)
    for camera in ("front", "left"):
        step = scenario(camera, 0.6)
        plus = scenario(camera, 0.60001)
        minus = scenario(camera, 0.59999)
        finite_difference = (plus["residual"][0] - minus["residual"][0]) / 0.00002
        assert isclose(step["du_dshift"], finite_difference, rel_tol=1e-8)
        assert isclose(step["next_shift"], 0, abs_tol=1e-12)
        for g in step["projected"]:
            if g["cov2d"]:
                a, b, d = g["cov2d"]
                assert a > 0 and a * d > b * b
    assert isclose(scenario("front", 0.6)["residual"][0], -48)
    assert scenario("left", -1.5)["projected"][0]["center_visible"] is False


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--camera", choices=("front", "left"), default="front")
    parser.add_argument("--shift", type=float, default=0.0, help="Camera-right shift in meters")
    parser.add_argument("--reverse", action="store_true", help="Blend far to near for comparison")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    if not -1.5 <= args.shift <= 1.5:
        parser.error("--shift must be in [-1.5, 1.5]")
    checks()
    report = scenario(args.camera, args.shift, args.reverse)
    if args.json:
        print(json.dumps(report, ensure_ascii=False))
    else:
        print("Camera", report["camera"], "shift", report["shift"], "m")
        for g in report["projected"]:
            print(g["id"], "camera_xyz", g["camera_xyz"], "uv", g["uv"], "cov2d", g["cov2d"])
        print("residual", report["residual"], "px", "du/dshift", report["du_dshift"], "px/m")
        print("RGB", [round(c, 6) for c in report["pixel"]["rgb"]])
