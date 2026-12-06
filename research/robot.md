# 机器人基础模型 2025–2026.10 增选调研

- 调研窗口：2025 年初 – 2026 年 10 月
- 已有条目（robot 类 13 篇，不得重复）：rt1, rt2, rtx, octo, openvla, pi0, fastspatial(π0-FAST×SpatialVLA), pi05, pi06, pi07, diffusionpolicy, geminirobotics(1.0), groot(N1)
- 本次选出：**正选 4 篇** = Helix（Figure）、SmolVLA（Hugging Face）、GR-3（字节 Seed）、Gemini Robotics 1.5（Google DeepMind）；**备选 2 篇** = DexVLA（美的/华东师大）、DreamZero → GR00T N2（NVIDIA）
- 所有关键数字均附一手来源 URL；查不到的标「未公开」。GitHub star 数为 2026-10-17 经 GitHub API 实测。

---

## 正选 1：Helix（Figure AI）——双系统人形 VLA 的工业标杆

1. **基本信息**
   - 标题：Helix: A Vision-Language-Action Model for Generalist Humanoid Control
   - 无 arXiv 论文；一手来源为 Figure 官方技术博客，发布于 **2025-02-20**（https://www.figure.ai/news/helix ；日期佐证：https://www.inc.com/ben-sherry/robot-startup-figure-reveals-an-ai-breakthrough-called-helix/91150223 ）
   - 机构：Figure AI（全自研，发布前两周刚终止与 OpenAI 的模型合作）
   - 开源：**闭源**，无仓库（star 不适用）
2. **核心贡献（一句话）**：首个以单一权重对人形机器人整个上半身（35 自由度）输出 200Hz 连续控制的 VLA，用「S2 慢思考 7B VLM + S1 快反应 80M 策略」的双系统架构实现零样本「捡起任何东西」与双机协作。
3. **一手关键数字**（全部出自官方博客 https://www.figure.ai/news/helix ）
   1. S2 = 7B 参数开源权重 VLM，运行频率 **7–9 Hz**（场景与语言理解）
   2. S1 = **80M** 参数 cross-attention encoder-decoder transformer，输出 **200 Hz** 连续控制
   3. 控制全身上半身 **35 个自由度**：手腕位姿、手指屈曲/外展、躯干与头部朝向
   4. 训练数据仅 **~500 小时**高质量遥操作（多机器人、多操作员），官方称为此前 VLA 数据集的 **<5%**
   5. 单一权重集合（7B+80M）覆盖全部行为，**无任何任务特定微调/独立动作头**
   6. 系统测试成功抓取**数千个训练从未见过**的家庭物品（"thousands of novel items in clutter"）
   7. **两台机器人同一权重**零样本协作完成杂货收纳（首例 VLA 多机协作）
   8. 完全在机器人**板载双低功耗嵌入式 GPU** 上运行（首个可商用部署的 VLA）
   9. 动作空间附加「任务完成百分比」合成维度，策略自行预测终止条件
   10. 训练时人为加入 S1/S2 输入时间偏移以对齐部署推理延迟；S1 视觉骨干完全用**仿真预训练**初始化
   11. 指令标注由自动标注 VLM 后视生成（"What instruction would you have given the robot…"）
4. **架构要点**
   1. S2（7B VLM）处理单目图像+机器人状态（腕部位姿、手指位置）+语言指令，蒸馏成**单个连续潜向量**
   2. 潜向量投影进 S1 token 空间，与 S1 自有卷积视觉特征拼接，提供任务条件
   3. S1（80M transformer）以 200Hz 闭环输出上半身全部 35 DoF 动作
   4. 端到端训练：梯度经潜向量从 S1 反传回 S2，标准回归损失，单阶段训练
   5. 部署为模型并行流式推理：S2 异步后台进程维护共享潜向量，S1 实时进程维持 200Hz 控制环
5. **局限**
   1. 闭源、无论文、无公开 benchmark 成功率数字——所有能力声明无法第三方复现
   2. 仅上半身控制（行走/移动由传统控制器承担，直至 2026-01 Helix 02 才补全身）
   3. 500 小时数据全部来自 Figure 自有机型，跨本体能力未验证
   4. 官方自述「只是 surface」，Scaling 至 1000× 数据的效果未知
