# 目标检测 · DETR 家族：2025 初—2026.10 选题调研简报

## 0. 选题范围与去重

系列已有 detect 类条目（9 篇，来自 `/mnt/agents/output/app/series.js` SERIES 数组）：

| file | 篇目 | 年份 |
|---|---|---|
| fasterrcnn.html | Faster R-CNN | 2015 |
| retinanet.html | RetinaNet | 2017 |
| detr.html | DETR | 2020 |
| deformable.html | Deformable DETR | 2021 |
| dabdetr.html | DAB-DETR | 2022 |
| dndetr.html | DN-DETR | 2022 |
| dino.html | DINO | 2023 |
| groundingdino.html | Grounding DINO | 2024 |
| yoloworld.html | YOLO-World | 2024 |

以下选题均不与上表重复。**正选 4 篇**：D-FINE、DEIM、LLMDet、DEIMv2；**备选 2 篇**：YOLOE、DINO-X。
（说明：D-FINE/DEIM/DINO-X 的 arXiv 首版在 2024 年 10–12 月，但正式发表均在 2025 年会议/2025 年生态落地，已在各篇注明双重时间。）

---

## 正选 1：D-FINE —— 把 DETR 的框回归重定义为细粒度分布细化

- **标题**：D-FINE: Redefine Regression Task in DETRs as Fine-grained Distribution Refinement
- **arXiv**：2410.13842（v1 2024-10-17）；**ICLR 2025**（2025-04 新加坡）
- **作者/机构**：Yansong Peng, Hebei Li, Peixi Wu, Yueyi Zhang, Xiaoyan Sun, Feng Wu —— 中国科学技术大学 + 合肥综合性国家科学中心人工智能研究院
- **仓库**：https://github.com/Peterande/D-FINE ，**3362 stars**（GitHub API 2026-10 查询）
- **一手来源**：abs 页 https://arxiv.org/abs/2410.13842 ；HTML 全文 https://arxiv.org/html/2410.13842

**核心贡献一句话**：将边界框回归从"直接回归固定坐标"重定义为对四边概率分布的逐层残差细化（FDR），并配以最深层向浅层的定位知识自蒸馏（GO-LSD），几乎零成本提升定位精度。

**关键数字**（出处均为 arXiv HTML 全文，下同）：
1. D-FINE-L：COCO val2017 **54.0 AP**，31M 参数 / 91 GFLOPs / **8.07 ms（124 FPS，T4 + TensorRT FP16）**
2. D-FINE-X：**55.8 AP**，62M / 202 GFLOPs / 12.89 ms（78 FPS）
3. Objects365 预训练后 L/X 达 **57.1 / 59.3 AP**，"超过所有现有实时检测器"
4. vs YOLOv10-L：54.0 vs 53.2 AP，且 GFLOPs 91 vs 120；vs RT-DETR-R50：54.0 vs 53.1
5. D-FINE-X 55.8 AP 超 YOLOv10-X（54.4）与 RT-DETR-R101（54.3）
6. Objects365 预训练仅需 **21 epochs**（对比 YOLOv10 的 300 epochs），预训练后超 YOLOv10-L/X **3.1 / 4.4 AP**
7. FDR+GO-LSD 移植到 Deformable DETR / DAB-DETR / DN-DETR / DINO 等，提升 **2.0%–5.3% AP**，额外参数与训练成本可忽略
8. 路线图消融：基线 RT-DETR-HGNetv2-L 53.0 AP / 32M / 110G / 9.25ms → 最终 54.0 AP，**延迟降 13%、GFLOPs 降 17%**
9. 蒸馏对比（4×4090，29 min/epoch，8552MB 显存基线 53.0 AP）：Logit Mimicking 52.6、Feature Imitation 52.9、+FDR 53.8、vanilla LD 53.7、**GO-LSD 54.5**；GO-LSD 仅 +6% 训练时间、+2% 显存
10. 超参消融：分布 bin 数 N=32 最优 53.7 AP；权重函数 a=1/2、c=1/4 最优 53.3（可学习 a,c 反降至 53.1）；蒸馏温度 T=5 最优 54.0

