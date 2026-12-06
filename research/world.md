# 世界模型（World Models）2025.1–2026.10 选题调研

> 调研时点：本轮检索（GitHub star 数为检索时点快照）。所有关键数字均附一手出处（arXiv 论文/官方博客/官方 GitHub README）；查不到的一律标「未公开」。
> 排除已有 13 篇：worldmodels / planet / dreamer / muzero / dreamerv3 / unisim / gaia1 / occworld / drivewm / vista / dyna / genie / diamond。

## 选题结论

- **正选 4 篇**：Genie 3（2025.8，DeepMind，闭源标杆）、V-JEPA 2（2025.6，Meta FAIR，非生成式世界模型路线代表）、Matrix-Game 2.0（2025.8，Skywork AI，开源实时可交互标杆）、HunyuanWorld-Voyager（2025.6 论文 / 2025.9 开源，腾讯混元，显式 3D 一致性路线代表）。
- **备选 2 篇**：PAN（2025.11，MBZUAI IFM，LLM 骨干 + 扩散解码的 GLP 架构）、WorldMem（2025.4，NTU S-Lab 等，显式记忆机制，正接 DIAMOND/Oasis 一脉）。
- 覆盖逻辑：闭源前沿（Genie 3）× 开源实时（Matrix-Game 2.0）× 非生成式路线（V-JEPA 2）× 几何一致性路线（Voyager），备选补「LLM 化世界模型」与「记忆机制」两个 2025 年活跃子方向。时间跨度 2025.4–2025.11，恰好接在 genie/diamond（2024）之后。

---

## 正选 1：Genie 3（Google DeepMind）

**一句话贡献**：首个支持实时交互的通用世界模型——文本生成可导航世界，720p、24 FPS 实时、数分钟一致性，并支持「可提示世界事件」中途改写世界。

- **标题**：Genie 3: A New Frontier for World Models（无 arXiv 论文，官方技术博客为准）
- **发布日期**：2025-08-05（limited research preview）
- **作者/机构**：Jack Parker-Holder、Shlomi Fruchter 等，Google DeepMind
- **开源**：闭源。官方博客 https://deepmind.google/discover/blog/genie-3-a-new-frontier-for-world-models/ ；模型页 https://deepmind.google/models/genie/

**一手关键数字**（均出自官方博客）：
1. 720p 分辨率、**24 FPS 实时**交互（博客首段与对比表）。
2. 环境一致性维持**数分钟**（"multiple minutes"），视觉记忆可回溯**约 1 分钟**之前的内容（帕特农神庙示例：0:00→0:40 出画再入画树木保持一致）。
3. 对比前代 **Genie 2**：360p、交互时长仅 10–20 秒、**非实时**——Genie 3 三项全部跨越。
4. 对比 GameNGen：320p、游戏专用、交互仅数秒；对比 Veo：720p–4K 但 8 秒视频级控制、无交互。
5. **自回归逐帧生成**：每帧生成须考虑随时间增长的全部历史轨迹，且该计算须每秒执行多次以响应用户输入（实时性技术难点，博客原文）。
6. 一致性是**涌现能力**：不依赖 NeRF / 3DGS 式显式 3D 表示，逐帧生成却能保持几何一致。
7. **Promptable world events**：导航之外可用文本实时改天气、加物体/角色，支持反事实（"what if"）场景生成。
8. **SIMA 智能体实测**：为 SIMA 通用 3D 智能体生成世界并下达目标，模型不感知智能体目标、只按动作模拟未来；因一致性增强可执行更长动作序列。
9. 能力域：物理现象（水、光照）、自然生态、动画/虚构、真实地点与历史场景四大类。
10. 官方自述局限即数字边界：交互时长上限「几分钟而非几小时」。

