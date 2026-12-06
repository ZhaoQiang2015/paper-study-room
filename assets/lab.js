(() => {
  "use strict";
  const read = id => document.getElementById(id);
  const number = id => Number(read(id).value);
  const show = (id, value) => { read(id).textContent = value; };
  const format = new Intl.NumberFormat("zh-CN");
  const noise = "#6178ea";
  const flow = "#22a38b";

  function attention() {
    const side = number("resolution");
    const queries = number("queries");
    const samples = number("samples");
    const spatial = side ** 2;
    show("resolution-value", side);
    show("queries-value", queries);
    show("samples-value", samples);
    show("spatial-size", `S = ${side} × ${side} = ${format.format(spatial)} 个空间 token`);
    const values = [
      ["编码器空间自注意力", spatial ** 2, false],
      ["解码器查询自注意力", queries ** 2, false],
      ["解码器视觉交叉注意力", queries * spatial, false],
      ["稀疏编码器空间采样", spatial * samples, true],
      ["稀疏解码器视觉采样", queries * samples, true]
    ];
    const max = Math.log10(Math.max(...values.map(([, count]) => count)));
    read("pair-chart").innerHTML = values.map(([label, count, sparse]) => `
      <div class="pair-row"><span>${label}</span><span class="pair-bar" aria-hidden="true"><i class="${sparse ? "sparse" : ""}" style="width:${100 * Math.log10(count) / max}%"></i></span>
        <strong>${format.format(count)}</strong></div>
    `).join("");
  }

  function prepare(canvas) {
    const ctx = canvas.getContext("2d");
    const styles = getComputedStyle(document.documentElement);
    const color = name => styles.getPropertyValue("--study-" + name).trim();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = color("soft");
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = color("border");
    ctx.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 26) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, canvas.height); ctx.stroke();
    }
    for (let y = 0; y < canvas.height; y += 26) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(canvas.width, y); ctx.stroke();
    }
    return { ctx, color };
  }
  function stroke(ctx, points, color, width = 2) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function dot(ctx, x, y, color, r = 6) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
  function label(ctx, x, y, text, color) {
    ctx.font = '650 20px "PingFang SC", "Microsoft YaHei", system-ui';
    ctx.fillStyle = color;
    ctx.fillText(text, x, y);
  }

  function projection() {
    const worldX = number("position-x");
    const worldZ = number("position-z");
    const yaw = number("camera-yaw");
    const angle = yaw * Math.PI / 180;
    const cameraX = Math.cos(angle) * worldX - Math.sin(angle) * worldZ;
    const cameraZ = Math.sin(angle) * worldX + Math.cos(angle) * worldZ;
    const u = cameraZ > 1e-8 ? 320 + 400 * cameraX / cameraZ : NaN;
    const v = 180;
    const visible = u >= 0 && u < 640;
    show("position-x-value", `${worldX.toFixed(2)} m`);
    show("position-z-value", `${worldZ.toFixed(2)} m`);
    show("camera-yaw-value", `${yaw}°`);
    const state = Number.isNaN(u) ? "参考点在相机后方或相机平面上" :
      `(u, v) = (${u.toFixed(1)}, ${v.toFixed(1)}) px · ${visible ? "投影落在图像内" : "投影落在图像外"}`;
    show("projection-value", `Xc = ${cameraX.toFixed(2)} m · Zc = ${cameraZ.toFixed(2)} m · ${state}`);
    const { ctx, color } = prepare(read("projection-plot"));
    const topView = (x, z) => [180 + x * 9, 275 - z * 9];
    const cam = topView(0, 0);
    const halfFov = Math.atan(320 / 400);
    const ray = phi => topView(19 * Math.sin(phi), 19 * Math.cos(phi));
    const bounds = [ray(angle - halfFov), ray(angle + halfFov)];
    ctx.beginPath();
    ctx.moveTo(...cam); ctx.lineTo(...bounds[0]); ctx.lineTo(...bounds[1]); ctx.closePath();
    ctx.fillStyle = "#6178ea2a"; ctx.fill();
    stroke(ctx, [bounds[0], cam, bounds[1]], noise, 2.5);
    ctx.setLineDash([5, 4]);
    stroke(ctx, [cam, ray(angle)], noise);
    ctx.setLineDash([]);
    stroke(ctx, [cam, topView(worldX, worldZ)], color("muted"));
    dot(ctx, ...cam, noise);
    dot(ctx, ...topView(worldX, worldZ), visible ? flow : "#cf6978", 8);
    const [imageX, imageY, imageW, imageH] = [392, 100, 320, 180];
    ctx.fillStyle = color("panel");
    ctx.fillRect(imageX, imageY, imageW, imageH);
    ctx.lineWidth = 2;
    ctx.strokeStyle = color("muted");
    ctx.strokeRect(imageX, imageY, imageW, imageH);
    stroke(ctx, [[imageX, imageY + 90], [imageX + 320, imageY + 90]], color("border"));
    stroke(ctx, [[imageX + 160, imageY], [imageX + 160, imageY + 180]], color("border"));
    if (visible) dot(ctx, imageX + u / 2, imageY + v / 2, flow, 8);
    label(ctx, 25, 37, "俯视截面", color("ink"));
    label(ctx, imageX, 37, "图像平面", color("ink"));
  }

  function diffusion() {
    const t = number("time");
    const clean = [-1.65, -.7];
    const epsilon = [1.05, 1.35];
    const ddpm = p => clean.map((x, i) => Math.cos(p * Math.PI / 2) * x + Math.sin(p * Math.PI / 2) * epsilon[i]);
    const line = p => clean.map((x, i) => (1 - p) * x + p * epsilon[i]);
    const toCanvas = ([x, y]) => [378 + x * 133, 217 - y * 108];
    const positions = [ddpm(t), line(t)];
    const record = pair => `(${pair.map(x => x.toFixed(2)).join(", ")})`;
    show("time-value", t.toFixed(2));
    show("diffusion-value", `ᾱ=${(Math.cos(t * Math.PI / 2) ** 2).toFixed(3)} · 扩散 ${record(positions[0])} · 线性 ${record(positions[1])}`);
    const { ctx, color } = prepare(read("diffusion-plot"));
    stroke(ctx, [[46, 217], [714, 217]], color("muted"), 1);
    stroke(ctx, [[378, 40], [378, 359]], color("muted"), 1);
    stroke(ctx, Array.from({ length: 61 }, (_, i) => toCanvas(ddpm(i / 60))), noise, 3);
    stroke(ctx, [toCanvas(clean), toCanvas(epsilon)], flow, 3);
    dot(ctx, ...toCanvas(clean), color("ink"), 5.5);
    dot(ctx, ...toCanvas(epsilon), color("ink"), 5.5);
    dot(ctx, ...toCanvas(positions[0]), noise, 8);
    dot(ctx, ...toCanvas(positions[1]), flow, 7);
    label(ctx, 85, 328, "数据 x₀", color("ink"));
    label(ctx, 531, 63, "噪声 ε", color("ink"));
  }

  for (const [ids, update] of [
    [["resolution", "queries", "samples"], attention],
    [["position-x", "position-z", "camera-yaw"], projection],
    [["time"], diffusion]
  ]) {
    ids.forEach(id => read(id).addEventListener("input", update));
    update();
  }
  document.addEventListener("studythemechange", () => { projection(); diffusion(); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => { projection(); diffusion(); });
})();
