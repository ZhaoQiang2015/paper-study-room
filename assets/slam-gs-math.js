(() => {
  "use strict";
  const calibration = window.MULTIVIEW_FIXTURE;
  const scene = window.SLAM_GS_FIXTURE;
  const { fx, fy, cx, cy, width, height } = calibration.image;
  const { cameras } = window.MultiViewGeometry.solve(calibration);
  const dot = (a, b) => a.reduce((sum, value, i) => sum + value * b[i], 0);
  const transpose = (m) => m[0].map((_, i) => m.map((row) => row[i]));
  const multiply = (a, b) => {
    const columns = transpose(b);
    return a.map((row) => columns.map((col) => dot(row, col)));
  };

  function project(gaussian, camera, shift) {
    const offset = gaussian.center.map((value, i) => value - camera.center[i]);
    const xyz = camera.rotation.map((row) => dot(row, offset));
    xyz[0] -= shift;
    const [x, y, z] = xyz;
    const result = { id: gaussian.id, camera_xyz: xyz, uv: null, cov2d: null, ellipse: null,
      center_visible: false, overlap: false };
    if (z <= scene.near) return result;

    const u = fx * x / z + cx;
    const v = fy * y / z + cy;
    const jacobian = [[fx / z, 0, -fx * x / z ** 2], [0, fy / z, -fy * y / z ** 2]];
    const worldToPixels = multiply(jacobian, camera.rotation);
    const cov = multiply(multiply(worldToPixels, gaussian.covariance), transpose(worldToPixels));
    const a = cov[0][0] + scene.eps2d;
    const b = cov[0][1];
    const d = cov[1][1] + scene.eps2d;
    const spread = Math.hypot(a - d, 2 * b);
    const radiusU = scene.cutoff * Math.sqrt(a);
    const radiusV = scene.cutoff * Math.sqrt(d);
    return {
      ...result, uv: [u, v], cov2d: [a, b, d],
      ellipse: [Math.sqrt((a + d + spread) / 2), Math.sqrt((a + d - spread) / 2),
        Math.atan2(2 * b, a - d) / 2],
      center_visible: u > 0 && u < width && v > 0 && v < height,
      overlap: u + radiusU > 0 && u - radiusU < width && v + radiusV > 0 && v - radiusV < height,
    };
  }

  function blendLayers(projected, reverse) {
    return projected.flatMap((p, i) => {
      if (!p.overlap) return [];
      const [a, b, d] = p.cov2d;
      const det = a * d - b ** 2;
      const gaussian = scene.gaussians[i];
      return [{ id: p.id, color: gaussian.color, depth: p.camera_xyz[2], uv: p.uv,
        opacity: gaussian.opacity, conic: [d / det, -b / det, a / det] }];
    }).sort((a, b) => reverse ? b.depth - a.depth : a.depth - b.depth);
  }

  function composite(layers, u, v, out, sample = null) {
    const cutoff = scene.cutoff ** 2;
    out[0] = 0;
    out[1] = 0;
    out[2] = 0;
    let transmittance = 1;
    for (const layer of layers) {
      const du = u - layer.uv[0];
      const dv = v - layer.uv[1];
      const [a, b, d] = layer.conic;
      const q = a * du ** 2 + 2 * b * du * dv + d * dv ** 2;
      const alpha = q <= cutoff ? layer.opacity * Math.exp(-0.5 * q) : 0;
      const weight = transmittance * alpha;
      out[0] += weight * layer.color[0];
      out[1] += weight * layer.color[1];
      out[2] += weight * layer.color[2];
      transmittance *= 1 - alpha;
      if (sample) sample.layers.push({ id: layer.id, alpha, weight });
    }
    out[0] += transmittance * scene.background[0];
    out[1] += transmittance * scene.background[1];
    out[2] += transmittance * scene.background[2];
    if (sample) sample.transmittance = transmittance;
  }

  function scenario(cameraId, shift, reverse = false) {
    const camera = cameras.find(({ id }) => id === cameraId);
    const observed = project(scene.gaussians[0], camera, 0).uv;
    const projected = scene.gaussians.map((gaussian) => project(gaussian, camera, shift));
    const anchor = projected[0];
    const residual = anchor.uv.map((value, i) => value - observed[i]);
    const jacobian = -fx / anchor.camera_xyz[2];
    const layers = blendLayers(projected, reverse);
    const pixel = { rgb: [0, 0, 0], layers: [] };
    composite(layers, ...observed, pixel.rgb, pixel);
    return { camera: cameraId, shift, reverse, observed, residual, du_dshift: jacobian,
      next_shift: shift - residual[0] / jacobian, projected, pixel, layers };
  }

  window.SlamGsMath = { scenario, composite };
})();
