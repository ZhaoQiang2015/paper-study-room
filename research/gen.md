# 「生成模型与扩散」方向调研简报（2025 年初 — 2026 年 10 月）

## 已有篇目（不重复选题）
`ddpm`(2020) `ddim`(2021) `scoresde`(2021) `iddpm`(2021) `ldm`(2022) `edm`(2022) `cmfmdit`(2023) `gan`(2014) `sd3`(2024) `mar`(2024)，共 10 篇。来源：`/mnt/agents/output/app/series.js` SERIES 数组。

**选品结论：**
- 正选 ① Janus-Pro（统一理解-生成，2025-01）
- 正选 ② MeanFlow（一步生成新范式，2025-05）
- 正选 ③ Wan2.2（开源视频生成旗舰，2025-07）
- 正选 ④ Qwen-Image（文本渲染图像生成，2025-08）
- 备选 ⑤ BAGEL（涌现式统一多模态，2025-05）
- 备选 ⑥ Infinity（VAR 后续·位级自回归，CVPR 2025 Oral；投稿于 2024-12，时间略早于窗口起点，故列备选）

GitHub star 均为 2026-10-17 前后 GitHub API 实测值。

---

## 正选 ① Janus-Pro —— 解耦视觉编码的统一理解-生成模型

- **标题**：Janus-Pro: Unified Multimodal Understanding and Generation with Data and Model Scaling
- **arXiv**：2501.17811（v1: 2025-01-29）；机构：DeepSeek-AI（陈小康、吴之禹等 8 人）；仓库 https://github.com/deepseek-ai/Janus，**17,757 stars / 2,233 forks**（MIT 代码 + DeepSeek 模型许可）
- **核心贡献**：沿用「理解走 SigLIP、生成走 VQ tokenizer」的双编码器解耦设计，靠优化训练策略 + 数据扩增 + 模型扩到 7B 三招，把统一模型的 GenEval 首次推到 0.80，反超生成专用模型 DALL·E 3 与 SD3-Medium。

**关键数字**（出处：arXiv HTML v1 正文/表格，https://arxiv.org/html/2501.17811v1 ）
1. Janus-Pro-7B GenEval 总分 **0.80**，对比 Janus 0.61、Transfusion 0.63、DALL·E 3 0.67、SD3-Medium 0.74（Table 4 与 §1 正文）。
2. DPG-Bench **84.19**，超过表中所有生成专用方法（Table 5；84.2 亦见于 GitHub README 图）。
3. 理解侧 MMBench **79.2**（Janus 69.4 / TokenFlow 68.9 / MetaMorph 75.2）；POPE 87.4、MME-P 1567.1、SEED 72.1、GQA 62.0、MMMU 41.0、MM-Vet 50.0（Table 3）。
4. Janus-Pro-1B（LLM 1.5B）MMBench 75.5、MMMU 36.3，同规模已超 Emu3-Chat(8B) 的 MMMU 31.6（Table 3）。
5. 新增约 **9000 万**多模态理解样本（DeepSeek-VL2 管线），视觉生成侧新增约 **7200 万**合成美学样本，统一预训练阶段真实:合成 = **1:1**（§2.3）。
6. SFT 阶段数据配比（多模态:纯文本:文生图）由 **7:3:10 调为 5:1:4**（§2.2）。
7. 训练成本：1.5B 模型 16 节点 ×8×A100(40GB) 约 **9 天**；7B 模型 32 节点约 **14 天**（§3.1）。
8. 生成 tokenizer 码本 16,384、16 倍下采样；理解编码器 SigLIP-Large-Patch16-384；序列长 4096；图像仅 384×384（§3.1）。
9. Stage II 提前停于 270K 步；Stage II 砍掉占 66.67% 训练步的 ImageNet 预训练，直接上普通文生图数据（§2.2）。
10. 仓库含 Janus / JanusFlow / Janus-Pro 三代权重（1B 与 7B），Janus-Pro 发布日 2025-01-27（GitHub News）。

