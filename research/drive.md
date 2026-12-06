# 端到端自动驾驶 · 2025.01–2026.10 调研简报

调研时间：2026-10。范围：2025 年初至 2026 年 10 月的优秀论文/开源项目。
已有 drive 类条目（不重复选题）：uniad(CVPR2023)、vad(ICCV2023)、streampetr(ICCV2023)、fbocc(CVPRW2023/ECCV2024)、paradrive(CVPR2024)、drivevlm(CoRL2024)、e2edrive(2016)、stp3(ECCV2022)、diffusiondrive(CVPR2025)；world 类另有 unisim/gaia1/occworld/drivewm/vista（世界模型方向不再重复）。

**正选 4 篇**：DiffusionDriveV2、ReCogDrive、Alpamayo-R1、RAD
**备选 2 篇**：ORION、NAVSIM v2（Pseudo-Simulation）

选题逻辑：DiffusionDriveV2 是已有篇目 DiffusionDrive 的正统续作（同一团队）；ReCogDrive 与 ORION 同为小米系 VLM 驾驶工作，取影响力与指标更全的 ReCogDrive 为正选、ORION 备选；Alpamayo-R1 代表工业界首个开源推理 VLA；RAD 代表「3DGS 闭环 RL 训练」新范式；NAVSIM v2 作为评测基装备选（2025 年后几乎所有 E2E 工作的评测底座）。

---

## 正选 1：DiffusionDriveV2 —— RL 约束的截断扩散规划

1. **基本信息**
   - 标题：DiffusionDriveV2: Reinforcement Learning-Constrained Truncated Diffusion Modeling in End-to-End Autonomous Driving
   - arXiv: 2512.07745（v1，2025-12-08）
   - 机构：华中科技大学 + 地平线机器人 + 武汉大学（Jialv Zou, Shaoyu Chen, Bencheng Liao 等；通讯 Xinggang Wang）
   - 代码：https://github.com/hustvl/DiffusionDriveV2 （★379，创建于 2025-12-09）
   - 出处：https://arxiv.org/abs/2512.07745 、https://arxiv.org/html/2512.07745v1

2. **核心贡献（一句话）**：针对 DiffusionDrive「模仿学习只监督正样本锚点 → 负模态大量低质/碰撞轨迹」的缺陷，首次把 GRPO 成功迁移到截断扩散模型（锚内 GRPO + 锚间截断 GRPO + 乘性探索噪声），在保留多模态多样性的同时把 NAVSIM v1/v2 双双刷到新纪录。

3. **关键数字**（出处均为论文原文 https://arxiv.org/html/2512.07745v1 ）
   - NAVSIM v1 navtest：**PDMS 91.2**（NC 98.3 / DAC 97.9 / TTC 94.8 / Comf 99.9 / EP 87.5），刷新 SOTA
   - 比 DiffusionDrive（88.1）**+3.1 PDMS**，EP 单项 **+5.3**（82.2→87.5）
   - 比同为 RL 方法的 DIVER（88.3）**+2.9 PDMS**；比 DriveSuprim（89.9）+1.3
   - 仅用 ResNet-34（**21.8M 参数**）即超过 V2-99（**96.9M**）的 Hydra-MDP/GoalFlow（均 90.3）
   - NAVSIM v2 navtest：**EPDMS 85.5**（新纪录；子项指标在论文 HTML 版 Table 2 为图片，文本未公开）
   - 推理仍只需 **2 步去噪**（同 DiffusionDrive 截断扩散）
   - RL 训练仅 **10 epoch**、batch 512、8×NVIDIA L20，lr 2e-4；mode selector 另训 20 epoch
   - 训练时 η=1（DDPM 随机采样）探索、推理 η=0（DDIM 确定性）
   - 乘性噪声：每轨迹仅纵向+横向两个高斯标量，min std 0.04；去噪折扣 γ=0.8
   - 消融：更精细的两段式 selector 仅 +0.2 PDMS、排序损失再 +0.2；把 DiffusionDrive 换上同款 selector 只提升 1 PDMS、仍远落后于 V2（证明增益来自 RL 而非选择器）

