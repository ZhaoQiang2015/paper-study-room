/* Reading notes use site-owned explanations, with primary sources next to the relevant claims. */
window.PAPER_GUIDES = {
  detr: {
    summary: "把检测写成固定数量的预测槽位与真实物体的一对一匹配。先理解监督如何分给各个槽位，再看注意力为什么慢。",
    question: "两个 query 都框住同一辆车时，训练会分别给它们怎样的标签？",
    keywords: "Hungarian bipartite matching no object EOS 集合预测 匈牙利匹配 线性指派 QKV NMS 复杂度",
    diagram: [["图像特征", "[B,C,H,W] 展成 S 个位置"], ["解码槽位", "Nq 个可学习位置嵌入"], ["一对一指派", "Nq × M 的代价矩阵"], ["类别与框", "仅匹配槽计算框损失"]],
    sections: [
      { title: "匹配代价与训练损失是两步", body: ["对图中 M 个物体，先构造 Nq × M 代价矩阵。分类匹配项采用 −p(c)，再加 L1 和 GIoU 的框项。Hungarian 求出离散索引后，分类损失才用 −log p(c)，并对未匹配槽位给 no-object 类。梯度只随损失回传，匹配索引是离散的监督分配。", "设两个真实框 A、B，三个预测的代价行为 [1,2]、[1.2,100]、[8,3]。贪心先拿 q1→A 后只能选 q3→B，总成本 4。全局指派会选 q2→A、q1→B，总成本 3.2。把两者用 3×2 小矩阵跑一遍。"] },
      { title: "三块注意力分别算账", body: ["令 S=H×W。每头 encoder 自注意力有 S² 个配对，decoder 自注意力有 Nq² 个配对，视觉交叉注意力有 Nq×S 个配对。在相同层数和通道下，H、W 同时翻倍使 S 变四倍，encoder 的配对数变 16 倍。QKV 投影、FFN 和矩阵实现另算。"] },
      { title: "用源码验证", body: ["依次打开 models/transformer.py 的 Transformer.forward 和 models/matcher.py 的 HungarianMatcher。打印 src.flatten(2)、pred_logits、pred_boxes、匹配行列索引，最后到 models/detr.py 看 SetCriterion 如何填 no-object 类与累计损失。"], code: "S = H * W\nprint(pred_logits.shape, pred_boxes.shape)  # [B, Nq, C+1], [B, Nq, 4]\n# 分别统计参与匹配、分类和框回归的槽位" }
    ],
    sources: [["原论文 §3.1–3.2 与图 2", "https://www.ecva.net/papers/eccv_2020/papers_ECCV/papers/123460205.pdf"], ["官方 matcher.py", "https://github.com/facebookresearch/detr/blob/main/models/matcher.py"]],
    related: ["deformable", "dabdetr", "detr3d"], lab: ["attention", "调整分辨率看注意力开销"]
  },
  deformable: {
    summary: "每个查询从多尺度参考点附近取少量特征。性能收益来自降低空间交互范围，并使高分辨率层进入可用预算。",
    question: "增加特征层数 L 与增加每层采样点 K，各扩大了什么搜索范围？",
    diagram: [["参考点", "归一化 2D 点或 box"], ["偏移与权重", "每头每层 K 个采样"], ["双线性取样", "连续坐标取离散栅格特征"], ["加权聚合", "不同尺度分别变换再汇总"]],
    sections: [
      { title: "读公式时给每个下标找维度", body: ["对查询 q、头 m、特征层 l、样本 k，先把参考点从归一化位置映射到该层，再加由 query 预测的偏移。值通过双线性插值得到，权重在每头的层×采样点上归一化。同一参考点在不同层对应不同空间尺度。"] },
      { title: "配对数、计算量、速度分开", body: ["每头的聚合位置数从 Nq×S 变为 Nq×L×K。特征值投影仍随 S 增长，插值、非连续访存和 CUDA 算子实现也影响 wall time。论文按训练 epoch 比较，原版 DETR 的 500 epoch 与 50 epoch 不能直接换算成固定的训练时间倍率。"] },
      { title: "在代码里跟一遍坐标", body: ["在 MSDeformAttn 中打印 value、sampling_locations、attention_weights。检查 spatial_shapes 的 H/W 顺序和 offset_normalizer 的 W/H 顺序。再用单层 3×3 网格手算落在四格之间的一次插值。"] }
    ],
    sources: [["论文 §4.1–4.2，式 (2)–(3)", "https://arxiv.org/abs/2010.04159"], ["官方 MSDeformAttn", "https://github.com/fundamentalvision/Deformable-DETR/blob/main/models/ops/modules/ms_deform_attn.py"]],
    related: ["detr", "dino", "bevformer"], lab: ["attention", "对比稠密与采样配对数"]
  },
  dabdetr: {
    summary: "用可更新的 (x,y,w,h) 让 query 的位置含义变得明确，观察解码各层如何逐轮细化框。",
    question: "把 w、h 固定后，哪些空间偏好会失去动态调节？",
    diagram: [["初始锚框", "(x,y,w,h)"], ["位置查询", "正弦编码与尺度调制"], ["解码层", "从图像特征取证"], ["框增量", "更新给下一层"]],
    sections: [
      { title: "给 query 两种身份", body: ["内容嵌入表达当前槽位积累的视觉信息，位置嵌入从动态锚框得到。宽高调制空间注意力的偏好，解码器更新框后，下一层围绕新框继续取证。可以把它理解为逐层变化的软 ROI，计算仍在注意力模块里。"] },
      { title: "跟踪同一个槽位", body: ["固定图像与某一 query 的索引，记录每层归一化 cx、cy、w、h，并和对应 cross-attention 图一起画。要检验改动来源，锁定 backbone、训练轮数与分辨率，比较固定/动态框和是否使用宽高调制的同配置结果。"] }
    ],
    sources: [["论文 §3–4 与消融", "https://arxiv.org/pdf/2201.12329"]], related: ["detr", "dndetr", "dino"]
  },
  dndetr: {
    summary: "增加训练期去噪查询，给同一个解码器一个匹配已知的重建任务，减轻早期匹配抖动。",
    question: "如果允许普通匹配 query 看到带真值的去噪组，训练与推理会产生什么落差？",
    diagram: [["真实标签与框", "构建带噪查询"], ["注意力掩码", "隔离真值信息"], ["共享解码器", "同时训练两路 query"], ["推理", "只保留普通匹配分支"]],
    sections: [
      { title: "分开看两条监督线路", body: ["普通查询照常用 Hungarian 找匹配。去噪组从已知真实框和标签加噪，目标索引已经确定，解码器学习复原它们。训练中这两组共享解码权重，掩码防止普通匹配分支读到标签提示，也防止重复的去噪组互相复制。"] },
      { title: "该记录什么", body: ["统计同一 GT 在相邻 checkpoint 的分配变化，报告训练早期和收敛后的差别。同时保留验证 AP 和每步计算开销，分辨‘更稳定’与‘更省训练步数’是哪一项贡献。"] }
    ],
    sources: [["论文 §3 与注意力掩码", "https://arxiv.org/pdf/2203.01305"]], related: ["dabdetr", "dino"]
  },
  dino: {
    summary: "将对比去噪、混合 query 选取与跨层框细化放进同一条检测链，逐项看消融才能归因。",
    question: "encoder 选出的候选初始化了 query 的哪部分？正负去噪样本又在训练什么？",
    diagram: [["Encoder 候选", "top-K 初始化位置"], ["匹配查询", "内容分支可学习"], ["对比去噪", "近扰动正样本、远扰动负样本"], ["框精修", "look forward twice"]],
    sections: [
      { title: "三个改动解决三个问题", body: ["混合查询选取用 encoder 候选给位置锚框热启动，内容嵌入保持可学习。对比去噪让近扰动复原对应物体，较远扰动学会预测背景。look forward twice 让前层更新能收到来自相邻层框损失的梯度信息。"] },
      { title: "读研报数字的顺序", body: ["先固定 ResNet-50、特征层数、训练 epoch 与 COCO split，再看去噪、混合选择、细化的消融。大骨干、额外数据、测试尺度和训练时长更换时，把它们写成独立比较行。"] }
    ],
    sources: [["论文 §3.3–3.5 与消融", "https://arxiv.org/pdf/2203.03605"], ["官方训练代码", "https://github.com/IDEA-Research/DINO"]], related: ["dndetr", "groundingdino", "deim"]
  },
  lss: {
    summary: "每个像素学一个离散深度分布，用标定把沿射线的特征搬到车体坐标，再按 BEV 格子汇聚。",
    question: "若深度概率很平，每个 BEV 格子会收到什么样的证据？",
    diagram: [["像素特征", "C 维上下文"], ["Lift", "深度分布 D × 特征 C"], ["Splat", "旋转、平移、体素合并"], ["Shoot", "在 BEV 上读任务输出"]],
    sections: [
      { title: "用三个深度候选把张量算清楚", body: ["单个像素的上下文取 [2, 4]，深度概率取 [.1, .7, .2]，外积得到三行 [.2,.4]、[1.4,2.8]、[.4,.8]。三行落入不同世界位置，若栅格量化后两行落入同一格，就累加。概率权重和体素归并是两个不同维度的操作。"] },
      { title: "用标定与网格做单元测试", body: ["在已知 K 和外参的模拟相机里，用单像素和单深度 bin 验证落格，再测试跨相机同一点、超出范围与负索引。投影误差与栅格舍入误差应分别记录。显式深度监督的比较可接 BEVDepth。"] }
    ],
    sources: [["论文 §3.1–3.2", "https://arxiv.org/pdf/2008.05711"], ["官方代码", "https://github.com/nv-tlabs/lift-splat-shoot"]], related: ["bevdepth", "petr", "bevfusion"], lab: ["projection", "用针孔模型检查投影"]
  },
  detr3d: {
    summary: "稀疏 3D 查询主动投影到多相机、多尺度特征图，再把可见位置证据聚回对象槽位。",
    question: "同一个参考点在一台相机背后、在另一台相机画面内时，两路特征各如何处理？",
    diagram: [["3D 对象槽", "预测参考点 P"], ["分相机投影", "K[R|t]P，逐视角 check"], ["有效采样", "双线性取特征并聚合"], ["更新位置", "继续精修 3D 框"]],
    sections: [
      { title: "投影写成两步", formula: "p̃ = K · (R P + t)，u = p̃ₓ / p̃_z，v = p̃ᵧ / p̃_z", body: ["前提是 R、t 把参考点所在的坐标系转到相机坐标。检查 p̃_z>0、像素落在视野内，再处理 resize/crop 与各层 feature stride。工程实现通常把变换合并成投影矩阵，合并前先明确每个坐标系。"] },
      { title: "与 PETR 和 BEVFormer 同题对读", body: ["DETR3D 按对象参考点发起稀疏采样。PETR 给所有图像 token 注入三维位置。BEVFormer 则先生成稠密 BEV 栅格，每格跨多个高度与视角取证。固定相机与图中物体，画出各自 query 的数量和所覆盖的空间。"] }
    ],
    sources: [["CoRL 论文 §3 与图 2", "https://proceedings.mlr.press/v164/wang22b/wang22b.pdf"], ["官方源码", "https://github.com/WangYueFt/detr3d"]], related: ["petr", "bevformer", "lss"], lab: ["projection", "拖动参考点看何时离开视野"],
    experiment: ["multiview.html", "多相机几何复现实验"]
  },
  petr: {
    summary: "让多相机图像 token 自带在三维场景中的几何位置，再让对象 query 读取这些带位置的特征。",
    question: "同一图像位置沿光线存在多个候选深度，PETR 把这个不确定性写进了哪个张量？",
    diagram: [["像素与深度层", "(u,v) 沿射线取 D 个点"], ["坐标反投影", "先用内参，再变换到统一坐标"], ["3D 位置嵌入", "逐图像位置聚合 D×3 维坐标"], ["对象解码", "query 读取位置感知图像特征"]],
    sections: [
      { title: "沿像素射线反投影多个候选深度", formula: "P_cam(d) = d K⁻¹[u, v, 1]ᵀ", body: ["每个特征位置生成一条离散射线，D 个候选点经相机变换映射到统一空间。将深度轴坐标打包后投到 embedding 维，再与图像特征融合。查询仍是对象级，几何信息主要注入 key/value 所在的图像侧。"] },
      { title: "适合定位背景的三项核对", body: ["用已知像素、内参与外参在相机和车体坐标间往返。随后确认图像增广同步更新投影、深度 bin 指相机 Z、归一化范围与点云坐标系一致。只打印‘张量形状正确’会漏掉外参求逆或横纵轴颠倒。"] },
      { title: "定向读论文消融", body: ["先看图 2 和 §3 的坐标生成、特征位置注入，再检查 depth discretization、三维坐标范围和特征融合的实验设置。比较 NDS 时记录测试划分、骨干、分辨率和额外数据。"] }
    ],
    sources: [["ECCV 正文 §3、图 2 与 §4", "https://www.ecva.net/papers/eccv_2022/papers_ECCV/papers/136870523.pdf"], ["官方 PETR", "https://github.com/megvii-research/PETR"]], related: ["detr3d", "bevformer", "streampetr"], lab: ["projection", "检查同一个点在两套坐标里的变化"],
    experiment: ["multiview.html", "多相机几何复现实验"]
  },
  bevformer: {
    summary: "用覆盖空间的 BEV 网格向多相机索取视觉证据，并把历史 BEV 对齐到当前自车坐标。",
    question: "BEV 中一个格子为何要沿高度放多个参考点，历史帧又如何参与弱可见位置的估计？",
    diagram: [["当前 BEV 网格", "一格一个槽位"], ["时序融合", "读入对齐的历史 BEV"], ["垂直参考点", "沿高度投影到可见相机"], ["空间注意力", "变形采样聚回当前 BEV"]],
    sections: [
      { title: "同一格子为什么要发多条查询", body: ["BEV 格子用米定位地面 (x,y)，再取多个 z 得到一列 3D 参考点。每个点投到各相机，遮出视野的点不会提供证据。对命中的视角做 deformable sampling，并聚合取回格子的 C 维特征。语义头和检测头复用这张 BEV。"] },
      { title: "把自车运动和物体运动分开", body: ["历史 BEV 先做自车运动补偿，静态结构理想上应落回同一世界位置。动态物体仍会移动，时序 attention 用可学习的偏移处理这种差异。可先用静态杆件验证对齐，再用动态目标观察历史融合。"] },
      { title: "两类分辨率带来两类成本", body: ["相机特征分辨率影响提取与采样成本，BEV 网格数量直接决定查询数。保持覆盖区域，减小网格尺寸会增加 BEV 槽位和时序状态大小。论文 §4 的单帧/时序和空间设置应各自配对比较。"] }
    ],
    sources: [["论文 §3.2–3.4，图 2 和式 (2)–(5)", "https://arxiv.org/pdf/2203.17270"], ["官方 BEVFormer", "https://github.com/fundamentalvision/BEVFormer"]], related: ["petr", "bevfusion", "streampetr"], lab: ["projection", "观察参考点投影与可见性"],
    experiment: ["multiview.html", "多相机几何复现实验"]
  },
  bevfusion: {
    summary: "两篇同名论文都在 BEV 融合相机和 LiDAR，各自验证的任务、融合模块与部署瓶颈不同。",
    question: "把相机特征只保留在 LiDAR 有点的位置，会丢掉哪些地图语义？",
    diagram: [["两路传感器", "相机图像与 LiDAR 点云"], ["独立 BEV 编码", "相机视角变换、点云编码"], ["同一平面", "按栅格对齐与融合"], ["任务输出", "检测、地图与鲁棒性评测"]],
    sections: [
      { title: "先分辨两篇同名论文", body: ["Liu 等的 ICRA 2023 工作强调统一 BEV 表征支撑检测和地图分割，并优化 BEV pooling。Liang 等的 NeurIPS 2022 工作强调两个模态独立编码，再检验 LiDAR 退化时的鲁棒性。各自的池化延迟、精度增益和损坏设定要回到各自的表格。"] },
      { title: "怎样复核融合增益", body: ["固定相机和点云的时序、坐标、覆盖范围和栅格步长，再做相机单模态、LiDAR 单模态、双模态和遮挡/丢包的配对实验。端到端计时需分开记录相机抬升、池化、点云编码、融合与任务头。"] }
    ],
    sources: [["Liu 等，ICRA 2023 §3.2 与 BEV pooling", "https://arxiv.org/pdf/2205.13542"], ["Liang 等，NeurIPS 2022 传感器鲁棒性", "https://arxiv.org/pdf/2205.13790"]], related: ["lss", "bevformer", "cudaperf"]
  },
  streampetr: {
    summary: "将部分高分对象查询压入历史队列，保留时序记忆而无需每帧读全量历史特征图。",
    question: "当实体离开视野并再次出现，哪个状态支持重新关联，哪里可能丢失记忆？",
    diagram: [["上一帧对象", "挑选高置信实例"], ["记忆队列", "特征、参考点、时间和运动"], ["帧间对齐", "变换到当前自车坐标"], ["当前查询", "与历史和图像联动"]],
    sections: [
      { title: "记录记忆到底缓存了什么", body: ["StreamPETR 的对象级队列传递实例嵌入、参考点、时间和运动等信息。MLN 把运动条件调制进特征。Sparse4D v1 从多时刻、多尺度特征聚合 4D 关键点，v2 再迁移到递归传递实例。三个实现对‘缓存’的定义不同。"] },
      { title: "两类失败都可用小实验隔离", body: ["给静态物体构造已知自车位姿，验证坐标变换；再固定标定，改变队列长度、置信度阈值与时间间隔，观察漏记和陈旧记忆。在序列边界清空队列，避免前一段数据泄漏。"] }
    ],
    sources: [["StreamPETR §3 与附录，Motion-aware Layer Normalization", "https://arxiv.org/pdf/2303.11926"], ["Sparse4D v2 的递归机制", "https://arxiv.org/abs/2305.14018"]],
    related: ["petr", "bevformer", "sparse4dv2"]
  },
  ddpm: {
    summary: "前向可以直接把干净样本送到任意噪声强度。训练拟合噪声，生成沿反向时间逐步推回图像。",
    question: "训练能一次跳到任意 t，为什么生成还要从 T 一步步走？",
    keywords: "ELBO alpha_bar epsilon prediction 扩散 噪声表",
    diagram: [["采样数据", "取 x₀、t、ε"], ["前向闭式", "一次生成 xₜ"], ["训练预测", "εθ(xₜ,t) 逼近 ε"], ["反向采样", "从高斯噪声逐步复原"]],
    sections: [
      { title: "把两个 alpha 分开", formula: "αₜ = 1−βₜ，ᾱₜ = ∏ₛ≤ₜ αₛ，xₜ = √ᾱₜ·x₀ + √(1−ᾱₜ)·ε", body: ["递推中的 αₜ 是当前一步保留系数，边缘闭式用的是它们的累计乘积 ᾱₜ。训练先均匀抽 t，再一次性构造带噪样本，优化噪声回归。生成不知道 x₀，只能由当前的 xₜ 和学出的反向条件逐步走。"] },
      { title: "区分带权 ELBO 与简化损失", formula: "L_simple = E[‖ε − εθ(xₜ,t)‖²]", body: ["原论文 §3.4 用简单均方误差去掉了 ELBO 项的显式时间权重。正向噪声调度、反向方差、模型预测目标与 loss weighting 是四个可独立更改的选择。学方差见 Improved DDPM。"] },
      { title: "最小复现", body: ["先用一条二维双峰分布和一个 MLP 训练噪声回归。固定 seed 比较解析 q(xₜ|x₀) 与逐步加噪样本的均值与方差，再画 T/4、T/2、T 时刻的点云。用同一网络替换为 DDIM 采样，比较函数评估次数。"] }
    ],
    sources: [["Ho 等，§2–3.4，式 (4)、(11)、(14)", "https://arxiv.org/pdf/2006.11239"], ["OpenAI Improved DDPM 代码", "https://github.com/openai/improved-diffusion"]], related: ["iddpm", "ddim", "scoresde"], lab: ["diffusion", "用滑杆观察信号与噪声比例"]
  },
  iddpm: {
    summary: "学反向方差、改噪声调度、减少采样步数，是三项不同的设计选择。",
    question: "为什么要单独保留变分项，学习方差之后怎样检验少步采样？",
    diagram: [["余弦累计日程", "设计 ᾱₜ"], ["均值与方差", "共享网络的双输出"], ["混合目标", "噪声回归 + 变分项"], ["少步采样", "按同一算力预算比较"]],
    sections: [
      { title: "从想达到的累计信号反推 beta", body: ["余弦调度先定义累计 ᾱₜ，再从相邻比值反推 βₜ。画不同时间步的信噪比曲线，可看出和线性 β 的区别。若减少时间步子集，需用相邻保留时刻的累计 ᾱ 重建跳步系数。"] },
      { title: "方差从何处得到梯度", body: ["将反向 log variance 在两个预设端点之间做可学习插值。用简单噪声目标稳定学习均值方向，再用加权变分项学习方差。论文实现对混合目标中的变分项阻断均值分支的直接梯度。单独报告 NLL、FID 与每张样本的网络调用次数。"] }
    ],
    sources: [["ICML 论文 §3–4 与余弦调度消融", "https://proceedings.mlr.press/v139/nichol21a/nichol21a.pdf"], ["官方 diffusion 实现", "https://github.com/openai/improved-diffusion"]], related: ["ddpm", "ddim", "edm"]
  },
  ddim: {
    summary: "在共享训练边缘分布的条件下更改采样器，允许跳步，并在 η=0 时得到确定性更新。",
    question: "固定初始噪声和条件，改变 η 或 timestep 子集以后，重跑会得到哪种变化？",
    diagram: [["当前 xₜ", "噪声预测 εθ"], ["估计 x₀", "用累计 ᾱ 反解"], ["选择较早时刻", "直接从 t 到 s"], ["新 xₛ", "预测方向与可选随机项"]],
    sections: [
      { title: "先写一个无随机项的跳步", formula: "x̂₀ = (xₜ − √(1−ᾱₜ) εθ)/√ᾱₜ，xₛ = √ᾱₛ x̂₀ + √(1−ᾱₛ) εθ（s<t，η=0）", body: ["同一噪声预测器可搭配不同采样时间表。η 控制更新中额外噪声强度，η=0 时给定初始噪声与条件后路径确定。子序列越粗，速度越快，误差仍取决于时间表与模型。"] },
      { title: "读加速数字时固定协议", body: ["用同一权重、初始 seed、分辨率和条件，横轴用实际网络调用数。并排留生成样本与同协议下 FID，避免仅凭少量好图判断样本覆盖。"] }
    ],
    sources: [["ICLR 论文 §3–4，式 (12)", "https://openreview.net/pdf/d01650b6472e18084dcf272952f04a11ffbd6065.pdf"]], related: ["ddpm", "scoresde", "rectifiedflow"]
  },
  scoresde: {
    summary: "把逐步加噪推广到连续时间。用同一个 score 表达式写出反向 SDE 与具有相同时间边缘分布的概率流 ODE。",
    question: "为什么反向 SDE 与概率流 ODE 的 score 系数差一倍？它们的样本路径一样吗？",
    diagram: [["前向 SDE", "漂移 f 与扩散 g"], ["拟合 score", "∇ₓ log pₜ(x)"], ["反向 SDE", "有随机增量"], ["概率流 ODE", "确定性向量场"]],
    sections: [
      { title: "先声明时间方向与扩散形式", formula: "逆时间 SDE 漂移 f−g(t)²s；概率流 ODE 漂移 f−½g(t)²s", body: ["这里 g 只随 t 变化，s=∇ₓ log pₜ(x)。反向 SDE 按 t 从 T 往 0 积分并有反向 Brownian 增量。概率流 ODE 用一半扩散修正，二者在理想 score 下共享每个 t 的边缘分布，单样本路径可以不同。"] },
      { title: "一个一维高斯自检", body: ["若 VE 过程的边缘为 N(0, σ₀²+∫g²dt)，score 等于 −x/Var(t)。代入 ODE 可以检验方差随时间如何变化。换到 VP 时前向漂移不再为零，实现中还需记录噪声参数化与时间范围。"] }
    ],
    sources: [["作者发表页与论文 §3–4，式 (6)、(13)", "https://research.google/pubs/score-based-generative-modeling-through-stochastic-differential-equations/"], ["官方代码", "https://github.com/yang-song/score_sde"]], related: ["ddpm", "ddim", "flowmatching"], lab: ["diffusion", "比较两个时间方向"]
  },
  flowmatching: {
    summary: "描述基分布到数据分布之间的一族概率路径，再训练一个向量场，使样本沿 ODE 追随这族路径。",
    question: "为什么训练可使用一个端点对的已知速度，同时生成时只需知道当前 xₜ 和 t？",
    diagram: [["端点或条件", "采样 x₀、x₁ 与 t"], ["条件路径", "得到 xₜ 和解析目标"], ["回归损失", "vθ(xₜ,t) 拟合速度"], ["生成", "数值积分 dx/dt=vθ"]],
    sections: [
      { title: "从一条条件路径推目标", formula: "xₜ = (1−t)x₀ + t x₁，uₜ = x₁ − x₀（线性插值特例）", body: ["取 t 从噪声 0 走到数据 1。对固定端点，插值对 t 求导即可得到监督标签。训练不需要先求解 ODE。原论文的条件高斯路径允许其他时间曲线，也讨论了条件最优传输路径。"] },
      { title: "边缘速度是条件平均", formula: "v*(x,t) = E[uₜ | xₜ=x,t]", body: ["多个条件路径可以经过同一 (x,t)，模型看不到隐藏端点。MSE 的总体最优是这些条件目标的条件均值。训练可抽样估计，生成时通过学习到的单值向量场积分。条件路径是直线仍可能有弯曲的边缘 ODE 轨迹。"] },
      { title: "最小 PyTorch 训练片段", body: ["下面用线性插值展示机制。dataset_batch 是现成的数据批次，网络接收展开后的输入与每样本时间。采样阶段只给随机 z 与 t，先用 Euler，再用同一 NFE 预算对照 Heun。"], code: "x1 = dataset_batch\nx0 = torch.randn_like(x1)\nt = torch.rand(x1.shape[0], 1, device=x1.device)\nxt = (1 - t) * x0 + t * x1  # 二维 toy batch [B, D]\nloss = (model(xt, t) - (x1 - x0)).square().mean()" }
    ],
    sources: [["ICLR 原论文 §3–4，定理 2，条件与边缘向量场", "https://arxiv.org/abs/2210.02747"], ["Meta Flow Matching 实现", "https://github.com/facebookresearch/flow_matching"]], related: ["scoresde", "rectifiedflow", "meanflow"], lab: ["diffusion", "画出线性插值的瞬时速度"]
  },
  rectifiedflow: {
    summary: "用线性插值监督 ODE 速度，并通过 Reflow 用一次已学习的传输配对重新训练，改善少步积分时的轨迹。",
    question: "独立端点的直线发生交会时，单值速度场会跟随哪一条线？",
    diagram: [["初始耦合", "噪声与数据样本配对"], ["第一次拟合", "回归直线速度"], ["生成配对", "同一噪声与 ODE 终点"], ["Reflow", "用新配对重训速度场"]],
    sections: [
      { title: "直线插值仍可能有交叉", body: ["两条条件直线经过同一中点，一个向右一个向左时，该位置的最小平方误差速度可能接近零。实际 ODE 给每个 (x,t) 一个速度，不能同时沿两条不同直线穿过交点。"] },
      { title: "Reflow 如何改变训练数据", formula: "(Z₀,Z₁) ← (z, SolveODE(v¹,z))，v² 用这些端点重新拟合", body: ["保留噪声端点，生成端点由现有模型沿 ODE 求得。重新拟合让直线端点对来自已学习的输运映射。Reflow 引入模型生成数据与额外训练成本，少步误差及分布拟合质量需单独验证。"] },
      { title: "做二维反例与消融", body: ["用两个高斯团作为基分布、两个分离高斯团作为终点。比较独立端点配对与 reflow 配对的路径弯曲度，评估 1、2、8 次网络调用后终点分布。固定随机种子、模型结构和训练样本量。"] }
    ],
    sources: [["ICLR 原论文 §2，Reflow 与传输代价", "https://arxiv.org/abs/2209.03003"], ["作者代码", "https://github.com/gnobitab/RectifiedFlow"]], related: ["flowmatching", "sd3", "meanflow"], lab: ["diffusion", "检查条件直线的形状"]
  },
  meanflow: {
    summary: "学习一段时间内的平均速度，跨过整段路径可一次生成。理解方法的入口是平均速度与瞬时速度之间的恒等式。",
    question: "给定沿同一条轨迹的两个时间端点，区间平均速度怎样与瞬时速度相连？",
    diagram: [["两时刻", "选 r≤t 与 zₜ"], ["平均速度", "区间积分除以 t−r"], ["JVP", "沿轨迹求时间全导数"], ["一步映射", "从 zₜ 直接跳到 zᵣ"]],
    sections: [
      { title: "把平均速度乘回区间长度", formula: "u(zₜ,r,t) = (zₜ−zᵣ)/(t−r)，u = v − (t−r)·du/dt", body: ["对 (t−r)u 沿轨迹的 t 求导，固定 r，右边产生瞬时速度 v。全导数含 zₜ 对 t 的变化，因此 JVP 的切向量在 (z,r,t) 顺序下是 (v,0,1)。r=t 极限回到瞬时速度。"] },
      { title: "同一符号体系下检查推理符号", body: ["用 t=0 为数据、t=1 为噪声的约定，一次更新是 z₀=z₁−uθ(z₁,0,1)。若训练脚本使用反方向，时间和积分符号必须一起换。读代码时同时定位 JVP、目标停止梯度和 r=t 样本。"] },
      { title: "如何解读少步结果", body: ["固定分辨率、模型规模与条件设置，再比较 NFE；有需额外模型调用的指导策略时把调用计进去。论文的从头训练结果、后续 iMF 的目标重参数化和蒸馏方法属于不同训练设置。"] }
    ],
    sources: [["论文 §3.1–3.3 与算法 1", "https://arxiv.org/pdf/2505.13447"], ["官方 MeanFlow", "https://github.com/Gsunshine/meanflow"]], related: ["flowmatching", "rectifiedflow", "improvedmeanflow"]
  }
};