**架构要点**
1. 输入分流：理解路径 SigLIP 编码→2D 网格展平→两层 MLP 理解适配器；生成路径 VQ tokenizer 离散 ID→码本嵌入→两层 MLP 生成适配器。
2. 两路特征与文本 token 拼接为单一多模态序列，进一个自回归 DeepSeek-LLM（1.5B/7B）。
3. 输出双头：LLM 内置文本头 + 随机初始化的图像预测头；全链路纯自回归。
4. 生成推理用 CFG（并行条件/非条件双批，cfg_weight=5，576 个图像 token，384×384）。
5. 训练三段式改造：Stage I 加长训适配器+图像头；Stage II 去 ImageNet、直接稠密描述文生图；Stage III 解锁理解编码器做 SFT 并调数据比。
6. 用 sequence packing 混合三类数据同步训练，HAI-LLM 框架。

**局限**
1. 输入/输出分辨率仅 384×384，OCR 等细粒度理解任务受损（论文 §4 自承）。
2. VQ tokenizer 重建损失导致小脸等小区域细节欠刻画（§4）。
3. 生成仅固定方形 384×384，不能任意长宽比（BAGEL 论文对比中指出，arXiv:2505.14683 §7.2）。
4. 短提示生成稳定性仅缓解未根治；生成质量仍低于 2025 年头部专用模型（对比后续 Qwen-Image GenEval 0.91）。

**与已有篇目承接**：sd3 证明 MM-DiT+整流流的专用生成路线，Janus-Pro 回答「理解与生成能否一个模型」——靠解耦编码器而非共享 encoder；生成支路是 VQ+自回归（mar 篇已讲 VQ 瓶颈，正好对照）；与 ldm 的「潜空间扩散」形成 token 离散化 vs 连续潜变量的路线对照。

**时间线位置**：2025-01-27 发布权重、01-29 挂 arXiv，是本轮窗口内最早的统一模型代表，直接衔接 2024 年底的 Janus/JanusFlow，下启 2025-05 的 BAGEL。

---

## 正选 ② MeanFlow —— 平均速度场，一步生成从零训练

- **标题**：Mean Flows for One-step Generative Modeling
- **arXiv**：2505.13447（v1: 2025-05-19；NeurIPS 2025 收录）；机构：MIT（耿正阳、邓明阳、柏行健、何恺明）+ CMU（J. Zico Kolter）；官方 JAX 实现 https://github.com/Gsunshine/meanflow，**621 stars**（2026-10，MIT；社区 PyTorch 复现另有多仓）
- **核心贡献**：提出「平均速度 u = 位移/时间间隔」这一新基真场，并推出仅依赖瞬时速度即可训练的 MeanFlow 恒等式，无需预训练/蒸馏/课程学习即实现 1-NFE 生成，把一步模型与多步扩散的差距基本抹平。

**关键数字**（出处：arXiv HTML v1，https://arxiv.org/html/2505.13447 ）
1. ImageNet 256×256 **1-NFE FID 3.43**（MeanFlow-XL/2, 676M，从零训练 240 epoch），vs Shortcut-XL/2 10.60、iCT-XL/2 34.24 —— 对前 SOTA 一步模型相对提升约 50%–70%（§5.2、Table 2）。
2. **2-NFE FID 2.20**（XL/2+，1000 epoch），打平同骨干 DiT-XL/2（250×2 NFE，FID 2.27）与 SiT-XL/2（FID 2.06/2.15 两表数值见 Table 2 正文）。
3. 模型规模梯度（1-NFE）：B/2 6.17 → M/2 5.01 → L/2 3.84 → XL/2 3.43，展现可扩展性（Table 2）。
4. CIFAR-10 无条件 **1-NFE FID 2.92**，无 EDM 预处理器，优于 iCT 2.83 之外的 ECT 3.60、sCT 2.97、IMM 3.20（Table 3；与 iCT 2.83 接近）。
5. 消融：r≠t 采样比例 0%（退化为 Flow Matching）时 1-NFE FID 崩到 **328.91**；25% 时最优 61.06（Table 1a，B/4 80 epoch 基准）。
6. JVP 切向量必须取 (v,0,1)：改成 (v,0,0) 或 (v,1,0) 分别恶化到 268.06 / 329.22（Table 1b）。
7. 自适应加权损失 p=1.0 最优（61.06），p=0（纯 L2）79.75（Table 1e）。
8. CFG 尺度消融：ω=1（无 CFG）61.06 → ω=3.0 最优 15.53；κ 混合技巧进一步 20.15→18.63（Table 1f、Table 5）。
9. JVP 额外开销仅约 **16%** 墙钟时间（v4-8 TPU 实测 0.052 vs 0.045 s/iter，Appendix B.4）。
10. 基线参考：DiT-B/4 250-NFE FID 68.4、SiT-B/4 58.9；潜空间用 SD-VAE（32×32×4）（§5）。
11. 与多步家族对照：MAR-H 256×2 NFE FID 1.55、VAR-d30 10×2 NFE 1.92、LDM-4-G 250×2 NFE 3.60（Table 2）。