4. **架构要点**
   1. 沿用 DiffusionDrive：感知编码器 + K-Means 锚点 GMM 先验的截断扩散解码器，直接以 DiffusionDrive 预训练权重冷启动；
   2. 尺自适应乘性噪声 τ′=(1+ε_mul)τ 做探索，保持轨迹平滑（加性噪声会产生折线）；
   3. **Intra-Anchor GRPO**：只在同一锚点（同一驾驶意图）采样的 G 条轨迹内做组相对优势估计，防止「直行 vs 转弯」互比导致模态坍缩；
   4. **Inter-Anchor Truncated GRPO**：负优势截断为 0、碰撞轨迹强制优势 -1，「只奖相对进步、只罚绝对失败」，引入全局可比性；
   5. 两阶段 coarse-to-fine mode selector（BEV 可变形交叉注意力 + agent/map query + Margin-Rank 损失）挑选最终轨迹；
   6. IL 损失作正则防止 RL 过拟合破坏通用驾驶能力。

5. **局限**
   - RL 依赖 NAVSIM 非反应式仿真的 PDMS 奖励，对反应式交通/真实闭环的泛化未验证；
   - 相比 V1 增加 RL 阶段与更大 selector，训练管线更重（RL 10 epoch + selector 20 epoch）；
   - 多样性-质量权衡的 Div./Top-K PDMS 指标为作者自定义，尚无公认基准；
   - NAVSIM v2 子项分数在 HTML 版为图片表格，未逐项目前无法核实（标「未公开」）。

6. **与已有篇目承接**：DiffusionDrive（CVPR 2025，已有篇目）的直系续作，同团队（HUST+地平线）；同时延续 VAD/UniAD 一脉的稀疏查询感知栈；RL 思想与 RAD（正选 4）同属 2025 年「E2E 后训练 RL 化」浪潮。

7. **时间线位置**：2025-12，位于 DiffusionDrive（2024-11 公开/CVPR 2025）之后约一年，是「扩散规划 + 强化学习」交汇点上 NAVSIM 双榜纪录保持者。

---

## 正选 2：ReCogDrive —— VLM 认知先验 × 扩散规划 × DiffGRPO

1. **基本信息**
   - 标题：ReCogDrive: A Reinforced Cognitive Framework for End-to-End Autonomous Driving
   - arXiv: 2506.08052（v1 2025-06-09；v2 2025-09-29）；录用 **ICLR 2026**（据官方仓库 README）
   - 机构：华中科技大学 + 小米汽车（Yongkang Li, Kaixin Xiong 等；通讯 Xinggang Wang）
   - 代码：https://github.com/xiaomi-research/recogdrive （★624）；模型与数据同步开源 HuggingFace
   - 出处：https://arxiv.org/html/2506.08052v2

2. **核心贡献（一句话）**：把驾驶域适配的 VLM（InternVL3-8B）的「认知 token」作为条件注入 DiT 扩散规划器，再以 NAVSIM 仿真器 PDMS 为奖励做 DiffGRPO 强化微调，纯视觉取得 NAVSIM PDMS 90.8 与 Bench2Drive DS 71.36 双 SOTA。

3. **关键数字**（出处 https://arxiv.org/html/2506.08052v2 ，Tab.1–5、附录 Tab.6–12）
   - NAVSIM navtest：**PDMS 90.8**（NC 97.9 / DAC 97.3 / TTC 94.9 / Comf 100 / **EP 87.3**），纯相机输入
   - 超 DiffusionDrive（88.1，相机+LiDAR）**+2.7**；超 WoTE（88.3）+2.5；超纯视觉前 SOTA PARA-Drive（84.0）**+6.8**；超直接轨迹微调的 InternVL3-8B（83.3）**+7.5**
   - 扩展指标 EPDMS 83.6（DDC 99.5 / LK 96.6 SOTA），超 ARTEMIS（83.1）
   - Bench2Drive（CARLA 闭环 220 路线）：**DS 71.36 / SR 45.45%**，多能力均值 42.03%；紧急制动 69.09%、交通标志 71.34
   - 消融链：纯轨迹 SFT 82.4 → +驾驶预训练 84.1（+1.7）→ +扩散规划器 86.5（+2.4）→ +DiffGRPO **90.8（+4.3）**
   - 推理速度：扩散规划器 0.0750s vs 纯文本自回归 0.5839s，**7.8× 加速**且消除 0.01% 格式错误；整机约 **13.3Hz**（对比 InternVL3-2B 直出 1.7Hz、8B 直出 0.9Hz）
   - 去噪：训练 100 步、推理仅 **5 步**（DiT 16 层、hidden 384）
   - 数据：12 个开源驾驶 QA 数据集共 **310 万** QA，质控后保留 **230 万**；NAVSIM 自动标注 77.5 万条
   - RL 超参：γ=0.6（按去噪步折扣）、BC 权重 0.001、σ_min=0.02，RL 仅 10 epoch
   - VQA：DriveLM GPT-Score 67.30（超 GPT-4o 67.27）；DriveBench 平均 56.71（GPT-4o 51.96）
   - 训练硬件：32×NVIDIA H20

