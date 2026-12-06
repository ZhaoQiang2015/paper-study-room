(() => {
  "use strict";

  const papers = window.PAPER_CATALOG;
  const tracks = window.PAPER_TRACKS;
  const routes = window.PAPER_ROUTES;
  const guides = window.PAPER_GUIDES || {};
  const byId = new Map(papers.map(paper => [paper.id, paper]));
  const page = document.body.dataset.page;
  const params = new URLSearchParams(location.search);
  const groups = Object.entries(tracks).map(([id, track]) => ({
    id, ...track, entries: papers.filter(paper => paper.track === id)
  }));

  function escape(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[char]);
  }

  function loadState() {
    const fallback = { bookmarks: [], completed: [], last: null };
    try {
      const saved = JSON.parse(localStorage.getItem("paper-study-state"));
      if (!saved || typeof saved !== "object") return fallback;
      return {
        bookmarks: Array.isArray(saved.bookmarks) ? saved.bookmarks.filter(id => byId.has(id)) : [],
        completed: Array.isArray(saved.completed) ? saved.completed.filter(id => byId.has(id)) : [],
        last: byId.has(saved.last) ? saved.last : null
      };
    } catch {
      return fallback;
    }
  }

  function saveState(update) {
    const next = { ...loadState(), ...update };
    try {
      localStorage.setItem("paper-study-state", JSON.stringify(next));
      return next;
    } catch {
      return null;
    }
  }

  const study = { papers, tracks, routes, guides, byId, groups, escape, loadState, saveState };
  window.PaperStudy = study;

  const destinations = [
    ["home", "index.html", "学习首页"], ["catalog", "catalog.html", "篇目索引"], ["lab", "lab.html", "交互实验"], ["practice", "practice.html", "练习"]
  ];
  const iconSearch = '<span class="icon-search" aria-hidden="true"></span>';
  function mountChrome() {
    const header = document.getElementById("site-header");
    if (header) {
      header.innerHTML = `
        <div class="study-wrap site-bar">
          <a class="site-brand" href="index.html"><img src="assets/mark.svg" width="33" height="33" alt="">论文研习室</a>
          <nav class="site-links" aria-label="主导航">
            ${destinations.map(([key, href, title]) => `<a href="${href}"${key === page ? ' aria-current="page"' : ''}>${title}</a>`).join("")}
          </nav>
          <div class="site-utilities">
            <button type="button" class="bar-search" data-search aria-label="全站检索" aria-haspopup="dialog">${iconSearch}<span>搜索</span><kbd>\u2318 K</kbd></button>
            <button type="button" class="theme-toggle" id="theme-toggle" aria-label="切换深色模式"><span class="icon-theme" aria-hidden="true"></span></button>
          </div>
        </div>`;
      const button = document.getElementById("theme-toggle");
      const systemTheme = matchMedia("(prefers-color-scheme: dark)");
      function currentTheme() {
        return document.documentElement.dataset.studyTheme || (systemTheme.matches ? "dark" : "light");
      }
      function syncThemeLabel() {
        const dark = currentTheme() === "dark";
        button.setAttribute("aria-label", dark ? "切换浅色模式" : "切换深色模式");
        button.title = button.getAttribute("aria-label");
      }
      syncThemeLabel();
      systemTheme.addEventListener?.("change", syncThemeLabel);
      button.addEventListener("click", () => {
        const theme = currentTheme() === "dark" ? "light" : "dark";
        document.documentElement.dataset.studyTheme = theme;
        try { localStorage.setItem("paper-study-theme", theme); } catch {}
        syncThemeLabel();
        document.dispatchEvent(new Event("studythemechange"));
      });
      const keys = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K";
      header.querySelector("kbd").textContent = keys;
    }
    const footer = document.getElementById("site-footer");
    if (footer) {
      footer.innerHTML = `<div class="study-wrap site-bottom"><a class="site-brand" href="index.html">论文研习室</a><nav aria-label="页脚导航"><a href="catalog.html">篇目索引</a><a href="lab.html">交互实验</a><a href="practice.html">学习任务</a><a href="#content">回到顶部</a></nav></div>`;
    }
  }

  const searchable = papers.map(paper => {
    const guide = guides[paper.id];
    return {
      paper,
      title: clean(`${paper.id} ${paper.title} ${paper.edition}`),
      text: clean([paper.id, paper.title, paper.edition, tracks[paper.track].title,
        tracks[paper.track].english, ...paper.topic, ...paper.chapters,
        ...paper.sources, guide?.summary || "", guide?.keywords || ""
      ].join(" "))
    };
  });
  function clean(value) {
    return String(value).normalize("NFKC").toLowerCase().replace(/[π]/g, "pi").replace(/[·•]/g, " ");
  }

  function searched(query) {
    const words = clean(query).trim().split(/\s+/).filter(Boolean);
    if (!words.length) return papers;
    return searchable
      .filter(item => words.every(word => item.text.includes(word) || item.text.replace(/[\s._-]/g, "").includes(word.replace(/[._-]/g, ""))))
      .sort((a, b) => {
        const relevance = item => words.reduce((score, word) => score + (item.title.includes(word) ? 1 : 0), 0);
        return relevance(b) - relevance(a);
      })
      .map(item => item.paper);
  }

  function trackColor(id) {
    return `--track-color:${tracks[id].color}`;
  }

  function mountSearch() {
    const dialog = document.createElement("dialog");
    dialog.className = "study-search";
    dialog.setAttribute("aria-labelledby", "search-title");
    dialog.innerHTML = `
      <div class="search-header"><strong id="search-title">全站检索</strong><button type="button" data-close>关闭 <kbd>Esc</kbd></button></div>
      <label class="filter-field">${iconSearch}<span class="study-sr">输入检索关键词</span>
        <input type="search" name="keyword" placeholder="论文、公式、术语或代码…" autocomplete="off" aria-controls="search-results"></label>
      <p class="search-status" aria-live="polite"></p>
      <div class="search-results" id="search-results"></div>
      <div class="search-bottom"><span><kbd>↑</kbd> <kbd>↓</kbd> 选择 · <kbd>Enter</kbd> 打开</span><a href="catalog.html">全部结果</a></div>`;
    document.body.append(dialog);
    const input = dialog.querySelector("input");
    const result = dialog.querySelector(".search-results");
    const status = dialog.querySelector(".search-status");
    const all = dialog.querySelector(".search-bottom a");
    let active = -1;
    let previousFocus;

    function render() {
      const value = input.value.trim();
      const found = value ? searched(value) : ["detr", "petr", "bevformer", "ddpm", "flowmatching", "pi0"].map(id => byId.get(id));
      active = -1;
      all.href = value ? `catalog.html?q=${encodeURIComponent(value)}` : "catalog.html";
      status.textContent = value ? `找到 ${found.length} 篇` : "常用入口";
      result.innerHTML = found.slice(0, 8).map(paper => `
        <a href="${paper.id}.html"><span class="track-dot" style="${trackColor(paper.track)}"></span>
          <span><strong>${escape(paper.title)}</strong><small>${escape(paper.topic.join(" · "))}</small></span>
          <span class="result-track">${escape(tracks[paper.track].title)}</span></a>`).join("") ||
        '<p class="study-empty">没有匹配篇目。可以尝试论文简称或主题关键词。</p>';
      result.scrollTop = 0;
    }

    function open() {
      if (dialog.open) return;
      previousFocus = document.activeElement;
      render();
      dialog.showModal();
      input.focus();
      input.select();
    }
    document.addEventListener("click", event => {
      if (event.target.closest("[data-search]")) open();
    });
    document.addEventListener("keydown", event => {
      const command = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k";
      const slash = event.key === "/" && !event.ctrlKey && !event.metaKey &&
        !event.target.closest?.("input, textarea, select, [contenteditable]");
      if (!command && !slash) return;
      if (dialog.open && !command) return;
      event.preventDefault();
      open();
    });
    function restoreFocus() {
      const previousControl = previousFocus !== document.body && !dialog.contains(previousFocus) ? previousFocus : null;
      (previousControl || document.querySelector("#site-header [data-search]"))?.focus({ preventScroll: true });
    }

    function closeSearch() {
      dialog.close();
      restoreFocus();
    }
    dialog.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeSearch();
      }
    });
    dialog.addEventListener("close", () => { if (!dialog.open) restoreFocus(); });
    dialog.querySelector("[data-close]").addEventListener("click", closeSearch);
    dialog.addEventListener("click", event => { if (event.target === dialog) closeSearch(); });
    input.addEventListener("input", render);
    input.addEventListener("keydown", event => {
      const links = [...result.querySelectorAll("a")];
      if (event.key === "Enter" && links.length) {
        event.preventDefault();
        links[active < 0 ? 0 : active].click();
      }
      if (!["ArrowDown", "ArrowUp"].includes(event.key) || !links.length) return;
      event.preventDefault();
      active = active < 0 ? (event.key === "ArrowDown" ? 0 : links.length - 1)
        : (active + (event.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
      links.forEach((link, index) => link.classList.toggle("search-selected", index === active));
      const link = links[active];
      const top = link.offsetTop - result.offsetTop;
      if (top < result.scrollTop) result.scrollTop = top;
      if (top + link.offsetHeight > result.scrollTop + result.clientHeight) result.scrollTop = top + link.offsetHeight - result.clientHeight;
    });
  }

  function paperRow(paper, state) {
    return `<li class="study-entry">
      <a href="${paper.id}.html">
        <span class="entry-title"><strong>${escape(paper.title)}</strong><small>${escape(paper.topic.join(" · "))}</small></span>
        <span class="entry-meta">${state.completed.includes(paper.id) ? '<span class="done-mark">已读</span>' : ""}
          ${state.bookmarks.includes(paper.id) ? '<span class="saved-mark" aria-label="已收藏">★</span>' : ""}
          <span>${escape(paper.edition)}</span>
        </span>
      </a>
    </li>`;
  }

  function routeCard(route) {
    return `<article class="route-card tone-${tracks[route.track].tone}">
      <a href="topic.html?route=${route.id}">
        <div class="route-art" aria-hidden="true"><span class="topic-icon icon-${route.image}"></span><span class="art-lines"></span></div>
        <div class="route-body"><span class="route-meta">${route.entries.length} 篇</span>
          <h3>${escape(route.title)}</h3><p>${escape(route.description)}</p>
          <span class="route-bottom"><span>${escape(byId.get(route.entries[0]).title)}</span><i></i><span>${escape(byId.get(route.entries.at(-1)).title)}</span></span>
        </div>
      </a>
    </article>`;
  }

  function topicCard(group) {
    return `<article class="track-card tone-${group.tone}" id="cat-${group.id}">
      <a href="topic.html?track=${group.id}">
        <div class="track-art" aria-hidden="true"><span class="topic-icon icon-${group.image}"></span></div>
        <div><div class="track-card-title"><h3>${escape(group.title)}</h3><span>${group.entries.length} 篇</span></div><p>${escape(group.description)}</p></div>
      </a>
    </article>`;
  }

  function drawHero() {
    const canvas = document.getElementById("hero-plot");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);
    const midX = width * .51;
    const midY = height * .48;
    ctx.translate(midX, midY);
    const palette = ["#8480ed", "#6065da", "#8a66e8", "#597cda", "#6652ca"];
    function orbit(angle, phase, rx, ry) {
      const x = rx * Math.cos(angle);
      const y = ry * Math.sin(angle);
      return [x * Math.cos(phase) - y * Math.sin(phase), x * Math.sin(phase) + y * Math.cos(phase)];
    }
    for (let i = 0; i < 12; i += 1) {
      const phase = (i - 5) * Math.PI / 15;
      const rx = 162 + i * 5;
      const ry = 67 + i * 4;
      const color = palette[i % palette.length];
      ctx.beginPath();
      for (let step = 0; step <= 90; step += 1) {
        const a = step / 90 * Math.PI * 2;
        const [x, y] = orbit(a, phase, rx, ry);
        if (step) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.lineWidth = i % 3 === 0 ? 1.4 : 1;
      ctx.strokeStyle = color + (i % 3 === 0 ? "86" : "55");
      ctx.stroke();
      for (let k = 0; k < 5; k += 1) {
        const [x, y] = orbit((k * 1.412 + i * .77), phase, rx, ry);
        ctx.beginPath();
        ctx.arc(x, y, k === 3 ? 3.1 : 1.55, 0, Math.PI * 2);
        ctx.fillStyle = color + (k === 3 ? "e0" : "9c");
        ctx.fill();
      }
    }
    ctx.resetTransform();
  }

  function home() {
    const state = loadState();
    const counts = document.getElementById("home-counts");
    const last = byId.get(state.last);
    counts.innerHTML = `<span><strong>${papers.length}</strong> 篇精读</span><span><strong>${groups.length}</strong> 个主题</span>` +
      (last ? `<a href="${last.id}.html">继续上次阅读 · ${escape(last.title)}</a>` : '');
    document.getElementById("route-cards").innerHTML = routes.map(routeCard).join("");
    document.getElementById("track-cards").innerHTML = groups.map(topicCard).join("");
    const aliases = { "cat-pytorch": "cat-pt" };
    const jump = () => {
      const hash = decodeURIComponent(location.hash.slice(1));
      const anchor = document.getElementById(aliases[hash] || hash);
      anchor?.scrollIntoView();
    };
    if (location.hash.startsWith("#cat-")) requestAnimationFrame(jump);
    window.addEventListener("hashchange", () => { if (location.hash.startsWith("#cat-")) jump(); });
    drawHero();
  }

  function renderCatalog() {
    const filters = document.getElementById("catalog-filters");
    const search = document.getElementById("catalog-query");
    const sort = document.getElementById("catalog-sort");
    const bookmarked = document.getElementById("catalog-bookmarked");
    const unread = document.getElementById("catalog-unread");
    const status = document.getElementById("catalog-count");
    const out = document.getElementById("catalog-results");
    const state = loadState();
    let selected = groups.some(group => group.id === params.get("track")) ? params.get("track") : "";
    search.value = params.get("q") || "";

    filters.innerHTML = [['', '所有主题', papers.length, '']].concat(groups.map(g => [g.id, g.title, g.entries.length, g.color]))
      .map(([id, title, count, color]) => `<button type="button" data-track="${id}" aria-pressed="${id === selected}" style="--track-color:${color || "var(--study-accent)"}"><span class="track-dot"></span>${escape(title)}<small>${count}</small></button>`).join("");

    function draw() {
      const order = sort.value;
      const found = searched(search.value).filter(paper => (
        (!selected || paper.track === selected) &&
        (!bookmarked.checked || state.bookmarks.includes(paper.id)) &&
        (!unread.checked || !state.completed.includes(paper.id))
      ));
      if (order === "name") found.sort((a, b) => a.title.localeCompare(b.title, "zh-CN"));
      if (order === "year") found.sort((a, b) => (b.year || 0) - (a.year || 0));
      status.textContent = `${found.length} 篇${selected ? " · " + tracks[selected].title : ""}`;
      const listedGroups = order === "path" && !search.value.trim() && !selected;
      if (found.length === 0) {
        out.innerHTML = '<p class="study-empty">没有符合条件的篇目。可以放宽筛选条件。</p>';
      } else if (listedGroups) {
        out.innerHTML = groups.map(group => {
          const subset = found.filter(paper => paper.track === group.id);
          if (!subset.length) return "";
          return `<section class="catalog-group"><div class="catalog-group-head"><h2><span class="track-dot" style="${trackColor(group.id)}"></span>${escape(group.title)}</h2><a href="topic.html?track=${group.id}">读专题</a></div><ul class="entry-list">${subset.map(paper => paperRow(paper, state)).join("")}</ul></section>`;
        }).join("");
      } else {
        out.innerHTML = `<ul class="entry-list">${found.map(paper => paperRow(paper, state)).join("")}</ul>`;
      }
    }

    filters.addEventListener("click", event => {
      const button = event.target.closest("[data-track]");
      if (!button) return;
      selected = button.dataset.track;
      filters.querySelectorAll("[data-track]").forEach(item => item.setAttribute("aria-pressed", String(item === button)));
      draw();
    });
    search.addEventListener("input", draw);
    [sort, bookmarked, unread].forEach(el => el.addEventListener("change", draw));
    draw();
  }

  function compareMethods(key) {
    const comparison = window.PAPER_COMPARISONS[window.PAPER_COMPARISON_KEYS[key]];
    if (!comparison) return "";
    return `<section class="topic-comparison">
      <div class="study-section-head"><div><h2>${escape(comparison.title)}</h2></div></div>
      <div class="topic-table" tabindex="0" role="region" aria-label="${escape(comparison.title)}">
        <table><thead><tr>${comparison.headers.map(title => `<th scope="col">${escape(title)}</th>`).join("")}</tr></thead>
        <tbody>${comparison.rows.map(([id, ...details]) => `<tr><th scope="row"><a href="${id}.html">${escape(byId.get(id).title)}</a></th>
          ${details.map(detail => `<td>${escape(detail)}</td>`).join("")}</tr>`).join("")}</tbody></table>
      </div>
    </section>`;
  }

  function topicTimeline(group) {
    const dated = group.entries.filter(paper => paper.year);
    if (!dated.length) return "";
    const years = [...new Set(dated.map(paper => paper.year))].sort((a,b) => a-b);
    const diagram = window.PAPER_MAPS?.[group.id];
    return `<details class="topic-timeline">
      <summary>发表脉络</summary>
      <ol>${years.map(year => `<li><time datetime="${year}">${year}</time><div>${dated.filter(paper=>paper.year === year)
        .map(paper => `<a href="${paper.id}.html">${escape(paper.title)}</a>`).join("")}</div></li>`).join("")}</ol>
    </details>
    ${diagram ? `<details class="topic-timeline"><summary>关系图</summary><div class="topic-map" tabindex="0" role="region" aria-label="方法关系图">${diagram}</div></details>` : ""}`;
  }

  function topicPaths(group, state) {
    return `<section class="topic-all" id="topic-paths">
      <div class="study-section-head"><div><h2>按目标进阶</h2><p>${group.entries.length} 篇</p></div></div>
      <div class="topic-path-grid">${group.paths.map(path => `<div class="topic-path">
        <h3>${escape(path.title)}</h3><p>${escape(path.description)}</p>
        <ul class="entry-list">${path.entries.map(id => paperRow(byId.get(id), state)).join("")}</ul>
      </div>`).join("")}</div>
    </section>`;
  }

  function renderTopic() {
    const out = document.getElementById("topic-content");
    const route = routes.find(item => item.id === params.get("route"));
    const group = groups.find(item => item.id === (route?.track || params.get("track")));
    if (!group) {
      out.innerHTML = '<div class="inner-heading"><h1>按主题探索</h1></div><div class="collections-grid">' + groups.map(topicCard).join("") + '</div>';
      return;
    }
    const title = route?.title || group.title;
    const description = route?.description || group.description;
    const picks = (route?.entries || group.start).map(key => byId.get(key));
    const state = loadState();
    const done = picks.filter(paper => state.completed.includes(paper.id)).length;
    document.title = `${title} · 论文研习室`;
    out.innerHTML = `
      <div class="study-crumb"><a href="index.html">学习首页</a><span aria-hidden="true">/</span>
        <a href="${route ? "index.html#paths" : "topic.html"}">${route ? "学习路线" : "全部主题"}</a>
      </div>
      <div class="topic-hero tone-${group.tone}">
        <div><p class="topic-overline">${route ? "推荐学习路线" : escape(group.english)}</p><h1>${escape(title)}</h1><p>${escape(description)}</p></div>
        <div class="topic-hero-art" aria-hidden="true"><span class="topic-icon icon-${route?.image || group.image}"></span></div>
      </div>
      <div class="topic-layout">
        <section>
          <div class="study-section-head"><div><h2>${route ? "阅读顺序" : "从这里开始"}</h2><p>${picks.length} 篇 · 已读 ${done} 篇</p></div></div>
          <ol class="topic-steps">${picks.map(paper => paperRow(paper, state)).join("")}</ol>
        </section>
        <aside class="topic-question"><h2>${route ? "读完能做什么" : "带着问题读"}</h2>
          ${route ? `<ul>${route.goals.map(goal => `<li>${escape(goal)}</li>`).join("")}</ul>` : `<p>${escape(group.question)}</p>`}
          ${!route && group.experiment ? `<a class="study-button secondary topic-experiment" href="${escape(group.experiment[0])}">${escape(group.experiment[1])}</a>` : ""}
          ${!route && group.practice ? `<a class="study-button secondary topic-practice" href="practice.html?track=${escape(group.id)}">做本专题练习</a>` : ""}
          <a class="study-text-link" href="catalog.html?track=${group.id}">筛选该主题</a>
        </aside>
      </div>
      ${!route && group.paths ? topicPaths(group, state) : ""}
      ${compareMethods(route?.id || group.id)}
      ${route ? "" : topicTimeline(group)}
      ${route || group.paths ? "" : `<section class="topic-all"><div class="study-section-head"><div><h2>专题篇目</h2><p>${group.entries.length} 篇</p></div></div>
        <ul class="entry-list">${group.entries.map(paper => paperRow(paper, state)).join("")}</ul></section>`}`;
  }

  mountChrome();
  mountSearch();
  if (page === "home") home();
  if (page === "catalog") renderCatalog();
  if (page === "topic") renderTopic();
})();