Object.assign(window.PAPER_GUIDES, {
  uniad: {
    summary: "用不同 query 表示跟踪对象、地图和运动预测，再让规划消化这些中间状态。",
    question: "当目标漏检或地图错误时，规划会在哪条信息路径上受到影响？",
    diagram: [["相机与 BEV", "提取时空特征"], ["Track 与 Map", "对象与地图查询"], ["Motion 与 Occ", "运动信息和占据"], ["Planning", "生成自车轨迹"]],
    sections: [
      { title: "沿 query 接口追一条数据", body: ["TrackFormer 与 MapFormer 给出对象状态和地图表示，MotionFormer 建模多主体运动，OccFormer 将运动线索组织成未来占据，规划结合多任务信息预测自车轨迹。画图时给每条边标注 token 语义、空间坐标和是否带时间索引。"] },
      { title: "对待开环数值", body: ["论文主要用离线驾驶日志及其规划指标验证。L2 误差衡量与记录驾驶的距离，碰撞率取决于对象与自车的时刻、尺寸和占据协议。对照 VAD 或后续基线时，核对 split、采样时距及是否用自车状态。"] }
    ],
    sources: [["CVPR 论文 §3 与整体结构", "https://arxiv.org/pdf/2212.10156"], ["项目训练代码", "https://github.com/OpenDriveLab/UniAD"]], related: ["bevformer", "vad", "paradrive", "diffusiondrive"]
  },
  diffusiondrive: {
    summary: "从轨迹锚点附近的扰动采样并做少步细化，保留候选轨迹的多样性，减少规划时网络调用。",
    question: "截短去噪范围以后，锚点覆盖不足的转弯轨迹还能从哪里产生？",
    diagram: [["轨迹锚点", "初始化多种驾驶模式"], ["有限扰动", "从锚点附近开始"], ["条件去噪", "读取场景特征并细化"], ["候选选择", "比较候选得分并输出"]],
    sections: [
      { title: "截断改变的是起点分布", body: ["用多种轨迹锚点表示方向和运动形态，在对应局部区域加噪。推理可用少数去噪步细化所有候选。提高少步效率的同时，性能依赖锚点覆盖、条件特征、噪声起点与候选选择。"] },
      { title: "消融要看同一张成本账", body: ["在同一 NAVSIM 版本上比较固定候选数和 backbone 的初始锚点、去噪器、选择头。列出 backbone 总耗时、规划头耗时、NFE 与得分构成；模型学习到的高分模式与可行轨迹覆盖也应分别量。"] }
    ],
    sources: [["论文 §3 与锚点、截断步数消融", "https://arxiv.org/abs/2411.15139"], ["官方 DiffusionDrive", "https://github.com/hustvl/DiffusionDrive"]], related: ["uniad", "ddim", "diffusiondrivev2"]
  },
  diffusionpolicy: {
    summary: "通过扩散生成一段连续动作，执行前一小段以后用新观察重新规划，结合多峰动作建模和反馈。",
    question: "给定一个观察，两条都能过障碍的轨迹为何不能简单平均？",
    diagram: [["观察历史", "相机或状态条件"], ["动作噪声", "初始化整个动作块"], ["条件去噪", "生成预测时域动作"], ["执行并更新", "只执行短前缀"]],
    sections: [
      { title: "分开记三种长度", body: ["观察历史提供上下文，预测 horizon 决定生成多少步，执行 horizon 决定这段序列里实际执行多少步。执行越久，重采样次数更少，面对突然干扰时更新也更慢。比较论文的任务时先记论文采用的动作空间与这些设定。"] },
      { title: "用推方块任务看多模态", body: ["让目标左右都能绕行。回归平均动作可能正撞上障碍，扩散可以采样多种连贯轨迹。固定训练数据，画多次采样的轨迹分布，再用同样反馈频率比较成功率。"] }
    ],
    sources: [["RSS 正文与 receding horizon", "https://arxiv.org/pdf/2303.04137"], ["官方代码和演示", "https://diffusion-policy.cs.columbia.edu/"]],
    related: ["ddpm", "octo", "pi0"]
  },
  pi0: {
    summary: "视觉语言模型提供任务与观察条件，动作 expert 用流匹配生成连续的、经本体归一化的动作片段。",
    question: "VLM 与动作 expert 各处理哪部分 token？改变动作执行频率是否等价于改变流的时间步？",
    diagram: [["图像与语句", "VLM 编码观察及任务"], ["状态条件", "关节或状态张量"], ["动作 expert", "速度场更新连续动作块"], ["本体执行", "解归一化与滚动更新"]],
    sections: [
      { title: "分开两只时钟", body: ["流的 t 是网络把噪声变成动作块的积分坐标；动作块里的步号是机器人执行时刻。先检查动作张量 [B,H,A]，H 是控制时间步，A 是该机器人动作维度；模型内部每次速度更新覆盖整个张量。"] },
      { title: "部署接口值得逐行读", body: ["对照论文图 1 与 openpi 对图像、语言、state、动作统计的处理，核对 normalization、坐标和控制频率。使用默认配置前，检查所读代码是否为 pi0、pi0.5 或使用了不同动作 tokenizer 的版本。"] },
      { title: "开环拟合以后再测闭环", body: ["固定观察和 prompt 测动作采样的覆盖，随后在同一机器人任务比较执行长度、重新观察周期与闭环成功。如果只测离线动作 MSE，会漏掉不同合理动作路径。"] }
    ],
    sources: [["Physical Intelligence 正文，图 1 与 action expert", "https://www.physicalintelligence.company/download/pi0.pdf"], ["官方 openpi", "https://github.com/Physical-Intelligence/openpi"]],
    related: ["diffusionpolicy", "flowmatching", "openvla", "pi05"]
  },
  dreamerv3: {
    summary: "从真实回放学习动作条件的潜动力学，在模型内部想象中训练 actor 与 critic。它的稳定化技巧针对不同领域的尺度差异。",
    question: "真实观察只在什么时候进入状态？想象轨迹为何只能用 prior 推进？",
    diagram: [["真实回放", "观察、动作与奖励"], ["RSSM 后验", "融合当前真实观察"], ["潜先验想象", "只给状态和预测动作"], ["策略与价值", "用想象回报训练"]],
    sections: [
      { title: "给 RSSM 的状态分工", body: ["确定性状态累积历史，随机状态表达多种可能。训练世界模型时当前观察进入后验，先验预测没有当前观察。想象用真实后验状态作起点，随后由 actor 产生动作、prior 推进、reward/continue 头给学习信号。"] },
      { title: "定位规模稳定性的机制", body: ["读 symlog、two-hot 预测、KL 方向与停止梯度的实现，以及固定超参测试的任务分布。逐项记录哪些机制用于奖励或价值标度，哪些用于动力学。潜预测精度、想象回报与环境实际回报应分列观察。"] }
    ],
    sources: [["Nature 正文与方法", "https://www.nature.com/articles/s41586-025-08744-2"], ["DreamerV3 实现", "https://github.com/danijar/dreamerv3"]],
    related: ["planet", "dreamer", "rldreamer", "dreamer4"]
  },
  rlppo: {
    summary: "PPO 用旧策略采样，再用概率比和截断目标做有限轮更新。GAE 决定每个动作在这一批数据里的优势。",
    question: "同一个概率比 r，为什么正优势和负优势在不同的一端被截断？",
    diagram: [["旧策略采样", "保存 logπ_old"], ["估计优势", "价值基线与 GAE"], ["计算概率比", "exp(logπ_new−logπ_old)"], ["多轮更新", "clip、价值和熵项"]],
    sections: [
      { title: "先手算两个样本", formula: "L_CLIP = E[min(r·A, clip(r,1−ε,1+ε)·A)]", body: ["以 ε=.2 为例，A>0 且 r=1.5 时，正向目标受 1.2 上限限制。A<0 且 r=.6 时，最低项对应 r=.8。clip 抑制特定方向的目标增益，实际 KL 仍应监控。"] },
      { title: "复现比较应保存行为策略", body: ["对 batch 保存旧 log-prob，更新中不重新把它换成当前值。GAE 区分真实 terminal 与时间截断，后者可能继续 bootstrap。评估时记录 mean KL、clip fraction、熵、真实回报和每轮采样量。"] }
    ],
    sources: [["PPO 原论文 §3 与式 (7)", "https://arxiv.org/pdf/1707.06347"], ["GAE 原论文", "https://arxiv.org/abs/1506.02438"]],
    related: ["rlpg", "rlsac", "rlrlvr"]
  },
  rlsac: {
    summary: "TD3 通过双 Q、延迟更新与目标动作平滑缓解 DDPG 的误差。SAC 用最大熵随机策略在同一问题上寻找另一种读法。",
    question: "两个方法都能用双 Q，SAC 的熵项在哪个目标里进入计算？",
    diagram: [["经验回放", "转移、奖励和终止标记"], ["双 critic", "目标取保守估计"], ["动作更新", "TD3 确定性、SAC 随机"], ["目标网络", "缓慢跟踪在线网络"]],
    sections: [
      { title: "写出 SAC 的现代双 Q 目标", formula: "y = r + γ(1−d)·[min(Q̄₁,Q̄₂)(s′,a′) − α logπ(a′|s′)]", body: ["a′ 来自当前随机策略。α 控制熵的权重，使用 tanh 动作压缩时需考虑 log-prob 的变量变换。原始 SAC 与后续自动温度版本存在实现差异，读代码时先看是否另有 V 网络。"] },
      { title: "在同环境上做配对实验", body: ["固定回放、归一化、seed 数和环境交互步数，记录策略回报、critic 偏差、熵与 α。TD3 的 target policy smoothing、policy delay 与 SAC 温度可分别消融。"] }
    ],
    sources: [["TD3，ICML 2018", "https://arxiv.org/abs/1802.09477"], ["SAC，ICML 2018", "https://proceedings.mlr.press/v80/haarnoja18b/haarnoja18b.pdf"], ["SAC 自动温度版本", "https://arxiv.org/abs/1812.05905"]],
    related: ["rldqn", "rlppo", "rloffline"]
  }
});

