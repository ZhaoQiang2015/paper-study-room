# 3D 感知与 BEV 表示 · 2025.01–2026.10 论文调研简报

调研时间窗口：2025 年初至 2026 年 10 月（个别 2024-12 挂 arXiv、2025 年顶会正式发表的论文按会议年份计入，已注明）。
已有篇目去重核对：series.js `cat: 'bev'` 共 15 篇（lss / caddn / detr3d / petr / bevformer / bevfusion / bevdet / bevdepth / tpvformer / lssfam / oft / fbbev / gaussianformer / sparse4dv1 / sparse4dv2），下列 6 篇均不重复。

**正选 4 篇**：GaussianFormer-2、GaussianWorld、OccProphet、DriveTransformer
**备选 2 篇**：Q-PETR / FQ-PETR、EmbodiedOcc

---

## 正选 1：GaussianFormer-2（高斯占用表示 · 效率重构）

1. **元信息**
   - 标题：GaussianFormer-2: Probabilistic Gaussian Superposition for Efficient 3D Occupancy Prediction
   - arXiv ID：2412.04384（v1 2024-12-05，v2 2024-12-06；CVPR 2025 正式发表，pp. 27477-27486）
   - 机构：清华大学自动化系（Yuanhui Huang, Wenzhao Zheng, Jie Zhou, Jiwen Lu）+ Phigent Robotics（Yunpeng Zhang, Dalong Du）+ 1 位泰国合作者 Amonnut Thammatadatrakoon
   - 代码：与一代共用仓库 https://github.com/huang-yh/GaussianFormer（688 ★，2024-05 创建；GaussianFormer-2 checkpoint 以 Prob-64/128/256 名义发布）
   - 来源：https://arxiv.org/abs/2412.04384 ；https://github.com/huang-yh/GaussianFormer

2. **核心贡献一句话**：把 3D 语义高斯重新解释为「邻域被占概率分布」，用概率乘法 + 精确高斯混合替代朴素叠加，并用分布式初始化把高斯放到非空区域，只用一代 8.9% 的高斯数就拿到 nuScenes 占用 SOTA。

3. **一手关键数字**（出处：arXiv 2412.04384 v2 HTML 表格，https://arxiv.org/html/2412.04384v2 ；GitHub model zoo）
   - nuScenes（SurroundOcc 标注）主结果：GaussianFormer-2（12800 个高斯）mIoU 20.08、（25600 个）mIoU 20.33 / IoU 31.04；一代 GaussianFormer（144000 个高斯）仅 19.10 / 29.83 —— 高斯数仅为其 8.9%（GitHub README checkpoint 表 + 论文 Table 3）
   - 同高斯数对比（25600）：一代 16.00 / 28.72 vs 二代 20.33 / 31.04（Table 3）
   - 效率（RTX 4090, bs=1）：12800 高斯延迟 323 ms（含初始化模块 143 ms）、显存 3041 MB；一代 144000 高斯 372 ms / 6229 MB（Table 3）
   - 高斯利用率：位置正确率 28.85% vs 一代 16.41%；到最近占用体素距离 1.24 m vs 3.07 m（Table 4 变体对照）
   - 重叠率：整体重叠 3.91% vs 10.99%，个体重叠 12.48% vs 68.43%（同上）
   - 消融：仅加概率建模 mIoU 16.00→19.61；分布初始化 20.32 vs 深度监督初始化 19.97 vs LiDAR 点云初始化上限 21.17（Table 4）
   - 小目标类别：bicycle IoU 13.4 vs 一代 11.3；motorcycle 15.8 vs 13.8（第三方复现表 https://arxiv.org/html/2505.10685v1 ，论文 Table 1 同趋势）
   - KITTI-360 单目 SSC：mIoU 超一代 GaussianFormer 7.6%（论文 §4.3 正文）
   - 训练配置：nuScenes 输入 900×1600、20 epoch、bs=8、AdamW lr 2e-4（§4.2）

