(() => {
  "use strict";

  const close = (a, b) => Math.abs(a - b) <= 1e-9 * Math.max(1, Math.abs(a), Math.abs(b));

  const solvers = {
    "detr-assignment"({ costA, costB }) {
      let answer = Infinity, qA = -1, qB = -1;
      for (let i = 0; i < costA.length; i++) {
        for (let j = 0; j < costB.length; j++) {
          const total = costA[i] + costB[j];
          if (i !== j && total < answer) { answer = total; qA = i; qB = j; }
        }
      }
      return { answer, qA, qB, total: answer };
    },

    "bev-splat"({ origin, cell, shape, points, target }) {
      let answer = 0, outside = 0, retained = 0;
      for (const [x, y, weight] of points) {
        const col = Math.floor((x - origin[0]) / cell);
        const row = Math.floor((y - origin[1]) / cell);
        if (col < 0 || col >= shape[0] || row < 0 || row >= shape[1]) { outside += weight; continue; }
        retained += weight;
        if (col === target[0] && row === target[1]) answer += weight;
      }
      return { answer, pooled: answer, retained, outside };
    },

    bellman({ gamma, probability, prize, immediate }) {
      const go = gamma * probability * prize;
      const stop = immediate;
      const answer = Math.abs(go - stop) <= 1e-9 ? "tie" : go > stop ? "go" : "stop";
      return { answer, go, stop, policyValue: (go + stop) / 2 };
    },

    "dqn-target"({ reward, gamma, nextQ, currentQ, action, terminated, truncated }, rule) {
      const bootstrap = Number(!(terminated || (rule === "combined" && truncated)));
      const target = reward + gamma * bootstrap * Math.max(...nextQ);
      const chosenQ = currentQ[action];
      return { answer: target, target, chosenQ, bootstrap, tdError: target - chosenQ };
    },

    "gae-mask"(data, rule) {
      const { reward, value, nextValue, gamma, lambda, nextAdvantage, terminated, truncated } = data;
      const ended = terminated || truncated;
      const bootstrap = Number(!(rule === "combined" ? ended : terminated));
      const carry = Number(!(rule === "terminated-only" ? terminated : ended));
      const delta = reward + gamma * bootstrap * nextValue - value;
      const advantage = delta + gamma * lambda * carry * nextAdvantage;
      return { answer: advantage, bootstrap, carry, delta, advantage, target: value + advantage };
    },

    "tensor-stride"({ offset: baseOffset, strides, index }) {
      const offset = index.reduce((sum, value, axis) => sum + value * strides[axis], baseOffset);
      return { answer: offset, offset, baseOffset };
    },

    "cuda-sector"({ lanes, stride, offset, elementBytes, sectorBytes }) {
      const bytes = new Set();
      const sectors = new Set();
      for (let lane = 0; lane < lanes; lane++) {
        const address = (offset + lane * stride) * elementBytes;
        for (let byte = address; byte < address + elementBytes; byte++) {
          bytes.add(byte);
          sectors.add(Math.floor(byte / sectorBytes));
        }
      }
      return { answer: sectors.size, sectors: sectors.size, uniqueBytes: bytes.size,
        sectorBytes: sectors.size * sectorBytes };
    },

    "camera-projection"({ point: [x, y, z], intrinsics: [fx, fy, cx, cy], size: [width, height] }) {
      if (z <= 0) return { answer: "behind", u: null, v: null, depth: z };
      const u = fx * x / z + cx;
      const v = fy * y / z + cy;
      const visible = 0 < u && u < width && 0 < v && v < height;
      return { answer: visible ? "visible" : "outside", u, v, depth: z };
    },

    "gaussian-alpha"({ nearAlpha, farAlpha }) {
      const farWeight = (1 - nearAlpha) * farAlpha;
      return { answer: farWeight, nearWeight: nearAlpha, farWeight,
        transmittance: (1 - nearAlpha) * (1 - farAlpha) };
    },

    "mean-flow"({ base, curvature, time, targetTime }) {
      const zt = base + curvature * time ** 2;
      const average = curvature * (time + targetTime);
      const instant = 2 * curvature * time;
      const gap = time - targetTime;
      const target = zt - gap * average;
      return { answer: target, target, average, instant, euler: zt - gap * instant };
    }
  };

  function solve(taskId, data, rule = "split") {
    return solvers[taskId](data, rule);
  }

  function matches(answer, expected) {
    if (typeof expected !== "number") return answer === expected;
    return typeof answer === "number" && Number.isFinite(answer) &&
      Math.abs(answer - expected) <= 1e-6 * Math.max(1, Math.abs(expected));
  }

  function maskChecks(cases, rule) {
    return cases.map(test => {
      const actual = solve("gae-mask", test.input, rule);
      const reference = solve("gae-mask", test.input);
      return { label: test.label, actual, reference,
        passed: actual.bootstrap === reference.bootstrap && actual.carry === reference.carry &&
          close(actual.advantage, reference.advantage) };
    });
  }

  window.PaperPracticeEngine = { solve, matches, maskChecks };
})();