**方法架构要点**（供画流水线图）：
1. Backbone + 高效混合编码器（沿 RT-DETR 体系，换 GELAN、不均匀采样点等轻量化改造）出多尺度特征；
2. 第一层 decoder：传统回归头出初始框 b0，D-FINE 头出四边的初始概率分布 Pr(n)（每边 N 个 bin）；
3. 后续 decoder 层以残差方式迭代细化分布 logits（Δlogits 逐层累加 + softmax）；
4. 非均匀权重函数 W(n)（中心平缓、边缘陡峭）把分布加权求和成边偏移，按初始框 W/H 缩放后修正四边；
5. FGL Loss（IoU 加权、两相邻 bin 插值的交叉熵）监督每层分布对齐 GT 偏移；
6. GO-LSD：各层匈牙利匹配取并集，最深层分布作软标签，DDF Loss（匹配/未匹配解耦加权的 KL 散度，温度 T=5）向浅层蒸馏。

**局限与争议**：
1. 小目标仍是短板：DEIM 论文指出 D-FINE-L 的 APS 36.5，落后 YOLOv9-E（40.2）约 1.4 AP（https://arxiv.org/html/2412.04234v3 §4.2）；
2. 59.3 AP 依赖 Objects365 大规模预训练，与"无额外数据"的 55.8 不是同一配置，宣传时易混淆；
3. FDR 的收益与 decoder 层数绑定，层数裁剪场景收益未充分验证；超轻量模型上 FGL/DDF 自蒸馏反而有害（DEIMv2 论文 §2 明确指出，https://arxiv.org/html/2509.20787v4）；
4. FPS 均为 T4+TensorRT FP16 测得，跨硬件可比性有限（YOLO 系对比项的 NMS 还需 0.01 置信度调优，表中 ⋆ 注）。

**与系列承接**：直接承接系列中 RetinaNet（Focal Loss → GFocal 分布回归的思想源头）与 DETR 系收敛/精度痛点线；基座是 RT-DETR（系列未收，可作背景），又成为下一篇 DEIM 的载体模型。

**时间线**：DETR(2020) → GFocal(2020/2021) → RT-DETR(CVPR 2024) → LW-DETR(2024.6) → **D-FINE(2024.10 / ICLR 2025)** → DEIM(2024.12 / CVPR 2025) → DEIMv2(2025.9)

---

## 正选 2：DEIM —— 稠密一对一匹配 + 匹配度感知损失，DETR 训练加速成为主流框架

- **标题**：DEIM: DETR with Improved Matching for Fast Convergence
- **arXiv**：2412.04234（v1 2024-12-05，v3 2025-03-26）；**CVPR 2025**，pp. 15162–15171
- **作者/机构**：Shihua Huang, Zhichao Lu（香港城市大学）, Xiaodong Cun（大湾区大学）, Yongjun Yu, Xiao Zhou（合肥师范学院）, Xi Shen（Intellindust AI Lab，通讯/项目 lead）
- **仓库**：https://github.com/Intellindust-AI-Lab/DEIM ，**1635 stars**
- **一手来源**：abs 页 https://arxiv.org/abs/2412.04234 ；HTML 全文 https://arxiv.org/html/2412.04234v3

**核心贡献一句话**：不改网络结构，只用 Mosaic/MixUp 把每图目标数变多（Dense O2O）增加正样本、再用匹配度感知损失 MAL 优化低质量匹配，让实时 DETR 训练时间减半且精度更高。

**关键数字**：
1. DEIM-D-FINE-L：**54.7 AP @ 124 FPS**（8.07 ms，T4），仅训 50 epochs——比 D-FINE-L（54.0 AP @ 72 epochs）**+0.7 AP、训练成本 -30%**
2. DEIM-D-FINE-X：**56.5 AP @ 78 FPS**（12.89 ms），62M / 202 GFLOPs；小目标 APS 38.8 vs D-FINE-X 37.3（**+1.5**）
3. vs YOLO11-X：54.7 vs 54.1 AP，8.07 vs 10.52 ms（表 1）
4. R50 主干：DEIM-RT-DETRv2 **36 epochs 53.9 AP** vs 基线 72 epochs 53.4（**训练减半还 +0.5**）；R101：55.2 vs 54.3（+0.9）；训到 60 epochs 分别 54.3 / 55.5
5. R50 体系下超 DINO-Deformable-DETR（36 epochs 50.9）**2.7 AP**
6. **单张 RTX 4090 训练一天（约 24 epochs）即达 53.2 AP**（RT-DETRv2 载体）
7. 小目标：DEIM-RT-DETRv2-R50 APS +1.3；R101 APS **+2.1**
8. CrowdHuman：D-FINE-L+DEIM 比 D-FINE-L **+1.5 AP**，APS 与 AP75 提升 >3%（120 epochs 同配置）
9. 匹配统计：O2O 每图正样本峰值 <10，O2M（SimOTA）单图可 >80，极端约 **10×** 差距——Dense O2O 的动机
10. MAL 超参 γ=1.5 最优（24 epochs 消融）；目标数消融：10→25 个/图显著提升，50 个反而下降（分布偏移）
11. 训练开销：单 epoch 1.183 h vs 基线 1.181 h（几乎零开销），收敛总时长 **71 h vs 85 h**（单卡 4090）