4. **架构要点（流水线）**
   1. 多视角图像经 ResNet101-DCN 提特征 → 分布初始化模块学习「像素对齐的占用分布」（而非表面深度），在非空区域初始化少量高斯；
   2. 高斯经 self-encoding + image cross-attention（deformable）多轮 refinement，更新位置/尺度/旋转/不透明度/语义；
   3. 几何头：把每个高斯当作「邻域被占」的概率分布，按概率乘法聚合得整体占用几何；
   4. 语义头：用精确高斯混合模型（GMM）归一化计算语义，抑制不必要重叠；
   5. Gaussian-to-voxel splatting 输出体素级 3D 语义占用。

5. **局限**
   - 仍是单帧模型，无时序建模（后续 GaussianWorld 补上）；
   - 初始化模块本身引入 ~143 ms 延迟（Table 3 括号内），整体仍非实时；
   - 只在 SurroundOcc 标注的 nuScenes 与 SSCBench-KITTI-360 上验证，未报 Occ3D-nuScenes 等更通用基准；
   - 概率乘法假设高斯间相互独立，强重叠区域的理论建模仍近似。

6. **与已有篇目承接**：直接承接 `gaussianformer`（ECCV 2024，同一作者组、同一仓库），解决一代「大量高斯浪费在空区域」的核心缺陷；对 `tpvformer`/`fbbev` 代表的稠密网格占用路线形成「对象中心稀疏表示」对照（Table 1 中与 SurroundOcc/FB-Occ 同场对比）。

7. **时间线位置**：2024-12-05 arXiv → 2025-06 CVPR 2025。位于 gaussianformer（2024）之后约半年，GaussianWorld（2024-12-13，同一周）并行的姊妹篇。

---

## 正选 2：GaussianWorld（高斯世界模型 · 流式 4D 占用）

1. **元信息**
   - 标题：GaussianWorld: Gaussian World Model for Streaming 3D Occupancy Prediction
   - arXiv ID：2412.10373（v1 2024-12-13；CVPR 2025）
   - 机构：清华大学（Sicheng Zuo, Wenzhao Zheng, Yuanhui Huang, Jie Zhou, Jiwen Lu）
   - 代码：https://github.com/zuosc19/GaussianWorld（179 ★，2024-12-12 创建）
   - 来源：https://arxiv.org/abs/2412.10373 ；GitHub README

2. **核心贡献一句话**：把 3D 占用预测重构为「以当前观测为条件的 4D 占用预报」，在高斯空间中用世界模型显式建模场景演化三要素（自车运动对齐 / 动态物体局部位移 / 新观测区域补全），零额外计算开销下流式占用 mIoU +2% 以上。

3. **一手关键数字**（出处：arXiv 2412.10373 PDF §4.4 Table 1/2，https://arxiv.org/pdf/2412.10373 ；GitHub README checkpoint 表）
   - 单帧基线 GaussianFormer-B（25600 高斯）：mIoU 19.73 / IoU 30.68，225 ms / 6958 MB
   - GaussianWorld 流式：mIoU 21.87 / IoU 33.02，228 ms —— 相对单帧 +2.4 mIoU / +2.7 IoU，延迟仅 +3 ms
   - 官方 checkpoint 复测：单帧 19.85 → 流式 22.13 mIoU（GitHub README）
   - vs 时序融合变体 GaussianFormer-T（3 帧 3D 高斯融合）：20.24 / 32.27，379 ms / 9993 MB —— GaussianWorld +1.7 mIoU / +2.0 IoU 且快 ~150 ms、省 ~3 GB 显存
   - vs 透视图融合（3 帧）：20.42 / 31.34，382 ms / 10019 MB
   - 消融（场景演化三因子）：仅 ego motion 18.47/28.88；+dynamics 21.17/32.49；+completion 21.50/32.72（mIoU/IoU）
   - 评测协议：nuScenes val，SurroundOcc 占用标注；输入历史无限流式（不缓存历史图像特征）