Object.assign(window.PAPER_GUIDES, {
  rlrollout: {"summary": "沿 rollout 把真实后继、重置观测、TD 残差、优势和值目标连起来，再接 PPO 更新。", "check": "固定同一条轨迹，分别修改终止语义和 GAE 递推掩码。第 2 步的差应能由一个公式项解释。", "sources": [["GAE 论文 · 指数加权 TD 残差", "https://arxiv.org/abs/1506.02438"], ["Gymnasium · 时间上限", "https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/"], ["Gymnasium · 向量化重置模式", "https://gymnasium.farama.org/main/api/vector/autoreset/"]], "related": ["rlintro", "rlpg", "rlppo", "rleval"], "experiment": ["rl-lab.html", "打开 GAE 双掩码实验"]},
  rldist: {"summary": "从标量 Q 追到随机回报分布，比较 C51 的概率质量投影和 QR-DQN 的分位回归。", "check": "构造均值相同而尾部不同的两动作环境，分别看期望、直方图和低分位。", "sources": [["Bellemare 等 · C51 论文", "https://proceedings.mlr.press/v70/bellemare17a.html"], ["Dabney 等 · QR-DQN 论文", "https://arxiv.org/abs/1710.10044"]], "related": ["rldqn", "rlconstraints", "rleval"]},
  rlher: {"summary": "用确实达到的状态重标目标，为失败轨迹提供可核对的离策略监督。", "check": "把 0→1→3→4 的轨迹分别按目标 6 和 4 计奖，再检查目标变更会不会改变终止。", "sources": [["Andrychowicz 等 · HER 论文", "https://proceedings.neurips.cc/paper_files/paper/2017/hash/453fadbd8a1a3af50a9df4df899537b5-Abstract.html"], ["Gymnasium-Robotics · 多目标环境", "https://robotics.farama.org/content/multi-goal_api/"]], "related": ["rlexplore", "rlsac", "rloffline", "rlfinetune"]},
  rlconstraints: {"summary": "单独建模回报和成本，核对拉格朗日乘子方向，以及均值预算与尾部事件的区别。", "check": "用两种策略算出可行的混合比例，再把相同平均成本拆成两种风险分布。", "sources": [["Achiam 等 · CPO 与理论约束", "https://proceedings.mlr.press/v70/achiam17a.html"]], "related": ["rlppo", "rldist", "rleval"]},
  rleval: {"summary": "用配对条件和独立种子比较在线训练，在固定日志上诊断重要性权重与覆盖。", "check": "同时记录 IS、WIS、有效样本量和最大权重，说明哪条轨迹决定了这次估计。", "sources": [["Agarwal 等 · 深度 RL 评测", "https://arxiv.org/abs/2108.13264"], ["rliable 项目与方法图", "https://agarwl.github.io/rliable/"], ["Jiang 与 Li · Doubly Robust OPE", "https://proceedings.mlr.press/v48/jiang16.html"]], "related": ["rlintro", "rlconstraints", "rlfinetune", "rlrobot"]},
  rlfinetune: {"summary": "沿阶段切换比较 RLPD 的对称回放和 Cal-QL 的离线价值校准，并把数据口径与初始化拆开评估。", "check": "除了最终成功率，还记录在线第 0 步、早期低谷和恢复到初始化水平的环境步数。", "sources": [["Ball 等 · RLPD 论文", "https://arxiv.org/abs/2302.02948"], ["Nakamoto 等 · Cal-QL 论文", "https://proceedings.neurips.cc/paper_files/paper/2023/hash/c44a04289beaf0a7d968a94066a1d696-Abstract-Conference.html"]], "related": ["rloffline", "rlsac", "rleval", "rlrobot"]},
  rltdmpc: {"summary": "在潜空间短滚动中积累奖励，用 critic 估计长时后果，直到下一个真实观测刷新规划。", "check": "固定一批候选，把奖励和价值尾项分开记录。改变 horizon 或价值尺度，观察排序是否反转。", "sources": [["Hansen 等 · TD-MPC 原论文", "https://arxiv.org/abs/2203.04955"], ["TD-MPC2 · ICLR 论文", "https://proceedings.iclr.cc/paper_files/paper/2024/hash/cf73d57b6dcda32b293df7c2d5341f49-Abstract-Conference.html"], ["TD-MPC2 官方实现", "https://github.com/nicklashansen/tdmpc2"]], "related": ["rldreamer", "rlexplore", "rleval", "rlrobot"]},
  rlrobot: {"summary": "用执行长度、块回报和优势标签连接生成式机器人动作、实际反馈和策略改进。", "check": "区分预测 8 步、执行 3 步与真正终止三件事，再用日志复算 chunk 的 TD 目标。", "sources": [["Q-Chunking · NeurIPS 论文", "https://proceedings.neurips.cc/paper_files/paper/2025/hash/50348e8f9aef984abe0ea1ec2a326f78-Abstract-Conference.html"], ["π*₀.₆ · RECAP 论文", "https://arxiv.org/abs/2511.14759"], ["Physical Intelligence · 经验学习示例", "https://www.pi.website/blog/pistar06"]], "related": ["rlfinetune", "diffusionpolicy", "pi06", "rleval"]}
});