**架构要点**
1. 定义平均速度 u(z,r,t)=∫v dτ/(t−r)，对它关于 t 微分得恒等式 u = v − (t−r)·du/dt。
2. 全导数 du/dt 展开为 JVP：v·∂_z u + ∂_t u，用 torch.func.jvp / jax.jvp 一次前向-反向算出，stop-grad 避免二阶梯度。
3. 训练目标：u_θ 回归 u_tgt = v_t − (t−r)·JVP，其中 v_t = ε−x 是条件速度；r=t 时退化为标准 Flow Matching。
4. 时间对 (r,t) 用 lognorm(−0.4,1.0) 独立采样再排序，网络以 (t, t−r) 位置嵌入条件化；骨干沿用 DiT/adaLN-Zero 不改结构。
5. CFG 折进基真场：v~ = ωv_t + (1−ω)u_θ(z,t,t)，推理仍 1-NFE、不付双倍 NFE。
6. 采样即 z₀ = z₁ − u(z₁,0,1)（单步 Euler 式直接位移）。

**局限**
1. 只在 ImageNet 类条件与 CIFAR 上验证，**未做文本到图像/大规模 T2I**，可扩展性未证实（后续 iMF、Modular MeanFlow 等工作 2025-12 起专门讨论其规模化难点，arXiv:2512.02012）。
2. 1-NFE 好数字依赖把 CFG 折进训练；无 CFG 时 1-NFE 质量差一个量级（B/4 上 61.06 vs 3.43 级 XL）。
3. 每步训练需一次 JVP，约 16% 额外开销，且与部分算子/并行栈兼容性差。
4. r≠t 采样比例、lognorm 参数、损失幂次 p 等超参敏感，需逐数据集调节（Table 1）。

**与已有篇目承接**：直接踩在 cmfmdit 三件套上——把 Consistency Models 的「网络行为一致性」换成「场定义恒等式」（无需离散课程），把 Flow Matching/rectified flow 的瞬时速度升级为平均速度；与 edm 的预处理设计正交（CIFAR 上特意不用 EDM precond）；1-NFE 对标 mar 篇 MAR-H 的多步 per-token 扩散，是「步数压缩」主线的 2025 标志。

**时间线位置**：2025-05-19 挂 arXiv、NeurIPS 2025 收录，位于 sd3(2024) 与后续 AlphaFlow(2025-10)/iMF(2025-12) 之间，是一步生成从「蒸馏技巧」走向「原生训练框架」的转折点。

---

## 正选 ③ Wan2.2 —— MoE 视频扩散 + 高压缩 VAE 的开源旗舰

- **标题**：Wan2.2: Open and Advanced Large-Scale Video Generative Models（技术报告与 Wan2.1 共享：arXiv 2503.20314；Wan2.2 本体以 GitHub README 为一手来源）
- **发布**：2025-07-28 开源权重与推理代码；机构：阿里巴巴通义万相团队；仓库 https://github.com/Wan-Video/Wan2.2，**17,976 stars / 2,331 forks**（Apache-2.0）
- **核心贡献**：把 MoE 引入视频扩散去噪过程（高噪声专家管布局、低噪声专家管细节，总 27B 每步仅激活 14B），并配 4×16×16 高压缩 VAE 的 5B 稠密模型，把 720P@24fps 视频生成带进消费级显卡。