4. **架构要点（流水线）**
   1. 维护一份全局 3D 语义高斯记忆；新帧到来时先做自车运动对齐（Ego Motion Alignment）把历史高斯变换到当前坐标系；
   2. 对新进入视野的区域用随机先验高斯做 New Area Completion；
   3. 当前图像经图像编码器提特征，N 层 Gaussian World Layer（Self-Encoding → Cross-Attention → Unified Refinement Block）联合预测运动（Motion）与感知（Perception）更新；
   4. 更新后的高斯写回记忆（streaming，下一帧直接复用）；
   5. GS-to-Occ splatting 输出当前帧 3D 语义占用。

5. **局限**
   - 静/动解耦不准导致静态场景无法完全跨帧一致（论文 Limitations 原文）；
   - 仅在 nuScenes + SurroundOcc 标注上验证，泛化性未测；
   - 仍继承 GaussianFormer 单帧训练 → 二阶段流式训练的流程，训练管线不短；
   - 世界模型只做一步条件演化，未做多步未来预报（与 OccProphet 的 4 帧预报定位不同）。

6. **与已有篇目承接**：`gaussianformer` 的时序化续作（同组）；思想上与 `bevformer` 的时序自注意力、`sparse4dv2` 的 recurrent 传递同向——但把「历史特征缓存融合」换成「场景状态（高斯记忆）演化」，是 BEV 时序范式在世界模型视角下的改写；亦可视为对 `sparse4dv1/v2` 「状态传递优于特征拼接」论断在占用任务上的呼应。

7. **时间线位置**：2024-12-13 arXiv → CVPR 2025。与 GaussianFormer-2 同一周挂出，形成「效率版 + 时序版」双子续作。

---

## 正选 3：OccProphet（相机 4D 占用预报 · 效率前沿）

1. **元信息**
   - 标题：OccProphet: Pushing Efficiency Frontier of Camera-Only 4D Occupancy Forecasting with Observer-Forecaster-Refiner Framework
   - arXiv ID：2502.15180（v1 2025-02-21；ICLR 2025）
   - 机构：香港理工大学（Junliang Chen, Huaiyuan Xu, Yi Wang, Lap-Pui Chau）
   - 代码：https://github.com/JLChen-C/OccProphet（60 ★，2025-02-20 创建，代码 2025-10-01 放出）
   - 来源：https://arxiv.org/abs/2502.15180 ；https://arxiv.org/html/2502.15180v1

2. **核心贡献一句话**：Observer-Forecaster-Refiner 三段轻量管线 + 高效 4D 聚合与三重注意力融合，把 Cam4DOcc 级 4D 占用预报的算力砍掉 58%–78%、提速 2.6×，同时预报精度相对提升 4%–18%。

3. **一手关键数字**（出处：论文 Table 2/3/5 + 摘要，https://arxiv.org/html/2502.15180v1 ；第三方复核 https://arxiv.org/html/2510.16729v2 ）
   - 效率：计算量降 58%–78%，推理提速 2.6×（vs Cam4DOcc，摘要）；单张 RTX 4090 可训可推（GitHub README）
   - nuScenes 膨胀 GMO 预报：IoUc 34.36 / IoUf(2s) 26.94 / IoŨf 29.15；Cam4DOcc(OCFNet) 31.30 / 26.82 / 27.98；BEVDet4D 31.60 / 24.87 / 26.87；PowerBEV-3D 23.08 / 21.25 / 21.86；OpenOccupancy-C 12.17 / 11.45 / 11.74（Table 2）
   - Lyft-Level5：IoŨf 40.11 vs Cam4DOcc 34.60（相对 +15.92%）（Table 2 + §4.2）
   - 细粒度 GMO（nuScenes-Occupancy）：相对 Cam4DOcc +34.3% IoUc / +10.43% IoUf / +18.61% IoŨf（§4.2）
   - 膨胀 GMO + 细粒度 GSO 联合任务：GMO IoUc +3.77%、GSO IoUc +6.46% / IoUf +6.38%（vs Cam4DOcc，附录 Table 7）
   - 消融：去 Observer IoŨf 降 ~1%；去 Forecaster 降 0.74%；去 Refiner 降 0.8%；三组件全去、仅线性层预报骤降至 26.07%（Table 5）
   - 数据规格：序列长 7 帧（2 过去 + 1 当前观测 + 4 帧未来预报）；占用范围 x/y ∈ [-51.2, 51.2] m、z ∈ [-5, 3] m，体素 0.2 m，网格 512×512×40（§4.1）

