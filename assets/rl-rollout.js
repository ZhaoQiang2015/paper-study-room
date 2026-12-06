(() => {
  "use strict";

  function solve(steps, gamma, lambda, boundary, rule) {
    const rows = steps.map(step => {
      const end = step.end === "boundary" ? boundary : step.end;
      const terminated = end === "terminated";
      const truncated = end === "truncated";
      const bootstrap = Number(!terminated && !(truncated && rule === "drop-bootstrap"));
      const carry = Number(!terminated && (!truncated || rule === "cross-reset"));
      const delta = step.reward + gamma * bootstrap * step.nextValue - step.value;
      return { ...step, end, bootstrap, carry, delta };
    });
    let following = 0;
    for (const row of rows.slice().reverse()) {
      row.advantage = row.delta + gamma * lambda * row.carry * following;
      row.target = row.value + row.advantage;
      following = row.advantage;
    }
    return rows;
  }

  window.RLRollout = { solve };

  const controls = document.querySelector("#rl-rollout-controls");
  if (!controls) return;
  const fixture = window.RL_ROLLOUT_FIXTURE;
  const edgeIndex = fixture.steps.findIndex(step => step.end === "boundary");
  const gamma = controls.elements.gamma;
  const lambda = controls.elements.lambda;
  const boundary = controls.elements.boundary;
  const rule = controls.elements.rule;
  const table = document.querySelector("#rl-rollout-rows");
  const baseline = document.querySelector("#rl-rollout-baseline");
  const chart = document.querySelector("#rl-advantage-plot");
  const endNames = { continue: "继续", terminated: "终止", truncated: "超时截断" };
  const ruleNames = { correct: "分开处理两个掩码", "drop-bootstrap": "超时也关闭 bootstrap", "cross-reset": "允许优势跨回合" };
  const format = value => (Math.abs(value) < 0.0000005 ? 0 : value).toFixed(5);
  const numberCell = value => "<td>" + value + "</td>";

  function render() {
    const discount = Number(gamma.value);
    const decay = Number(lambda.value);
    document.querySelector("#rl-gamma-value").value = discount.toFixed(2);
    document.querySelector("#rl-lambda-value").value = decay.toFixed(2);
    const correct = solve(fixture.steps, discount, decay, boundary.value, "correct");
    const selected = solve(fixture.steps, discount, decay, boundary.value, rule.value);
    const amplitude = Math.max(1, ...correct.map(row => Math.abs(row.advantage)), ...selected.map(row => Math.abs(row.advantage)));

    table.innerHTML = selected.map((row, t) => {
      const className = t === edgeIndex ? ' class="rl-boundary"' : "";
      return "<tr" + className + '><th scope="row">' + t + " · " + row.state + " → " + row.nextState + "</th>" +
        [endNames[row.end], row.reward, row.value, row.nextValue, row.bootstrap, row.carry, format(row.delta),
         format(row.advantage), format(row.target)].map(numberCell).join("") + "</tr>";
    }).join("");

    function bar(value) {
      const width = Math.abs(value) / amplitude * 50;
      const left = value < 0 ? 50 - width : 50;
      return '<span class="rl-plot-track" aria-hidden="true"><i style="left:' + left + "%;width:" + width + '%"></i></span>';
    }
    chart.innerHTML = selected.map((row, t) => {
      const correctBar = bar(correct[t].advantage);
      const selectedBar = bar(row.advantage);
      return '<div class="rl-plot-row"><span class="rl-plot-label">t=' + t + " · " + row.state + "</span>" +
        '<div class="rl-plot-pair"><div class="rl-plot-baseline">' + correctBar + "<span>" + format(correct[t].advantage) +
        '</span></div><div class="rl-plot-selected">' + selectedBar + "<span>" + format(row.advantage) + "</span></div></div></div>";
    }).join("");

    const edge = selected[edgeIndex];
    const offset = edge.advantage - correct[edgeIndex].advantage;
    baseline.textContent = ruleNames[rule.value] + " · t=" + edgeIndex + " 的 Â = " + format(edge.advantage) +
      "，相对正确实现 " + (offset >= 0 ? "+" : "") + format(offset) + "。";
  }

  controls.addEventListener("input", render);
  controls.addEventListener("reset", event => {
    event.preventDefault();
    gamma.value = fixture.gamma;
    lambda.value = fixture.lambda;
    boundary.value = "truncated";
    rule.value = "correct";
    render();
  });
  render();
})();