**方法架构要点**：
1. 诊断：匈牙利 O2O 匹配每目标仅 1 个正样本→监督稀疏；随机初始化查询与目标空间不对齐→低质量匹配多；
2. Dense O2O：训练时用 Mosaic（四图拼接）+ MixUp（双图叠加）把每图目标数从 ~10 提到 ~25，保持一对一匹配结构不变、计算零额外开销；
3. 数据增强调度器：前 4 epoch warmup，50% 训练进程后关闭 Dense O2O，最后 2 epoch 关全部增强；
4. MAL 损失：把 VFL 的目标标签从 q 改为 q^γ，删去正负平衡超参 α，使低 IoU 匹配随置信度上升受到更陡惩罚（IoU=0.05 时损失曲线显著高于 VFL；IoU=0.95 时二者近似）；
5. 作为框架套在 RT-DETRv2 / D-FINE 上训练，推理时架构、延迟完全不变。

**局限与争议**：
1. **它是训练框架而非新检测器**——对已有 checkpoint 的推理毫无帮助，容易被误读（第三方评述亦强调此点，https://hysenlabs.com/projects/intellindust-ai-lab-deim）；
2. 增益来自数据增强带来的目标增密，Dense O2O 关闭时机、目标数上限都需手调；目标数 50 时性能下降；
3. 小目标 AP 仍落后 YOLO 系（论文 §4.2 自承 YOLOv9-E 小目标高约 1.4 AP）；
4. 改进幅度在 0.5–0.9 AP 量级，依赖 D-FINE/RT-DETRv2 本身强度；VFL→MAL 的改动被部分评论认为"形式简单、创新增量小"。

**与系列承接**：直击系列中 DN-DETR（去噪加速收敛）、DINO（对比去噪）一路针对的"DETR 收敛慢"痛点，但换了一条路：不改查询设计、不改结构，改"匹配的数量与质量"；同时把系列未收的 Group DETR/Co-DETR（O2M 辅助）做了对比与超越。

**时间线**：DETR(2020) → DN-DETR/DINO（收敛加速 2022-2023）→ Group DETR/H-DETR/Co-DETR（混合匹配 2023）→ RT-DETRv3（2024.9 层级稠密监督）→ **DEIM（2024.12 / CVPR 2025）** → DEIMv2（2025.9）→ OV-DEIM（2026.3，实时开放词汇，arXiv 2603.07022）

---

## 正选 3：LLMDet —— 让大语言模型当开放词汇检测器的"老师"

- **标题**：LLMDet: Learning Strong Open-Vocabulary Object Detectors under the Supervision of Large Language Models
- **arXiv**：2501.18954（2025-01-31）；**CVPR 2025**，pp. 14987–14997
- **作者/机构**：Shenghao Fu, Qize Yang, Qijie Mo, Junkai Yan, Xihan Wei, Jingke Meng, Xiaohua Xie, Wei-Shi Zheng —— 中山大学 + 阿里巴巴通义实验室 + 鹏城实验室/琶洲实验室等
- **仓库**：https://github.com/iSEE-Laboratory/LLMDet ，**620 stars**（代码+模型+GroundingCap-1M 数据集均开源）
- **一手来源**：abs 页 https://arxiv.org/abs/2501.18954 ；HTML 全文 https://arxiv.org/html/2501.18954v1

**核心贡献一句话**：在开放词汇检测器旁挂一个 LLM，联合训练"接地检测 + 图像级长 caption 生成 + 区域级短语生成"，LLM 的语言监督反向增强检测器表征，推理时丢弃 LLM 零开销。