4. **架构要点（流水线）**
   1. 多帧环视相机图像 → 2D 特征 → LSS 式抬升为 3D 体素特征（Observer 输入）；
   2. Observer：Efficient 4D Aggregation + Tripling-Attention Fusion，在降分辨率特征上提取时空特征；
   3. Forecaster：以当前环境为条件，粗预测未来 4 帧占用状态；
   4. Refiner：对粗预报做细化，输出逐帧占用与实例流；
   5. 输出 IoUc / IoUf / IoŨf 三级评测（Cam4DOcc 协议）。

5. **局限**
   - 跨域泛化差：Lyft 训练 → nuScenes 测试性能明显下降（附录 A.5 失败案例分析）；
   - 细粒度动态物体结构预报对所有方法都很难，绝对 IoU 仍低（Table 3 量级 ~10-15）；
   - 基于 Cam4DOcc 的膨胀框标注协议，与主流语义占用基准（Occ3D/SurroundOcc）不可直接比；
   - 纯相机输入，深度/速度估计误差在远期帧累积。

6. **与已有篇目承接**：占用线（`tpvformer` → `fbbev`/FB-Occ）从「当前帧占用」推进到「4D 占用预报」；其 BEV 基线对照组 PowerBEV-3D、BEVDet4D 正是 `bevdet` 谱系；与 GaussianWorld 形成「体素世界模型 vs 高斯世界模型」的两条 2025 流式占用路线对照。

7. **时间线位置**：2025-02-21 arXiv → 2025-04 ICLR 2025。Cam4DOcc（CVPR 2024）之后的效率版继任者。

---

## 正选 4：DriveTransformer（无 BEV 稀疏查询 · 端到端感知-规划统一）

1. **元信息**
   - 标题：DriveTransformer: Unified Transformer for Scalable End-to-End Autonomous Driving
   - arXiv ID：2503.07656（v1 2025-03-07，v2 2025-07-11；ICLR 2025）
   - 机构：上海交通大学计算机学院/人工智能学院（Xiaosong Jia, Junqi You, Zhiyuan Zhang, Junchi Yan）+ 上海创新研究院
   - 代码：https://github.com/Thinklab-SJTU/DriveTransformer（245 ★，2025-03-06 创建）
   - 来源：https://arxiv.org/abs/2503.07656 ；https://arxiv.org/html/2503.07656v2 ；GitHub README

2. **核心贡献一句话**：抛弃稠密 BEV，让检测/预测/建图/规划四类任务查询在每个 Transformer block 内通过「任务自注意力 + 传感器交叉注意力 + 时序交叉注意力」直接并行交互，并以 FIFO 队列流式传递任务查询，实现单阶段可训练的端到端驾驶 SOTA。