6. **与已有篇目承接**：与已收录的 **groot（GR00T N1，2025-03）** 同属「双系统/快慢脑」路线且比 N1 早发布一个月，是双系统范式的产业界首发；S1 高频频控+S2 语义潜变量的设计与 **pi0** 的 VLM+action expert 形成「分体式 vs 一体式」对照；其「抛弃动作 tokenization、直出连续动作」正是对 **openvla** 离散动作 token 路线在高维人形控制上失效的回应。
7. **时间线位置**：2025-02-20，位于 fastspatial（2025-01）之后、geminirobotics（2025-03）与 groot（2025-03）之前——2025 年旗舰 VLA 竞赛的第一枪。

---

## 正选 2：SmolVLA（Hugging Face）——450M 平民化开源 VLA + 异步推理

1. **基本信息**
   - 标题：SmolVLA: A Vision-Language-Action Model for Affordable and Efficient Robotics
   - arXiv:**2506.01844**（v1 提交 2025-06-02）；https://arxiv.org/abs/2506.01844
   - 机构：Hugging Face（LeRobot 团队）+ Sorbonne University + valeo.ai + ENS Paris-Saclay
   - 开源：代码并入 https://github.com/huggingface/lerobot （**28,246 stars**，GitHub API 2026-10-17），权重 https://huggingface.co/lerobot/smolvla_base ；博客 https://huggingface.co/blog/smolvla
2. **核心贡献（一句话）**：仅用社区众包数据（<3 万条 episode）训练的 450M 小模型，在仿真与真机上打平甚至超过 7–10 倍大的 VLA，并以异步推理栈把任务完成速度提升 30%、吞吐翻倍。
3. **一手关键数字**（论文 https://arxiv.org/html/2506.01844v1 ，表格为 Table 2–5）
   1. 主模型 **450M** 参数（VLM≈350M + 动作专家≈100M），对比 π0 3.3B、OpenVLA 7B
   2. LIBERO 平均成功率 **87.3%**（Spatial 90 / Object 96 / Goal 92 / Long 71），超 OpenVLA 76.5%、Octo 75.1%、VLM 初始化的 π0 71.8%，与机器人数据预训练的 π0 86.0% 持平（Table 2）
   3. Meta-World 平均 **57.3%**（Very Hard 难度 60.0%），超 π0（机器人预训练版）47.9%、TinyVLA 31.6%、Diffusion Policy 10.5%（Table 2）
   4. 真机 SO100 三任务（Pick-Place 75 / Stacking 90 / Sorting 70）平均 **78.3%**，vs π0 61.7%、ACT 48.3%（Table 3）
   5. 跨本体 SO101 Pick-Place-Lego：分布内 **90%** / 分布外 **50%**，vs ACT 70%/40%（Table 4）
   6. 社区数据预训练消融：51.7% → **78.3%**（Table 5）
   7. 异步推理：单任务 13.75s → **9.7s（快 ~30%）**；60 秒限时内完成 9 → **19 次**（2×吞吐）（§4.6）
   8. 预训练仅 **481 个社区数据集、<30k episodes**（比 SOTA 少一个数量级）；LIBERO 评测集 1,693 episodes、Meta-World 2,500 episodes
   9. 效率设计：视觉 token 限 **64 个/图**；只用 LLM 前 **16 层**（N=L/2 层跳跃）；推理流匹配仅 **10 步**；动作 chunk n=**50**
   10. 相比 π0 训练快 **~40%**、显存省 **6×**；预训练 200k 步、batch 256、4 卡 GPU（单卡可训）
   11. 放大变体 SmolVLA-2.25B：LIBERO 88.75%、Meta-World 68.24%（Table 2）
4. **架构要点**
   1. VLM 主干选 SmolVLM-2（SigLIP 视觉 + SmolLM2 语言解码），丢弃后一半层提速
   2. 图像（无 tiling+pixel shuffle）、指令、状态 token 拼接进语言解码器
   3. 动作专家为流匹配 Transformer，**交错排列 cross-attention 与 causal self-attention** 层（消融证明优于纯 SA 或纯 CA）
   4. 流匹配 τ 采样自 Beta 分布；动作专家隐藏维度取 0.75×d
   5. 异步推理栈：RobotClient 队列水位 <g（0.7）即提前请求下一 chunk，新旧队列重叠段聚合；关节空间相似度过滤近重复观测