**关键数字**（出处：GitHub README，https://github.com/Wan-Video/Wan2.2 ）
1. A14B 系列总参 **27B、每步激活 14B**；高/低噪声专家切换点 t_moe 对应 SNR_min/2（MoE 节）。
2. MoE 有效性：Wan2.2(MoE) 验证 loss 低于 Wan2.1 及两种单专家混配变体（验证 loss 曲线图，0.1203 vs ≈0.1205–0.1207）。
3. 训练数据较 Wan2.1 扩增 **+65.6% 图像、+83.2% 视频**（Complex Motion 节）。
4. TI2V-5B 的 Wan2.2-VAE 压缩比 **T×H×W = 4×16×16**，信息压缩率 64（Wan2.1-VAE 为 4×8×8 / 48）；加 patchify 后总压缩 4×32×32。
5. VAE 重建：Wan2.2-VAE **PSNR 33.223 / SSIM 0.922 / LPIPS 0.022**，优于 Wan2.1-VAE 32.222/0.911/0.026，且在高压缩下打平 Hunyuan 33.298/0.922/0.023（VAE 对比表）。
6. TI2V-5B 单张 RTX 4090 生成 **5 秒 720P 视频 < 9 分钟**，720P@24fps 中最快梯队；实测 4090 上 T2V 534.7s/峰值 22.9GB（效率表）。
7. A14B 单卡 H20 720P T2V 需 4048.7s/59.8GB；8×H100 降到 155.1s/37.1GB（效率表）。
8. 单卡 A14B 推理需 ≥80GB 显存（offload 模式），TI2V-5B 需 ≥24GB（Run 节注）。
9. 模型矩阵 5 个权重：T2V-A14B、I2V-A14B（480P/720P）、TI2V-5B（720P）、S2V-14B（语音驱动）、Animate-14B（角色动画/替换）。
10. 衍生时间线：2025-08-26 S2V 发布、09-19 Animate 发布、11-13 Animate 并入 Diffusers（News 节）。
11. Wan-Bench 2.0 等官方对比榜单数字未在 README 全文给出定量表，**标「未公开（README 仅称 TOP among open/closed-sourced models）」**。

**架构要点**
1. 数据：电影级美学数据带灯光/构图/对比度/色调细粒度标签；总量 +65.6%/+83.2%。
2. 文本编码器沿用 T5（支持中英双语），提示可用 Qwen 系列本地/云端扩写。
3. 去噪骨干为两个 14B 专家 DiT：高 SNR 阶段用低噪声专家、低 SNR 用高噪声专家，按 t_moe（SNR_min/2 处）硬切换，无路由网络。
4. TI2V-5B 用 Wan2.2-VAE（4×16×16）+ patchify，统一支持文生视频与图生视频。
5. 推理工程：FSDP + DeepSpeed Ulysses 序列并行、FlashAttention3、模型 offload 与 dtype 转换。
6. 生态：ComfyUI / Diffusers / LightX2V / DiffSynth-Studio 全线接入。

**局限**
1. A14B 推理门槛高：720P 单卡 ~60GB 峰值显存、H20 上单条约 67 分钟，对消费级不友好。
2. MoE 双专家总显存占用近 27B 两份权重，训练/存储成本翻倍。
3. 视频时长仍限约 5 秒短片；长视频一致性未解决（社区 Helios 等需外接方案）。
4. Wan2.2 无独立 arXiv 技术报告（与 Wan2.1 共享），定量基准（Wan-Bench）一手数字披露有限。

**与已有篇目承接**：ldm 的潜空间思想在视频域的 2025 落地——VAE 压缩从图像 8×8 推到时空 4×16×16；sd3 的 MM-DiT+rectified flow 范式延续到视频 DiT，并把 MoE 从 π0 式机器人策略（robot 方向）带回生成模型；ddpm 的去噪时间表被「按 SNR 分段专家化」重新切割。

