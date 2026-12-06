(() => {
  "use strict";

  const main = document.querySelector("main.study-reading");
  if (!main) return;
  const languageNames = {
    bash: "Shell", sh: "Shell", cpp: "C++", cuda: "CUDA", javascript: "JavaScript",
    json: "JSON", python: "Python", rust: "Rust", toml: "TOML", typescript: "TypeScript"
  };
  const highlighter = window.hljs;
  if (highlighter?.getLanguage("cpp") && !highlighter.getLanguage("cuda")) {
    highlighter.registerAliases("cuda", { languageName: "cpp" });
  }

  function legacyCopy(text, focusTarget) {
    const field = document.createElement("textarea");
    field.value = text;
    field.readOnly = true;
    field.style.cssText = "position:fixed;inset:0 auto auto 0;width:1px;height:1px;opacity:0";
    document.body.append(field);
    field.select();
    try {
      return document.execCommand("copy");
    } finally {
      field.remove();
      focusTarget.focus({ preventScroll: true });
    }
  }

  async function copy(text, focusTarget) {
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch {
        // Local previews may restrict the asynchronous clipboard API.
      }
    }
    try {
      return legacyCopy(text, focusTarget);
    } catch {
      return false;
    }
  }

  for (const code of main.querySelectorAll("pre > code")) {
    const pre = code.parentElement;
    const text = code.textContent;
    if (!text.trim()) continue;

    const spelling = [...code.classList].find(name => name.startsWith("language-"))?.slice(9);
    const language = languageNames[spelling] || "代码";
    const lineCount = text.replace(/\r\n/g, "\n").split("\n").length;
    const existing = pre.parentElement.classList.contains("codeblock") ? pre.parentElement : null;
    const block = existing || document.createElement("div");
    const originalHead = existing?.querySelector(":scope > :is(.codehead, .cb-head, .cb-hd)");
    const name = originalHead?.querySelector(".fname") ||
      originalHead?.querySelector(":scope > span:not(.dots)");
    const filename = name?.textContent.trim() || pre.dataset.filename || "";
    if (!existing) pre.before(block);
    block.classList.add("study-code");
    originalHead?.remove();

    const toolbar = document.createElement("div");
    toolbar.className = "study-code-toolbar";
    toolbar.innerHTML = `
      <div class="study-code-label"><strong></strong><span></span></div>
      <div class="study-code-actions">
        <button type="button" class="study-code-wrap" aria-pressed="false">折行</button>
        <button type="button" class="study-code-copy">复制</button>
      </div>
      <span class="study-code-status" role="status"></span>`;
    toolbar.querySelector("strong").textContent = language;
    toolbar.querySelector(".study-code-label span").textContent = filename;
    block.prepend(toolbar);

    const scroll = document.createElement("div");
    scroll.className = "study-code-scroll";
    scroll.setAttribute("role", "region");
    scroll.setAttribute("aria-label", filename || language);
    scroll.tabIndex = 0;
    block.append(scroll);
    if (lineCount >= 4) {
      const gutter = document.createElement("span");
      gutter.className = "study-code-lines";
      gutter.setAttribute("aria-hidden", "true");
      gutter.textContent = Array.from({ length: lineCount }, (_, index) => index + 1).join("\n");
      scroll.append(gutter);
    }
    scroll.append(pre);
    if (highlighter && !code.dataset.highlighted && !code.childElementCount &&
        (!spelling || highlighter.getLanguage(spelling))) {
      highlighter.highlightElement(code);
    }

    const wrapButton = toolbar.querySelector(".study-code-wrap");
    wrapButton.addEventListener("click", () => {
      const wrapped = block.classList.toggle("study-code-wrapped");
      wrapButton.setAttribute("aria-pressed", String(wrapped));
      wrapButton.textContent = wrapped ? "还原行宽" : "折行";
      if (wrapped) scroll.scrollLeft = 0;
    });
    const copyButton = toolbar.querySelector(".study-code-copy");
    const status = toolbar.querySelector(".study-code-status");
    let timer;
    copyButton.addEventListener("click", async () => {
      const copied = await copy(text, copyButton);
      clearTimeout(timer);
      copyButton.textContent = copied ? "已复制" : "复制";
      status.textContent = copied ? "代码已复制" : "请选中代码手动复制";
      block.classList.toggle("study-code-copy-failed", !copied);
      timer = setTimeout(() => {
        copyButton.textContent = "复制";
        status.textContent = "";
        block.classList.remove("study-code-copy-failed");
      }, 2000);
    });
  }
})();
