(() => {
  "use strict";
  const byId = (id) => document.getElementById(id);
  const age = byId("rv-age");
  const speed = byId("rv-speed");
  const depth = byId("rv-depth");
  const plot = byId("rv-plot");
  const uveHz = 18;
  const videoFps = 36;
  const clipFrames = 8;
  const nominalUveCycles = 4;
  const focalPx = 400;
  const plotLimitPx = 120;
  const duration = (count, rate) => 1000 * count / rate;
  const timing = {
    uve: duration(1, uveHz), video: duration(1, videoFps),
    clip: duration(clipFrames, videoFps), window: duration(nominalUveCycles, uveHz),
  };

  for (const [key, value] of Object.entries(timing)) {
    byId("rv-timing-" + key).textContent = value.toFixed(1) + " ms";
  }

  function update() {
    const ageMs = age.valueAsNumber;
    const lateralMps = speed.valueAsNumber;
    const depthM = depth.valueAsNumber;
    const displacement = lateralMps * ageMs / 1000;
    const shiftPx = focalPx * displacement / depthM;
    byId("rv-age-value").textContent = ageMs + " ms";
    byId("rv-speed-value").textContent = lateralMps.toFixed(1) + " m/s";
    byId("rv-depth-value").textContent = depthM.toFixed(0) + " m";
    byId("rv-distance").textContent = displacement.toFixed(3) + " m";
    byId("rv-drift").textContent = shiftPx.toFixed(1) + " px";
    plot.style.setProperty("--rv-position", (50 + shiftPx * 50 / plotLimitPx) + "%");
  }

  [age, speed, depth].forEach(control => control.addEventListener("input", update));
  update();
})();