5. **局限**
   1. 本体局限于低成本 SO100/SO101 单臂与仿真，无双臂/灵巧手/人形验证
   2. 真机每任务仅 50 条演示、10 次试验量级，统计强度有限
   3. LIBERO 上仍落后于机器人数据预训练的 π0（86.0→87.3 的反超只在对未预训练 π0 时成立）；长程任务（LIBERO-Long 71%）明显弱于短任务
   4. 依赖 VLM 重新标注任务文本与人工规范相机视角，数据管线尚不能全自动
6. **与已有篇目承接**：是 **openvla**「开源 VLA」精神的平民化延续（7B→0.45B），动作专家+流匹配继承 **pi0**，交错注意力设计对照 **groot** 的 cross-attention DiT；其社区数据飞轮（LeRobot + SO-100）是对 **rtx** 学术跨本体数据的「群众路线」版本。
7. **时间线位置**：2025-06-02，位于 pi05（2025-04）之后、GR-3（2025-07）之前——开源社区对旗舰闭源模型的第一次高效回应。

---

## 正选 3：GR-3（字节跳动 Seed）——VL 共训练 + VR 人类轨迹少样本适配

1. **基本信息**
   - 标题：GR-3 Technical Report
   - arXiv:**2507.15493**（v1 2025-07-21，v2 2025-07-22）；https://arxiv.org/abs/2507.15493 ；项目页 https://seed.bytedance.com/GR3
   - 机构：ByteDance Seed（团队负责人 Tao Kong、Hang Li）
   - 开源：**未开源**（无权重/代码仓库；「未公开」）
2. **核心贡献（一句话）**：4B 参数 VLA 通过 web 级视觉-语言共训练获得抽象概念指令跟随能力，并能用 VR 采集的每物体仅 10 条人类轨迹把未见物体成功率从 57.8% 拉到 86.7%，配套自研 ByteMini 双臂移动机器人。
3. **一手关键数字**（论文 https://arxiv.org/html/2507.15493v2 ）
   1. 模型总参数 **4B**：Qwen2.5-VL-3B-Instruct 主干 + 动作 DiT（层数为 VLM 一半，仅取 VLM 后半层 KV cache）
   2. 可泛化抓取放置：Unseen Instructions 成功率 **40%→77.1%**（vs π0），Unseen Objects **40%→57.8%**（45 个未见物体、>70% 类别未见）（Fig.7a）
   3. VR 少样本：每物体 **10 条人类轨迹**（45 物体共 450 条、约 **30 分钟**采集）将未见物体成功率 57.8%→**86.7%**，且已见物体不掉点（Fig.7b）
   4. 数据采集效率：VR 人类轨迹 **~450 条/小时** vs 遥操作机器人轨迹 ~250 条/小时（§3.3）
   5. 长程桌面收拾：101 小时机器人轨迹训练；指令跟随（IF）设定成功率 **97.5% vs π0 53.8%**（§5.2）
   6. 灵巧挂衣（可变形物）：116 小时数据；平均任务进度 Basic **86.7%**、Position **83.9%**、未见衣物 **75.8%**，三设定全面超 π0（§5.3）
   7. 抓取放置任务数据：35k 条轨迹、101 个物体、69 小时（§5.1）
   8. ByteMini 机器人：**22 自由度**双臂移动底盘（7-DoF 臂+球腕关节，肘内收 2.53 rad），3.88kWh 双锂电续航 **>10 小时**；策略 rollout 控制 19 DoF
   9. 推理：Euler 积分 Δτ=0.2（5 步）求解流匹配
   10. 两项关键消融：去 RMSNorm 后 IF 大幅下降（无法泛化到新目的地）；去 task-status 辅助监督同样损害指令跟随（§5.2 Results）
   11. 无 VL 共训练的 GR-3 反而低于 π0——作者归因于 π0 的大规模跨本体预训练（§5.1）
