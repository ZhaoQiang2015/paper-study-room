(() => {
  "use strict";

  const dot = (a, b) => a.reduce((total, value, i) => total + value * b[i], 0);

  function rig(fixture, leftYawError) {
    const delta = leftYawError * Math.PI / 180;
    return fixture.cameras.map(camera => {
      const [cosine, sine] = camera.cos_sin;
      const cos = camera.id === "left" ? cosine * Math.cos(delta) - sine * Math.sin(delta) : cosine;
      const sin = camera.id === "left" ? sine * Math.cos(delta) + cosine * Math.sin(delta) : sine;
      const rotation = [[sin, -cos, 0], [0, 0, -1], [cos, sin, 0]];
      return { ...camera, rotation, translation: rotation.map(row => -dot(row, camera.center)) };
    });
  }

  function inFrame([u, v], { width, height }) {
    return u > 0 && u < width && v > 0 && v < height;
  }

  function project(point, camera, fixture) {
    const { fx, fy, cx, cy } = fixture.image;
    const [x, y, depth] = camera.rotation.map((row, i) => dot(row, point) + camera.translation[i]);
    if (depth <= fixture.epsilon) return { uv: null, depth, valid: false };
    const uv = [fx * x / depth + cx, fy * y / depth + cy];
    return { uv, depth, valid: inFrame(uv, fixture.image) };
  }

  function backProject(uv, depth, camera, fixture) {
    const { fx, fy, cx, cy } = fixture.image;
    const pCamera = [(uv[0] - cx) / fx * depth, (uv[1] - cy) / fy * depth, depth];
    const point = camera.center.map((center, i) =>
      center + camera.rotation.reduce((value, row, j) => value + row[i] * pCamera[j], 0)
    );
    const valid = inFrame(uv, fixture.image) && depth > fixture.epsilon &&
      point.every((value, i) => value >= fixture.roi.min[i] && value <= fixture.roi.max[i]);
    return { uv, depth, point, valid };
  }

  function solve(fixture, leftYawError = 0) {
    const cameras = rig(fixture, leftYawError);
    const landmark = fixture.queries[0].point;
    const { cx, cy } = fixture.image;
    const observations = rig(fixture, 0).map(camera => project(landmark, camera, fixture));
    const queryViews = cameras.map(camera => fixture.queries.map(query => project(query.point, camera, fixture)));
    const rayViews = cameras.map((camera, i) => [observations[i].uv, [cx, cy]].map(uv =>
      fixture.depths.map(depth => backProject(uv, depth, camera, fixture))
    ));
    const pillarViews = cameras.map(camera => fixture.pillars.map(({ xy }) =>
      fixture.heights.map(height => project([...xy, height], camera, fixture))
    ));
    const lifted = backProject(observations[1].uv, observations[1].depth, cameras[1], fixture).point;
    const pixelOffset = queryViews[1][0].uv.map((value, i) => value - observations[1].uv[i]);
    const liftOffset = lifted.map((value, i) => value - landmark[i]);
    return {
      cameras, observations, queryViews, rayViews, pillarViews, lifted, pixelOffset, liftOffset,
      pixelError: Math.hypot(...pixelOffset), liftError: Math.hypot(...liftOffset)
    };
  }

  window.MultiViewGeometry = { solve, project, backProject };
})();