**关键数字**：
1. LVIS minival 零样本 fixed AP（vs 基线 MM-GDINO）：Swin-T **44.7 vs 41.4（+3.3）**、Swin-B 48.3 vs 44.5（+3.8）、Swin-L 51.1 vs 36.8（+14.3）
2. 稀有类 APr：37.3 / 40.8 / 45.1 vs 34.2 / 37.5 / 28.1，即 **+3.1 / +3.3 / +17.0**
3. LVIS val：Swin-T 34.9 AP / 26.0 APr；Swin-L 42.0 / 31.6
4. ODinW 零样本：ODinW13 **52.1**、ODinW35 **23.8（全体最高）**（MM-GDINO 52.5 / 23.1）
5. COCO 55.6 AP vs MM-GDINO 50.4（**+5.2**）；COCO-O 分布偏移 36.1 vs 34.0（+2.1）
6. 指代表达：RefCOCO val **69.5**（vs 66.0）；RefCOCOg val 72.1（vs 72.6 略低）
7. GroundingCap-1M：**1120k** 样本 = COCO 210k + V3Det 166k + GoldG 437k + LCS 307k；caption 由 Qwen2-VL-72B 生成，平均 **115 词**
8. 训练成本：**8×NVIDIA L20 约 2 天**，150k iterations、batch 16；LLM 仅 0.5B（LLaVA-OneVision-0.5b-ov 的 Qwen2-0.5B）
9. 消融（Swin-T, LVIS minival）：仅 grounding 微调 41.4→43.8；+仅区域级生成 43.7（无效）；+仅图像级生成 44.0；**两级皆有 44.7，APr 33.4→37.3（+3.9）**
10. caption 质量消融：Qwen2-VL-72B caption 44.5 AP vs LLaVA-OneVision-7B caption 43.6（-0.9 AP / **-5.1 APr**）vs 原始短文本 43.2；不删臆测句降至 44.2 / APr 35.0
11. 不预训练 projector：APr **-3.5**；不用 LCS 数据：42.8 AP
12. LLM 规模收益小：Qwen2-1.5B 仅 44.6 vs 0.5B 44.4 AP

**方法架构要点**：
1. 构建 GroundingCap-1M：每张图 =（图像， 短接地文本， 框， LLM 生成的长 caption）四元组，含幻觉词过滤与 <100 token 重生成机制；
2. Step 1 对齐：冻结检测器与 LLM，只训 projector 把检测器 p4/p5 特征映射进 LLM 输入空间（LCS 558k recap，图像 captioning）；
3. Step 2 联合微调：接地损失（对齐+框回归）+ 图像级 caption LM 损失 + 区域级短语 LM 损失（LLM 用 LoRA）；
4. 图像级生成吃整幅特征图；区域级生成吃匹配为正样本的目标 query，并在 LLM 内插入从零训练的 cross-attention 层回查特征图（两级分别前向以省显存）；
5. 推理时 LLM 整体丢弃，检测器与基线同成本输出框。

**局限与争议**：
1. Swin-L 行 +14.3 AP 的对比基线 MM-GDINO-L（36.8）异常低，论文自承是对方预训练数据缺 V3Det 所致——该数字不宜当作方法真实增益；
2. 性能高度依赖 caption 质量与幻觉控制，构建数据集需 Qwen2-VL-72B 级别模型，隐性成本不低；
3. 增益集中在稀有类与 grounding 指标，ODinW13 反而略低于基线（52.1 vs 52.5）；
4. LLM 只在训练期存在，"LLM 引导"是训练期监督而非推理期能力；且 LLM 规模放大几乎无收益，与"大模型越强检测越强"的直觉相悖。

**与系列承接**：是系列中 Grounding DINO（开放词汇接地）的直系后继——基线 MM-GDINO 即 Grounding DINO 的 OpenMMLab 复现；同时回应 CapDet/DetCLIPv3"caption 统一训练"路线，把区域级短描述升级为 LLM 图像级长描述。可视为"LLM 引导检测"方向 2025 年的代表。

**时间线**：GLIP(2022) → Grounding DINO(2023/ECCV 2024) → CapDet/DetCLIPv3(caption 统一, 2023-2024) → MM-Grounding-DINO(2024.1) → **LLMDet(2025.1 / CVPR 2025)** → CVPR 2026 开放词汇新范式（NoOVD、SRA-Det、WeDetect、ViTPrompt 等）

---

## 正选 4：DEIMv2 —— DINOv3 特征接入实时 DETR，八档尺寸全谱 SOTA