Object.assign(window.PAPER_GUIDES, {
  rlbasics: {"summary": "用两步 MDP 把状态、动作、轨迹回报、V、Q 和优势放在同一张概率表上。", "check": "先手算 P 的期望和 S 的两种动作 Q，再跑 tiny_mdp.py 比较精确值与采样训练值。", "sources": [["Sutton 与 Barto · Reinforcement Learning: An Introduction", "https://mitpress.mit.edu/9780262039246/reinforcement-learning/"], ["Gymnasium · 回合终止与外部截断", "https://gymnasium.farama.org/tutorials/gymnasium_basics/handling_time_limits/"]], "related": ["rlintro", "rlvalue", "rltools", "rlcode"]},
  rltools: {"summary": "沿环境、采样、回放、损失和评估拆开常见开源库的职责，知道到哪个函数核对字段。", "check": "顺着一次超时 transition 比较 Gymnasium 与 SB3 VecEnv，确认存到回放里的后继观测属于哪一回合。", "sources": [["Gymnasium 1.2 · Env API", "https://gymnasium.farama.org/v1.2.0/api/env/"], ["PyTorch · CartPole DQN 教程", "https://docs.pytorch.org/tutorials/intermediate/reinforcement_q_learning.html"], ["Stable-Baselines3 2.7 · 向量环境", "https://stable-baselines3.readthedocs.io/en/v2.7.0/guide/vec_envs.html"], ["SB3 2.7 · OffPolicyAlgorithm 源码", "https://stable-baselines3.readthedocs.io/en/v2.7.0/_modules/stable_baselines3/common/off_policy_algorithm.html#OffPolicyAlgorithm._store_transition"], ["SB3 2.7 · DQN 源码", "https://stable-baselines3.readthedocs.io/en/v2.7.0/_modules/stable_baselines3/dqn/dqn.html#DQN.train"], ["CleanRL · 单文件 DQN", "https://docs.cleanrl.dev/rl-algorithms/dqn/"], ["TorchRL · 组件化 DQN", "https://docs.pytorch.org/rl/stable/tutorials/coding_dqn.html"], ["Ray RLlib · RLModule、EnvRunner、Learner", "https://docs.ray.io/en/latest/rllib/key-concepts.html"], ["Minari · EpisodeData", "https://minari.farama.org/api/minari_dataset/episode_data/"]], "related": ["rlbasics", "rlcode", "rlrollout", "rlsac", "rldistributed"]},
  rlcode: {"summary": "以 CartPole 跑两套 DQN。手写版公开第一次更新的张量和目标，SB3 版共用评估种子。", "check": "用 first_update 检查观测 [64,4]、动作索引 [64,1] 和目标 [64]，再手算超时与终止两行。", "sources": [["Gymnasium 1.2 · CartPole 任务与回合边界", "https://gymnasium.farama.org/v1.2.0/environments/classic_control/cart_pole/"], ["PyTorch · DQN 教程", "https://docs.pytorch.org/tutorials/intermediate/reinforcement_q_learning.html"], ["SB3 2.7 · DQN API", "https://stable-baselines3.readthedocs.io/en/v2.7.0/modules/dqn.html"], ["SB3 2.7 · DQN.train 源码", "https://stable-baselines3.readthedocs.io/en/v2.7.0/_modules/stable_baselines3/dqn/dqn.html#DQN.train"]], "related": ["rldqn", "rlbasics", "rltools", "rlrollout", "rleval"]}
});