**时间线位置**：2025-07-28 开源，介于 HunyuanVideo(2024-12) 与 Veo3(2025-05，闭源) 之后，是 2025 下半年开源视频生成的旗舰底座，后续 Wan2.2-Animate/S2V 与 2026 年 Wan2.7 Pro 均建于此。

---

## 正选 ④ Qwen-Image —— 把文字真正「写对」的 20B MMDiT 图像基础模型

- **标题**：Qwen-Image Technical Report
- **arXiv**：2508.02324（v1: 2025-08-04）；机构：阿里巴巴 Qwen 团队；仓库 https://github.com/QwenLM/Qwen-Image，**8,407 stars**（Apache-2.0；权重在 HF/ModelScope）
- **核心贡献**：用「文本渲染数据管线 + 渐进式课程训练 + Qwen2.5-VL 语义与 VAE 重建双编码」把多行/段落级中英文字渲染做到首位，同时以 20B MMDiT 在通用生成与编辑基准全面 SOTA。

**关键数字**（出处：arXiv HTML，https://arxiv.org/html/2508.02324 ；GitHub README 图）
1. GenEval：基础（SFT）模型已超 Seedream 3.0 与 GPT Image 1[High]，**RL 后 0.91**，是榜单上唯一过 0.9 的基础模型（§5.2.2 GenEval 节；基座约 0.87，第三方复测一致，arXiv:2607.09133 表）。
2. DPG-Bench 总分 **88.32**，表中最高（50×2 NFE 设定；arXiv:2607.09133 Table 4.1 复核同值）。
3. OneIG-Bench-EN 总分 0.539、OneIG-Bench-ZH 0.548（README 图；对照 GPT Image 1 0.533/0.530、Seedream 3.0 0.528/0.528）。
4. 中文渲染 ChineseWord(ZH) **0.583** vs Seedream 3.0 0.361 / GPT Image 1 0.331；OneIG-Text(ZH) 0.963；LongText-Bench(ZH) 0.946（README 图）。
5. 英文渲染 OneIG-Text(EN) 0.891、LongText-Bench(EN) 约 0.945、CVTG-2K 0.829（README 图；第三方 SeFi-Image 论文复核 LongText 0.945 / CVTG-2K 0.829，arXiv:2606.22568 引用表）。
6. 编辑：GEdit-EN 7.56 / GEdit-CN 7.59 / ImgEdit 4.27 / GSO 15.11，均列 README 雷达图第一梯队。
7. 模型为 **20B 参数 MMDiT**（GitHub README Introduction），文本侧接 Qwen2.5-VL，图像侧接 VAE 编码器（抽象+GitHub）。
8. 推理常规 50 步 + CFG（arXiv:2607.09133 记 50×2 NFE，FID 设定一致）。
9. 单卡单次前向约 10.7 GFLOPs 量级换算见 arXiv:2512.16371 Appendix A（Qwen-Image 20B 单次调用 10.7 GFLOPs、50 步约 1.07e3 GFLOPs——为第三方实测口径，供参考）。
10. 训练课程：从无文本渲染起步 → 简单文字 → 复杂多行 → 段落级描述逐级放大（摘要）。
11. 编辑任务范式含 T2I/TI2I 之外新增 I2I 重建任务以对齐 Qwen2.5-VL 与 MMDiT 潜空间（摘要）。

**架构要点**
1. 条件编码：Qwen2.5-VL 提取语义特征 + 同一原图再过 VAE 编码器取重建特征，编辑时双路注入（dual-encoding）。
2. 生成骨干为 MMDiT 双流结构（继承 sd3 的 joint attention 设计，20B 规模）。
3. 数据管线：大规模收集→过滤→标注→合成→平衡，专门解决文字像素级监督稀缺。
4. 渐进课程：non-text → 简单文本 → 复杂文本 → 段落级；先字母语言后攻克中文语素文字。
5. 多任务训练统一 T2I/TI2I/I2I，编辑模块在语义一致与视觉保真间平衡。
6. SFT 之后加 RL（奖励含文本准确率与美学），GenEval 0.87→0.91 的关键一步。