**架构要点**（博客披露有限，未公开细节注明）：
1. 文本提示 → 生成初始世界状态（通用域，非游戏专用）。
2. 自回归逐帧生成，每帧条件于：当前视觉状态 + 内部世界表示 + 用户/智能体动作。
3. 长程一致性机制：模型须引用约 1 分钟前的历史轨迹信息（具体机制未公开）。
4. 双通道控制：导航动作（键盘）+ promptable world events（文本事件）。
5. 物理规律（流体、光影、碰撞）从视频数据自学，无硬编码物理引擎。
6. 训练数据、参数量、算力：均未公开。

**局限**（官方博客 Limitations 节原文归纳）：
1. 动作空间有限：promptable world events 并非由智能体自身执行，智能体可直接执行的动作范围受限。
2. 多智能体交互：共享环境中多个独立智能体的复杂交互仍难准确建模。
3. 真实地理位置：无法以完美地理精度复现真实地点。
4. 文本渲染差；交互时长仅数分钟（非小时级）。

**与已有篇目承接**：直接续 genie.html（Genie, ICML 2024）一脉——Genie 1 从 3 万小时无标注视频学潜动作 → Genie 2（2024.12）单图生 3D 可玩环境但 10–20 秒、360p、非实时 → Genie 3 把交互时长、分辨率、实时性三个短板一次性补齐，从「生成环境」变成「住在环境里」。与 dreamerv3.html 的呼应：DeepMind 两代路线汇合——Dreamer 系在学到的世界里训策略，Genie 3 直接生成可训智能体（SIMA）的世界，指向「无限课程」训练场。与 diamond.html 的对照：DIAMOND 证明扩散世界模型视觉细节可行但域窄（Atari/CSGO），Genie 3 是通用域 + 实时 + 分钟级一致性的闭源顶点。

**时间线位置**：2025.8，位于本批选题中点——上承 Genie 2（2024.12）/ DIAMOND（2024），与同月 Matrix-Game 2.0 构成「闭源 vs 开源」对照，下启 2026 年 Project Genie 开放试用与 Matrix-Game 3.0 等开源追赶。

---

## 正选 2：V-JEPA 2（Meta FAIR）

**一句话贡献**：用超 100 万小时互联网视频自监督预训练的联合嵌入预测架构（JEPA），在潜空间（而非像素空间）实现「理解—预测—规划」三合一，仅用 62 小时无标注机器人视频就实现跨实验室零样本机械臂规划。

- **标题**：V-JEPA 2: Self-Supervised Video Models Enable Understanding, Prediction and Planning
- **arXiv**：2506.09985，v1 2025-06-11（HTML 版更新至 2026-08-24）
- **作者/机构**：Mido Assran、Adrien Bardes、…、Yann LeCun、Michael Rabbat、Nicolas Ballas，FAIR at Meta（+ Mila）
- **开源**：代码与权重 https://github.com/facebookresearch/vjepa2 （约 **4.8k stars**，检索时点）
- 论文：https://arxiv.org/abs/2506.09985 ；博客 https://ai.meta.com/blog/v-jepa-2-world-model-benchmarks/

**一手关键数字**（均出自 arXiv 2506.09985）：
1. 预训练数据：**超 100 万小时**互联网视频 + 100 万图像，构成 VideoMix22M（**2200 万**样本；前代 VM2M 仅 200 万，+1.0 平均点，§2.3）。
2. 编码器规模：300M（ViT-L）→ **超 10 亿参数 ViT-g**（+1.5 平均点，§2.2/Fig.5）。
3. 训练 90K→**252K 迭代**（warmup-constant-decay，+0.8 点）；渐进分辨率训练省 **8.4×** GPU 时间（64 帧 ×384×384 直接训练约需 60 GPU-年，Fig.5）。
4. 运动理解：Something-Something v2 **77.3** top-1（attentive probe，摘要）。
5. 六项理解任务平均 **88.2%**，较 ViT-L 基线累计 +4.0（§2.2）。
6. 动作预判 SOTA：Epic-Kitchens-100 **39.7 recall@5**，较前最佳相对提升 **44%**（摘要/§6）。
7. 视频问答（对齐 8B LLM 后 8B 级 SOTA）：PerceptionTest **84.0**、TempCompass **76.9**、MVP 44.5、TemporalBench 36.7、TOMATO 40.3（摘要/§7）。
8. V-JEPA 2-AC：仅用 **<62 小时** Droid 无标注机器人视频（23k 轨迹）后训练 300M 参数动作条件预测器（24 层、16 头、1024 维，§3.1）。
9. 零样本规划（两实验室 Franka，Table 2 平均）：Reach **100%**、Grasp 杯 **65%**/盒 25%、持物移动 75%/75%、Pick-and-Place 杯 **80%**/盒 65%；对比行为克隆 Octo（全量 Droid 微调）P&P 仅 15%/10%。
10. 规划效率（Table 3，单张 RTX 4090）：V-JEPA 2-AC **16 秒/动作**（CEM 800 样本），Cosmos 像素扩散世界模型 **4 分钟/动作**（80 样本）且 P&P 成功率 0%——**15× 提速且成功率全面碾压**。
11. 数据效率对比：Cosmos 用 2000 万小时视频预训练 vs V-JEPA 2 的 100 万小时（§4.1 基线描述）。