Object.assign(window.PAPER_GUIDES, {
  agentsdk: {"summary": "沿一次确定的工具调用读 Runner 的循环、消息派发、结果回填和停止条件。", "check": "在轨迹里同时核对工具名、JSON 字符串参数与 call_id，确认宿主执行函数后才生成结果条目。", "sources": [["Agents SDK · Running agents", "https://openai.github.io/openai-agents-python/running_agents/"], ["Agents SDK · RunResult", "https://openai.github.io/openai-agents-python/results/"], ["OpenAI · Function calling", "https://developers.openai.com/api/docs/guides/function-calling"], ["SDK v0.7.0 · Runner 源码", "https://github.com/openai/openai-agents-python/blob/v0.7.0/src/agents/run.py#L312"], ["SDK v0.7.0 · 工具调度源码", "https://github.com/openai/openai-agents-python/blob/v0.7.0/src/agents/_run_impl.py#L492"]], "related": ["piharness", "codexharness", "agentmcp", "agentorchestrate", "agenteval"], "experiment": ["agent-lab.html", "逐步回放函数调用"]},
  agentmcp: {"summary": "对照两份协议修订版，再沿 Python SDK 读初始化、请求编号、输入与输出 schema。", "check": "画出外层 call_id 和内层 JSON-RPC id 的对应，再分别读协议 error、result.isError 和最终任务得分。", "sources": [["MCP 2025-11-25 · Lifecycle", "https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle"], ["MCP 2025-11-25 · Tools", "https://modelcontextprotocol.io/specification/2025-11-25/server/tools"], ["MCP 2026-07-28 · Versioning", "https://modelcontextprotocol.io/specification/2026-07-28/basic/versioning"], ["Python SDK v1.26.0 · ClientSession", "https://github.com/modelcontextprotocol/python-sdk/blob/v1.26.0/src/mcp/client/session.py#L148"], ["Python SDK v1.26.0 · 服务端 call_tool", "https://github.com/modelcontextprotocol/python-sdk/blob/v1.26.0/src/mcp/server/lowlevel/server.py#L492"]], "related": ["agentsdk", "codexharness", "agentorchestrate", "agenteval"]},
  langgraph: {"summary": "从状态值与边出发，追踪 checkpoint 写入、interrupt 暂停和同一 thread 的恢复。", "check": "用同一个 thread_id 提交 Command(resume=True)，再检查节点开头哪些语句会再跑一次。", "sources": [["LangGraph · Graph API", "https://docs.langchain.com/oss/python/langgraph/graph-api"], ["LangGraph · Persistence", "https://docs.langchain.com/oss/python/langgraph/persistence"], ["LangGraph · Interrupts", "https://docs.langchain.com/oss/python/langgraph/interrupts"], ["LangGraph 1.0.5 · StateGraph.compile", "https://github.com/langchain-ai/langgraph/blob/1.0.5/libs/langgraph/langgraph/graph/state.py#L823"], ["LangGraph 1.0.5 · interrupt", "https://github.com/langchain-ai/langgraph/blob/1.0.5/libs/langgraph/langgraph/types.py#L401"], ["LangGraph 1.0.5 · checkpoint", "https://github.com/langchain-ai/langgraph/blob/1.0.5/libs/langgraph/langgraph/pregel/_loop.py#L735"]], "related": ["agentsdk", "agentorchestrate", "codexharness", "agenteval"]},
  agentorchestrate: {"summary": "用控制权、可见上下文和输出责任把工具代理、Handoff 与固定工作流放在一起。", "check": "在两条轨迹里标记外层 Agent 和接收 Agent，再查子结果返回与下一轮的说话者。", "sources": [["Agents SDK · Agent orchestration", "https://openai.github.io/openai-agents-python/multi_agent/"], ["Agents SDK · Handoffs", "https://openai.github.io/openai-agents-python/handoffs/"], ["SDK v0.7.0 · Agent.as_tool", "https://github.com/openai/openai-agents-python/blob/v0.7.0/src/agents/agent.py#L406"], ["SDK v0.7.0 · Handoff 工厂", "https://github.com/openai/openai-agents-python/blob/v0.7.0/src/agents/handoffs/__init__.py#L205"], ["SDK v0.7.0 · 交接执行", "https://github.com/openai/openai-agents-python/blob/v0.7.0/src/agents/_run_impl.py#L1162"]], "related": ["agentsdk", "langgraph", "agentmcp", "agenteval"]},
  agenteval: {"summary": "拆开消息契约、真实工具执行和最终答案，把四条固定轨迹变成可复现的回归。", "check": "运行 wrong-answer 场景，核对 call_id 与计算都通过，而最终的 54 分钟没有通过答案评分。", "sources": [["Agents SDK · Tracing", "https://openai.github.io/openai-agents-python/tracing/"], ["SDK v0.7.0 · function_span", "https://github.com/openai/openai-agents-python/blob/v0.7.0/src/agents/tracing/create.py#L122"], ["SDK v0.7.0 · TracingProcessor", "https://github.com/openai/openai-agents-python/blob/v0.7.0/src/agents/tracing/processor_interface.py#L9"], ["OpenAI · Evaluate agent workflows", "https://developers.openai.com/api/docs/guides/agent-evals"], ["OpenAI · Trace grading", "https://developers.openai.com/api/docs/guides/trace-grading"]], "related": ["agentsdk", "agentorchestrate", "langgraph", "agentmcp"], "experiment": ["agent-lab.html", "回放四条评估样例"]}
});