3. **一手关键数字**（出处：GitHub README Model 表；论文 Table 1/3/4，多方复核 https://arxiv.org/html/2602.13301v1 、https://arxiv.org/html/2511.08214 ）
   - Bench2Drive 闭环：DriveTransformer-Large DS 63.46 / SR 35.01% / Avg L2 0.62 m / 效率 100.64 / 舒适性 20.78（GitHub README + 论文 Table 1）
   - 对比基线：UniAD-Base DS 45.81 / SR 16.36%；VAD-Base 42.35 / 15.00%；SparseDrive 44.54 / 16.71%；AD-MLP 18.05 / 0%（同表）
   - 延迟（A6000 闭环平均步时）：211.7 ms vs UniAD 663.4 ms、VAD 278.3 ms（DriveMamba 论文 Table 3 复引 DriveTransformer 原表）
   - 训练效率：A800(80G) batch size 12 可训 vs UniAD bs=1、VAD bs=4（§4.2）
   - 缩放实验（Dev10）：解码器 L3-D256→L12-D768 DS 提升 18.22 且比换大 backbone 快 34%；感知 NDS 随解码器规模 65.4→70.2（Fig. 7）
   - 鲁棒性：相机损毁/运动模糊/高斯噪声/标定错误四类腐蚀下退化小于 BEV 基线（v2 附录实验）
   - 消融：去掉传感器交叉注意力「盲开」；去任务自注意力 DS 下降；两阶段感知预训练无收益、单阶段即可收敛（Table 5）

4. **架构要点（流水线）**
   1. 多视角图像过 backbone 得 sensor tokens，按相机光线采 3D 点编码位置（PETR 式 3D PE，不建 BEV）；
   2. 初始化三类任务 token：agent（检测+预测）、map（在线建图，点级 PE 复制）、ego（canbus MLP，规划）；
   3. N 层 block 内依次做 Sensor Cross Attention（任务→原始图像特征）、Temporal Cross Attention（任务→FIFO 历史查询，含 ego 变换 + 速度运动补偿 ada-LN）、Task Self Attention（跨任务任意交互）+ FFN；
   4. 每层后 DETR 式任务头粗到细更新预测与 PE（检测/预测共享 agent 特征免关联；规划用 6 模态 GMM winner-take-all）；
   5. 末层 top-K 任务查询推入 FIFO 记忆队列供下一帧时序注意力。

5. **局限**
   - 开环规划指标沿用 VAD 式 L2/碰撞率协议，该协议受 ego-status 泄漏争议影响（论文未完全规避）；
   - 闭环仅在 CARLA/Bench2Drive 仿真验证，无真车或真实闭环数据；
   - 纯相机、400 m 级长距感知与高帧率间的权衡未充分讨论；时序记忆长度 T_queue 为固定超参；
   - 舒适性与效率分（Comfortness 20.78、Efficiency 100.64）不突出，驾驶分数主要靠成功率拉动。

6. **与已有篇目承接**：是 `sparse4dv1`/`sparse4dv2`「稀疏查询 + 流式传递」思想从检测扩展到全栈端到端（检测/预测/建图/规划）的集大成者；传感器交叉注意力继承 `petr`/`detr3d` 的 3D-to-2D 查询范式；论文以「不建 BEV」直接回应 `bevformer`/UniAD 的稠密 BEV 瓶颈，与 fbbev 的前后向投影路线形成「稠密 BEV vs 纯稀疏查询」的范式对照。

7. **时间线位置**：2025-03-07 arXiv → 2025-04 ICLR 2025。处于 UniAD(2023)/VAD(2023)/SparseDrive(2024) 之后、2025 端到端浪潮（DiffusionDrive、ORION 等）的起点位置。

---

## 备选 1：Q-PETR / FQ-PETR（PETR 量化部署）

1. **元信息**
   - 标题：Q-PETR: Quant-aware Position Embedding Transformation for Multi-View 3D Object Detection（v1 2025-02-21）；v3（2025-11-14）起更名 FQ-PETR: Fully Quantized Position Embedding Transformation
   - arXiv ID：2502.15488（v2 2025-03-11；v4 2025-11-19）；会议收录情况未确认
   - 机构：未在检索结果中完整确认（通讯作者 Changyong Shu）
   - 代码：未见官方开源仓库（截至调研日未检索到）
   - 来源：https://arxiv.org/abs/2502.15488 ；https://arxiv.org/html/2502.15488v2

2. **核心贡献一句话**：重设计 PETR 的位置编码（量化友好 LiDAR-ray PE）+ 双查找表近似非线性算子 + softmax 数值稳定后再量化，让 PETR 系模型 INT8 PTQ 掉点从 58% 收敛到 1% 以内。