**局限**
1. 20B 稠密 + 50 步采样，推理成本高；官方蒸馏版 Qwen-Image-Lightning 才降到 2–8 步（arXiv:2607.09133 表）。
2. 原生分辨率与任意长宽比支持有限（论文以方形/固定分辨率为主），2K 级长文本留待 Qwen-Image-2.0（2026-05）。
3. 训练数据管线细节未完全开放（仅方法与配比叙述，数据集未释出）。
4. 小字、竖排、强透视文字仍有错字率（论文 Figure 1 定性对比中承认非零误差）。

**与已有篇目承接**：sd3 篇 MM-DiT+rectified flow 的直接工业放大版，并回答 sd3 遗留的「文字渲染差」；文本条件从 CLIP/T5 换成 VLM（Qwen2.5-VL），呼应 ldm 篇条件机制的演进；RL 后训练与 edm 的设计空间方法论互补。

**时间线位置**：2025-08-04 报告、2025-08-05 前后开源，位于 FLUX.1(2024-08)/SD3.5(2024-10) 之后、Qwen-Image-Edit(2025-08-19) 与 Qwen-Image-2.0(2026-05) 之前，是 2025 年中文社区影响力最大的开源文生图底座。

---

## 备选 ⑤ BAGEL —— 万亿 token 交错预训练涌现出的开源统一模型

- **标题**：BAGEL: Emerging Properties in Unified Multimodal Pretraining
- **arXiv**：2505.14683（v1: 2025-05-23，v3: 2025-07-27）；机构：ByteDance Seed + HKUST + UCSC 等；仓库 https://github.com/ByteDance-Seed/Bagel，**6,198 stars**（Apache-2.0）
- **核心贡献**：decoder-only 架构在万亿级交错文本/图像/视频/网页 token 上统一预训练，能力随 token 数「分阶段涌现」（理解→生成→编辑→智能编辑），开源统一模型首次大幅反超生成专用模型。

**关键数字**（出处：arXiv HTML v3，https://arxiv.org/html/2505.14683v3 ）
1. GenEval 总分 **0.88**（LLM rewriter 设置，对齐 MetaQuery-XL 口径），超 FLUX.1-dev 0.82、SD3-Medium 0.74、Janus-Pro 0.80；无 rewriter 仍有 0.82（§7.2）。
2. WISE 世界知识：**0.70**（带 CoT）vs 不带 CoT 0.52、前开源 SOTA MetaQuery-XL 0.55；仅次于 GPT-4o（§7.2、§7.4）。
3. IntelligentBench 智能编辑 **44.9**，带 Self-CoT 后 **55.3**；对照 Step1X-Edit 14.9、Gemini 2.0 57.6、GPT-4o 78.9（Table 8）。
4. GEdit-Bench 与 Step1X-Edit 相当且超 Gemini 2.0；RISEBench 6.1→11.9、KRIS-Bench 56.21→60.18（CoT 增益，§7.4）。
5. 规模：总参 14B、激活约 7B（7B+7B MoT 式记述见 OmniGen2 对比表，arXiv:2506.23044）；理解侧 MMBench 85.0 / MMMU 55.3 / MM-Vet 67.2（同表）。
6. 预训练数据为「trillions of tokens」交错多模态语料（摘要）。
7. 涌现曲线：低分辨率预训练段先出现理解/生成，高分辨率 CT 段后出现编辑、最后出现智能编辑；ViT+VAE 双特征显著优于仅 VAE（Figure 7）。
8. 原生支持任意长宽比、中英双语（§7.2 定性）。

**架构要点**：① SigLIP ViT（理解）与 VAE（生成）双视觉通道；② decoder-only Transformer 混合 next-token（文本/ViT 特征）与扩散式生成（VAE 潜变量）；③ 交错数据统一预训练；④ 高分辨率 continual training；⑤ Self-CoT 推理增强生成/编辑。