**架构要点**：
1. 阶段一：ViT 编码器 + 预测器做**表征空间掩码去噪**（EMA teacher、L1 损失、3D-RoPE、2×16×16 tubelet），不看像素。
2. 四项 scaling 配方：数据 2M→22M、模型 300M→1B、训练 90K→252K、渐进升分辨率/时长（16→64 帧）。
3. 冻结编码器，训练动作条件预测器 V-JEPA 2-AC：block-causal 注意力，输入交错 (动作, 末端位姿, 帧表征)。
4. 损失 = teacher-forcing L1 + 两步 rollout 损失（抑制自回归误差累积）。
5. 规划 = 模型预测控制（MPC）：CEM 最小化「想象 T 步后表征与目标图表征的 L1 距离」，执行首动作后重规划；动作约束在 L1 球（半径 0.075 ≈ 末端位移 ≤13 cm）。
6. 另可将冻结编码器对齐 LLM 做视频问答（理解维度）。

**局限**（论文 §4.3 + 全局归纳）：
1. 对相机位置敏感（未标定单目 RGB 输入，§4.3 Sensitivity to camera positioning）。
2. 长程规划弱：CEM 动作搜索空间随时程爆炸，需人工给子目标图（Pick-and-Place 用 3 个子目标）。
3. 仅支持**图像目标**，不支持语言目标；无奖励/力反馈信号。
4. 抓取盒类物体成功率仅 25%——精确夹爪控制仍是短板。

**与已有篇目承接**：与 genie/diamond 代表的「生成式像素预测」路线正面分庭抗礼——LeCun 一脉（I-JEPA 2023 → V-JEPA 2024 → V-JEPA 2）主张在抽象表征空间预测，只建模可预测部分。精神上接续 muzero.html（价值等效、潜空间规划而非像素重建）与 dreamerv3.html（RSSM 潜空间想象），但用自监督视频预训练替代环境交互学习；其机器人规划落地也与 robot 方向（Octo 为直接对照基线）打通。

**时间线位置**：2025.6，本批最早一篇正选；恰好早于 Genie 3 两个月发布，构成「非生成式 vs 生成式」两条世界模型主线在 2025 年的对位。

---

## 正选 3：Matrix-Game 2.0（Skywork AI）

**一句话贡献**：首个开源的实时流式可交互世界模型——少步自回归扩散 + Self-Forcing 蒸馏，单张 H100 以 25 FPS 生成分钟级、键盘/鼠标逐帧可控的视频。

- **标题**：Matrix-Game 2.0: An Open-Source, Real-Time, and Streaming Interactive World Model
- **arXiv**：2508.13009，v1 2025-08-18（GitHub 记录模型 2025-08-12 发布；v5 更新至 2026-09）
- **作者/机构**：Xianglong He、Chunli Peng、Zexiang Liu、Boyang Wang（共同一作）等，Skywork AI（昆仑万维）
- **开源**：代码+权重 https://github.com/SkyworkAI/Matrix-Game （系列总仓约 **2.5k stars**，检索时点）；模型 https://huggingface.co/Skywork/Matrix-Game-2.0
- 论文：https://arxiv.org/abs/2508.13009

