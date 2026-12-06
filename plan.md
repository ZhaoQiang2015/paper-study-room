# 本轮计划：导航架构调研 + 六方向扩充 18 篇精读（49 → 67）

## 用户决策
- 每方向 +3 篇（detect 6→9, bev 10→13, drive 6→9, gen 7→10, robot 10→13, world 10→13），总计 67 篇
- 选篇：经典与前沿混合（每方向至少一老一新）
- 导航：调研优秀站点 + 适度改进（不重构）

## Stage 1 — 调研（3 个并行 explore 子代理）
- R1 导航架构调研：Distill.pub / Papers with Code / arXiv-sanity / Lil'Log / Jay Alammar / The Gradient / Hugging Face / DeepMind & OpenAI Research / Google Research 等 → 可借鉴的导航/信息架构模式清单（筛选、搜索、进度、更新流、专题聚合）
- R2 选篇调研 A：detect / bev / drive 三方向各 3 篇候选（一手来源 arXiv 可考）
- R3 选篇调研 B：gen / robot / world 三方向各 3 篇候选
- 产出：18 篇候选清单 + 导航改进点清单 → 用户确认清单

## Stage 2 — 选篇确认（ask_user 一次）

## Stage 3 — 资料深挖（每篇一手数据：arXiv 摘要/关键数字/架构/实验）
- 并入写作子代理任务前置（每个写作代理先自研 20% 再写）

## Stage 4 — 写作（18 页，并行 coder 子代理，每代理 2-3 页）
- 严格模板协议：HEAD=vista 切 </head>+7 改 title/accent；TAIL_BASE 固定；raw string 正文
- 每页 8 节 + hero-stats + ≥2 演示 + arch-fig + refs；深度对齐 pi07 标杆
- 编号协议：先按最终编号写死（见下），交主线统一平移旧页

## Stage 5 — 全局重编号（一次性）
最终编号（各组内部追加 3 篇）：
- detect 1-6 旧 / 7-9 新
- bev 10-19 旧(+3) / 20-22 新
- drive 23-28 旧(+6) / 29-31 新
- gen 32-38 旧(+9) / 39-41 新
- robot 42-51 旧(+12) / 52-54 新
- world 55-64 旧(+15) / 65-67 新
- href 目标映射平移 + hero 自编号 + 分母 49→67 + 配对校验

## Stage 6 — 导航适度改进（依据 Stage 1 调研，主线执行）
- 候选：首页客户端搜索/过滤、方向导航增强、最近更新块、系列目录增强

## Stage 7 — series.js 登记 + 6 张思维导图重生成（MM 生成器加新节点）
## Stage 8 — 全站 check_all + 死链 + 截图抽查 + build_version（用户自行发布）