3. **一手关键数字**（出处：arXiv html v1/v2 表格，https://arxiv.org/html/2502.15488v2 ）
   - 原生 PETR 直接 INT8 PTQ：平均掉 58.2% mAP / 36.9% NDS（nuScenes val，Table 1）
   - V2-99 @640×1600：FP32 40.66/46.05 → 直接 PTQ 6.40/20.98（-84.6% mAP）→ Q-PETR PTQ 40.95/45.64（掉点 <1%）
   - R50-DCN @512×1408：Q-PETR FP32 32.69/38.03（反超 PETR FP32 32.60/37.16），PTQ 32.40/37.72
   - StreamPETR：FP32 48.19/57.11 → Q-StreamPETR FP32 49.13/57.57，PTQ 48.21/56.33
   - 实测（RTX 4090, R50-DCN 512×1408）：13.3 FPS / 1.9 GB vs FP32 PETR 7.1 FPS / 4.8 GB（87% 提速、60% 省显存，Table 11）
   - vs 蒸馏式 QAT（24/36 epoch 30.3/35.8）：QDPE PTQ 31.34/37.17 更优（Table 5）
   - v3/v4（FQ-PETR）摘要：W8A8 下延迟最高降 75%，覆盖 PETR/StreamPETR/PETRv2/MV2d 四系

4. **架构要点**
   1. 诊断量化失败两因：camera-ray PE 与图像特征幅值失衡、cross-attention 点积标量分布不均；
   2. QFPE/QDPE：LiDAR 先验单点采样 + anchor 嵌入替换多点采样 PE，消去 inverse-sigmoid 等不友好非线性；
   3. DuLUT：两级级联线性查找表近似 softmax/GELU 等非线性；
   4. QANS：softmax 数值稳定化之后再量化；
   5. 标准 per-tensor INT8 PTQ 直接部署（需用新 PE 重训一次）。

5. **局限**
   - 需要重训（非纯 PTQ 免训方案），作者自述是唯一代价；
   - 时序模型上 mASE/mAOE 有退化（QDPE 对尺度/朝向建模不足，作者明示）；
   - 无官方代码仓库可查，复现性受限；
   - 仅在 nuScenes 上验证，未测 Waymo/其他数据集与真实边缘芯片。

6. **与已有篇目承接**：直接建在 `petr` 上，覆盖 StreamPETR（与 `sparse4dv1/v2` 同属流式稀疏查询线）；补的是系列中「部署/轻量化」空白（lssfam 提到过部署加速但无 INT8 量化专篇）。

7. **时间线位置**：2025-02-21 arXiv（与 OccProphet 同日挂出），v4 更新至 2025-11-19。

---

## 备选 2：EmbodiedOcc（具身在线占用 · 高斯记忆）

1. **元信息**
   - 标题：EmbodiedOcc: Embodied 3D Occupancy Prediction for Vision-based Online Scene Understanding
   - arXiv ID：2412.04380（v1 2024-12-05，v3 2025-08-25；ICCV 2025）
   - 机构：清华大学（Yuqi Wu, Wenzhao Zheng, Sicheng Zuo, Yuanhui Huang, Jie Zhou, Jiwen Lu）
   - 代码：https://github.com/YkiWu/EmbodiedOcc（92 ★，2024-10-17 创建）
   - 来源：https://arxiv.org/abs/2412.04380 ；ICCV 2025 论文 PDF（openaccess.thecvf.com）

2. **核心贡献一句话**：面向具身智能体的渐进式探索，提出「具身 3D 占用预测」新任务，用全局高斯记忆 + 按置信度分级的在线局部更新 + Gaussian-to-voxel splatting，单目 RGB 即可在线拼出完整场景占用。

