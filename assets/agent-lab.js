(() => {
  "use strict";

  const select = document.querySelector("#agent-scenario");
  if (!select || !window.AGENT_REPLAY_DATA) return;
  const data = window.AGENT_REPLAY_DATA;
  const previous = document.querySelector("#agent-previous");
  const next = document.querySelector("#agent-next");
  const timeline = document.querySelector("#agent-timeline");
  const title = document.querySelector("#agent-step-title");
  const note = document.querySelector("#agent-note");
  const payload = document.querySelector("#agent-payload");
  const stats = document.querySelector("#agent-stats");
  const description = document.querySelector("#agent-description");
  const level = { input: "输入", call: "模型", executed: "工具", rejected: "校验", reused: "复用", answer: "模型", grade: "评估" };
  let index = 0;
  let steps = [];

  function selectStep(step) {
    index = step;
    const events = data[select.value].events;
    const event = events[index];
    for (const [i, button] of steps.entries()) {
      if (i === index) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    }
    title.textContent = event.title;
    note.textContent = event.note;
    payload.textContent = JSON.stringify(event.payload, null, 2);
    payload.scrollTop = 0;
    previous.disabled = index === 0;
    next.disabled = index === events.length - 1;

    const observed = events.slice(0, index + 1);
    const counts = ["executed", "rejected", "reused"].map(kind => observed.filter(item => item.kind === kind).length);
    const progress = (index + 1) + " / " + events.length + " · 工具执行 " + counts[0] +
      " 次 · 拒绝 " + counts[1] + " 次 · 结果复用 " + counts[2] + " 次";
    if (event.kind === "grade") {
      const processPass = event.payload.call_ids_matched && event.payload.one_correct_execution;
      stats.textContent = progress + " · 过程检查" + (processPass ? "通过" : "失败") +
        " · 答案检查" + (event.payload.answer_correct ? "通过" : "失败");
    } else {
      stats.textContent = progress;
    }
  }

  function loadScenario() {
    const scenario = data[select.value];
    description.textContent = scenario.description;
    steps = scenario.events.map((event, i) => {
      const row = document.createElement("li");
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.eventKind = event.kind;
      const group = document.createElement("small");
      group.textContent = level[event.kind];
      const name = document.createElement("span");
      name.textContent = event.title;
      button.append(group, name);
      button.addEventListener("click", () => selectStep(i));
      row.append(button);
      return button;
    });
    timeline.replaceChildren(...steps.map(button => button.parentElement));
    selectStep(0);
  }

  select.addEventListener("change", loadScenario);
  previous.addEventListener("click", () => selectStep(index - 1));
  next.addEventListener("click", () => selectStep(index + 1));
  loadScenario();
})();