Object.assign(window.PAPER_GUIDES, {
  ptlayout: {"summary": "把 shape 和 stride 变成地址，解释 view、reshape、广播和 channels_last。", "question": "相同 shape 的两个张量为什么会给 CUDA 内核不同的访存模式？", "check": "在交互实验里切换转置视图和连续转置副本，逐个核对 lane 的字节地址。", "keywords": "stride storage_offset view channels_last", "sources": [["PyTorch 2.8 · Tensor Views", "https://docs.pytorch.org/docs/2.8/tensor_view.html"], ["PyTorch 2.8 · view 的 stride 条件", "https://docs.pytorch.org/docs/2.8/generated/torch.Tensor.view.html"], ["PyTorch · Channels Last Memory Format", "https://docs.pytorch.org/tutorials/intermediate/memory_format_tutorial.html"], ["v2.8.0 源码 · TensorShape.cpp · view_impl", "https://github.com/pytorch/pytorch/blob/v2.8.0/aten/src/ATen/native/TensorShape.cpp#L4033"]], "related": ["tensor", "ptmemory", "cudatranspose"], "experiment": ["layout-lab.html", "查看逐 lane 地址"]},
  ptfunc: {"summary": "从雅可比的行和列观察两种微分方向，逐点组装重投影残差的导数。", "question": "每个样本的雅可比和整个批次的雅可比分别有哪些轴？", "check": "在 (2,1) 核对 Jv=(1,−1)、Jᵀu=(6,7) 并检查交叉块。", "keywords": "JVP VJP Jacobian jacrev vmap", "sources": [["PyTorch 2.8 · torch.func", "https://docs.pytorch.org/docs/2.8/func.html"], ["PyTorch · Jacobians, Hessians, HVPs, VHPs", "https://docs.pytorch.org/tutorials/intermediate/jacobians_hessians.html"], ["v2.8.0 源码 · eager_transforms.py · jacrev", "https://github.com/pytorch/pytorch/blob/v2.8.0/torch/_functorch/eager_transforms.py#L430"], ["v2.8.0 源码 · eager_transforms.py · jacfwd", "https://github.com/pytorch/pytorch/blob/v2.8.0/torch/_functorch/eager_transforms.py#L1141"]], "related": ["autograd", "ptattention", "detr3d"]},
  ptattention: {"summary": "按照轴、掩码和缩放逐项核对 SDPA，再读 ATen 的后端选择。", "question": "当一个 Query 的两个有效 Key 分数相同，它们的 Value 怎样合成输出？", "check": "用两行布尔掩码跑 FP64 参考，第二行输出应精确为 6。", "keywords": "QKV SDPA causal mask dropout FlashAttention", "sources": [["PyTorch 2.8 · scaled_dot_product_attention", "https://docs.pytorch.org/docs/2.8/generated/torch.nn.functional.scaled_dot_product_attention.html"], ["PyTorch 2.8 · MultiheadAttention 的 padding 掩码", "https://docs.pytorch.org/docs/2.8/generated/torch.nn.MultiheadAttention.html"], ["v2.8.0 源码 · attention.cpp · SDPA 后端选择", "https://github.com/pytorch/pytorch/blob/v2.8.0/aten/src/ATen/native/transformers/attention.cpp#L718"], ["Dao 等 · FlashAttention 论文", "https://arxiv.org/abs/2205.14135"]], "related": ["detr", "cudaonline", "ptlayout"]},
  ptresume: {"summary": "从损失分母推到 DDP 全局归约，再用连续训练对比断点恢复。", "question": "微批大小分别为 2 和 3 时，应该给两个 loss 什么权重？", "check": "核对整批梯度 44，尝试恢复 CPU 算例的第二个训练步。", "keywords": "AMP GradScaler no_sync checkpoint 梯度累积", "sources": [["PyTorch 2.8 · AMP 的累积与裁剪示例", "https://docs.pytorch.org/docs/2.8/notes/amp_examples.html"], ["PyTorch 2.8 · DDP 梯度平均与 no_sync", "https://docs.pytorch.org/docs/2.8/generated/torch.nn.parallel.DistributedDataParallel.html"], ["PyTorch · 保存训练断点", "https://docs.pytorch.org/tutorials/beginner/saving_loading_models.html"], ["PyTorch 2.8 · Reproducibility", "https://docs.pytorch.org/docs/2.8/notes/randomness.html"]], "related": ["trainloop", "ddp", "ptfsdp2"]},
  ptdispatch: {"summary": "注册同一个算子的真实、抽象及反向计算，接到 CUDA 的融合实现。", "question": "编译器只有元信息时，依据什么推断输出张量的 stride？", "check": "用 transposed double 张量分别运行 opcheck 和有限差分 gradcheck。", "keywords": "torch.library custom_op FakeTensor opcheck gradcheck", "sources": [["PyTorch · Python Custom Operators", "https://docs.pytorch.org/tutorials/advanced/python_custom_ops.html"], ["PyTorch · Custom C++ and CUDA Operators", "https://docs.pytorch.org/tutorials/advanced/cpp_custom_ops.html"], ["PyTorch 2.8 · torch.library 与 opcheck", "https://docs.pytorch.org/docs/2.8/library.html#torch.library.opcheck"]], "related": ["pttriton", "ptcompile", "cudaworkbench"]},
  cudatranspose: {"summary": "从同一条 warp 指令的地址出发，逐步优化全局内存访问与共享内存布局。", "question": "为什么 shared tile 只多一列就会改变整列读取的 bank 映射？", "check": "手算 lane 0–3 读第 2 列的 bank，再试 257×1003 的尾块。", "keywords": "coalescing warp sector shared memory transpose padding", "sources": [["NVIDIA Best Practices · 合并访存与 shared memory banks", "https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/"], ["NVIDIA 技术博客 · An Efficient Matrix Transpose in CUDA C/C++", "https://developer.nvidia.com/blog/efficient-matrix-transpose-cuda-cc/"], ["CUDA 12.8 Programming Guide · 同步函数", "https://docs.nvidia.com/cuda/archive/12.8.0/cuda-c-programming-guide/index.html#synchronization-functions"]], "related": ["cudamemory", "cudagemm", "ptlayout"], "experiment": ["layout-lab.html", "查看逐 lane 地址"]},
  cudareduce: {"summary": "把数据从线程局部和汇聚到 warp、block、grid，再用 scan 计算有效点的输出位置。", "question": "尾块里没有数据的 lane 如何安全参加满掩码规约？", "check": "核对求和 300006、最后一个 exclusive 前缀 300003 及可见点紧凑输出。", "keywords": "warp shuffle reduction scan CUB stream compaction", "sources": [["CUDA 12.8 Programming Guide · Warp Shuffle Functions", "https://docs.nvidia.com/cuda/archive/12.8.0/cuda-c-programming-guide/index.html#warp-shuffle-functions"], ["NVIDIA CUB · DeviceScan", "https://nvidia.github.io/cccl/unstable/cub/api/structcub_1_1DeviceScan.html"], ["NVIDIA CUB · DeviceReduce", "https://nvidia.github.io/cccl/unstable/cub/api/structcub_1_1DeviceReduce.html"]], "related": ["cudasync", "cudathreads", "cudamemory"]},
  cudaonline: {"summary": "用两个非空分块的最大值、分母和分子推导稳定合并，理解融合注意力的读写。", "question": "合并两个参考最大值不同时，为什么已经算过的加权和也要重新缩放？", "check": "把 [1000,1001,999] 在两个不同位置切开，结果均应为 3.87066535。", "keywords": "online softmax HBM tile FlashAttention 归一化", "sources": [["Milakov 与 Gimelshein · Online Normalizer Calculation for Softmax", "https://arxiv.org/abs/1805.02867"], ["Dao 等 · FlashAttention 论文与算法", "https://arxiv.org/abs/2205.14135"], ["PyTorch 2.8 · SDPA", "https://docs.pytorch.org/docs/2.8/generated/torch.nn.functional.scaled_dot_product_attention.html"]], "related": ["ptattention", "cudapipeline", "cudatensorcore"]},
  cudalifetime: {"summary": "拆开设备依赖、主机可见性、内存释放三条时间线。", "question": "cudaStreamWaitEvent 和 cudaEventSynchronize 分别阻挡谁？", "check": "追 65537 个整数从 producer kernel 到 pinned host，标安全读与释放时刻。", "keywords": "stream event pinned memory cudaMallocAsync record_stream", "sources": [["CUDA Programming Guide · Stream-Ordered Memory Allocator", "https://docs.nvidia.com/cuda/cuda-programming-guide/04-special-topics/stream-ordered-memory-allocation.html"], ["CUDA Runtime API · Event Management", "https://docs.nvidia.com/cuda/cuda-runtime-api/cuda_runtime_api/group__CUDART__EVENT.html"], ["NVIDIA Best Practices · Pinned Memory 与异步拷贝", "https://docs.nvidia.com/cuda/cuda-c-best-practices-guide/#pinned-memory"], ["PyTorch 2.8 · Tensor.record_stream", "https://docs.pytorch.org/docs/2.8/generated/torch.Tensor.record_stream.html"]], "related": ["cudastream", "cudagraph", "ptmemory"]},
  cudaworkbench: {"summary": "用同一表达式跟完正确性、设备计时和性能计数器的完整比较。", "question": "逻辑访存从 16 B 到 8 B 后，需要哪些数据才能解释实际延迟？", "check": "先通过奇数尾部的逐元素校验，再测同流 event 区间和两类 Nsight 指标。", "keywords": "kernel fusion compute-sanitizer Nsight Systems Nsight Compute CUDA event", "sources": [["NVIDIA · Compute Sanitizer", "https://docs.nvidia.com/compute-sanitizer/ComputeSanitizer/index.html"], ["NVIDIA · Nsight Systems User Guide", "https://docs.nvidia.com/nsight-systems/UserGuide/index.html"], ["NVIDIA · Nsight Compute Profiling Guide", "https://docs.nvidia.com/nsight-compute/ProfilingGuide/index.html"], ["CUDA Runtime API · cudaEventElapsedTime", "https://docs.nvidia.com/cuda/cuda-runtime-api/cuda_runtime_api/group__CUDART__EVENT.html"]], "related": ["cudaperf", "cudaoccupancy", "ptdispatch"]}
});

