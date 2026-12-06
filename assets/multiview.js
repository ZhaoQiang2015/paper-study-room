(() => {
  "use strict";

  const fixture = window.MULTIVIEW_FIXTURE;
  const { solve } = window.MultiViewGeometry;
  const get = id => document.getElementById(id);
  const slider = get("mv-yaw");
  const cameraColors = ["#436dd9", "#19836f"];
  const queryColors = ["#7153db", "#217564", "#3386cd", "#a16c2b", "#b65385"];
  const pillarColors = ["#7153db", "#217564"];
  const modes = {
    detr3d: [
      "从车体中的 5 个参考点出发，查看两台相机各自能采样的位置。",
      "参考点位置与相机的水平视场。编号对应下方数值表。",
      "实心点是有效投影。空心点是 P0 在基准标定下的固定观测。"
    ],
    petr: [
      "固定两台相机的像素观测，沿光线取五个相机 Z 深度。",
      "长实线是 P0 射线，虚线从主点出发。深度候选按各相机颜色绘制。",
      "像素图显示输入的 P0 观测与主点。俯视图的空心候选超出实验 ROI。"
    ],
    bevformer: [
      "从两个 BEV 单元沿四个高度取点，再按相机检查每个投影。",
      "柱 A 和 B 的地面位置。每一根柱沿 z 方向的四个点在俯视中重合。",
      "像素图中的颜色区分 A、B。点旁数字是该柱参考点的高度（米）。"
    ]
  };

  function number(value, digits = 3) {
    const rounded = Math.abs(value) < 0.5 * 10 ** -digits ? 0 : value;
    return rounded.toFixed(digits);
  }

  const tuple = values => "(" + values.map(value => number(value)).join(", ") + ")";
  const signed = (value, digits = 3) => (value >= 0.5 * 10 ** -digits ? "+" : "") + number(value, digits);
  const mapPoint = ([x, y]) => [310 - y * 25, 421 - x * 25];

  function canvas(id) {
    const el = get(id);
    const context = el.getContext("2d");
    const styles = getComputedStyle(document.documentElement);
    const color = token => styles.getPropertyValue("--study-" + token).trim();
    context.clearRect(0, 0, el.width, el.height);
    context.fillStyle = color("soft");
    context.fillRect(0, 0, el.width, el.height);
    return { context, color, width: el.width, height: el.height };
  }

  function line(context, points, color, width = 1, dashed = false) {
    context.beginPath();
    context.setLineDash(dashed ? [7, 5] : []);
    context.moveTo(...points[0]);
    for (const point of points.slice(1)) context.lineTo(...point);
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
    context.setLineDash([]);
  }

  function circle(context, [x, y], radius, color, filled = true) {
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    if (filled) {
      context.fillStyle = color;
      context.fill();
    } else {
      context.strokeStyle = color;
      context.lineWidth = 2.5;
      context.stroke();
    }
  }

  function label(context, [x, y], text, color, size = 20) {
    context.fillStyle = color;
    context.font = "640 " + size + "px PingFang SC, system-ui, sans-serif";
    context.fillText(text, x, y);
  }

  function drawWorld(state, mode) {
    const { context, color, width, height } = canvas("mv-world");
    const north = mapPoint([0, 0])[0];
    const horizon = mapPoint([0, 0])[1];
    for (let x = -4; x <= 16; x += 2) {
      const y = mapPoint([x, 0])[1];
      line(context, [[23, y], [width - 23, y]], color(x === 0 ? "muted" : "border"));
      label(context, [north + 6, y - 4], String(x), color("muted"), 15);
    }
    for (let y = -10; y <= 10; y += 2) {
      const x = mapPoint([0, y])[0];
      line(context, [[x, 33], [x, height - 25]], color(y === 0 ? "muted" : "border"));
      if (y) label(context, [x - 11, horizon + 19], String(y), color("muted"), 15);
    }
    label(context, [north + 12, 35], "车前 +x", color("ink"), 17);
    label(context, [28, horizon - 9], "车左 +y", color("ink"), 17);

    state.cameras.forEach((camera, i) => {
      const c = mapPoint(camera.center);
      const right = camera.rotation[0];
      const forward = camera.rotation[2];
      const tip = scale => mapPoint(camera.center.map((value, j) => value + 8 * (forward[j] + scale * right[j])));
      const left = tip(-fixture.image.cx / fixture.image.fx);
      const rightEdge = tip((fixture.image.width - fixture.image.cx) / fixture.image.fx);
      context.beginPath();
      context.moveTo(...c);
      context.lineTo(...left);
      context.lineTo(...rightEdge);
      context.closePath();
      context.fillStyle = cameraColors[i] + "16";
      context.fill();
      line(context, [left, c, rightEdge], cameraColors[i] + "80", 1.5);
      circle(context, c, 6, cameraColors[i]);
      label(context, [c[0] + (i ? -55 : 9), c[1] + (i ? -12 : 26)], i ? "左前" : "前", color("ink"), 17);
    });

    if (mode === "petr") {
      state.rayViews.forEach((view, i) => {
        view.forEach((ray, j) => {
          line(context, [mapPoint(state.cameras[i].center), mapPoint(ray.at(-1).point)], cameraColors[i], j ? 1.6 : 2.5, j === 1);
          ray.forEach(dot => circle(context, mapPoint(dot.point), j ? 4 : 6, cameraColors[i], dot.valid));
        });
      });
      const [x, y] = mapPoint(fixture.queries[0].point);
      circle(context, [x, y], 10, queryColors[0], false);
      label(context, [x + 12, y - 7], "P0", color("ink"));
    } else if (mode === "bevformer") {
      fixture.pillars.forEach(({ id, xy }, i) => {
        const [x, y] = mapPoint(xy);
        context.fillStyle = pillarColors[i] + "33";
        context.fillRect(x - 13, y - 13, 26, 26);
        context.strokeStyle = pillarColors[i];
        context.lineWidth = 2;
        context.strokeRect(x - 13, y - 13, 26, 26);
        label(context, [x + 17, y - 9], id, color("ink"));
      });
    } else {
      fixture.queries.forEach(({ id, point }, i) => {
        const [x, y] = mapPoint(point);
        circle(context, [x, y], 7, queryColors[i]);
        label(context, [x + 11, y - 7], id, color("ink"));
      });
    }
  }

  function drawImage(state, mode, index) {
    const { context, color, width, height } = canvas(index === 0 ? "mv-front" : "mv-left");
    for (let x = 80; x < width; x += 80) line(context, [[x, 0], [x, height]], color("border"));
    for (let y = 60; y < height; y += 60) line(context, [[0, y], [width, y]], color("border"));

    const center = [fixture.image.cx, fixture.image.cy];
    line(context, [[center[0] - 12, center[1]], [center[0] + 12, center[1]]], color("muted"));
    line(context, [[center[0], center[1] - 12], [center[0], center[1] + 12]], color("muted"));
    label(context, [width - 46, 26], "u →", color("muted"), 19);
    label(context, [11, height - 15], "v ↓", color("muted"), 19);

    function mark(uv, text, tint, filled = true) {
      circle(context, uv, filled ? 6 : 11, tint, filled);
      const [x, y] = uv;
      label(context, [Math.min(width - 87, Math.max(7, x + 11)), Math.min(height - 8, Math.max(22, y - 7))], text, color("ink"));
    }

    const observed = state.observations[index].uv;
    if (mode === "petr") {
      mark(observed, "P0 观测", queryColors[0], false);
      mark(center, "主点", cameraColors[index], false);
    } else if (mode === "bevformer") {
      state.pillarViews[index].forEach((pillar, i) => pillar.forEach((sample, j) => {
        if (sample.valid) mark(sample.uv, fixture.pillars[i].id + " " + fixture.heights[j], pillarColors[i]);
      }));
    } else {
      circle(context, observed, 11, queryColors[0], false);
      state.queryViews[index].forEach((point, j) => {
        if (point.valid) mark(point.uv, fixture.queries[j].id, queryColors[j]);
      });
    }
  }

  function projectionCell({ uv, depth, valid }) {
    const pixel = uv ? tuple(uv) : "—";
    const status = valid ? "有效" : (uv ? "图像越界" : "Z ≤ ε");
    return '<td><span>' + pixel + '</span><small data-valid="' + valid + '">Z ' +
      number(depth) + ' m · ' + status + '</small></td>';
  }

  function rayCell({ point, valid }) {
    return '<td><span>' + tuple(point) + '</span><small data-valid="' + valid + '">' +
      (valid ? "ROI 内" : "ROI 外") + '</small></td>';
  }

  function renderTables(state) {
    const { queryViews, rayViews, pillarViews } = state;
    get("mv-query-results").innerHTML = fixture.queries.map(({ id, point }, j) =>
      '<tr><th scope="row">' + id + '</th><td>' + tuple(point) + '</td>' +
      queryViews.map(view => projectionCell(view[j])).join("") + '</tr>'
    ).join("");
    get("mv-ray-results").innerHTML = ["P0 观测", "主点"].map((ray, i) => fixture.depths.map((depth, j) =>
      '<tr><th scope="row">' + ray + '</th><td>' + depth + '</td>' +
      rayViews.map(view => rayCell(view[i][j])).join("") + '</tr>'
    ).join("")).join("");
    get("mv-pillar-results").innerHTML = fixture.pillars.map(({ id }, i) => fixture.heights.map((z, j) =>
      '<tr><th scope="row">' + id + '</th><td>' + z + '</td>' +
      pillarViews.map(view => projectionCell(view[i][j])).join("") + '</tr>'
    ).join("")).join("");
  }

  function render() {
    const mode = document.querySelector('input[name="mv-method"]:checked').value;
    const yaw = Number(slider.value);
    const state = solve(fixture, yaw);
    const [modeNote, caption, legend] = modes[mode];
    const [du, dv] = state.pixelOffset;
    const [dx, dy, dz] = state.liftOffset.map(value => value * 100);
    get("mv-mode-note").textContent = modeNote;
    get("mv-world-caption").textContent = caption;
    get("mv-legend").textContent = legend;
    get("mv-yaw-value").textContent = signed(yaw, 1) + "°";
    get("mv-pixel-error").textContent = number(state.pixelError) + " px";
    get("mv-pixel-delta").textContent = "Δu " + signed(du) + " px · Δv " + signed(dv) + " px";
    get("mv-position-error").textContent = number(state.liftError * 100, 2) + " cm";
    get("mv-position-delta").textContent = "Δx " + signed(dx, 2) + " cm · Δy " + signed(dy, 2) + " cm · Δz " + signed(dz, 2) + " cm";
    drawWorld(state, mode);
    drawImage(state, mode, 0);
    drawImage(state, mode, 1);
    renderTables(state);
  }

  slider.addEventListener("input", render);
  document.querySelectorAll('input[name="mv-method"]').forEach(control => control.addEventListener("change", render));
  get("mv-example").addEventListener("click", () => { slider.value = "0.5"; render(); });
  get("mv-reset").addEventListener("click", () => { slider.value = "0"; render(); });
  document.addEventListener("studythemechange", render);
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", render);
  render();
})();