3. **一手关键数字**（出处：ICCV 2025 论文 Table 1/2/5/6/7；第三方复核 https://arxiv.org/pdf/2602.21552 、https://arxiv.org/html/2606.21373v1 ）
   - 局部单目占用（Occ-ScanNet）：IoU 53.03 / mIoU 46.20（16200 高斯，深度感知分支 + DepthAnything-V2）；第三方表引 IoU 53.6 / mIoU 45.2
   - 对比：GaussianFormer 40.91 / 29.93，MonoScene 41.60 / 24.62，ISO 42.16 / 28.71，SurroundOcc 42.52 / 30.83 —— mIoU 领先约 +15
   - 具身全局占用（EmbodiedOcc-ScanNet，30 帧）：IoU 50.78 / mIoU 41.45（论文 Table 5 最佳配置）；第三方引 IoU 51.52 / mIoU 42.53
   - vs 拼接基线 SplicingOcc 49.01 / 40.74；驾驶场景方法投票式迁移 TPVFormer 35.88 / 25.70、GaussianFormer 38.02 / 27.36
   - 消融：朴素深度分支 50.32/42.73 → 深度感知分支 53.03/46.20；置信度 θ=0.5 最优（50.78/41.45 vs θ=0.7 50.53/41.05）
   - 运行时分解（ms/帧）：图像 backbone 61.478、DepthAnything 34.687、GS encoder 14.761、记忆读取/写回 0.973/0.474、场景初始化 6.626（Table 7）
   - 高斯参数：16200 个、尺度 0.01、初始化间隔 0.16 m；局部输入 480×640；训练 8×RTX 4090

4. **架构要点**
   1. 用均匀分布的 3D 语义高斯初始化未知全局场景记忆；
   2. 每步取当前位姿下单目图像，编码语义/结构特征（含 DepthAnything-V2 冻结深度分支提示）；
   3. 取出视锥内高斯，deformable cross-attention 融合图像特征，三层 refinement（已被更新过的高斯按置信度只微调）；
   4. 更新后高斯写回全局记忆（detach）；
   5. Gaussian-to-voxel splatting 输出全局 3D 占用。

5. **局限**
   - 依赖已知相机位姿输入（ posed RGB ），定位漂移未建模；
   - 场景初始化/记忆规模随场景增大，室内小规模基准（ScanNet 系）外推未知；
   - 局部模块深度依赖外部 DepthAnything-V2，冻结权重带来误差传递；
   - 只在室内具身场景验证，与车载环视占用基准无交集。

6. **与已有篇目承接**：`gaussianformer` 架构（局部预测模块直接沿用）从车载环视迁移到具身单目在线场景；高斯记忆的思想与 GaussianWorld 的流式高斯记忆同源（同组同期）；拓宽 BEV/占用系列从「车载」到「具身」的应用面。

7. **时间线位置**：2024-12-05 arXiv（与 GaussianFormer-2 同日挂出）→ 2025-10 ICCV 2025。

---

## 时间线总览（2025 窗口内新增候选）

| 论文 | arXiv | 会议 | 主题位 |
|---|---|---|---|
| GaussianFormer-2 | 2024-12-05 | CVPR 2025 | 高斯占用 · 效率 |
| GaussianWorld | 2024-12-13 | CVPR 2025 | 高斯占用 · 流式世界模型 |
| OccProphet | 2025-02-21 | ICLR 2025 | 4D 占用预报 · 效率 |
| Q-PETR/FQ-PETR | 2025-02-21 | 未确认 | PETR 量化部署 |
| DriveTransformer | 2025-03-07 | ICLR 2025 | 稀疏查询端到端（无 BEV） |
| EmbodiedOcc | 2024-12-05 | ICCV 2025 | 具身在线占用 · 高斯记忆 |

## 排除记录（避免重复 / 出窗口）
- BEVNeXt（arXiv 2312.01696，CVPR 2024，test NDS 64.2）：正式发表于 2024，出窗口，仅作背景。
- Sparse4Dv3（2023-12）：系列已有 v1/v2，v3 出窗口。
- EmbodiedOcc++、TGSFormer、FLM-Occ 等 2026 室内占用新工作：超出系列聚焦车载 BEV 的主线，留待后续。