4. **架构要点**
   1. mixture-of-transformers：多视角图像+指令进 Qwen2.5-VL-3B，KV cache 条件化动作 DiT
   2. k 长度动作 chunk 与状态 token 拼接，AdaLN 注入流匹配时间步，因果注意力建模 chunk 内时序
   3. DiT 注意力与 FFN 线性层后加 RMSNorm（仿 QK-Norm）稳定训练、强化语言跟随
   4. 动作空间增加 task-status 维度（Ongoing/Terminated/Invalid），随机替换无效指令训练模型拒绝执行，强迫 DiT  attend 语言
   5. 三路数据：机器人轨迹（流匹配损失）+ web VL 数据（NTP 损失，只训 VLM，mini-batch 等权混合）+ VR 人类轨迹（补空腕部图像，只用手部轨迹）
   6. 系统层：全身柔顺控制重定向 + Meta Quest 遥操作采集 + pure pursuit/轨迹优化平滑 rollout
5. **局限（论文 §7 自述 + 观察）**
   1. 仍会误解含新概念/新物体的未见指令，对未见形状物体抓取困难
   2. 模仿学习通病：rollout 进入 OOD 状态后无法自主恢复（作者计划引入 RL）
   3. 全部评测绑定单一自研本体 ByteMini，跨本体泛化未验证
   4. 模型、数据、硬件均未开放，结果不可复现
6. **与已有篇目承接**：基线直接对标 **pi0**（全程 A/B）；VL 共训练策略继承 **rt2** 与 **pi05** 的异构共训练思想并给出干净消融；VR 人类轨迹少样本适配与 **pi06**（经验驱动）同属「降低真机数据成本」路线；ByteMini+全身柔顺控制可对照 **groot** 的人形硬件栈。其前身 GR-1/GR-2（视频生成预训练）未收录，GR-3 是该系首次转向流匹配 VLA。
7. **时间线位置**：2025-07-21，介于 pi05（2025-04）与 Gemini Robotics 1.5（2025-09）之间——中国大厂在通用 VLA 上的最强真机答卷。

---

## 正选 4：Gemini Robotics 1.5 / ER 1.5（Google DeepMind）——Thinking VLA + 跨本体运动迁移

1. **基本信息**
   - 标题：Gemini Robotics 1.5: Pushing the Frontier of Generalist Robots with Advanced Embodied Reasoning, Thinking, and Motion Transfer
   - 官方博客 **2025-09-25**（https://deepmind.google/blog/gemini-robotics-15-brings-ai-agents-into-the-physical-world/ ）；arXiv:**2510.03342**（https://arxiv.org/abs/2510.03342 ）；技术报告 PDF：https://storage.googleapis.com/deepmind-media/gemini-robotics/Gemini-Robotics-1-5-Tech-Report.pdf
   - 机构：Google DeepMind（Gemini Robotics Team）
   - 开源：**闭源**；GR-ER 1.5 经 Gemini API 开放（gemini-robotics-er-1.5-preview，输入上限 1,048,576 token），GR 1.5 VLA 仅信任测试伙伴可用
