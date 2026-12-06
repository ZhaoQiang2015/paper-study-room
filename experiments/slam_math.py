"""Check a robust reprojection fit, an IMU example, and trajectory/image metrics."""

from math import isclose, log10, sqrt


def solve_lateral_position(observations, huber_delta=None):
    """Only camera-right translation is varied. Map points and f_x are known."""
    position = 0.0
    for _ in range(20):
        hessian, gradient = 0.0, 0.0
        for world_x, depth, u in observations:
            prediction = 400.0 * (world_x - position) / depth + 320.0
            residual = prediction - u
            jacobian = -400.0 / depth
            weight = 1.0
            if huber_delta is not None and abs(residual) > huber_delta:
                weight = huber_delta / abs(residual)
            hessian += weight * jacobian**2
            gradient += weight * jacobian * residual
        position -= gradient / hessian
    return position


def stationary_imu_example():
    dt = 0.1
    specific_force = 9.81
    gravity_world_z = -9.81
    acceleration = specific_force + gravity_world_z
    # Rotating about world Z leaves the vertical specific force invariant.
    return 0.2 * dt, acceleration * dt, 0.5 * acceleration * dt**2


def rmse(errors):
    return sqrt(sum(x**2 for x in errors) / len(errors))


def check_metrics():
    true, predicted = [0, 1, 2, 3], [10, 12, 14, 16]
    offset_only = [(p - predicted[0]) - t for p, t in zip(predicted, true)]
    offset_and_scale = [(p - predicted[0]) * 0.5 - t for p, t in zip(predicted, true)]
    relative = [(b - a) - (d - c) for a, b, c, d in zip(predicted, predicted[1:], true, true[1:])]
    target, rgb = [0.6, 0.3, 0.2], [0.63, 0.28, 0.26]
    mse = sum((r - t)**2 for r, t in zip(rgb, target)) / 3
    psnr = -10 * log10(mse)  # RGB range is [0, 1].
    assert isclose(rmse(offset_only), sqrt(3.5)) and rmse(offset_and_scale) == 0
    assert rmse(relative) == 1
    print(f"起点对齐的 ATE {rmse(offset_only):.6f} m，已知尺度校正后 {rmse(offset_and_scale):.6f} m")
    print(f"相邻帧的平移 RPE {rmse(relative):.6f} m，单像素 PSNR {psnr:.6f} dB")


if __name__ == "__main__":
    samples = [(x, 5, 400 * (x - 0.25) / 5 + 320) for x in (-1, -0.5, 0, 0.5)]
    samples.append((1, 5, 400 * (1 - 0.25) / 5 + 320 + 80))
    ls = solve_lateral_position(samples)
    robust = solve_lateral_position(samples, huber_delta=4.0)
    assert isclose(ls, 0.05) and isclose(robust, 0.2375, rel_tol=1e-10)
    print(f"位姿真值 0.25 m，最小二乘 {ls:.4f} m，Huber {robust:.4f} m")
    yaw, dv, dp = stationary_imu_example()
    assert isclose(yaw, 0.02) and dv == dp == 0
    print(f"原地转动 IMU 算例 Δyaw {yaw:.3f} rad，Δv_z {dv:.3f} m/s，Δp_z {dp:.3f} m")
    check_metrics()
