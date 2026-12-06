"""Reproduce Reality View rate arithmetic and a teaching pinhole estimate."""

import argparse
import json
from math import isclose, isfinite


def nominal_timing():
    uve_hz, video_fps, frames, uve_cycles = 18, 36, 8, 4
    return {
        "uve_tick_ms": 1000 / uve_hz,
        "video_tick_ms": 1000 / video_fps,
        "playback_ms": 1000 * frames / video_fps,
        "first_to_last_ms": 1000 * (frames - 1) / video_fps,
        "uve_window_ms": 1000 * uve_cycles / uve_hz,
    }


def lateral_shift(age_ms, velocity_mps, depth_m, fx=400.0):
    """Hold depth and camera rotation fixed. Velocity is relative to the camera."""
    displacement_m = velocity_mps * age_ms / 1000
    return fx * displacement_m / depth_m


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--age-ms", type=float, default=100.0)
    parser.add_argument("--velocity", type=float, default=2.0, help="Relative lateral speed in m/s")
    parser.add_argument("--depth", type=float, default=8.0, help="Optical axis depth in m")
    parser.add_argument("--fx", type=float, default=400.0, help="Horizontal focal length in px")
    parser.add_argument("--json", action="store_true")
    args = parser.parse_args()
    values = (args.age_ms, args.velocity, args.depth, args.fx)
    if not all(map(isfinite, values)) or args.age_ms < 0 or args.depth <= 0 or args.fx <= 0:
        parser.error("finite inputs required, age >= 0, depth > 0 and fx > 0")
    timing = nominal_timing()
    assert isclose(timing["playback_ms"], timing["uve_window_ms"])
    assert isclose(timing["playback_ms"] - timing["first_to_last_ms"], timing["video_tick_ms"])
    assert lateral_shift(100, 2, 8) == 10.0
    assert lateral_shift(100, -2, 8) == -10.0
    shift = lateral_shift(*values)
    if args.json:
        print(json.dumps({**timing, "shift_px": shift}))
    else:
        for label, value in timing.items():
            print(f"{label}: {value:.3f}")
        print(f"current minus old position: {shift:.3f} px")


if __name__ == "__main__":
    main()