2. **核心贡献（一句话）**：把 Gemini 2.5 的「思考」能力注入 VLA（Thinking VLA 边推理边动作），并以 Motion Transfer 训练配方实现 ALOHA/双臂 Franka/Apollo 人形三本体间的零样本技能迁移，ER 1.5 则在 15 个具身推理学术基准上登顶。
3. **一手关键数字**（技术报告 https://arxiv.org/html/2510.03342v3 ）
   1. 评测基准 **230 个任务**；研发期 **>90%** 评测 episode 在 MuJoCo 仿真完成（与真机排名一致）
   2. ALOHA 五维泛化（progress score）：In-Distribution **0.83**、指令 0.76、动作 0.54、视觉 0.81、任务 0.70，全面超 Gemini Robotics 1.0（0.73/0.53/0.25/0.73/0.44）（Fig.3）
   3. 双臂 Franka 视觉泛化 **0.77 vs GRoD 0.09**；Apollo 人形任务泛化 **0.63 vs 0.07**（Fig.3）
   4. 跨本体零样本迁移基准（任务只在另一本体有数据）：progress score ALOHA **0.66** / Franka **0.65** / 人形 **0.63**；成功率 0.43 / **0.58** / 0.40，而单本体训练基线成功率低至 0.00–0.19（Fig.5）
   5. Motion Transfer 消融：去掉 MT 后 ALOHA 动作泛化 0.54→0.39、人形任务泛化 0.63→0.56/0.25（Fig.4）
   6. Thinking 模式多步任务增益：ALOHA **0.55 vs 0.26**（思考开/关）、Franka 0.60 vs 0.55、人形 **0.67 vs 0.51**（Fig.6）
   7. GR-ER 1.5 在 15 个学术具身推理基准总平均 **62.8**（GPT-5 60.6、Gemini 2.5 Pro 59.3）；ER Score **59.6**（GPT-5 51.1）（Table 19）
   8. 单项：Where2Place **59.0**（GPT-5/2.5 Pro 均 37.0）、RefSpatial **48.5**（GPT-5 23.5）、RoboSpatial-VQA 79.3；但 ERQA 54.8 落后 GPT-5 59.0、Point-Bench 71.6 落后自家 ER 1.0 的 75.7（Table 19/21）
   9. 关思考后总平均 62.8→**56.7**（Table 19 消融列）
   10. 通用能力保持：MMMU 80.7、GPQA 83.3（Table 20）
   11. 三本体同一 checkpoint，无需针对具体机器人后训练（§3）
4. **架构要点**
   1. 双层 agentic 系统：GR-ER 1.5 作编排器（拆解任务、成功检测、调 Google 搜索等工具），GR 1.5 作动作模型
   2. Thinking VLA：动作前生成自然语言思考轨迹（下一步子指令+低层运动描述）写入上下文，再出动作
   3. Motion Transfer：新架构+训练配方对齐异构本体数据，形成统一运动与物理理解
   4. 训练数据：ALOHA/Bi-arm Franka/Apollo 三本体数千任务 + 互联网文本/图像/视频
   5. 评测基建：MuJoCo 仿真-真机 rank 一致性对齐，支撑大规模消融迭代
5. **局限**
   1. 闭源；VLA 不开放 API，外部无法复现 230 任务基准
   2. 参数量、训练算力、数据总量全部「未公开」
   3. ER 1.5 并非全面领先（ERQA/Point-Bench 输 GPT-5 与前代），能力依赖思考预算（关掉掉 6 分）
   4. MT 在本体差距过大时（人形 vs 机械臂）增益减弱（报告 §3.2 自述）；GRoD 对比非 apples-to-apples（训练数据更少）
6. **与已有篇目承接**：是已收录 **geminirobotics**（1.0，2025-03）的直系续作——1.0 建单本体泛化标杆，1.5 补上「思考」与跨本体迁移；编排器+动作模型的分层可对照 **groot/Helix** 的双系统，但 ER 1.5 走得更远（工具调用、agentic）；零样本跨本体迁移是对 **rtx**「跨本体数据有效」从「平均增益」到「技能迁移」的升级。
7. **时间线位置**：2025-09-25（博客）/ 2025-10（arXiv），位于 pi06（2025 下半年）前后——2025 下半年「VLA 学会思考」浪潮的旗舰。

---

## 备选 1：DexVLA（美的集团 AI 研究院 / 华东师大 / 上海大学）——十亿参数插件式扩散专家

1. **基本信息**
   - 标题：DexVLA: Vision-Language Model with Plug-In Diffusion Expert for General Robot Control
   - arXiv:**2502.05855**（v1 2025-02-09；v3 2025-08）；https://arxiv.org/abs/2502.05855
   - 机构：Midea Group（美的）、East China Normal University、Shanghai University
   - 开源：https://github.com/juruobenruo/DexVLA （**73 stars**，GitHub API 2026-10-17；代码 MIT，ScaleDP 权重 CC BY-NC 4.0 禁商用）