4. **架构要点**
   1. 三阶段分层数据管线（生成→改写扩模板→Qwen2.5-VL 打分过滤，<60 分丢弃），构建「感知→动态理解→规划推理→反事实推理」四级认知 VQA；
   2. InternVL3-8B（300M InternViT + Qwen2.5）驾驶域 SFT 3 epoch；
   3. 冻结 VLM，其隐藏态 F_h 作「认知 token」经交叉注意力注入 DiT 扩散规划器（SwiGLU/RMSNorm/RoPE/QK-Norm），历史轨迹拼接、自车状态 AdaLN 调制；
   4. 行为克隆训扩散规划器 200 epoch；
   5. DiffGRPO：采样 G 条轨迹用 NAVSIM 仿真器算 PDMS 作奖励，组内标准化优势 + BC 正则，去噪步按 γ 折扣；
   6. VLM 的高层指令/CoT 输出为可选（实验显示 NAVSIM 上无增益）。

5. **局限**
   - 官方附录承认：难以处理多相机输入与视频帧序列、推理延迟仍偏高（对比非 VLM 方法）；
   - CoT 文本引导在 NAVSIM 上无增益（90.8→90.7），VLM 主要充当特征提取器，「认知」贡献更多是预训练先验而非在线推理；
   - RL 奖励完全绑定 NAVSIM PDMS，存在 benchmark 过拟合风险；
   - 仅在仿真评测，未实车验证。

6. **与已有篇目承接**：DriveVLM（已有篇目，快慢双系统、VLM 低频引导）的单系统升级——不再用语言空间输出轨迹，而是 VLM 先验 + 扩散动作头；扩散规划器承接 DiffusionDrive 思路但改为认知条件引导；规划目标与 uniad/vad 同源的 NAVSIM 闭环指标体系。

7. **时间线位置**：2025-06 公开、ICLR 2026 录用，是「VLM+驾驶」从双系统（DriveVLM 2024）走向「VLA 单系统 + RL 后训练」的标志性节点。

---

## 正选 3：Alpamayo-R1 —— NVIDIA 首个开源推理 VLA（10B）

1. **基本信息**
   - 标题：Alpamayo-R1: Bridging Reasoning and Action Prediction for Generalizable Autonomous Driving in the Long Tail
   - arXiv: 2511.00088（v1 2025-10-30；v2 2026-01-07）；CES 2026 更名 Alpamayo 1
   - 机构：NVIDIA（Yan Wang, Wenjie Luo, Boris Ivanovic, Marco Pavone 等 40+ 作者）
   - 代码：https://github.com/NVlabs/alpamayo （★2038）；权重 nvidia/Alpamayo-R1-10B（OpenMDW-1.1 许可）；配套 AlpaSim 仿真器（★1269）与 PhysicalAI-AV 数据集
   - 出处：https://arxiv.org/html/2511.00088v2 、https://github.com/NVlabs/alpamayo

2. **核心贡献（一句话）**：以 Cosmos-Reason 为骨干构建模块化推理 VLA，用「因果链（Chain-of-Causation）」结构化推理标注 + SFT/RL 多阶段训练把「可解释推理」与「连续轨迹生成」显式对齐，并全量开源权重/代码/数据/仿真。