**一手关键数字**（均出自 arXiv 2508.13009 v2 正文）：
1. 生成速度 **25 FPS（单张 H100）**，分钟级时长（摘要 + §5/Table 3）。
2. 输出分辨率 **352×640**（§5.1 数据集节，"All the videos are resized to 352×640"；§6.1 亦承认为局限）。
3. 数据：约 **1200 小时**带交互标注视频（摘要）；细分：基础集约 800 小时@360p（153h Minecraft + 615h UE），另加 85h Sekai 真实场景；动态场景微调再加 574h GTA5 + 560h Temple Run（§5.1）。
4. 基座：**SkyReels-V2-I2V-1.3B**（Wan 2.1 架构），移除文本注入模块；加入动作模块后总参数量 **1.8B**（§5.1）。
5. 训练：先 5k 步稳定微调；加动作模块后 SFT **120k 步**，lr=2e-5，bs=256（§5.1）。
6. 蒸馏：采集 **40k ODE 对**，因果学生模型 6k 步 + **DMD-based Self-Forcing 4k 步**；潜帧 chunk=3、局部注意力=6（§5.1）。
7. 加速消融（Table 3）：VAE Cache → **15.49 FPS**；+动作模块减半 → 21.03；+去噪步数 4→3 → **25.15 FPS**，各质量指标几乎不掉。
8. GameWorld Score 对 Oasis（Minecraft，597 帧复合动作序列 × 32 场景，Table 1）：图像质量 **0.61 vs 0.27**、美学 0.50 vs 0.27、键盘控制 **0.91 vs 0.73**、鼠标控制 **0.95 vs 0.56**、物体一致性 0.64 vs 0.18（场景一致性 0.80 vs 0.84 略低，作者归因于 Oasis 崩溃后生成静止帧反而抬高该指标）。
9. 野外场景对 YUME（16 张野外图，Table 2）：图像质量 0.67 vs 0.65、美学 0.51 vs 0.48；物体一致性 0.71 vs 0.77 略低。
10. 数据管线工程指标：NavMesh 路径规划查询延迟 **<2 ms**；四元数双精度优化消除 **0.2%** 相机旋转误差率；PPO 训练采集智能体；单张 RTX 3090 双流水线并行产数据（§3.1）。
11. KV Cache + 块因果注意力支持**理论上无限长**生成（§4 推理节）。

**架构要点**：
1. UE + GTA5 双数据管线：NavMesh 自动寻路 + RL 智能体采集 + 帧级键鼠/相机标注同步录制。
2. 基座 SkyReels-V2-I2V-1.3B SFT：每个 DiT 块注入动作模块（帧级键盘 + 鼠标条件）。
3. Self-Forcing 蒸馏成因果少步扩散模型（4→3 步去噪），训练-推理分布对齐、抑制误差累积。
4. 推理：块因果注意力 + KV Cache 流式逐块生成；约束 KV 窗口迫使模型靠先验与动作理解生成，提升鲁棒性。
5. 加速三件套：Wan2.1-VAE 缓存、动作模块只用前半 DiT 块、3 步去噪 → 25 FPS。

**局限**（论文 §6.1 原文）：
1. OOD 场景泛化不足（相机上移/长前进会过饱和或画质退化）。
2. 352×640 分辨率低于主流视频生成模型。
3. 无显式记忆机制，长视频的历史/内容一致性仍难保持（正是 WorldMem/后续 Matrix-Game 3.0 的切入点）。
4. （笔者补充）训练域集中于游戏/驾驶风格场景，真实世界物理交互深度有限。