**局限**：① 智能编辑仍远逊 GPT-4o（55.3 vs 78.9）；② 生成速度含扩散迭代，非一步；③ 权重虽开，万亿 token 数据配方不可复现；④ 384 以上分辨率训练成本高。

**承接**：Janus-Pro 的「解耦编码」在 BAGEL 演变为「ViT+VAE 双通道+单 decoder」；扩散生成头承接 ddpm/sd3；其「理解反哺生成」论证正面对话 mar 篇的 AR×扩散融合。

**时间线**：2025-05-23 v1，与 MeanFlow 同月，正选 Janus-Pro 的直接后继对照组。

---

## 备选 ⑥ Infinity —— 位级自回归把词表推到 2^64（VAR 直系后续）

- **标题**：Infinity: Scaling Bitwise AutoRegressive Modeling for High-Resolution Image Synthesis
- **arXiv**：2412.04431（v1: 2024-12-05；**CVPR 2025 Oral**）；机构：字节跳动 FoundationVision（VAR 原班人马）；仓库 https://github.com/FoundationVision/Infinity，**1,592 stars**（MIT）
- **核心贡献**：把 VAR 的「下一尺度预测」从索引词表升级为位级预测——无限词表分类器(IVC)+位级自纠错，8B 模型 GenEval 0.73 超 SD3-Medium，0.8 秒出 1024² 图。

**关键数字**（出处：arXiv HTML，https://arxiv.org/html/2412.04431v2 及 v1 摘要）
1. GenEval **0.73** vs SD3-Medium 0.62；ImageReward **0.96** vs 0.87；人工偏好胜率 66%（摘要）。
2. 1024×1024 生成耗时 **0.8 秒**，比 SD3-Medium 快 **2.6×**（无额外优化，摘要）。
3. 词表规模扩展至 **2^64**（位级二值球面量化 BSQ），模型 zoo 提供 2^16/2^24/2^32/2^64 档（项目页）。
4. 分类器成本论证：索引式 d=32 词表需 **8.8 万亿**参数输出层，位级分类器仅 **0.13M**（项目页/论文）。
5. 模型规模含 2B/8B 档（后续加速工作以 Infinity-2B 为基座，arXiv:2507.20454）。
6. 位翻转自纠错（random bit flipping）逐级纠正早期 token 误差（论文方法节，转述见 arXiv:2512.02931 §3）。
7. 自回归文生图新纪录、CVPR 2025 Oral；VAR 前身获 NeurIPS 2024 Best Paper（项目页）。

**局限**：① 投稿 2024-12-05，略早于调研窗口起点（故列备选）；② 仍需 VQ 式分词器（位级残差量化），与 mar 的「无 VQ」路线对立；③ 高分辨率依赖多尺度残差结构，超长提示语义对齐弱于扩散系；④ 0.73 GenEval 已被 2025 年后续（Janus-Pro 0.80、Qwen-Image 0.91）超越。

**承接**：VAR(2024, NeurIPS 最佳论文) → Infinity 是「自回归图像生成」主线在 2025 的速度巅峰，与 mar（连续 token + 每 token 扩散）构成 AR 阵营内部两条路线的正面对照。

**时间线**：2024-12-05 投稿、2025 年 CVPR Oral，窗口期边缘的自回归高速路线标杆。

---

## 脉络建议（供编排参考）
2024 末 mar 收官「AR×扩散打通」后，2025 年 gen 主线四分支：① 统一理解-生成（Janus-Pro 01 → BAGEL 05）；② 步数压缩/原生一步（MeanFlow 05，承接 cmfmdit）；③ 视频工业化（Wan2.2 07，承接 sd3 的 DiT+rectified flow 到时空）；④ 条件与渲染攻坚（Qwen-Image 08）。时间轴顺序建议：Janus-Pro(2025-01) → MeanFlow(2025-05) → [BAGEL(2025-05)] → Wan2.2(2025-07) → Qwen-Image(2025-08) → [Infinity 置 CVPR2025 节点]。