- **标题**：Real-Time Object Detection Meets DINOv3（即 DEIMv2）
- **arXiv**：2509.20787（2025-09-25，v4 2026-01-26）；技术报告（未经会议同行评审）
- **作者/机构**：Shihua Huang, Yongjie Hou, Longfei Liu, Xuanlong Yu, Xi Shen —— Intellindust AI Lab + 厦门大学
- **仓库**：https://github.com/Intellindust-AI-Lab/DEIMv2 ，**2062 stars**
- **一手来源**：abs 页 https://arxiv.org/abs/2509.20787 ；HTML 全文 https://arxiv.org/html/2509.20787v4 ；Model Zoo 表 https://github.com/Intellindust-AI-Lab/DEIMv2

**核心贡献一句话**：用无参数的 Spatial Tuning Adapter 把 DINOv3 单尺度强语义特征转成多尺度检测特征，配合升级版 Dense O2O，一套框架从 0.5M 到 50M 参数八档尺寸全面刷新实时检测 SOTA。

**关键数字**：
1. **DEIMv2-X：57.8 AP，仅 50.3M 参数 / 151.6 GFLOPs / 13.75 ms**——此前 X 档最好 DEIM-X 56.5 AP 需 62M / 202 GFLOPs（精度更高、参数更少、算力更低）
2. **DEIMv2-S：50.9 AP / 9.7M / 25.6 GFLOPs / 5.78 ms**——首个 <10M 参数突破 COCO 50 AP 的模型
3. DEIMv2-M 53.0 AP / 18.1M / 52.2G / 8.80 ms；DEIMv2-L 56.0 AP / 32.2M / 96.7G / 10.47 ms
4. 超轻量四档：N 43.0 AP/3.6M；**Pico 38.5 AP/1.5M/5.2G/2.13 ms**（持平 YOLOv10-N 但参数省约 50%，后者 2.3M）；Femto 31.0/1.0M；**Atto 23.8 AP/0.5M/0.8G/1.10 ms**
5. 中大目标增益显著：DEIMv2-S APM 55.3 / APL 70.3 vs DEIM-S 52.6 / 65.7；X 档 APM 61.4→62.8、APL 74.2→75.9
6. 小目标几乎无变化：APS 31.4 vs 30.4（S 档）、39.2 vs 38.8（X 档）——论文自承 DINOv3 全局语义强、细粒度细节弱
7. 主干配置：L/X 用官方 DINOv3 ViT-S/S+（12 层、384 维）；S/M 用自家蒸馏的 ViT-Tiny/Tiny+（192/256 维）；超轻量用逐级剪枝的 HGNetv2-B0
8. STA 细节：直接双线性插值 ViT 第 5/8/11 block 的 1/16 特征到 1/8、1/16、1/32 三尺度（**无参数**），再经 Bi-Fusion（1×1 conv + 轻量 CNN 细节支路）融合
9. 损失权重：MAL 1.0 + FGL 0.15 + DDF 1.5 + L1 5 + GIoU 2；Pico/Femto/Atto 上去掉 FGL/DDF（容量不足时自蒸馏有害）
10. Dense O2O 升级：从图像级 Mosaic/MixUp 扩展到**目标级 Copy-Blend**（混合而非覆盖式贴入新目标）
11. 生态落地：2025.11 上架 Hugging Face；2026.1 STA 被蒸馏库 LightlyTrain 集成；2026.8 被 Intel Geti 集成（无代码微调 + OpenVINO INT8 导出）

**方法架构要点**：
1. 主干双轨：大模型档 = DINOv3 ViT（官方/蒸馏权重）+ STA；超轻量档 = 剪枝 HGNetv2-B0；
2. STA 与 DINOv3 并联：一支把单尺度语义特征无参数重采样成多尺度，一支快速下采样提取小感受野细节，Bi-Fusion 逐尺度融合；
3. 混合编码器出多尺度特征与 top-K 候选框；
4. 精简 decoder：SwiGLU FFN + RMSNorm + 全层共享 query 位置嵌入；
5. 训练沿用 DEIM：升级 Dense O2O（Copy-Blend）+ MAL，大模型档叠加 D-FINE 的 FGL/DDF 局部损失。

**局限与争议**：
1. 小目标检测无实质提升（APS 持平前代），论文自承为未解决问题；
2. 延迟未做深度优化：作者明示 ViT 主干未用 Flash Attention 等加速，且官方警告 TensorRT 10.4 下 FP16 会输出错误结果（需 ≥10.6）；
3. 依赖 Meta DINOv3 预训练权重（S/M 档还是作者自行蒸馏的版本），许可与复现链路受第三方制约；
4. 纯 arXiv 技术报告，未经同行评审；"8 档全谱 SOTA"的对比基线以自家 DEIM/D-FINE 为主。