3. **关键数字**（出处 https://arxiv.org/html/2511.00088v2 摘要与 §6、GitHub README）
   - 困难样本规划精度较无推理轨迹基线 **最高 +12%**；闭环仿真近距遭遇率 **-35%**
   - RL 后训练：推理质量 **+45%**、推理-动作一致性 **+37%**
   - 公开基准（PhysicalAI-AV 644 条留出）：10B minADE6@6.4s **0.849m**，比 0.5B（0.913m）提升 7.0%
   - 闭环 AlpaSim：近距遭遇率 10B **4.0%** vs 0.5B 9.0%；冲出道路率 16.0% vs 19.0%；AlpaSim Score **0.72** vs 0.35
   - 实车路测实时性：**99ms 延迟**，完成城市部署演示
   - 模型规模：10B 总量 = Cosmos-Reason 骨干 8.2B + 扩散动作专家 2.3B；scaling 实验 0.5B→7B 持续改善
   - 轨迹输出：6.4s 视野、**64 个路点 @10Hz**
   - 数据：Cosmos-Reason 后训练于 370 万 VQA 样本（含 2.47 万驾驶视频 VQA，DeepSeek-R1 蒸馏推理轨迹）；另增 10 万驾驶关键目标+推理标注；Alpamayo 1 Nano 训练使用 8 万小时驾驶、>10 亿图像（官方 alpamayo-recipes）
   - 推理硬件门槛：单卡 ≥24GB VRAM（RTX 3090/4090、A100、H100 实测）

4. **架构要点**
   1. 模块化 VLA：任意 VLM 骨干（默认 Cosmos-Reason）+ 领域视觉编码 + 扩散（flow-matching）动作专家；
   2. 输入多相机视频 + 自车运动历史 + 文本指令，自回归输出 CoC 推理链 → 条件化动作专家解码连续轨迹；
   3. CoC 标注框架：人在环 + 自动标注混合管线，产出「场景证据→决策」因果对齐的结构化推理轨迹；
   4. 多阶段训练：驾驶域 SFT 激发推理 → RL 强化推理-动作一致性与推理质量；
   5. 闭环评测用自研 AlpaSim 神经渲染仿真器（同步开源）。

5. **局限**
   - 官方声明：非完整驾驶栈，无导航/路线条件输入、无冗余安全机制、未经车规验证；
   - v1.0 开源权重未经 RL 后训练（RL 版权重未随首发放出），复现论文上限有差距；
   - 强依赖 CoC 自动标注管线质量；VLM 骨干推理成本高于传统规划器（虽做到 99ms）；
   - 主评测基于自家 PhysicalAI-AV/AlpaSim，与 NAVSIM 等公共榜单不直接可比。

6. **与已有篇目承接**：DriveVLM 的工业级演进——同样「慢思考」，但从双系统走向单一 VLA 且推理轨迹显式因果化、条件化控制生成；扩散动作专家与 DiffusionDrive 的生成式规划一脉；开源程度（权重+仿真+数据）远超此前所有 drive 篇目。

7. **时间线位置**：2025-10 底公开、CES 2026（1 月）发布为 Alpamayo 1，3 月跟进 1.5（RL 后训练+导航+VQA）、其后 34B Alpamayo 2 Super，是 2026 年「推理 VLA 开源生态」的起点。

---

## 正选 4：RAD —— 3DGS 数字孪生中的大规模闭环 RL

1. **基本信息**
   - 标题：RAD: Training an End-to-End Driving Policy via Large-Scale 3DGS-based Reinforcement Learning
   - arXiv: 2502.13144（v1 2025-02-18；v2 2025-10-21）；录用 **NeurIPS 2025**
   - 机构：华中科技大学 + 地平线机器人（Hao Gao, Shaoyu Chen 等；通讯 Xinggang Wang）
   - 代码：https://github.com/hustvl/RAD （★278，RL 训练核心代码已开源）；项目页 https://hgao-cv.github.io/RAD
   - 出处：https://arxiv.org/html/2502.13144v2

2. **核心贡献（一句话）**：首次在 3DGS 高保真数字孪生环境中对端到端驾驶策略做大规模闭环 PPO 强化训练（IL 作正则保持人类对齐），碰撞率较模仿学习降低 3 倍，打通「真实传感器输入→闭环 RL」链路。

3. **关键数字**（出处 https://arxiv.org/html/2502.13144v2 §3–§4、附录 A）
   - 闭环碰撞率 **3× 低于** IL 基线（摘要/§4.3）
   - 训练策略消融：纯 IL CR 0.229 / ADD 0.238；纯 RL CR 0.143 / ADD 0.345；**IL+RL 混合 CR 0.089 / ADD 0.257**（安全性最优且行为保真）
   - 奖励消融：去掉动态碰撞奖励 CR 升至 0.238（vs 全奖励 0.089）；只留辅助目标去掉 PPO，CR 0.187
   - 数据规模：**2000 小时**真实专家驾驶演示用于预训练；**4305 个**真实场景重建为 3DGS 环境（3968 训练 / 337 评测），每段 8s @10Hz
   - 动作空间：横向 61 档（±0.75m）× 纵向 61 档（0–15m），0.5s 短视野解耦离散化
   - RL:IL 交替比 **4:1**（每轮 RL 320 迭代 = 4 段 clip，滑窗 FIFO）
   - 策略输出横向/纵向动作概率分布与对应价值函数 V_x/V_y，GAE 分维度优势估计
   - 评测体系：9 项闭环指标（DCR/SCR/CR、PDR/HDR/DR、ADD、纵/横向 Jerk）
   - 一致性分析：同一策略在 3DGS 环境与真实世界的轨迹演化高度一致（Fig.5，定性+定量）