Object.assign(window.PAPER_GUIDES, {
  slamgeometry: {"summary": "用同一台相机串起车体坐标、像素、位姿扰动和优化变量。", "question": "把相机中心向右移，固定地图点在像素上向哪里移？", "check": "前相机右移 0.60 m，深度 5 m 的点预期向左 48 px。", "keywords": "SE(3) T_cw 重投影 Jacobian 尺度", "sources": [["COLMAP · 齐次变换、相机与三维点格式", "https://colmap.github.io/format.html#images-txt"], ["Campos 等 · ORB-SLAM3 原论文", "https://arxiv.org/abs/2007.11898"], ["Ceres Solver · Bundle Adjustment", "https://ceres-solver.org/nnls_tutorial.html#bundle-adjustment"]], "related": ["slamorb", "slamba", "gsraster", "detr3d"], "experiment": ["slam-gs-lab.html", "试一下位姿扰动与逐像素合成"]},
  slamorb: {"summary": "沿 Tracking、LocalMapping、LoopClosing 追一帧与一个关键帧的不同生命周期。", "question": "一帧成功更新位姿后，什么时候需要把它写入地图？", "check": "在代码里分别标运动模型、局部地图跟踪、关键帧插入、重定位和子图合并的入口。", "keywords": "ORB 特征 共视图 Atlas 回环 重定位", "sources": [["Campos 等 · ORB-SLAM3 原论文", "https://arxiv.org/abs/2007.11898"], ["ORB-SLAM3 · Tracking::Track", "https://github.com/UZ-SLAMLab/ORB_SLAM3/blob/4452a3c4ab75b1cde34e5505a36ec3f9edcdc4c4/src/Tracking.cc#L1794"], ["ORB-SLAM3 · Tracking::TrackLocalMap", "https://github.com/UZ-SLAMLab/ORB_SLAM3/blob/4452a3c4ab75b1cde34e5505a36ec3f9edcdc4c4/src/Tracking.cc#L2949"], ["ORB-SLAM3 · LocalMapping::Run", "https://github.com/UZ-SLAMLab/ORB_SLAM3/blob/4452a3c4ab75b1cde34e5505a36ec3f9edcdc4c4/src/LocalMapping.cc#L64"], ["ORB-SLAM3 · LoopClosing::NewDetectCommonRegions", "https://github.com/UZ-SLAMLab/ORB_SLAM3/blob/4452a3c4ab75b1cde34e5505a36ec3f9edcdc4c4/src/LoopClosing.cc#L324"]], "related": ["slamgeometry", "slamvio", "slamba", "slameval"]},
  slamvio: {"summary": "用 VINS-Mono 的预积分理论读 VINS-Fusion 的残差、优化和边缘化。", "question": "固定每段原始 IMU 测量，关键帧位姿变化后哪些量仍能复用？", "check": "静置原地转动时，净竖直加速度应接近零，0.2 rad/s 持续 0.1 s 得 0.02 rad。", "keywords": "VINS-Mono VIO IMU 预积分 bias 边缘化 时间同步", "sources": [["Qin 等 · VINS-Mono 论文", "https://arxiv.org/abs/1708.04450"], ["VINS-Fusion · Estimator::processIMU", "https://github.com/HKUST-Aerial-Robotics/VINS-Fusion/blob/be55a937a57436548ddfb1bd324bc1e9a9e828e0/vins_estimator/src/estimator/estimator.cpp#L375"], ["VINS-Fusion · IntegrationBase::propagate", "https://github.com/HKUST-Aerial-Robotics/VINS-Fusion/blob/be55a937a57436548ddfb1bd324bc1e9a9e828e0/vins_estimator/src/factor/integration_base.h#L139"], ["VINS-Fusion · Estimator::optimization", "https://github.com/HKUST-Aerial-Robotics/VINS-Fusion/blob/be55a937a57436548ddfb1bd324bc1e9a9e828e0/vins_estimator/src/estimator/estimator.cpp#L1004"], ["VINS-Fusion · Estimator::slideWindow", "https://github.com/HKUST-Aerial-Robotics/VINS-Fusion/blob/be55a937a57436548ddfb1bd324bc1e9a9e828e0/vins_estimator/src/estimator/estimator.cpp#L1329"]], "related": ["slamorb", "slamba", "slameval"]},
  slamba: {"summary": "从单观测残差接到块稀疏系统，跟 Ceres 示例并复算一个外点。", "question": "点和位姿同时求解时，为什么能先消去三维点？", "check": "复核 80 px 外点令最小二乘从 0.25 m 拉到 0.05 m，Huber 得 0.2375 m。", "keywords": "Bundle Adjustment Schur Huber Ceres 自动微分 gauge", "sources": [["Ceres Solver · Bundle Adjustment 教程", "https://ceres-solver.org/nnls_tutorial.html#bundle-adjustment"], ["Ceres Solver · Schur 线性求解器", "https://ceres-solver.org/nnls_solving.html"], ["Ceres 2.2.0 · simple_bundle_adjuster.cc", "https://github.com/ceres-solver/ceres-solver/blob/85331393dc0dff09f6fb9903ab0c4bfa3e134b01/examples/simple_bundle_adjuster.cc#L122"], ["Ceres 2.2.0 · AddResidualBlock 与 DENSE_SCHUR", "https://github.com/ceres-solver/ceres-solver/blob/85331393dc0dff09f6fb9903ab0c4bfa3e134b01/examples/simple_bundle_adjuster.cc#L190"]], "related": ["slamgeometry", "slamvio", "ptfunc"], "experiment": ["slam-gs-lab.html", "试一下位姿扰动与逐像素合成"]},
  gsmodel: {"summary": "理解单枚高斯的空间和颜色参数，再看 SfM 怎样给出相机与点云初值。", "question": "高斯的中心相同、尺度相同，只转动方向后会改变哪些像素？", "check": "设标准差 (0.4,0.3,0.2) m，检查协方差特征值为 (0.16,0.09,0.04) m²。", "keywords": "3D Gaussian Splatting 协方差 球谐 COLMAP SfM", "sources": [["Kerbl 等 · 3D Gaussian Splatting 原论文", "https://arxiv.org/abs/2308.04079"], ["COLMAP · 相机与稀疏点云格式", "https://colmap.github.io/format.html"], ["官方 3DGS · GaussianModel 参数激活", "https://github.com/graphdeco-inria/gaussian-splatting/blob/54c035f7834b564019656c3e3fcc3646292f727d/scene/gaussian_model.py#L32"], ["官方 3DGS · create_from_pcd", "https://github.com/graphdeco-inria/gaussian-splatting/blob/54c035f7834b564019656c3e3fcc3646292f727d/scene/gaussian_model.py#L149"], ["官方 3DGS · gaussian_renderer.render", "https://github.com/graphdeco-inria/gaussian-splatting/blob/54c035f7834b564019656c3e3fcc3646292f727d/gaussian_renderer/__init__.py#L18"]], "related": ["gsraster", "gstrain", "slamgeometry", "gaussianformer"], "experiment": ["slam-gs-lab.html", "试一下位姿扰动与逐像素合成"]},
  gsraster: {"summary": "用投影 Jacobian 构造图像椭圆，追 GPU 中的 tile 排序与逐像素合成。", "question": "两个不同深度的高斯投到同一像素，哪些量随顺序变？", "check": "用 α 值 0.6、0.5 核对两种颜色和相同的 0.2 背景透射率。", "keywords": "EWA splat CUDA rasterizer tile sort alpha compositing gsplat", "sources": [["Kerbl 等 · 3DGS 原论文的分块光栅化", "https://arxiv.org/abs/2308.04079"], ["CUDA Rasterizer · computeCov2D 与 preprocessCUDA", "https://github.com/graphdeco-inria/diff-gaussian-rasterization/blob/59f5f77e3ddbac3ed9db93ec2cfe99ed6c5d121d/cuda_rasterizer/forward.cu#L74"], ["CUDA Rasterizer · duplicateWithKeys 与 tile/depth key", "https://github.com/graphdeco-inria/diff-gaussian-rasterization/blob/59f5f77e3ddbac3ed9db93ec2cfe99ed6c5d121d/cuda_rasterizer/rasterizer_impl.cu#L70"], ["CUDA Rasterizer · renderCUDA 的逐像素合成", "https://github.com/graphdeco-inria/diff-gaussian-rasterization/blob/59f5f77e3ddbac3ed9db93ec2cfe99ed6c5d121d/cuda_rasterizer/forward.cu#L335"], ["gsplat 1.5.3 · rasterization 与形状说明", "https://github.com/nerfstudio-project/gsplat/blob/937e29912570c372bed6747a5c9bf85fed877bae/gsplat/rendering.py#L33"], ["gsplat 官方文档 · Rasterization", "https://docs.gsplat.studio/main/apis/rasterization.html"]], "related": ["gsmodel", "gstrain", "gssplatam", "cudareduce"], "experiment": ["slam-gs-lab.html", "试一下位姿扰动与逐像素合成"]},
  gstrain: {"summary": "查原版的屏幕位置梯度如何触发增密，再用 gsplat 跟一次反传和优化。", "question": "加入一批新高斯后，为什么 Adam 的状态也需要同步扩展？", "check": "运行 64×36、两枚高斯的 CUDA 样例，核对渲染形状、loss 和中心变化。", "keywords": "DSSIM densification prune DefaultStrategy autograd gsplat", "sources": [["Kerbl 等 · 3DGS 的优化与自适应增密", "https://arxiv.org/abs/2308.04079"], ["官方 3DGS · train.py 损失", "https://github.com/graphdeco-inria/gaussian-splatting/blob/54c035f7834b564019656c3e3fcc3646292f727d/train.py#L120"], ["官方 3DGS · GaussianModel 的增密与剪除", "https://github.com/graphdeco-inria/gaussian-splatting/blob/54c035f7834b564019656c3e3fcc3646292f727d/scene/gaussian_model.py#L409"], ["gsplat 1.5.3 · DefaultStrategy", "https://github.com/nerfstudio-project/gsplat/blob/937e29912570c372bed6747a5c9bf85fed877bae/gsplat/strategy/default.py#L12"], ["gsplat 官方文档 · Densification Strategy", "https://docs.gsplat.studio/main/apis/strategy.html"]], "related": ["gsmodel", "gsraster", "ptdispatch", "cudaworkbench"]},
  gssplatam: {"summary": "用已覆盖区域优化位姿，在有效新深度处扩张高斯图。", "question": "未建图像素的残差为什么可能把相机拖离正确位姿？", "check": "将渲染 RGB、深度、silhouette 和新增点来源并排看。", "keywords": "silhouette RGB-D 高斯地图 tracking mapping", "sources": [["Keetha 等 · SplaTAM 原论文", "https://arxiv.org/abs/2312.02126"], ["SplaTAM · initialize_first_timestep", "https://github.com/spla-tam/SplaTAM/blob/da6bbcd24c248dc884ac7f49d62e91b841b26ccc/scripts/splatam.py#L169"], ["SplaTAM · get_loss 与 tracking/mapping 分支", "https://github.com/spla-tam/SplaTAM/blob/da6bbcd24c248dc884ac7f49d62e91b841b26ccc/scripts/splatam.py#L214"], ["SplaTAM · add_new_gaussians", "https://github.com/spla-tam/SplaTAM/blob/da6bbcd24c248dc884ac7f49d62e91b841b26ccc/scripts/splatam.py#L378"]], "related": ["gsmonogs", "gsraster", "slameval"]},
  gsmonogs: {"summary": "跟 FrontEnd 的位姿更新与 BackEnd 的窗口优化，对照单目和 RGB-D 输入。", "question": "关键帧移动阈值和中值深度成比例会缓解什么尺度问题？", "check": "对固定真值位姿与估计位姿各建图一次，分开定位漂移和地图误差。", "keywords": "Gaussian Splatting SLAM 单目 光度残差 共视 各向同性", "sources": [["Matsuki 等 · Gaussian Splatting SLAM 原论文", "https://arxiv.org/abs/2312.06741"], ["MonoGS · FrontEnd.tracking", "https://github.com/muskie82/MonoGS/blob/6c9254c319d8bff5caeef65259e6bb0941a9b9f6/utils/slam_frontend.py#L128"], ["MonoGS · is_keyframe", "https://github.com/muskie82/MonoGS/blob/6c9254c319d8bff5caeef65259e6bb0941a9b9f6/utils/slam_frontend.py#L198"], ["MonoGS · BackEnd.map", "https://github.com/muskie82/MonoGS/blob/6c9254c319d8bff5caeef65259e6bb0941a9b9f6/utils/slam_backend.py#L142"], ["Sandström 等 · Splat-SLAM 全局优化", "https://arxiv.org/abs/2405.16544"]], "related": ["gssplatam", "slamorb", "slameval"]},
  slameval: {"summary": "分别量化地图定位、短时运动与新视角渲染，记录时间配对和对齐口径。", "question": "为什么同一条单目轨迹用 SE(3) 与 Sim(3) 对齐会得到不同 ATE？", "check": "用 [10,12,14,16] 对 [0,1,2,3] 算起点对齐、尺度校正和相邻位移误差。", "keywords": "ATE RPE evo TUM RGB-D PSNR SSIM LPIPS Sim(3)", "sources": [["TUM RGB-D · ATE 与 RPE 评估工具", "https://cvg.cit.tum.de/data/datasets/rgbd-dataset/tools"], ["evo 文档 · Metrics 与轨迹对齐", "https://github.com/MichaelGrupp/evo/wiki/Metrics"], ["Kerbl 等 · 3DGS 原论文中的新视角对比", "https://arxiv.org/abs/2308.04079"]], "related": ["slamorb", "gssplatam", "gsmonogs", "slamgeometry"]}
});

