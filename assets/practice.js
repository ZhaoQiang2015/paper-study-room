(() => {
  "use strict";

  const tasks = window.PAPER_PRACTICE_TASKS;
  const cases = window.PAPER_PRACTICE_CASES;
  const { solve, matches, maskChecks } = window.PaperPracticeEngine;
  const { tracks, escape } = window.PaperStudy;
  const byId = new Map(tasks.map(task => [task.id, task]));
  const query = new URLSearchParams(location.search);
  const get = id => document.getElementById(id);
  const maskMistakes = {
    combined: "共用回合结束掩码时，超时处的价值自举也被切断了。",
    "terminated-only": "共用 terminated 掩码时，优势会沿超时边界进入下一回合。",
  };
  const mistakeHints = {
    "gae-mask": answer => maskMistakes[answer],
    "dqn-target": (answer, input) => !input.terminated && input.truncated && matches(answer, input.reward)
      ? "你的结果只保留了奖励。这个超时案例仍可从真实后继状态自举。" : "",
    "tensor-stride": (answer, input, result) => input.offset && matches(answer, result.offset - input.offset)
      ? "这个偏移是从视图首元素算的。再加上 storage_offset，就能定位到整个 storage。" : "",
    "gaussian-alpha": (answer, input) => matches(answer, input.farAlpha)
      ? "这个值等于后层的原始 α。把它乘上经过前层后剩余的透射率。" : "",
    "mean-flow": (answer, _input, result) => matches(answer, result.euler)
      ? "这个值对应端点瞬时速度的 Euler 一步。重新使用区间平均速度计算位移。" : "",
  };
  const prefix = "paper-study-practice:";
  const intervals = [1, 3, 7];
  const dayLength = 86400000;
  const fallback = new Map();
  const unsaved = new Set();

  function today() {
    const now = new Date();
    return Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / dayLength);
  }

  function dayLabel(day) {
    return new Date(day * dayLength).toISOString().slice(0, 10);
  }

  function read(key) {
    if (unsaved.has(key)) return fallback.get(key);
    try {
      const value = localStorage.getItem(prefix + key);
      return value === null ? fallback.get(key) : JSON.parse(value);
    } catch {
      return fallback.get(key);
    }
  }

  function write(key, value) {
    fallback.set(key, value);
    try {
      localStorage.setItem(prefix + key, JSON.stringify(value));
      unsaved.delete(key);
    } catch {
      unsaved.add(key);
    }
  }

  function record(id) {
    const data = read(id);
    return {
      attempts: Number.isInteger(data?.attempts) && data.attempts > 0 ? data.attempts : 0,
      level: Number.isInteger(data?.level) && data.level >= 0 && data.level < intervals.length ? data.level : 0,
      due: Number.isInteger(data?.due) && data.due >= 0 && data.due < 1000000 ? data.due : null,
      lastCase: data?.lastCase,
      correct: data?.correct === true,
      everPassed: data?.everPassed === true,
      note: typeof data?.note === "string" ? data.note.slice(0, 600) : "",
    };
  }

  function recordAnswer(id, caseId, correct) {
    const prior = record(id);
    const day = today();
    let { level, due } = prior;
    if (!correct || !prior.correct || due === null) {
      level = 0;
      due = day + intervals[0];
    } else if (due <= day) {
      level = Math.min(intervals.length - 1, level + 1);
      due = day + intervals[level];
    }
    write(id, { ...prior, level, due, lastCase: caseId, correct,
      everPassed: prior.everPassed || correct, attempts: prior.attempts + 1 });
  }

  function recommendations() {
    const rows = tasks.map(task => ({ task, progress: record(task.id) }));
    const day = today();
    const due = rows.filter(({ progress }) => progress.due !== null && progress.due <= day)
      .sort((a, b) => a.progress.due - b.progress.due);
    const unfinished = rows.find(({ progress }) => !progress.everPassed && !progress.attempts) ||
      rows.find(({ progress }) => !progress.correct);
    return { due, next: due[0]?.task || unfinished?.task,
      completed: rows.filter(({ progress }) => progress.everPassed).length };
  }

  const recommended = recommendations();
  const resume = byId.get(read("last"));
  const task = byId.get(query.get("task")) ||
    tasks.find(chapter => chapter.track === query.get("track")) ||
    recommended.due[0]?.task || resume || recommended.next || tasks[0];
  const currentCases = cases[task.id];
  const prior = record(task.id);
  const priorIndex = currentCases.findIndex(item => item.id === prior.lastCase);
  let activeIndex = priorIndex < 0 ? 0 : priorIndex;
  if (prior.due !== null && prior.due <= today()) activeIndex = (activeIndex + 1) % currentCases.length;
  const maskTask = task.id === "gae-mask";
  write("last", task.id);

  const href = id => "practice.html?task=" + encodeURIComponent(id);
  const navTitle = chapter => escape(tracks[chapter.track].title);
  const valueLabel = value => {
    if (value === null) return "未投影";
    if (Array.isArray(value)) return "(" + value.map(valueLabel).join(", ") + ")";
    if (typeof value === "number") return String(Number(value.toFixed(6)));
    return String(value);
  };

  function statusFor(progress) {
    if (progress.due !== null && progress.due <= today()) return "待复测";
    if (!progress.attempts) return "待练";
    return progress.correct ? "已通过" : "待巩固";
  }

  function renderProgress() {
    const { due, next, completed } = recommendations();
    const focus = next || task;
    const action = focus === task ? "#practice-work" : href(focus.id);
    const other = resume && resume !== focus ? `<a class="study-text-link" href="${href(resume.id)}">继续上次练习</a>` : "";
    get("practice-overview").innerHTML = `
      <div class="pr-recommend">
        <span>${due.length ? "今日优先复测" : next ? "今日建议" : "继续加练"}</span>
        <strong>${escape(focus.title)}</strong>
        <div class="pr-links"><a class="study-button primary" href="${action}">${due.length ? "打开复测" : "开始练习"}</a>${other}</div>
      </div>
      <dl class="pr-stats">
        <div><dt>待复测</dt><dd>${due.length}</dd></div>
        <div><dt>已通过章节</dt><dd>${completed} / ${tasks.length}</dd></div>
      </dl>`;
    const groups = [...new Set(tasks.map(chapter => chapter.track))];
    get("practice-index").innerHTML = groups.map(group => `<div class="pr-group">
      <h3>${escape(tracks[group].title)}</h3>
      <ul>${tasks.filter(chapter => chapter.track === group).map(chapter => {
        const progress = record(chapter.id);
        const current = chapter === task ? ' aria-current="page"' : "";
        return `<li><a href="${href(chapter.id)}"${current}><strong>${escape(chapter.title)}</strong>
          <small>${statusFor(progress)}</small></a></li>`;
      }).join("")}</ul>
    </div>`).join("");
    const board = get("practice-record");
    if (board) {
      const current = record(task.id);
      board.textContent = current.due === null
        ? "初练后安排隔天复测。复测通过后，间隔递增到 3 天和 7 天。"
        : `已作答 ${current.attempts} 次 · 下次复测 ${dayLabel(current.due)}`;
      if (unsaved.has(task.id)) board.textContent += " · 浏览器无法保存，记录仅保留在当前页面";
    }
  }

  function answerField() {
    if (!task.choices) {
      return `<label class="pr-answer-label" for="practice-number">${escape(task.question)}</label>
        <input id="practice-number" name="prediction" class="pr-number" type="number" step="any" inputmode="decimal" required>`;
    }
    return `<fieldset class="pr-choices"><legend>${escape(task.question)}</legend>
      ${task.choices.map(([value, label]) => `<label>
        <input type="radio" name="prediction" value="${escape(value)}" required>
        <span>${escape(label)}</span></label>`).join("")}</fieldset>`;
  }

  get("practice-work").innerHTML = `
    <header class="pr-task-head">
      <p class="pr-task-meta">${navTitle(task)} · 约 ${task.minutes} 分钟</p>
      <h2 id="practice-title">${escape(task.title)}</h2>
      <p>${escape(task.objective)}</p>
    </header>
    <div class="pr-case-top">
      <label for="practice-case">实验案例</label>
      <select id="practice-case">${currentCases.map((item, index) =>
        `<option value="${index}">${escape(item.label)}</option>`).join("")}</select>
      <button type="button" id="practice-next" class="study-button secondary">换一道</button>
    </div>
    <p class="pr-prompt">${escape(task.prompt)}</p>
    <dl id="practice-inputs" class="pr-inputs"></dl>
    <form id="practice-form">
      ${answerField()}
      <details class="pr-hint"><summary>查看提示</summary><p>${escape(task.hint)}</p></details>
      <button type="submit" class="study-button primary">运行验证</button>
    </form>
    <section id="practice-result" class="pr-result" aria-label="验证结果" aria-live="polite" hidden></section>
    <details class="pr-source" id="practice-source">
      <summary>源码走读与改动练习</summary>
      <p>${escape(task.change)}</p>
      <pre class="pr-code"><code>${escape(task.snippet)}</code></pre>
      <div class="pr-command"><code id="practice-command"></code><button id="practice-copy" type="button" class="study-button secondary">复制命令</button></div>
      <p class="pr-copy-status" id="practice-copy-status" role="status"></p>
      <div class="pr-links"><a href="experiments/practice_tasks.py" download>下载 Python 源码</a><a href="experiments/practice_cases.js" download>下载共用测试数据</a></div>
      <p class="pr-soft">两个文件放在同一目录。使用 Python 3.9 或以上版本，算例仅用标准库。</p>
    </details>
    <section class="pr-notes" aria-labelledby="practice-journal">
      <h3 id="practice-journal">记录一下为什么</h3>
      <label for="practice-note">一句话写下你用到的推理或卡住的地方</label>
      <textarea id="practice-note" rows="2" maxlength="600"></textarea>
      <div class="pr-links"><button type="button" id="practice-save" class="study-button secondary">保存笔记</button><span id="practice-note-status" role="status"></span></div>
      <p id="practice-record" class="pr-soft"></p>
    </section>
    <div class="pr-links pr-reading">${task.links.map(([label, url]) =>
      `<a href="${escape(url)}">${escape(label)}</a>`).join("")}</div>`;

  const select = get("practice-case");
  const form = get("practice-form");
  const resultPanel = get("practice-result");
  const note = get("practice-note");
  get("practice-chapters").open = matchMedia("(min-width: 830px)").matches;
  select.value = String(activeIndex);
  note.value = prior.note;

  function updateCase() {
    const current = currentCases[activeIndex];
    get("practice-inputs").innerHTML = Object.entries(task.fields).map(([key, label]) =>
      `<div><dt>${escape(label)}</dt><dd>${escape(valueLabel(current.input[key]))}</dd></div>`).join("");
    get("practice-command").textContent = `python3 experiments/practice_tasks.py ${task.id} --case ${current.id}`;
    for (const input of form.querySelectorAll("input")) {
      if (input.type === "radio") input.checked = false;
      else input.value = "";
    }
    form.querySelector(".pr-hint").open = false;
    resultPanel.hidden = true;
    resultPanel.textContent = "";
    get("practice-copy-status").textContent = "";
  }

  function maskTable(checks) {
    return `<div class="pr-scroll" role="region" aria-label="掩码边界对照" tabindex="0">
      <table><thead><tr><th scope="col">边界</th><th scope="col">所选 b / c</th><th scope="col">所选 Â</th><th scope="col">参考 Â</th><th scope="col">验证</th></tr></thead>
      <tbody>${checks.map(({ label, actual, reference, passed }) => `<tr>
        <th scope="row">${escape(label)}</th><td>${actual.bootstrap} / ${actual.carry}</td>
        <td>${valueLabel(actual.advantage)}</td><td>${valueLabel(reference.advantage)}</td><td>${passed ? "通过" : "有偏差"}</td></tr>`).join("")}</tbody></table>
    </div>`;
  }

  form.addEventListener("submit", event => {
    event.preventDefault();
    const raw = new FormData(form).get("prediction");
    const answer = task.choices ? raw : get("practice-number").valueAsNumber;
    if (raw === null || raw === "" || (!task.choices && !Number.isFinite(answer))) return;
    const current = currentCases[activeIndex];
    const expected = solve(task.id, current.input);
    const checks = maskTask ? maskChecks(currentCases, answer) : [];
    const correct = maskTask ? checks.every(check => check.passed) : matches(answer, expected.answer);
    const explanation = correct ? task.explanation : mistakeHints[task.id]?.(answer, current.input, expected) || task.hint;
    const choiceLabel = key => task.choices.find(([value]) => value === key)?.[1] || key;
    const outcome = maskTask ? `${checks.filter(check => check.passed).length} / ${checks.length} 通过`
      : `你的预测 ${escape(valueLabel(task.choices ? choiceLabel(answer) : answer))} · 计算结果 ${escape(valueLabel(task.choices ? choiceLabel(expected.answer) : expected.answer))}`;
    resultPanel.dataset.outcome = correct ? "pass" : "retry";
    resultPanel.innerHTML = `<h3>${correct ? "验证通过" : "再核对一下"}</h3>
      <p class="pr-outcome">${outcome}</p>
      ${maskTask ? maskTable(checks) + "<p class=\"pr-soft\">当前案例的参考结果</p>" : ""}
      <dl class="pr-metrics">${Object.entries(task.metrics).map(([key, label]) =>
        `<div><dt>${escape(label)}</dt><dd>${escape(valueLabel(expected[key]))}</dd></div>`).join("")}</dl>
      <p>${escape(explanation)}</p>
      ${correct ? "" : `<p><a href="${escape(task.links[0][1])}">回读 · ${escape(task.links[0][0])}</a></p>
        <details><summary>展开解析</summary><p>${escape(task.explanation)}</p></details>`}`;
    resultPanel.hidden = false;
    recordAnswer(task.id, current.id, correct);
    renderProgress();
  });

  select.addEventListener("change", () => {
    activeIndex = Number(select.value);
    updateCase();
  });
  get("practice-next").addEventListener("click", () => {
    activeIndex = (activeIndex + 1) % currentCases.length;
    select.value = String(activeIndex);
    updateCase();
    select.focus();
  });
  get("practice-save").addEventListener("click", () => {
    write(task.id, { ...record(task.id), note: note.value.trim() });
    get("practice-note-status").textContent = unsaved.has(task.id) ? "已记录在当前页面" : "已保存";
    renderProgress();
  });
  get("practice-copy").addEventListener("click", async () => {
    const command = get("practice-command");
    let copied = false;
    try {
      await navigator.clipboard.writeText(command.textContent);
      copied = true;
    } catch {
      const range = document.createRange();
      range.selectNodeContents(command);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      try { copied = document.execCommand("copy"); } catch {}
      if (copied) selection.removeAllRanges();
    }
    get("practice-copy-status").textContent = copied ? "已复制命令" : "命令已选中，可手动复制";
  });
  window.addEventListener("storage", event => {
    if (event.key?.startsWith(prefix)) renderProgress();
  });
  updateCase();
  renderProgress();
})();