4. **架构要点**
   1. 感知预训练：BEV 编码器 + 地图 token（MapTR 系）+ agent token（PIP 系）用真值监督；
   2. 规划预训练：冻结感知，图像编码器+规划头用大规模演示初始化动作分布（focal loss 离散动作分类）；
   3. 3DGS 环境：基于 StreetGaussian 扩展（路面 mesh 约束、天空分离、前景位姿优化+深度/法向一致性），他车 log-replay，自车自行车运动学模型推进；
   4. 强化后训练：N 个 worker 并行 rollout，PPO（横纵独立裁剪）+ IL 正则交替更新；
   5. 奖励四类：动态碰撞、静态碰撞、位置偏移、航向偏移，触发即终止回合；
   6. 方向性辅助目标（加减速/左右转概率质量调整）缓解稀疏奖励。

5. **局限**
   - 3DGS 环境非反应式：他车按日志回放，不响应自车行为（作者明示）；
   - 渲染对非刚性行人、未观测视角、低光照场景仍有瑕疵；
   - 奖励含「贴合专家轨迹」项，本质仍锚定人类驾驶分布，超越人类的能力有限；
   - 未在 NAVSIM/CARLA 等公共榜单上与主流方法对比，CR/ADD 为自定义私有基准。

6. **与已有篇目承接**：感知栈继承 VAD/UniAD 系（同团队地平线+HUST），把「开环 IL」范式升级为「闭环 RL」；与已有 world 类篇目 unisim 的神经仿真思路呼应，但从「评测」前推到「训练」；是 DiffusionDriveV2（GRPO 于 NAVSIM 奖励）之外的另一条 RL 路线（PPO 于 3DGS 真实感奖励）。

7. **时间线位置**：2025-02 公开（本窗口内最早的 RL-E2E 代表作），NeurIPS 2025 录用；2026 年同团队推出 RAD-2（生成器-判别器框架扩展 RL 规模，arXiv 2604.15308）。

---

## 备选 1：ORION —— 视觉-语言指令化动作生成的整体式 E2E

1. **基本信息**
   - 标题：ORION: A Holistic End-to-End Autonomous Driving Framework by Vision-Language Instructed Action Generation
   - arXiv: 2503.19755（v1 2025-03-25）；录用 **ICCV 2025**
   - 机构：华中科技大学 + 小米汽车（Haoyu Fu, Diankun Zhang 等；项目负责 Dingkang Liang / Hongwei Xie）
   - 代码：https://github.com/xiaomi-mlab/Orion （★668）；项目页 https://xiaomi-mlab.github.io/Orion/
   - 出处：https://arxiv.org/html/2503.19755v1

2. **核心贡献（一句话）**：用生成式规划器（VAE 潜分布对齐）把 LLM 的「语义推理空间」与轨迹的「数值动作空间」可微连通，辅以 QT-Former 长期记忆，在 Bench2Drive 闭环评测大幅刷新纪录（DS 77.74 / SR 54.62%）。

