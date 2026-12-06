# 离线公式与代码高亮

- KaTeX 0.16.21 采用桌面 VS Code 自带的 KaTeX 浏览器模块与对应字体、CSS。模块封装成普通 script，使 `file://` 页面也能加载。许可见 KaTeX-LICENSE.txt。
- highlight.js 11.9.0 使用本机安装包自带的浏览器构建。许可见 highlight-LICENSE.txt。
- 数学公式的定界符扫描由站点的 `math-render.js` 提供。两套主题共用 `code.css`。
