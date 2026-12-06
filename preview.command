#!/bin/zsh
set -eu

site_dir=${0:A:h}
if [[ ! -r "$site_dir/index.html" ]]; then
  print -u2 '请将 preview.command 放在网站的 index.html 旁边。'
  exit 1
fi

print '启动成功后，在右侧浏览器输入 http://127.0.0.1:8000/index.html'
print '预览期间请保留这个终端窗口。按 Ctrl+C 可停止服务。'
exec /usr/bin/python3 -u -m http.server 8000 --bind 127.0.0.1 --directory "$site_dir"