3. **关键数字**（出处 https://arxiv.org/html/2503.19755v1 摘要、§4、Fig.5、Tab.3–6）
   - Bench2Drive 闭环：**DS 77.74 / SR 54.62%**，超前 SOTA DriveTransformer **+14.28 DS / +19.61% SR**；超专家蒸馏+LiDAR 的 DriveAdapter +13.52 DS / +21.54% SR
   - 多能力均值：超 DriveTransformer **+16.12%**、超 DriveAdapter +12.64%；超车 71.11%、紧急制动 78.33%、交通标志 69.15%（交通标志较前法 +17.05%）
   - 范式消融（Fig.5）：纯文本输出 42.23 DS / 13.14% SR；元动作引导 VAD 双系统 44.94 / 15.45%；MLP 规划 token 70.73 / 45.12%；**ORION 生成式 77.74 / 54.62%**（能力均值 54.72 vs MLP 48.44）
   - 换扩散规划器仍超 DriveTransformer +8.51 DS / +11.53% SR（框架灵活性）
   - QT-Former 消融：交通状态显式监督 +18.32 DS / +23.26% SR；记忆库 +3.67 DS / +4.85% SR
   - 历史 query 数甜点 = 16（74.10 DS / 44.66% SR，32 个反而下降）
   - VQA+规划多任务联合训练比单任务 +3.64 DS / +9.66% SR、+1.67 BLEU
   - 配置：EVA-02-L 视觉编码器 + Vicuna-v1.5（LoRA rank 16）；场景/感知/历史 query = 512/600/16；记忆库 16 帧；训练 32×A800
   - 数据：Bench2Drive base 1000 clips（950 训/50 验），闭环 220 条路线 ×44 场景；自建 Chat-B2D VQA（Qwen2-VL-72B 自动标注）
   - nuScenes 开环 L2/碰撞率在附录 Tab.A1（HTML 版为图片表格，具体数值未公开于文本）

4. **架构要点**
   1. 多视图图像 → EVA-02-L → QT-Former（场景 query + 感知 query 检测/运动/交通灯辅助监督 + 历史 query × FIFO 记忆库）压缩为视觉 token；
   2. Vicuna LLM（LoRA）融合场景/历史/指令 token，做场景描述、历史回顾、动作推理等 VQA，并输出特殊 planning token 汇聚推理上下文；
   3. 生成式规划器：planning token 与 GT 轨迹分别映射到高斯潜变量，KL 散度对齐两空间，GRU 解码 6 模态轨迹（对应 6 类导航命令）；
   4. 联合损失 = QT 感知损失 + 语言 CE + 规划（VAE KL + MSE + 碰撞 + 边界），推理-动作端到端协同优化；
   5. Chat-B2D 自动标注管线（关键目标筛选→Qwen2-VL-72B 描述→历史队列信息）补齐闭环仿真 VQA 数据。

5. **局限**
   - 作者明示：VLM 计算复杂度高，无法实时，需压缩/剪枝才能上车；
   - Merging 与 Give Way 能力落后于 DriveAdapter（变道决策时机多样性难捕捉）；
   - 仅 CARLA/Bench2Drive 仿真闭环，未做真实数据闭环；
   - VAE 单 token 条件容量有限；换成扩散规划器反而掉点（74.x→低约 8.5 DS）。

6. **与已有篇目承接**：直接对标并超越 DriveVLM/Senna 式双系统（Fig.5 消融证明接口解耦是瓶颈）；感知端 QT-Former 承自 OmniDrive(Q-Former3D)/StreamPETR 系；规划端与 DiffusionDrive 同属生成式多模态轨迹，但以「推理 token 条件化」为差异点。

7. **时间线位置**：2025-03，ICCV 2025，是 Bench2Drive 闭环榜上 VLM 路线的第一个大幅跃升点，为随后 ReCogDrive（2025-06）等「VLM+生成式规划」工作铺路。

---

## 备选 2：NAVSIM v2 / Pseudo-Simulation —— 伪闭环评测新基座

1. **基本信息**
   - 标题：Pseudo-Simulation for Autonomous Driving（即 NAVSIM v2）
   - arXiv: 2506.04218（v1 2025-06-04；v2 2025-08-27）；录用 **CoRL 2025**
   - 机构：图宾根大学 + NVIDIA Research + Bosch + OpenDriveLab + 多伦多大学 + 斯坦福等（Wei Cao, Marcel Hallgarten, Daniel Dauner, Kashyap Chitta 等）
   - 代码：https://github.com/autonomousvision/navsim （★1130，v2 于 2025-02-28 在 main 分支发布）
   - 出处：https://arxiv.org/abs/2506.04218 、https://github.com/autonomousvision/navsim

2. **核心贡献（一句话）**：提出「伪仿真」评测范式——在真实数据上预生成自车可能到达位姿的 3DGS 合成观测并按接近度加权，用开环成本获得与闭环仿真高度相关的评估，配套 EPDMS 指标与 navhard 划分，成为 2025 年后 E2E 规划的事实标准评测。