**与已有篇目承接**：是 diamond.html 一脉的产业化开源续作——DIAMOND（扩散世界模型，Atari/CSGO，NeurIPS 2024）证明扩散可做交互世界但不实时；Oasis（2024.10）做到 Minecraft 实时但长视频崩溃（论文 Table 1 直接以 Oasis 为基线）；Matrix-Game 2.0 用蒸馏 + KV Cache 把「实时 × 分钟级 × 通用场景」同时拿下，并完全开源权重，正面对标同月闭源的 Genie 3。与 vista.html 的关系：Vista 是驾驶域高保真可控生成，Matrix-Game 2.0 把可控生成推进到通用交互流式场景。

**时间线位置**：2025.8（与 Genie 3 同月，晚 13 天），开源阵营对闭源标杆的即时回应；其后续 Matrix-Game 3.0（2026.3，长时记忆）可作为延伸阅读提及。

---

## 正选 4：HunyuanWorld-Voyager（腾讯混元）

**一句话贡献**：首个联合生成 RGB 与逐帧对齐深度的「世界一致」视频扩散框架，单图 + 自定义相机轨迹即可产出可漫游 3D 点云序列，无需 COLMAP 直接 3D 重建，WorldScore 基准综合第一。

- **标题**：Voyager: Long-Range and World-Consistent Video Diffusion for Explorable 3D Scene Generation（开源名 HunyuanWorld-Voyager）
- **arXiv**：2506.04225，v1 2025-06-04；代码权重 2025-09-02 开源
- **作者/机构**：Tianyu Huang（哈工大）、Wangguandong Zheng（东南大学）、Tengfei Wang（腾讯混元，通讯）等；腾讯混元 + 哈工大 + 港城大
- **开源**：https://github.com/Tencent-Hunyuan/HunyuanWorld-Voyager （约 **1.6k stars**，检索时点）；HF https://huggingface.co/tencent/HunyuanWorld-Voyager ；项目页 https://3d-models.hunyuan.tencent.com/world/
- 论文：https://arxiv.org/abs/2506.04225

**一手关键数字**：
1. WorldScore 静态基准（2000 个测试例，arXiv Table 3）：综合 **77.62 第一**，超第二名 WonderWorld（72.69）；分项：相机控制 85.95、物体控制 66.92、内容对齐 68.92、3D 一致性 81.56、光度一致性 85.99、风格一致性 84.89、主观质量 71.09（主观质量为全方法最高）。
2. RealEstate10K 新视角合成（150 个测试片段，arXiv Table 1）：**PSNR 18.751 / SSIM 0.715 / LPIPS 0.277**，全面超最佳基线 FlexWorld（18.278 / 0.693 / 0.281）与 See3D、ViewCrafter、SEVA。
3. 场景重建（arXiv Table 2）：用自带深度初始化点云的 3DGS 重建优于所有基线 + VGGT 后处理方案。
4. 消融（WorldScore，arXiv Table 4）：仅 RGB 条件相机控制 74.98 → RGB-D 联合训练 85.04 → +控制块全模型 **85.95**；3D 一致性 68.86→78.58→81.56。
5. 训练数据（arXiv §4.4）：**超 10 万条**视频片段 = RealEstate 74,766 条 + DL3DV 精选 3,000 视频切成约 18,000 段 + 1,500 个 UE 场景渲染超 10,000 样本。
6. 数据引擎（arXiv §4.4）：VGGT 估计相机与粗深度 → MoGE 鲁棒深度 → 最小二乘视差对齐 → Metric3D 标定米制尺度，全程免人工 3D 标注。
7. 单段生成 **49 帧**（约 2 秒），512×768、50 步采样（GitHub README 延迟表）；多段自回归串接可扩展至数分钟漫游。
8. 推理资源（GitHub README）：540p 最低 **60GB 显存**（推荐 80GB）；xDiT 8×H20 并行延迟 1925s→**288s（6.69× 加速）**。
9. 模型基于 HunyuanVideo 双流→单流混合 DiT（arXiv §4.1）；参数量论文未明确给出（基础模型 HunyuanVideo 公开为 13B 级，Voyager 本体参数量标「未公开」）。