**与系列承接**：DEIM 的直系续作（同一团队），把系列两条暗线汇合——DETR 收敛/效率线（DN-DETR→DINO→DEIM）与自监督主干线（呼应 DINO 名字的 DINOv2/v3 下游检测化）；同期竞品 RT-DETRv4（arXiv 2510.25257，同样对齐 DINOv3）可作对照。

**时间线**：DINOv2(2023) → DINOv3(2025.8) → DEIM(CVPR 2025) → **DEIMv2(2025.9)** ⇄ RT-DETRv4(2025.10) → EdgeCrafter(TMLR 2026，STA 扩展到分割/姿态)

---

## 备选 1：YOLOE —— 单模型统一文本/视觉/免提示三种开放检测范式

- **标题**：YOLOE: Real-Time Seeing Anything
- **arXiv**：2503.07465（v1 2025-03-10，v2 2025-10-17 camera-ready）；**ICCV 2025**，pp. 24591–24602
- **作者/机构**：Ao Wang, Lihao Liu, Hui Chen, Zijia Lin, Jungong Han, Guiguang Ding —— 清华大学（软件学院 / BNRist / 自动化系）
- **仓库**：https://github.com/THU-MIG/yoloe ，**2307 stars**
- **一手来源**：abs 页 https://arxiv.org/abs/2503.07465 ；HTML 全文 https://arxiv.org/html/2503.07465v2 ；ICCV 论文页 https://openaccess.thecvf.com/content/ICCV2025/papers/Wang_YOLOE_Real-Time_Seeing_Anything_ICCV_2025_paper.pdf

**核心贡献一句话**：在一个 YOLO 里同时支持文本提示（重参数化对齐，零推理开销）、视觉提示（轻量双分支编码器）与免提示（内置词表懒惰检索）三种开放检测+分割，训练省 3×、推理快 1.4×。

**关键数字**：
1. LVIS minival 零样本（文本提示）：YOLOE-v8-S **27.9 AP vs YOLO-Worldv2-S 24.4（+3.5）**，训练 **12.0h vs 41.7h（3× 省，8×4090）**，T4 推理 **305.8 vs 216.4 FPS（1.4×）**
2. v8-L：35.9 AP / **APr 33.2 vs YOLO-Worldv2-L 25.6（+7.6）**；S 档 APr +5.2；YOLOE-11-L 35.2 AP 且推理 1.6×
3. 视觉提示：v8-L 34.2 AP，比 T-Rex2 **+3.3 APr / +0.9 APc**，训练数据 1.4M vs 3.1M（2× 少），算力 8×4090 vs 16×A100
4. 分割零样本：v8-L **23.5 AP^m** vs YOLO-Worldv2-L（LVIS-Base 微调过）19.8，+3.7
5. 免提示：v8-L 27.2 AP / 23.5 APr vs GenerateU(Swin-T) 26.8 / 20.0，**参数 47M vs 297M（6.3× 少）、25.3 vs 0.48 FPS（53×）**
6. COCO 迁移（full tuning）：v8-L 53.0 AP^b vs YOLOv8-L 52.4（+0.6），80 epochs vs 300（约 4× 省）；linear probing 10 epochs（<2% 时间）达 80%+ 性能
7. 端侧：iPhone 12 CoreML v8-S **64.3 FPS** vs YOLO-Worldv2-S 48.9（1.3×）
8. 训练流程：文本提示 30 epochs（YOLO-World 为 100）→ SAVPE 仅训 2 epochs → LRPC 专用嵌入仅 1 epoch
9. LRPC 内置词表 **4585 类**，筛选阈值 δ=0.001；免提示不再依赖语言模型（对比 GenerateU 用 FlanT5-250M、DINO-X 用 OPT-125M）
10. 消融路线图（v8-L）：YOLO-Worldv2-L 33.0 → 砍 epoch 31.0 → +全局负样本字典 31.9 → 去跨模态融合 30.0（FPS 80→102.5）→ +MobileCLIP 31.5 → +RepRTA 33.5（**APr 22.6→29.5**）→ +分割联合 33.3

