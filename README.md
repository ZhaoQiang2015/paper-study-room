# 论文研习室

正文、图表、数学字体与代码高亮均随目录提供。原论文与仓库的外链需要联网。收藏、已读和最近阅读保存在打开站点的浏览器中。

## 跨设备迭代

本仓库根目录为静态站点。克隆仓库后，用 Python 3.9 或更新版本启动预览，也可在 Codex Cloud 选择此仓库的 `main` 分支。改动通过 Git 提交后可从其他设备接着开发。

用 `python3 experiments/practice_tasks.py all` 核对 10 个章节的 40 组算例。修改实验数据时，可从 `assets/practice-engine.js`、`experiments/practice_cases.js` 和 `experiments/practice_tasks.py` 对照浏览器、夹具和 Python 的逻辑。选题简报见 `research/`。

阅读进度、收藏和练习笔记存在各浏览器的本站数据中。

## 在 Codex 右侧浏览器预览

在 Mac Finder 里双击同目录的 `preview.command`。终端显示 `Serving HTTP` 后，把 [http://127.0.0.1:8000/index.html](http://127.0.0.1:8000/index.html) 粘贴到右侧浏览器地址栏。预览期间保留终端窗口。服务只接受本机连接。

也可以在本目录的终端启动同一个服务。

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

用系统浏览器离线阅读时，可以直接打开 `index.html`。用同一个 HTTP 地址续读，可以保持同一浏览器里的收藏和已读状态。

## 站点结构

| 入口 | 内容 |
| --- | --- |
| `index.html` | 学习路线和主题入口 |
| `catalog.html` | 检索、主题筛选、排序、收藏与已读状态 |
| `topic.html?track=bev` | 专题顺序、对照表、发表脉络、原有关系图 |
| `topic.html?route=flow` | 跨专题的推荐阅读顺序 |
| `practice.html` | 10 个可提交预测、查看源码、改动输入和复测的练习章节 |
| `vision-labs.html` | 目标检测、双相机 BEV 和时序对齐的四本 Colab 笔记、两章网页练习及实测图 |
| `lab.html` | 注意力配对数、针孔投影、扩散与线性流的参数实验 |
| `multiview.html` | 同一套双相机内外参下的 DETR3D、PETR、BEVFormer 对照实验 |
| `topic.html?track=rl` | 24 篇强化学习、基础与代码路线、进阶篇目和数据来源对照 |
| `rl-lab.html` | 切换终止、超时与错误掩码，核对 GAE 和价值目标 |
| `rlcode.html` | PyTorch 与 Stable-Baselines3 DQN 的逐步讲解、完整源码及配对评估 |
| `topic.html?track=harness` | 7 篇 Agent 工程，按运行时、协议与恢复、编排和评估组织 |
| `agent-lab.html` | 四种工具调用的离线回放、消息字段与轨迹验收 |
| `topic.html?track=pt` | 18 篇 PyTorch，含 stride、torch.func、SDPA、训练恢复和自定义算子 |
| `topic.html?track=cuda` | 18 篇 CUDA，含分块转置、规约与扫描、在线 Softmax、双流和性能诊断 |
| `layout-lab.html` | 切换布局、精度和起始对齐，查看每个 lane 对应的字节地址与 sector |
| `topic.html?track=slam` | 11 篇 SLAM 与 3DGS，涵盖定位、光栅化、增密、在线建图、评估和 Tesla Reality View |
| `slam-gs-lab.html` | 在同一双相机标定下对照位姿重投影、二维高斯与逐像素合成 |
| `<id>.html` | 单篇正文、原始图表、交互和章节锚点 |
| `assets/catalog.js` | 篇目编号、主题、来源与检索用章节标签 |
| `assets/guides.js`、`assets/notes.js` | 逐篇导读、复核练习与重点补讲 |
| `assets/illustrations.js` | 按篇目组织的机制图解、情景对照和自测 |
| `assets/reading-code.js` | 代码语言与文件名、片段行号、折行和复制 |
| `assets/tracks.js` | 专题、学习路线与方法对照表 |
| `assets/site.css`、`assets/reading.css` | 公共设计与阅读布局 |

## 复现多相机几何

在当前目录运行 `python3 experiments/multiview_geometry.py`。脚本读取网页共用的 `experiments/multiview-fixture.js`，并核对 0° 基准。加 `--yaw-error 0.5` 可复现外参扰动，加 `--json` 可读取带批次维度的坐标、掩码与残差。

## 复现 Rollout 与 GAE

在当前目录运行 `python3 experiments/rl_rollout.py`。脚本和网页使用同一份五步轨迹。加 `--boundary terminated` 可将外部超时切换为真正终止。用 `--rule drop-bootstrap` 或 `--rule cross-reset` 分别复现两种掩码错误。

## 运行强化学习基础算例

在当前目录运行 `python3 experiments/rl-practice/tiny_mdp.py`，对照 Bellman 精确值与采样 Q-learning。CartPole 的两种 DQN 在 `experiments/rl-practice` 下，安装与运行命令见同目录的 `README.md`。两个脚本共用环境、主要训练设置和评估种子。

## 复现 Agent 的工具调用轨迹

在当前目录运行 `python3 experiments/agent_replay.py --scenario all`，查看请求、结果和评估事件。用 `--scenario bad-args`、`--scenario duplicate` 或 `--scenario wrong-answer` 单独看异常场景。修改算例后，运行 `python3 experiments/agent_replay.py --browser-data > experiments/agent-replay-data.js` 更新网页的固定轨迹。

## 复现 PyTorch 与 CUDA 算例

从站点目录运行以下命令。第一个脚本只使用 Python 3.9 及以上标准库，与浏览器实验共用同目录的布局数据，核对访存地址、在线 Softmax、梯度归一化和边缘转置尺寸。第二个脚本使用 PyTorch 2.8 API，可在 CPU 上跑全部六个检查，或单独运行布局、微分、SDPA、累积、断点恢复和算子注册。

```bash
python3 experiments/compute/math_checks.py
python3 experiments/compute/math_checks.py --layout-json
python3 experiments/compute/pytorch_checks.py all
python3 experiments/compute/pytorch_checks.py resume
```

CUDA 算例需要有 NVIDIA GPU 和 NVCC 的环境。以下为 RTX 3080 的编译参数。在其他 GPU 上把 `sm_86` 改成目标设备支持的架构。`all` 运行转置、规约与扫描、双流复制和逐元素融合，也可以分别传入 `transpose`、`reduce`、`stream` 或 `fusion`。程序完成 CPU 参考值比较后才显示结果。需要读取实际设备指标时，按 CUDA 性能诊断篇使用 Compute Sanitizer、Nsight Systems 和 Nsight Compute。

```bash
nvcc -O3 -std=c++17 -lineinfo -arch=sm_86 experiments/compute/cuda_practice.cu -o cuda_practice
./cuda_practice all
```

## 复现 SLAM 与 3DGS 算例

从站点目录运行以下 Python 3.9+ 标准库参考脚本。保留同目录内的相机和高斯数据文件。位姿实验与 Python 共用引用的双相机标定和三枚高斯。`--reverse` 改变像素的前后合成顺序，`--json` 输出像素、残差、协方差、权重和透射率。另一脚本核对 Huber 横移、竖直加速度和评估指标。

```bash
python3 experiments/slam_gs.py --camera front --shift 0.6
python3 experiments/slam_gs.py --camera left --reverse --json
python3 experiments/slam_math.py
```

若已有与 CUDA 匹配的 PyTorch 及 gsplat 1.5.3，可运行 `python experiments/gsplat_step.py`。样例用两枚高斯拟合一张 64×36 合成图，只更新中心，检查渲染形状并打印优化前后数值。该专题的参考条目链接到论文与固定提交的源码入口。

## 复算 Reality View 的时序和像素偏移

浏览 `teslarealityview.html` 的时间图与帧龄滑杆，或在当前目录运行 `python3 experiments/reality_view_checks.py`。附加 `--age-ms 100 --velocity 2 --depth 5 --json` 可输出公开速率的时长换算和教学模型预测的像素偏移。

从同一个目录运行 `python3 experiments/dynamic_gaussians_demo.py --time-ms 100`，可用两条历史观测对照静态中心、因果外推和 4D 条件高斯。用 `--json` 查看各相机的像素和入画状态。该脚本使用同目录的 `multiview_geometry.py` 与 `multiview-fixture.js`。

## 用 Colab 做视觉感知实验

[视觉实验页](vision-labs.html)的四张卡片各有「在 Colab 中打开」按钮，直接读取本仓库的 notebook。运行实验 02 时可在 Colab 选择 GPU。若要保留改动，可在 Colab 把副本保存到自己的云端硬盘。

[在 Colab 复测 quick 和 full](https://colab.research.google.com/github/ZhaoQiang2015/paper-study-room/blob/main/experiments/vision/benchmarks/02-quick-full.ipynb) 会在同一台 GPU 上依次启动两个独立的训练进程。每个模式使用种子 17 和相同的 128 张验证图。它输出训练耗时、PyTorch 张量峰值显存及平均框 IoU，记录设备、软件版本与验证集指纹。[2026-12-06 的 Tesla T4 实测 JSON](experiments/vision/benchmarks/02-colab-gpu.json) 可与实验页表格核对。

用 `python3 -B tools/build_vision_notebooks.py` 从 `tools/vision-src/` 重建四本笔记和复测本，用 `node tools/check_vision_site.mjs` 核对练习、直达链接与页面数值。

## 学习任务与代码练习

从首页进入「今日学习任务」。选择案例并提交预测，页面运行与 Python 算例对齐的计算，展示指标和错因。GAE 掩码选项会验证整个边界用例组。首次提交后隔天复测，到期通过后间隔增加到 3 天和 7 天。学习记录与练习笔记保存在打开本站的浏览器中。

```bash
python3 experiments/practice_tasks.py all
python3 experiments/practice_tasks.py bellman --case discount
python3 experiments/practice_tasks.py gae-mask --rule combined
```

前两条命令运行参考实现。第三条故意共用两种掩码，错误案例打印 DIFF 并返回失败退出码。每个章节的命令随选择的案例更新。若单独下载脚本，将 `practice_tasks.py` 与 `practice_cases.js` 放在同一目录。Python 算例需要 3.9 或更新版本。

## 增加一篇

复制 `_template.html`，把文件名和 `data-entry` 设为同一个篇目 ID。为每个正文 `section` 设置稳定的 ID 和子标题。在篇目注册表加入标题、主题、出版信息、来源和章节标签。在导读里写一句方法摘要，在 `assets/illustrations.js` 用同一 ID 加三步图解、一组情景对照和一道有答案的题。路线与对照表需要时引用同一个 ID。

## 阅读与核对

全部篇目带方法导读、图解与核对练习。增补的强化学习篇目包含独立的 Python 算例，可在阅读页复制运行。页面分别标注作者实验、教学演算和浏览器里的确定性示意。比较实验时应记录论文版本、数据划分、指标、骨干和输入设置。
