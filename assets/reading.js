(() => {
  "use strict";

  const study = window.PaperStudy;
  const entry = study.byId.get(document.body.dataset.entry);
  const content = document.querySelector("main");
  if (!entry || !content) return;

  const { escape, tracks, guides, byId, groups } = study;
  const guide = guides[entry.id] || {};
  const illustration = window.PAPER_ILLUSTRATIONS?.[entry.id];
  const track = tracks[entry.track];
  const neighbors = groups.find(group => group.id === entry.track).entries;
  const position = neighbors.indexOf(entry);
  const chapters = [...content.querySelectorAll("section[id]")].map(section => {
    const header = section.querySelector("h2");
    if (!header) return null;
    const label = header.textContent.trim().replace(/^\d{2}\s*/, "").replace(/\s+/g, " ");
    return { id: section.id, label };
  }).filter(Boolean);
  const firstChapter = chapters[0];
  if (illustration) chapters.unshift({ id: "reading-illustration", label: "图解与自测" });
  const legacyHero = [...document.querySelectorAll(".hero")].find(element => element.querySelector("h1"));
  const originalTitle = (() => {
    const title = legacyHero?.querySelector("h1");
    if (!title) return "";
    const copy = title.cloneNode(true);
    copy.querySelectorAll(".en, .subtitle, small").forEach(node => node.remove());
    return copy.textContent.replace(/\s+/g, " ").trim();
  })();

  function getSourceName(url) {
    const host = new URL(url).hostname;
    if (/(^|\.)arxiv\.org$/.test(host)) return "arXiv " + new URL(url).pathname.split("/").at(-1);
    if (host === "github.com") return "项目源码";
    if (host.includes("pytorch.org") || host.includes("nvidia.com") && url.includes("/cuda")) return "官方文档";
    if (host === "openreview.net" || host.includes("thecvf.com") || host.includes("ecva.net")) return "会议原文";
    return "原始资料";
  }

  const sources = [
    ...(guide.sources || []),
    ...entry.sources.map(url => [getSourceName(url), url])
  ].filter((item, index, items) => items.findIndex(other => other[1] === item[1]) === index);
  const related = [...new Set(guide.related || [neighbors[position - 1]?.id, neighbors[position + 1]?.id])].map(id => byId.get(id)).filter(Boolean);
  const crumb = `
    <div class="study-crumb"><a href="catalog.html">篇目索引</a><span aria-hidden="true">/</span>
      <a href="topic.html?track=${entry.track}">${escape(track.title)}</a></div>`;
  const wrapper = document.createElement("div");
  wrapper.className = "study-wrap study-reading-layout";
  content.before(wrapper);
  wrapper.append(content);
  content.id = "content";
  content.classList.add("study-reading");
  wrapper.style.setProperty("--track-color", track.color);

  const linkList = starting => (starting ? [{id: "reading-overview", label: "阅读导读"}] : []).concat(chapters)
    .map(({id, label}) => `<li><a href="#${escape(id)}" data-chapter="${escape(id)}">${escape(label)}</a></li>`).join("");
  const top = document.createElement("div");
  top.className = "reading-top";
  top.id = "reading-overview";
  top.innerHTML = `
    ${crumb}
    <div class="reading-title-shell">
      <div class="reading-meta"><span class="track-dot"></span><span>${escape(entry.edition)}</span><span>约 ${entry.minutes} 分钟</span></div>
      <h1>${escape(entry.title)}</h1>
      ${originalTitle && originalTitle !== entry.title ? `<p class="reading-subtitle">${escape(originalTitle)}</p>` : ""}
      ${guide.summary ? `<p class="reading-summary">${escape(guide.summary)}</p>` : ""}
      <div class="reading-actions">
        <button type="button" class="study-button secondary" data-mark="bookmarks" aria-pressed="false">收藏篇目</button>
        <button type="button" class="study-button secondary" data-mark="completed" aria-pressed="false">标为已读</button>
        ${sources.length ? '<a class="study-text-link" href="#reading-sources">原文与源码</a>' : ""}
      </div>
      <p class="reading-feedback" role="status" hidden></p>
    </div>
    <details class="mobile-outline"><summary>本篇目录</summary><ol>${linkList(false)}</ol></details>`;
  content.prepend(top);

  function renderComparison([caption, ...conditions], example) {
    if (example?.type === "matrix") {
      const { title, columns, rows } = example;
      return `<figure class="illustration-comparison illustration-matrix">
        <figcaption>${escape(title)}</figcaption>
        <table aria-label="${escape(title)}">
          <thead><tr><th scope="col">${escape(example.axis)}</th>${columns.map(column => `<th scope="col">${escape(column)}</th>`).join("")}</tr></thead>
          <tbody>${rows.map(([label, ...cells]) => `<tr><th scope="row">${escape(label)}</th>
            ${cells.map(([value, emphasis]) => `<td${emphasis ? ' class="figure-highlight"' : ""}>${escape(value)}</td>`).join("")}</tr>`).join("")}</tbody>
        </table></figure>`;
    }
    if (example?.type === "timeline") {
      return `<figure class="illustration-comparison illustration-timeline">
        <figcaption>${escape(example.title)}</figcaption>
        <ol>${example.events.map(([event, detail]) => `<li><code>${escape(event)}</code><span>${escape(detail)}</span></li>`).join("")}</ol>
      </figure>`;
    }
    return `<figure class="illustration-comparison">
      <figcaption>${escape(caption)}</figcaption>
      <dl>${conditions.map(([label, outcome]) => `
        <div><dt>${escape(label)}</dt><dd>${escape(outcome)}</dd></div>`).join("")}
      </dl>
    </figure>`;
  }

  function renderIllustration([title, steps, comparison, question, answer]) {
    const panel = document.createElement("section");
    panel.id = "reading-illustration";
    panel.className = "reading-illustration";
    panel.setAttribute("aria-labelledby", "illustration-title");
    panel.innerHTML = `
      <div class="illustration-heading">
        <h2 id="illustration-title">${escape(title)}</h2>
        ${firstChapter ? `<a class="study-text-link" href="#${escape(firstChapter.id)}">读正文 ↓</a>` : ""}
      </div>
      <figure class="illustration-mechanism" aria-label="机制示意图">
        <ol class="illustration-steps">
          ${steps.map(([symbol, name, detail]) => `
            <li>
              <span class="illustration-art" data-symbol="${escape(symbol)}" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
              <div><strong>${escape(name)}</strong><span>${escape(detail)}</span></div>
            </li>`).join("")}
        </ol>
      </figure>
      ${renderComparison(comparison, window.PAPER_FIGURE_EXAMPLES?.[entry.id])}
      <details class="illustration-check">
        <summary>${escape(question)}</summary>
        <p>${escape(answer)}</p>
      </details>`;
    return panel;
  }
  const illustrationPanel = illustration ? renderIllustration(illustration) : null;
  if (illustrationPanel) top.after(illustrationPanel);

  const chaptersRail = document.createElement("aside");
  chaptersRail.className = "reading-outline";
  chaptersRail.innerHTML = `<div class="reading-sticky"><p>本篇目录</p><nav aria-label="本篇章节"><ol>${linkList(true)}</ol></nav></div>`;
  wrapper.append(chaptersRail);
  const trackRail = document.createElement("aside");
  trackRail.className = "reading-track";
  const suggested = [neighbors[position-1], entry, neighbors[position+1]].filter(Boolean);
  trackRail.innerHTML = `
    <div class="reading-sticky">
      <p><span class="track-dot"></span> ${escape(track.title)}</p>
      <nav aria-label="专题相邻篇目"><ul>
        ${suggested.map(paper => `<li><a href="${paper.id}.html"${paper === entry ? ' aria-current="page"' : ''}>${escape(paper.title)}</a></li>`).join("")}
      </ul></nav>
      <a class="study-text-link" href="topic.html?track=${entry.track}">返回专题</a>
    </div>`;
  wrapper.prepend(trackRail);

  const question = guide.question || track.question;
  const note = document.createElement("div");
  note.className = "study-note";
  note.innerHTML = `
    <div class="note-question"><strong>读前问题</strong><p>${escape(question)}</p></div>
    ${guide.check ? `<p class="note-check"><strong>动手核对</strong> ${escape(guide.check)}</p>` : ""}
    ${guide.diagram ? `<figure class="note-figure"><ol>${guide.diagram.map(([title, label]) => `<li><strong>${escape(title)}</strong><span>${escape(label)}</span></li>`).join("")}</ol><figcaption>方法流程示意</figcaption></figure>` : ""}
    ${guide.sections?.map(({title, body, formula, code}) => `
      <div class="note-detail"><h2>${escape(title)}</h2>
      ${formula ? `<p class="note-formula">${escape(formula)}</p>` : ""}
      ${body.map(para => `<p>${escape(para)}</p>`).join("")}
      ${code ? `<pre><code class="language-python">${escape(code)}</code></pre>` : ""}</div>`).join("") || ""}
    ${guide.lab ? `<a class="study-button secondary note-lab" href="lab.html#${escape(guide.lab[0])}">${escape(guide.lab[1])}</a>` : ""}
    ${guide.experiment ? `<a class="study-button secondary note-lab" href="${escape(guide.experiment[0])}">${escape(guide.experiment[1])}</a>` : ""}
    ${guide.practice ? `<a class="study-button secondary note-lab" href="practice.html?task=${encodeURIComponent(guide.practice)}">做本节代码练习</a>` : ""}`;
  (illustrationPanel || top).after(note);

  if (legacyHero) {
    const det = document.createElement("details");
    det.className = "original-overview";
    det.innerHTML = "<summary>展开原始导读与论文信息</summary>";
    note.after(det);
    det.append(legacyHero);
    const oldHeading = legacyHero.querySelector("h1");
    const heading = document.createElement("h2");
    heading.className = "original-title";
    heading.append(...oldHeading.childNodes);
    oldHeading.replaceWith(heading);
    det.addEventListener("toggle", () => { if (det.open) window.dispatchEvent(new Event("resize")); });
  }

  const bottom = document.createElement("div");
  bottom.className = "reading-end";
  const refLabel = entry.track === "pt" || entry.track === "cuda" ? "官方文档与参考" : "原文与源码";
  bottom.innerHTML = `
    ${sources.length ? `<div class="reading-references" id="reading-sources"><h2>${refLabel}</h2>
      <ul>${sources.map(([label, href]) => `<li><a href="${escape(href)}" target="_blank" rel="noopener noreferrer">${escape(label)} <small>${escape(new URL(href).hostname)}</small></a></li>`).join("")}</ul>
    </div>` : ""}
    ${related.length ? `<div class="reading-related"><h2>继续阅读</h2><ul>${related.map(paper => `<li><a href="${paper.id}.html"><strong>${escape(paper.title)}</strong><small>${escape(paper.topic.join(" · "))}</small></a></li>`).join("")}</ul></div>` : ""}`;
  content.append(bottom);
  document.querySelectorAll("body > footer:not(#site-footer)").forEach(footer => footer.classList.add("study-original-refs"));
  for (const table of content.querySelectorAll("section:not(.reading-illustration) table")) {
    let frame = table.closest(".table-wrap, .tbl-wrap, .tblwrap, .table-scroll");
    if (!frame) {
      frame = document.createElement("div");
      table.before(frame);
      frame.append(table);
    }
    frame.classList.add("study-table");
    frame.setAttribute("role", "region");
    frame.setAttribute("aria-label", table.caption?.textContent.trim() || "可横向滚动的数据表");
    frame.tabIndex = 0;
  }
  for (const diagram of content.querySelectorAll("section :is(.arch-fig, .mm-wrap)")) {
    diagram.setAttribute("role", "region");
    diagram.setAttribute("aria-label", diagram.querySelector("figcaption, .af-t, .mm-head")?.textContent.trim() || "章节插图");
    diagram.tabIndex = 0;
  }
  document.body.classList.add("study-ready");

  // Remember the active chapter and reading actions without altering any original anchor IDs.
  const chapterLinks = [...wrapper.querySelectorAll("[data-chapter]")];
  let scheduled = false;
  function chapterChanged() {
    if (scheduled) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      let active = top.id;
      for (const {id} of chapters) {
        if (document.getElementById(id).getBoundingClientRect().top <= 155) active = id;
        else break;
      }
      chapterLinks.forEach(link => {
        if (link.dataset.chapter === active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
      const track = document.getElementById("study-progress-bar");
      const scrollable = document.documentElement.scrollHeight - innerHeight;
      if (track) track.style.transform = `scaleX(${scrollable > 0 ? Math.min(1, Math.max(0, scrollY / scrollable)) : 0})`;
    });
  }
  window.addEventListener("scroll", chapterChanged, { passive: true });
  window.addEventListener("resize", chapterChanged);
  const mobile = top.querySelector(".mobile-outline");
  mobile.addEventListener("click", event => {
    if (event.target.closest("[data-chapter]")) mobile.open = false;
  });

  // Restore explicit reader settings on the same origin.
  study.saveState({ last: entry.id });
  const actions = [...top.querySelectorAll("[data-mark]")];
  const feedback = top.querySelector(".reading-feedback");
  const labels = {
    bookmarks: ["收藏篇目", "已收藏"], completed: ["标为已读", "已读"]
  };
  function syncLabels() {
    const state = study.loadState();
    for (const button of actions) {
      const kind = button.dataset.mark;
      const pressed = state[kind].includes(entry.id);
      button.setAttribute("aria-pressed", String(pressed));
      button.textContent = labels[kind][Number(pressed)];
    }
  }
  for (const button of actions) {
    button.addEventListener("click", () => {
      const kind = button.dataset.mark;
      const collection = study.loadState()[kind];
      const active = collection.includes(entry.id);
      const next = active ? collection.filter(id => id !== entry.id) : [...collection, entry.id];
      const saved = study.saveState({ [kind]: next });
      const message = saved ? (active ? "已取消" + labels[kind][1] : labels[kind][1]) : "当前浏览器无法保存阅读状态。";
      syncLabels();
      feedback.hidden = false;
      feedback.textContent = message;
    });
  }
  syncLabels();
  chapterChanged();
  if (location.hash) requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
})();