**方法架构要点**：
1. 基座 = YOLOv8/YOLO11（backbone+PAN+回归/分割/目标嵌入头），嵌入头末层通道改为嵌入维度，与提示嵌入对比得分类标签；
2. RepRTA（文本）：CLIP/MobileCLIP 文本嵌入预缓存，单 SwiGLU FFN 辅助网络增强对齐；训后把辅助网络重参数化进分类头，推理架构与普通 YOLO 完全相同；
3. SAVPE（视觉）：提示框/掩码→低维激活分支产出分组提示权重 × 语义分支的提示无关特征，聚合得提示嵌入（A=16 组）；
4. LRPC（免提示）：专用"找一切物体"嵌入筛出含物体的锚点，仅这些锚点与 4585 类内置词表懒惰匹配取名；
5. 三阶段低成本顺序训练，检测与分割（SAM-2.1 伪掩码）联合。

**局限与争议**：
1. 检测+分割多任务合一损害常见类精度（APf 低于 YOLO-Worldv2，论文自承）；v8-M/L 对 YOLO-Worldv2 的总 AP 优势仅 0.2/0.4；
2. 免提示能力受 4585 类内置词表上限约束，词表外类别无法命名；
3. 文本嵌入需离线预缓存，新增类别需重跑缓存；视觉提示只在冻结其余模块下训 2 epochs，能力上限受限；
4. LVIS 采用 Fixed AP 协议，与部分前作的标准 AP 不完全可比。

**与系列承接**：系列 YOLO-World（CVPR 2024）的直接后续——同一对比体系、同一训练数据（Objects365+GoldG），把"只能文本提示"扩展为三范式统一，是 YOLO-World 支线的 2025 年落点。

**时间线**：YOLO-World(CVPR 2024) → YOLO-UniOW(2024.12) → **YOLOE(2025.3 / ICCV 2025)** → CVPR 2026 开放词汇新作（WeDetect、NoOVD 等）

---

## 备选 2：DINO-X —— Grounding DINO 嫡系的开放世界大一统检测底座

- **标题**：DINO-X: A Unified Vision Model for Open-World Object Detection and Understanding
- **arXiv**：2411.14347（v1 2024-11-21，v3 2024-12-06）；IDEA Research 技术报告（注：时间略早于 2025 窗口，但模型/API/Edge 版在 2025 年陆续落地，被引 147）
- **作者/机构**：Tianhe Ren, Yihao Chen, Qing Jiang, Zhaoyang Zeng, …, Shilong Liu, Hao Zhang, Feng Li, Kent Yu, Lei Zhang（19 人）—— IDEA Research（粤港澳大湾区数字经济研究院）
- **仓库**：https://github.com/IDEA-Research/DINO-X-API ，**1422 stars**（仅 API/demo，权重不开源）
- **一手来源**：abs 页 https://arxiv.org/abs/2411.14347 ；HTML 全文 https://arxiv.org/html/2411.14347v3

**核心贡献一句话**：沿用 Grounding DINO 1.5 架构，以 1 亿级 Grounding-100M 预训练 + 文本/视觉/自定义三类提示 + 检测/分割/关键点/描述四头，建成对象中心的开放世界视觉底座（Pro/Edge 双版本）。

**关键数字**：
1. DINO-X Pro 零样本检测：**COCO 56.0 AP**（vs GDINO 1.5 Pro 54.3，+1.7；vs 1.6 Pro 55.4，+0.6）
2. **LVIS-minival 59.8 AP**（+2.0 vs 1.6 Pro），稀有类 **APr 63.3（+5.8 vs 1.6 Pro；+7.2 vs 1.5 Pro）**
3. LVIS-val 52.4 AP（+1.1），APr 56.5（+5.0；+11.9 vs 1.5 Pro）
4. 零样本分割 mask AP：COCO 37.9 / LVIS-minival 43.8 / LVIS-val 38.5（仍明显落后 Grounded SAM 组合）
5. 少样本计数：FSC147 **MAE 5.6**（T-Rex2 10.9）；FSCD-LVIS 44.8 AP（T-Rex2 43.4）
6. 姿态：CrowdPose **80.0 AP（+3.4 vs ED-Pose）**、Human-Art 74.1（+1.8）；COCO 74.4（-1.6）
7. 手部 HInt PCK@0.05：Ego4D **66.0** / VISOR 63.0 / New Days 54.3，全面最优
8. 区域识别（语言头仅 OPT-125M、可训练参数仅约对手 1%）：LVIS SS **71.25 / S-IoU 41.15**（vs Osprey +6.01/+2.06）
9. 区域描述：Visual Genome 零样本 143.2 CIDEr，微调后 **201.8 CIDEr 刷新 SOTA**
10. DINO-X Edge（EfficientViT-L2）：640² 下 COCO 48.7 / LVIS-minival 44.5；Orin NX FP16 **20.1 FPS**（vs GDINO 1.6 Edge 15.1，+33%；vs 1.5 Edge 10.7，+87%）
11. 数据：Grounding-100M（**>1 亿** grounding 样本）+ >10M 区域理解数据；文本编码器由 BERT 换成 CLIP
12. 训练两阶段：阶段一联合训文本/视觉提示检测+分割（不含 COCO/LVIS/V3Det 以保证零样本）；阶段二冻结主干分训关键点头与语言头，prompt-tuning 出"万能物体提示"实现免提示检测