2. **核心贡献（一句话）**：把扩散动作专家扩到 1B 参数并配「跨本体预训练→本体对齐→任务后训练」三阶段具身课程学习，仅用 100 小时数据、无需动作 tokenizer 即可直提示完成 >2 分钟长程任务（洗衣折叠）。
3. **一手关键数字**（https://arxiv.org/html/2502.05855v3 ）
   1. VLM = Qwen2-VL-**2B**；扩散专家（ScaleDP 变体）**1B** 参数：32 层、隐藏维 1280、16 头（附录 D.3）
   2. 预训练数据仅 **100 小时**（对照 OXE 4,000h、π0 10,000h）；单张 A6000 上 **60Hz** 推理（§1）
   3. 无任务特定适配：衬衫折叠得分 **0.92**（OpenVLA/Octo/Diffusion Policy 均无法完成任何步骤）；三任务全面超基线（Fig.7）
   4. 新本体少样本：双臂 UR5e 装箱、Franka+12 自由度灵巧手倒饮料，**<100 条演示**两任务平均 **0.90**，大幅超 Diffusion Policy/Octo/OpenVLA（Fig.9）
   5. 长程直提示：洗衣折叠 **0.4 vs π0 0.2**；桌面收拾（难）**0.7 vs π0 0.63**（Fig.10，10 次试验平均）
   6. 消融：仅 Stage 1 或仅 Stage 2 训练折叠成功率 **0%**；去 Stage 3 后洗衣折叠 0.4→**0**（Table 1）
   7. 专家规模消融：UNet 93M 得 0.17、410M 得 0.63、**1B 得 0.92**（衬衫折叠）
   8. 子步推理标注每 **5 秒**一条；洗衣折叠单条 episode 超 **2 分钟**
   9. 四本体验证：双臂 UR5e、Franka、移动 AgileX、Franka+灵巧手
   10. 训练损失 L = L_diff + α·L_ntp（α=1），推理 token 经 FiLM 注入策略网络
4. **架构要点**
   1. Stage 1：冻结/丢弃 VLM，用 ResNet-50+DistilBERT 独立预训练扩散专家（多头，每本体一个 MLP 头）
   2. Stage 2：接入 Qwen2-VL，冻视觉编码器，联合训投影层+专家，对齐特定本体
   3. Stage 3：任务特定后训练，子步标注作为中间语言输出（内隐高层规划，免 SayCan）
   4. VLM 输出分 reasoning token（FiLM 注入专家）与 action token（两层线性+LayerNorm 投影）
5. **局限**
   1. 无仿真 benchmark（LIBERO/SIMPLER 均未评测），真机每任务仅 10 次试验
   2. 仓库维护停滞（2025-04 后无提交）、权重禁商用、star 数低，社区影响有限
   3. 三阶段管线复杂，Stage 1 用独立视觉/语言编码器造成两轮训练冗余
   4. 对 π0 的对比仅两任务、且 π0 需直提示设定，公平性有争议
6. **与已有篇目承接**：动作专家路线承接 **pi0**（把 300M 专家扩到 1B）、多头跨本体设计借自 **octo**；「VLM 内生子步推理代替 SayCan 高层策略」预演了 **geminirobotics 1.5** 的 Thinking VLA 与 **pi07** 的可操控化。
7. **时间线位置**：2025-02-09，与 Helix 同月——学术界对「扩散专家规模化」的早期答案。

---

## 备选 2：DreamZero / GR00T N2（NVIDIA GEAR）——从 VLA 到世界动作模型（WAM）

> 说明：GR00T N2 截至 2026-10 仍是预览（GTC 2026，2026-03-16 黄仁勋 keynote 宣布，计划年底发布，无公开权重），其研究载体是 DreamZero 论文。两者建议合并为一条目。

1. **基本信息**
   - 标题：World Action Models are Zero-shot Policies（DreamZero）
   - arXiv:**2602.15922**（v1 2026-02-17）；https://arxiv.org/abs/2602.15922
   - 机构：NVIDIA GEAR（Seonghyeon Ye, …, Yuke Zhu, Jim Fan, Joel Jang 等）
   - 开源：代码走 NVIDIA Isaac-GR00T 生态（https://github.com/NVIDIA/Isaac-GR00T ，**8,219 stars**，GitHub API 2026-10-17）；DreamZero 权重开放情况：论文页声明情况需以仓库为准（本调研截稿时 GR00T 仓库最新为 N1.7）
   - GR00T N2 官方新闻稿：https://nvidianews.nvidia.com/news/nvidia-and-global-robotics-leaders-take-physical-ai-to-the-real-world