**架构要点**：
1. 3D-VAE 压缩 + 「双流→单流」混合 DiT，首帧图像 latent 通道拼接做 I2V。
2. 世界一致视频扩散：以既有世界观测（RGB-D 重投影渲染）为条件，联合生成对齐的 RGB + 深度序列。
3. 世界缓存（world cache）：累积点云逐帧增量入库，可见性掩码 + 法向-视角夹角 >90° 规则做点剔除，控制百万级点云膨胀。
4. 长程探索：自回归逐段扩展 + 平滑采样（context-aware consistency），支持任意长相机轨迹。
5. 输出可直接导出点云/3DGS/网格，打通生成→重建闭环。

**局限**：
1. 非实时：49 帧 50 步扩散采样，单 H20 需约 1925 秒/段（README），交互是「相机轨迹可控」而非 Genie 式逐帧实时。
2. 60GB+ 显存门槛，部署成本高（README）。
3. 静态场景为主：动态物体、可交互事件建模弱（论文以场景漫游为目标）。
4. 长/复杂相机轨迹下误差仍会累积（论文 §5 提及 metric depth 相机运动更大更难生成；外部报道亦指出长程漂移）。

**与已有篇目承接**：与 genie 一脉的分歧点正是「显式 vs 隐式 3D 一致性」——Genie 3 靠自回归涌现一致性，Voyager 用显式点云世界缓存保几何一致，是 unisim.html（神经传感器仿真）与 vista.html（高保真可控驾驶生成）「显式表示 + 生成」思想在通用 3D 场景探索上的延伸；也给 diamond 之后「如何抗长程漂移」问题给出几何缓存解法（对照 WorldMem 的特征记忆解法）。

**时间线位置**：论文 2025.6（与 V-JEPA 2 同月）、开源 2025.9（紧随 Genie 3 之后）；腾讯混元世界模型线的关键节点：HunyuanWorld 1.0（2025.7）→ Voyager（2025.9）→ 后续 WorldMirror/WorldPlay。

---

## 备选 1：PAN（MBZUAI Institute of Foundation Models）

**一句话贡献**：Generative Latent Prediction（GLP）架构——LLM 骨干在潜空间自回归推演世界状态、视频扩散解码器逐步解码成观测，自然语言即动作，实现通用、可交互、长时程世界模拟，并可作为外部智能体的「思想实验」规划器。

- **标题**：PAN: A World Model for General, Interactable, and Long-Horizon World Simulation
- **arXiv**：2511.09057，v1 2025-11-12
- **作者/机构**：PAN Team（Zihan Liu、Yi Gu、Mingkai Deng、Jiannan Xiang 等；领导：Zhiting Hu、Zhengzhong Liu、Eric P. Xing），MBZUAI 基础模型研究院（IFM）+ UCSD 等
- **开源/入口**：官方项目页 https://panworld.ai/ （交互演示）；论文未附代码仓库链接，权重开放状态**未公开**（官方称面向开放基础模型方向，2025.12 起以 Web 应用开放试用——以项目页为准）。官方报道：https://mbzuai.ac.ae/news-events/news/how-mbzuai-built-pan-interactive-general-world-model-capable-long-horizon

