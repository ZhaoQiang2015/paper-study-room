(() => {
  "use strict";
  const { scenario, composite } = window.SlamGsMath;
  const find = (id) => document.getElementById(id);
  const camera = find("gs-camera");
  const shift = find("gs-shift");
  const order = find("gs-order");
  const canvas = find("gs-image");
  const context = canvas.getContext("2d");
  const source = document.createElement("canvas");
  source.width = canvas.width / 2;
  source.height = canvas.height / 2;
  const sourceContext = source.getContext("2d");
  const frame = sourceContext.createImageData(source.width, source.height);
  const colors = ["#ffb191", "#8dd7ff", "#b4ef9f"];
  let model;
  let pending = false;

  function draw() {
    const pixel = [0, 0, 0];
    let p = 0;
    for (let y = 0; y < source.height; y += 1) {
      for (let x = 0; x < source.width; x += 1) {
        composite(model.layers, 2 * x + 1, 2 * y + 1, pixel);
        frame.data[p++] = pixel[0] * 255;
        frame.data[p++] = pixel[1] * 255;
        frame.data[p++] = pixel[2] * 255;
        frame.data[p++] = 255;
      }
    }
    sourceContext.putImageData(frame, 0, 0);
    context.drawImage(source, 0, 0, canvas.width, canvas.height);

    context.lineWidth = 1.2;
    for (const [i, point] of model.projected.entries()) {
      if (!point.overlap) continue;
      const [major, minor, angle] = point.ellipse;
      context.strokeStyle = colors[i];
      context.setLineDash([4, 5]);
      context.beginPath();
      context.ellipse(...point.uv, 2 * major, 2 * minor, angle, 0, 2 * Math.PI);
      context.stroke();
    }
    context.setLineDash([]);

    const [u, v] = model.observed;
    const [predictedU, predictedV] = model.projected[0].uv;
    context.strokeStyle = "#fff";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(u - 8, v);
    context.lineTo(u + 8, v);
    context.moveTo(u, v - 8);
    context.lineTo(u, v + 8);
    context.moveTo(u, v);
    context.lineTo(predictedU, predictedV);
    context.stroke();
    context.fillStyle = colors[0];
    context.beginPath();
    context.arc(predictedU, predictedV, 4, 0, 2 * Math.PI);
    context.fill();
  }

  const decimal = (n, digits = 2) => Number(n.toFixed(digits)).toFixed(digits);
  const vector = (items, digits = 2) => "(" + items.map((n) => decimal(n, digits)).join(", ") + ")";

  function update() {
    pending = false;
    model = scenario(camera.value, Number(shift.value), order.value === "reverse");
    find("gs-shift-value").textContent = decimal(model.shift) + " m";
    find("gs-observed").textContent = vector(model.observed);
    find("gs-residual").textContent = vector(model.residual) + " px";
    find("gs-jac").textContent = decimal(model.du_dshift) + " px/m";
    find("gs-rgb").textContent = vector(model.pixel.rgb, 3);
    find("gs-t").textContent = decimal(model.pixel.transmittance, 3);
    find("gs-layers").textContent = model.pixel.layers.map(({ id }) => id).join(" → ");
    find("gs-rgb-swatch").style.backgroundColor = "rgb(" + model.pixel.rgb.map(x => Math.round(x * 255)).join(",") + ")";

    const rows = model.projected.map((point) => {
      const layer = model.pixel.layers.find(({ id }) => id === point.id);
      const cells = [
        point.id, decimal(point.camera_xyz[2]), point.uv ? vector(point.uv, 1) : "—",
        point.ellipse ? vector(point.ellipse.slice(0, 2), 1) : "—",
        point.center_visible ? "中心入画" : point.overlap ? "仅外接框相交" : "剔除",
        layer ? vector([layer.alpha, layer.weight], 3) : "—",
      ];
      const row = document.createElement("tr");
      cells.forEach((value, i) => {
        const cell = document.createElement(i === 0 ? "th" : "td");
        if (i === 0) cell.scope = "row";
        cell.textContent = value;
        row.append(cell);
      });
      return row;
    });
    find("gs-layer-rows").replaceChildren(...rows);
    draw();
  }

  function schedule() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(update);
  }
  [camera, shift, order].forEach(input => input.addEventListener("input", schedule));
  find("gs-update").addEventListener("click", () => {
    // Recompute from controls in case the final slider event is still queued.
    const current = scenario(camera.value, Number(shift.value));
    shift.value = current.next_shift.toFixed(2);
    schedule();
  });
  update();
})();