2. **核心贡献（一句话）**：抛弃 VLM 主干，直接在预训练视频扩散模型上联合建模未来世界状态与动作（World Action Model），14B 模型实现 7Hz 实时闭环控制，新任务/新环境泛化超 SOTA VLA 两倍以上。
3. **一手关键数字**
   1. **>2×**：真实机器人实验中新任务/新环境泛化相对 SOTA VLA 的提升（摘要；N2 新闻稿复述同一宣称）
   2. **14B** 自回归视频扩散模型经系统优化达 **7Hz** 实时闭环控制（摘要）
   3. 跨本体视频迁移：仅 **10–20 分钟**其他机器人/人类的纯视频演示，未见任务性能相对提升 **>42%**（摘要）
   4. 少样本本体适配：仅 **30 分钟**play data 迁移到新本体且保持零样本泛化（摘要）
   5. GR00T N2：在 MolmoSpaces 与 RoboArena 通用机器人策略榜**均列第一**（NVIDIA 新闻稿，2026-03-16）
   6. 谱系事实：GR00T N1.5（2025-06，GTC Paris/VivaTech，HF 发布，冻结 VLM + FLARE 损失学人类视频）；N1.6（CES 2026-01-05，换 Cosmos 系 VLM）；N1.7（2026-03，3B、Cosmos-Reason2-2B 主干、EgoScale ~20,000+ 小时第一人称视频预训练、1k→20k 小时数据使成功率翻倍以上）——时间线见 https://robotops.pro/de/blog/nvidia-isaac-und-groot-erklaert （二手，需以 NVIDIA 官方 blog 复核细节）
4. **架构要点**（DreamZero）
   1. 以预训练视频扩散骨干替代 VLM 主干，视频作为「世界如何演化」的稠密表示
   2. 联合去噪未来视频帧与动作，单一栈内学完「想象」与「行动」
   3. 异构机器人数据直接训练，不依赖重复演示
   4. 模型+系统联合优化把 14B 视频扩散压到 7Hz 闭环
5. **局限**
   1. >2× 等数字为官方/自评口径，N2 无公开权重可复核
   2. 7Hz 控制频率低于 π0 系/Helix（50–200Hz 链路），高动态任务受限；且有报道称实时性依赖 Blackwell 级硬件（二手，存疑）
   3. 视频扩散推理成本高，边缘部署难
   4. 评测基准 MolmoSpaces/RoboArena 为 NVIDIA 关联生态，独立性存疑
6. **与已有篇目承接**：**groot**（N1）的正统续作——N1 是 VLM+DiT 双系统，N2/DreamZero 转向世界动作模型，标志 NVIDIA 改换技术路线；与已收录世界模型线（world 类 Dreamer/Genie 等）正式合流；其「用视频模型当策略」与 **pi07** 的「世界模型在策略之上生成子目标图像」形成路线对照。
7. **时间线位置**：DreamZero 2026-02-17、N2 预告 2026-03-16——位于 pi07（2026）同年前后，是 2026 年「WAM vs VLA」范式之争的导火索。

---

## 落选与查重说明

- **π 系列（π0.5/π0.6/π0.7）已收录，全部排除**；GR00T N1 已收录，故只做 N1.5→N2 演进条目（备选 2）。
- Gemini Robotics 1.0 已收录，1.5 因架构（Thinking VLA + Motion Transfer）与评测（230 任务、跨本体零样本迁移）均为新贡献，按新篇目收录，正选中注明承接关系。
- 触觉/灵巧手基础模型（如 DexVLA 已覆盖灵巧手维度）、真机 RL（pi06 已含 RECAP）、数据飞轮（SmolVLA 社区数据、EgoScale 已散入各条目）不单列。
- Helix、GR-3、Gemini Robotics 1.5 均闭源，无 star 数；文中已标「闭源/未公开」。