**一手关键数字**（arXiv 2511.09057 v2）：
1. 组件规模：视觉编码器 + 自回归骨干 = **Qwen2.5-VL-7B-Instruct**；视频扩散解码器改编自 **Wan2.1-T2V-14B**（§2.3）。
2. 动作模拟保真度（VLM 裁判，§7.3）：智能体模拟 **70.3%**、环境模拟 47.0%，综合 **58.6%，开源模型第一**，超多数商业基线。
3. 长时程预测：过渡平滑度 **53.6%**、模拟一致性 **64.1%**，超全部基线含 KLING、MiniMax（§7.3）。
4. 逐步模拟（WM-ABench 协议、Agibot 操作场景）：**56.1%**，开源世界模型最高（§7.3）。
5. 模拟规划（o3 作智能体、PAN 作内部模拟器）：开放式规划成功率 **+26.7%**、结构化规划 **+23.4%**（相对仅 VLM 基线；§7.3）。
6. 评测规模：开放式 15 个场景；结构化 46 个 Language Table 用例（§7.2）。
7. 训练算力：阶段一（Wan2.1 解码器适配 Causal Swin-DPM，flow matching、1000 步去噪、BF16+AdamW）用 **960 张 NVIDIA H200** 训 5 epochs（§4.1）。
8. 推理加速：SageAttention2++（8bit/4bit 量化）较训练用 FlashAttention3/FlexAttention 提速 **30.3%**；序列并行 SP=8 降单样本延迟（§5.2）。
9. 基线对照面：开源 WAN2.1/2.2-14B、Cosmos-1/2-14B、V-JEPA 2；闭源 KLING、MiniMax、Runway Gen-3（§7.1）。
10. 训练数据：公开视频经镜头切分—质量过滤—密集时序重标注管线构建；**具体规模数字未公开**（§6 未给小时/片段数）。

**架构要点**：
1. 编码器 h：Qwen2.5-VL 视觉塔把观测编码为空间结构化潜状态 ŝ。
2. 骨干 f：Qwen2.5-VL 语言模型在 (ŝ₁,a₁,…,ŝₜ,aₜ) 历史上自回归预测下一潜状态，动作=自然语言。
3. 解码器 g：Wan2.1-14B 改 Causal Swin-DPM——双 chunk 滑窗分噪声级去噪 + chunk 级因果注意力，条件帧加受控噪声抑制像素级偶然细节。
4. 逐步「潜状态推演 + 解码成视频」循环，保证想象力始终锚定可实现的画面（对 V-JEPA 式纯嵌入预测的评论：潜转移未必映射到合理观测）。
5. 两阶段训练：先适配解码器，再冻结 Qwen2.5-VL 联合训练 query embedding + 解码器。

**局限**：
1. 推理成本高：7B VLM + 14B 扩散解码器逐步解码，非实时（需 8 卡序列并行 + 量化加速）。
2. 训练数据规模与构成细节披露有限；代码/权重未见官方仓库（截至检索）。
3. 环境模拟保真度 47.0% 仍低，场景级干预（增删物体、改天气）远未解决。
4. 长时程一致性靠滑窗近似，超长跑分仍会漂移（论文以指标退化曲线为证）。

**与已有篇目承接**：把 dreamerv3.html「潜空间想象 + actor-critic」升级为「LLM 潜空间推演 + 扩散解码 + 语言动作」，并与 V-JEPA 2 的「纯表征预测不重建观测」形成方法论对冲；语言动作接口则是对 genie.html「潜动作不可解释」的反向回答。

**时间线位置**：2025.11，本批最晚一篇；代表 2025 下半年「世界模型 LLM 化/基座化」趋势。

---

## 备选 2：WorldMem（NTU S-Lab 等）

**一句话贡献**：给动作条件扩散世界模型外接「记忆库 + 记忆注意力」，以位姿/时间戳索引历史帧并置信度筛选检索，大幅修复长时程 3D 空间一致性——走出视野再回来，世界还在原地。

- **标题**：WorldMem: Long-term Consistent World Simulation with Memory
- **arXiv**：2504.12369，v1 2025-04-16（v3 2026-01-01）
- **作者/机构**：Zeqi Xiao、Yushi Lan、…、Xingang Pan（NTU S-Lab 等）
- **开源**：https://github.com/xizaoqu/WorldMem （约 **400 stars**，检索时点）
- 论文：https://arxiv.org/abs/2504.12369