**方法架构要点**：
1. Grounding DINO 1.5 同款 Transformer 编码器-解码器 + ViT 主干 + 深度早期融合；
2. 输入侧三提示：CLIP 文本编码器 / T-Rex2 式视觉提示编码器（框&点，正弦位置嵌入+可变形交叉注意力）/ 可 prompt-tuning 的自定义提示（含免提示万能物体提示）；
3. 语言引导 query 选择 + 解码器逐层更新 + 对比损失对齐提示（框头）；
4. 多头扩展：Mask 头（Mask2Former/Mask DINO 式像素嵌入点积）、Keypoint 头（简化 ED-Pose，人 17 点/手 21 点）、Language 头（RoIAlign 区域特征 + OPT-125M 轻量解码器做识别/描述/OCR/区域 QA）；
5. Edge 版：EfficientViT 主干 + Pro→Edge 特征/响应双蒸馏 + FP16 无量化损失归一化技巧。

**局限与争议**：
1. **权重不开源、仅 API**（商用需授权），学术可复现性弱；Grounding-100M 数据集亦未公开；
2. arXiv 时间 2024-11，严格说早于"2025 年初"窗口（故列为备选）；
3. 分割明显落后于"检测器+SAM"组合方案，统一多任务与单任务性能有差距；
4. Edge 版 20.1 FPS 难言真实时；无提示检测等能力依赖 prompt-tuning 技巧，透明度和可审计性有限。

**与系列承接**：系列 Grounding DINO（ECCV 2024）的嫡系二代半（经 Grounding DINO 1.5/1.6 过渡），并把 T-Rex2（视觉提示）、Mask DINO（分割）、ED-Pose（姿态）等 IDEA 自家工作收拢为一个对象中心底座；与 YOLOE 恰成"重底座 vs 轻实时"的 2025 对照。

**时间线**：Grounding DINO(2023.3) → Grounding DINO 1.5(2024.5, arXiv 2405.10300) → T-Rex2(ECCV 2024) → **DINO-X(2024.11，2025 年 API/Edge 落地)** → SAM 3(2025，概念分割竞品) 及 IDEA 后续 DINO-XSeek 等

---

## 附：候选池中被筛掉的方向（核实记录）

- **Grounding DINO 1.5**（arXiv 2405.10300，2024-05）：时间早于窗口，且已被 DINO-X 覆盖 → 不选。
- **RT-DETRv3**（arXiv 2409.08475，WACV 2025）：arXiv 2024-09，且 DEIM 已系统超越 → 不选。
- **RT-DETRv4**（arXiv 2510.25257，2025-10）与 **RF-DETR**（arXiv 2511.09554，2025-11，Roboflow NAS）：与 DEIMv2 同为"基础模型特征×实时 DETR"路线，但影响力和开源完整性不及 DEIMv2 → 记为 DEIMv2 的同期对照。
- **OV-DEIM**（arXiv 2603.07022，2026-03）：实时开放词汇 DEIM，2026 新工作 → 记为 DEIM 的后续。
- **CVPR 2026 开放词汇新范式**（NoOVD、SRA-Det、WeDetect、ViTPrompt 等，来源：zenn.dev 综述 https://zenn.dev/straydog/articles/d5a8713b8f59d4c7 条目 12-16）：方向存在且真实，但单篇影响力尚待观察 → 记为 LLMDet/YOLOE 的后续脉络。

*所有 star 数为 GitHub API 实时查询（查询时点约为本报告撰写时）。未在一手来源出现的数字一律未采用。*
