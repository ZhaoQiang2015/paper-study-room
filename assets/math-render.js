/* Delimiter adapter for the existing article scripts and the local KaTeX distribution. */
(() => {
  "use strict";
  const defaultIgnored = ["script", "style", "noscript", "textarea", "pre", "code", "select", "option"];

  function findEnd(text, delimiter, start) {
    let braces = 0;
    for (let i = start; i < text.length; i += 1) {
      if (braces === 0 && text.startsWith(delimiter, i)) return i;
      if (text[i] === "\\") {
        i += 1;
      } else if (text[i] === "{") {
        braces += 1;
      } else if (text[i] === "}") {
        braces = Math.max(0, braces - 1);
      }
    }
    return -1;
  }

  window.renderMathInElement = (root, options = {}) => {
    const delimiters = options.delimiters || [
      { left: "$$", right: "$$", display: true },
      { left: "\\(", right: "\\)", display: false },
      { left: "\\[", right: "\\]", display: true }
    ];
    const ignored = new Set([...defaultIgnored, ...(options.ignoredTags || [])]);
    function renderText(node) {
      const text = node.data;
      const fragment = document.createDocumentFragment();
      let scan = 0;
      let copied = 0;
      let rendered = false;
      while (scan < text.length) {
        const pair = delimiters.find(item => text.startsWith(item.left, scan));
        if (!pair) {
          scan += text[scan] === "\\" ? 2 : 1;
          continue;
        }
        const start = scan + pair.left.length;
        const end = findEnd(text, pair.right, start);
        if (end === -1) {
          scan = start;
          continue;
        }
        const math = text.slice(start, end);
        const display = document.createElement("span");
        try {
          window.katex.render(math, display, { throwOnError: false, ...options, displayMode: pair.display });
          if (copied !== scan) fragment.append(text.slice(copied, scan));
          fragment.append(display);
          rendered = true;
          copied = end + pair.right.length;
        } catch (error) {
          options.errorCallback?.("KaTeX could not render the input", error);
        }
        scan = end + pair.right.length;
      }
      if (rendered) {
        fragment.append(text.slice(copied));
        node.replaceWith(fragment);
      }
    }
    function walk(element) {
      if (ignored.has(element.localName) || element.classList?.contains("katex") ||
          options.ignoredClasses?.some(name => element.classList?.contains(name))) {
        return;
      }
      for (const child of [...element.childNodes]) {
        if (child.nodeType === Node.TEXT_NODE) renderText(child);
        else if (child.nodeType === Node.ELEMENT_NODE) walk(child);
      }
    }
    if (root && window.katex) walk(root);
  };
})();