3. **关键数字**（出处 https://arxiv.org/abs/2506.04218 摘要、navsim README/changelog、DiffusionDriveV2 附录公式）
   - 与闭环仿真的相关性 **R²=0.8**，优于最佳开环方法的 R²=0.7
   - 计算量较传统闭环仿真 **降低 6×**（非顺序、非交互，可并行开环计算）
   - EPDMS = NC×DAC×DDC×TLC × (5·TTC + 2·C + 5·EP + 5·LK + 5·EC)/22（4 个乘性安全项 + 5 个加权项；对比 v1 PDMS = NC×DAC×(5EP+5TTC+2C)/12）
   - 新增指标：行驶方向合规 DDC、红绿灯合规 TLC、车道保持 LK、历史舒适 HC、扩展舒适 EC
   - 两阶段协议：Stage-1 初始场景 4s 视野评估，Stage-2 后续场景近似闭环，两阶段得分相乘
   - 基准规模：navtrain 约 103k / navtest 约 12k 样本 @2Hz（基于 OpenScene/nuPlan）
   - 版本线：v2.0（2025-02-28，EPDMS+两阶段伪闭环+反应式交通策略）→ v2.1（2025-04-08，两阶段反应式 agent）→ v2.2（2025-04-28，AGC2025 挑战赛 private_test_hard）
   - 落地：CVPR/ICCV 2025 Autonomous Grand Challenge NAVSIM 赛道官方评测；navhard 公开榜单持续运营
   - 生态数字（旁证影响力）：IRL-VLA 在 NAVSIM v2 CVPR 挑战赛 45.0 EPDMS 获亚军；DiffusionDriveV2 navtest EPDMS 85.5 创纪录

4. **架构要点**
   1. 从真实驾驶 log 出发，沿规划轨迹附近扰动位置/朝向/速度，用 3DGS 离线渲染合成观测；
   2. 按「合成观测与策略实际行为的接近度」加权打分（proximity weighting）；
   3. 两阶段伪闭环 + 反应式交通 agent 策略逼近误差累积与纠错能力评估；
   4. EPDMS 扩展 PDMS：乘性安全项 × 加权效率/舒适项，并加入人类驾驶员同样违规时的假阳性豁免；
   5. 开源 devkit + HuggingFace 榜单 + 挑战赛机制形成评测闭环生态。

5. **局限**
   - 仍是「伪」闭环：他车反应有限、不依赖完整在线渲染，与真闭环（CARLA reactive）存在差距；
   - 依赖 3DGS 合成观测质量，大偏移位姿渲染失真会影响打分；
   - EPDMS 权重（5:5:2:5:5:2 等）为人工设定，被多篇论文指出可被针对性优化（reward hacking 风险）；
   - 基于 nuPlan/OpenScene 数据分布，长尾场景覆盖依赖 navhard 划分的代表性。

6. **与已有篇目承接**：承接 diffusiondrive/uniad/vad 的评测脉络——v1（NeurIPS 2024）正是 DiffusionDrive 的榜主战场，v2 则是 DiffusionDriveV2、ReCogDrive（扩展指标版）等新工作的共同标尺；3DGS 合成观测与 RAD 的数字孪生训练同源互补（一评测一训练）。

7. **时间线位置**：2025-02 底代码发布、2025-06 论文公开、CoRL 2025 录用，恰好卡在窗口中点，是划分「NAVSIM v1 时代」与「v2 时代」的分水岭。

---

## 附：候选但未入选（供后续扩充）

- **WAM-Diff**（复旦等，arXiv 2512.11872，2025-12）：掩码扩散 VLA + MoE + GSPO 在线 RL，NAVSIM-v1 91.0 PDMS / v2 89.7 EPDMS；代码将开源于 fudan-generative-vision/WAM-Diff。数字亮眼但发表极新、影响力待验证。
- **Senna**（地平线，arXiv 2410.22313，2024-10）：VLM+E2E 双系统，时间略早于窗口且范式已被 ReCogDrive/ORION 覆盖。
- **AlphaDrive**（地平线，arXiv 2503.07608）：VLM+GRPO 推理，性能弱于后续工作。
- **IRL-VLA**（arXiv 2508.06571）：奖励世界模型 + PPO，NAVSIM v2 挑战赛亚军（45.0 EPDMS），指标口径特殊。
- **RAD-2**（arXiv 2604.15308）：RAD 续作（生成器-判别器 RL），可作 RAD 篇目的延伸材料。