Object.assign(window.PAPER_GUIDES, {
  teslarealityview: {"summary": "核对 Reality View 的公开实现，再跟动态 3D/4D 高斯源码、流式时序与车载双视角算例。", "question": "看见动态虚拟视角，需要哪些证据才能确认用了显式 4D 高斯？", "check": "核对相邻帧模型的输入窗口，再用双相机算例比较冻结高斯与因果更新的像素差。", "keywords": "Tesla FSD v15 Reality View 实时渲染 UVE MeanFlow GGS DrivingForward 时延 高斯泼溅 diffusion 时间同步 4DGS StreamSplat T4GS Street Gaussians 时间条件 车载动态高斯", "sources": [["Tesla · Introducing Tesla Self-Driving V15", "https://www.youtube.com/watch?v=eNBqkc7V1nU"], ["Tesla v15.0.1 · 车机更新说明转录", "https://www.notateslaapp.com/software-updates/version/2026.38.6.11/release-notes/"], ["Elon Musk · UVE 与条件 MeanFlow 公开说明（原帖转录）", "https://twiscan.com/en/x/elonmusk/2124458557525397780"], ["Ashok Elluswamy · 转向与泊车意图的发布说明（原帖转录）", "https://www.teapawt.org/aelluswamy/status/2124229978560835880"], ["Ashok Elluswamy · ICCV 2025 演讲发布帖", "https://xitter.gq/aelluswamy/status/1981760576591393203"], ["Scaled ML 2026 · 3D Geometric Reasoning with Generative Gaussian Splatting · 14:26", "https://www.youtube.com/watch?v=LFh9GAzHg1c&t=866s"], ["Geng 等 · Mean Flows for One-step Generative Modeling", "https://arxiv.org/abs/2505.13447"], ["Kerbl 等 · 3D Gaussian Splatting 论文", "https://arxiv.org/abs/2308.04079"], ["Tian 等 · DrivingForward 论文", "https://arxiv.org/html/2409.12753v2"], ["DrivingForward · get_gaussian_data 与深度反投影", "https://github.com/fangzhou2000/DrivingForward/blob/5d0a2c7d6a6358f55318faac80e351cf75dff032/models/drivingforward_model.py#L259"], ["DrivingForward · GaussianNetwork.forward", "https://github.com/fangzhou2000/DrivingForward/blob/5d0a2c7d6a6358f55318faac80e351cf75dff032/models/gaussian/gaussian_network.py#L70"], ["DrivingForward · pts2render 的 SF / MF", "https://github.com/fangzhou2000/DrivingForward/blob/5d0a2c7d6a6358f55318faac80e351cf75dff032/models/gaussian/GaussianRender.py#L15"], ["Zhou 等 · DrivingGaussian 论文", "https://openaccess.thecvf.com/content/CVPR2024/html/Zhou_DrivingGaussian_Composite_Gaussian_Splatting_for_Surrounding_Dynamic_Autonomous_Driving_Scenes_CVPR_2024_paper.html"], ["Yan 等 · Street Gaussians", "https://arxiv.org/abs/2401.01339"], ["Street Gaussians · parse_camera() 与 get_xyz", "https://github.com/zju3dv/street_gaussians/blob/c343613afadcb0006b1dfd1ffa8597132f662d26/lib/models/street_gaussian_model.py#L219"], ["Street Gaussians · ActorPose 位置和旋转插值", "https://github.com/zju3dv/street_gaussians/blob/c343613afadcb0006b1dfd1ffa8597132f662d26/lib/models/actor_pose.py#L109"], ["Wu 等 · 4D Gaussian Splatting", "https://arxiv.org/abs/2310.08528"], ["4DGaussians · forward_dynamic()", "https://github.com/hustvl/4DGaussians/blob/843d5ac636c37e4b611242287754f3d4ed150144/scene/deformation.py#L97"], ["Yang 等 · Real-time Photorealistic Dynamic Scene Representation and Rendering", "https://arxiv.org/abs/2310.10642"], ["时空高斯 · get_current_covariance_and_mean_offset()", "https://github.com/LogosIntelligenceLab/4d-gaussian-splatting/blob/121e360ce23d6e9ca7734072393414c844dfaea2/scene/gaussian_model.py#L238"], ["时空高斯 · 时间响应作用于 opacity", "https://github.com/LogosIntelligenceLab/4d-gaussian-splatting/blob/121e360ce23d6e9ca7734072393414c844dfaea2/gaussian_renderer/__init__.py#L69"], ["StreamSplat · ICLR 2026 论文与附录算时", "https://openreview.net/pdf/8b7e3b13bd50d00ff017031283689feb480a8c5d.pdf"], ["StreamSplat · forward_gaussians()", "https://github.com/DSL-Lab/StreamSplat/blob/5d686e9f5869207055802721eb736f977d1539ef/model/splat_model_inference.py#L31"], ["StreamSplat · 相邻帧推理和配置", "https://github.com/DSL-Lab/StreamSplat/blob/5d686e9f5869207055802721eb736f977d1539ef/splat_inference.py#L150"], ["T4GS · 前馈 4D 重建论文", "https://arxiv.org/abs/2605.31595"], ["T4GS · 摄像机可控视频生成", "https://github.com/cvlab-kaist/T4GS/blob/521d5703dd1c0cecdd7686b2fb5fb7cd346675e5/README.md#L126"], ["Yan 等 · StreetCrafter 与 LiDAR 条件", "https://zju3dv.github.io/street_crafter/"], ["StreetCrafter · run_diffusion()", "https://github.com/zju3dv/street_crafter/blob/9937775ba12f069d363c61ad00ff977900660f9c/render.py#L78"], ["MeanFlow · 官方 PyTorch CIFAR-10 代码", "https://github.com/Gsunshine/py-meanflow"], ["IGRecon4D · 动态交通参与者感知的前馈重建", "https://arxiv.org/abs/2611.21126"], ["StreamSplat · ICLR 会议论文页面", "https://proceedings.iclr.cc/paper_files/paper/2026/hash/c822d05dcc00695ed6b63c9e97bb3449-Abstract-Conference.html"], ["T4GS · 预训练重建脚本与参数", "https://github.com/cvlab-kaist/T4GS/blob/521d5703dd1c0cecdd7686b2fb5fb7cd346675e5/scripts/render_qualitative_davis.py#L593"]], "related": ["gsraster", "meanflow", "slameval", "gstrain"]}
});
window.PAPER_GUIDES.gsraster.related.push("teslarealityview");