**一手关键数字**（arXiv 2504.12369 v2）：
1. Minecraft 基座 Oasis：训练分辨率 **640×360**（VAE 潜空间 32×18→patch 16×9），训练集约 **12K 条 × 1500 帧**长视频（MineDojo 生成），8 帧时序上下文 + 8 帧记忆窗，4 GPU × bs4 训约 **500K 步**（附录实验细节）。
2. 超出上下文窗一致性（600 帧记忆库、生成其后 100 帧，Table 1）：**PSNR 19.32 / LPIPS 0.1429 / rFID 15.37**，碾压 Diffusion Forcing 基线（18.04 / 0.4376 / 51.28）；Full-Seq 基线无法跑那么长。
3. 窗口内一致性：PSNR **21.01** vs DF 20.56 vs Full-Seq 14.35；LPIPS 0.0072 vs 0.0094。
4. 检索策略消融（Table 3）：随机检索 12.32 → +置信度过滤 17.12 → +相似度过滤 **19.32**（PSNR），rFID 47.35→24.33→15.37。
5. 状态嵌入消融（Table 2）：稀疏+绝对位姿 14.67 → 稠密+绝对 17.63 → 稠密+相对嵌入 **19.32**（PSNR）。
6. 置信度打分 = 视野（FOV）重叠 + 时间邻近，相似度阈值 tr=0.9（附录超参）。
7. 真实场景迁移（RealEstate10K，DFoT 基座，256×256，65K 片段，50K 步，Table 4）：**PSNR 23.34 / LPIPS 0.1672 / rFID 43.14**，超 ViewCrafter（21.72/0.1729/58.43）、DFoT（16.42/0.2933/110.34）、CameraCtrl（13.19/0.3328/133.81）。
8. 时间戳入状态使框架不止建模静态世界，还能追踪动态事件演化（摘要）。
9. 评测：Minecraft 300 条测试视频 ×（窗内/窗外）双设置（§4.1）。

**架构要点**：
1. 基座：CDiT + Diffusion Forcing（逐帧独立噪声级）动作条件自回归生成。
2. 记忆库存储记忆帧 + 状态（位姿、时间戳）。
3. 置信度选择：按 FOV 重叠与时间邻近给记忆单元打分筛选。
4. 记忆注意力：当前 latent token 作 query 检索记忆 token，query/key 注入状态感知嵌入 + 相对嵌入，跨视角跨时间稳健对应。
5. 可插拔：同一机制分别接在 Oasis（Minecraft）与 DFoT（RealEstate10K）两个基座上验证。

**局限**：
1. 记忆检索依赖位姿真值（实验中位姿由游戏模拟器给出；仅动作输入时需额外预测位姿，论文在附录探讨）。
2. 游戏域验证为主，真实场景仅 RealEstate10K 静态漫游。
3. 分辨率低（640×360 / 256×256），非实时。
4. 记忆库为帧级检索，无三维/语义结构化压缩，超长程扩展性有限（对照 Voyager 的点云缓存）。

**与已有篇目承接**：直击 diamond.html（扩散世界模型）与 Oasis 一脉的最大短板——误差累积与场景失忆；是 Genie 3「约 1 分钟视觉记忆」能力的开源学术版机制解剖。机制上与 Voyager 的世界缓存互为镜像（特征记忆 vs 几何缓存），可与 Matrix-Game 2.0 的 §6.1 局限自述形成「问题—两条解法」叙事闭环。

**时间线位置**：2025.4，本批最早一篇；为 2025 下半年各实时世界模型的「记忆竞赛」先立机制范式。

---

## 附：时间线总览（接已有篇目）

| 时间 | 条目 | 一句话定位 |
|---|---|---|
| 2024 | Genie / DIAMOND（已有） | 潜动作学交互 / 扩散世界模型 |
| 2025.4 | WorldMem（备选） | 显式记忆修一致性 |
| 2025.6 | V-JEPA 2（正选） | 非生成式潜空间规划；62h 机器人零样本 |
| 2025.6/9 | HunyuanWorld-Voyager（正选） | RGB-D 联合生成 + 世界缓存，WorldScore 第一 |
| 2025.8 | Genie 3（正选） | 闭源顶点：720p/24fps/分钟级/可提示事件 |
| 2025.8 | Matrix-Game 2.0（正选） | 开源实时 25 FPS 对标 Genie 3 |
| 2025.11 | PAN（备选） | LLM 骨干 GLP：语言动作长时程模拟 |
