window.PAPER_TRACKS = {
  detect: { title: "目标检测", english: "Object Detection", color: "#6650df", tone: "violet", image: "queries", description: "按集合预测、稀疏注意力、查询初始化与开放词汇拆解 DETR 家族。", question: "预测槽位如何匹配物体？哪些改动提升了收敛速度，哪些改变了任务本身？", start: ["detr", "deformable", "dabdetr", "dndetr", "dino", "groundingdino"] },
  bev: { title: "BEV 与 3D 感知", english: "3D Perception", color: "#276dc5", tone: "blue", image: "camera", description: "从相机投影到稀疏 3D 查询、鸟瞰栅格、占据表示和多传感器融合。", question: "图像与三维空间之间，谁发起查询、谁被索引、哪些几何量必须显式对齐？", start: ["lss", "detr3d", "petr", "bevformer", "bevdepth", "bevfusion", "sparse4dv2"] },
  slam: {
    title: "SLAM 与 3DGS 渲染", english: "SLAM & Gaussian Splatting", color: "#227368", tone: "teal", image: "splat",
    description: "从位姿、重投影和滑窗后端，走到高斯光栅化、训练增密与在线地图。",
    question: "同一组位姿如何把地图点投到像素，又如何决定高斯的形状与可见范围？",
    start: ["slamgeometry", "slamorb", "slamba", "gsmodel", "gsraster", "teslarealityview", "gssplatam"],
    experiment: ["slam-gs-lab.html", "改变位姿，观察残差与渲染"],
    paths: [
      { title: "定位与建图", description: "核对坐标、特征跟踪、滑窗后端和 IMU 约束。", entries: ["slamgeometry", "slamorb", "slamvio", "slamba"] },
      { title: "高斯表示与可微渲染", description: "从 3DGS 推到 CUDA 光栅化和 gsplat 训练，再读 Tesla Reality View 的实时生成。", entries: ["gsmodel", "gsraster", "gstrain", "teslarealityview"] },
      { title: "把高斯地图接到 SLAM", description: "顺着 SplaTAM 和 MonoGS 的跟踪、关键帧、增图代码走一遍。", entries: ["gssplatam", "gsmonogs"] },
      { title: "复现与评估", description: "分别报告轨迹精度、重定位可用性、渲染与运行成本。", entries: ["slameval"] }
    ]
  },
  drive: { title: "端到端驾驶", english: "Autonomous Driving", color: "#a9444d", tone: "rose", image: "trajectory", description: "看感知、预测、规划之间如何传递信息，以及如何衡量规划效果。", question: "当规划接收不同的中间表示，误差会在哪个环节放大？开环与闭环分别回答什么问题？", start: ["stp3", "uniad", "vad", "paradrive", "diffusiondrive", "diffusiondrivev2"] },
  gen: { title: "扩散与流匹配", english: "Generative Models", color: "#6b3cb4", tone: "violet", image: "flow", description: "从噪声预测推到连续时间，再比较 Flow Matching、Rectified Flow 与少步生成。", question: "网络输出的是噪声、score、瞬时速度，还是一段时间内的平均速度？", start: ["ddpm", "iddpm", "ddim", "scoresde", "flowmatching", "rectifiedflow", "meanflow"] },
  robot: { title: "机器人与 VLA", english: "Robot Learning", color: "#99601a", tone: "amber", image: "robot", description: "追踪视觉语言模型怎样接收机器人状态、表示动作并运行反馈控制。", question: "动作的坐标、归一化、分块执行、观察刷新频率如何共同影响闭环表现？", start: ["rt1", "rt2", "diffusionpolicy", "openvla", "pi0", "pi05"] },
  world: { title: "世界模型", english: "World Models", color: "#16745f", tone: "teal", image: "world", description: "比较潜空间预测、价值等效、交互视频和可由动作驱动的环境仿真。", question: "模型需要保留哪些状态变化，才能支持规划或想象中的策略优化？", start: ["dyna", "worldmodels", "planet", "dreamer", "muzero", "dreamerv3", "vjepa2"] },
  pt: {
    title: "PyTorch", english: "PyTorch", color: "#a44d24", tone: "amber", image: "world",
    description: "从张量地址、向量化微分与模型训练，走到注意力、断点恢复、分布式和自定义算子。",
    question: "对同一次模型前向，能否说清张量布局、反向梯度与 GPU 最终会执行的算子？",
    start: ["tensor", "ptlayout", "ptfunc", "ptattention", "ptresume", "ptdispatch"],
    experiment: ["layout-lab.html", "查看 stride 对应的访存地址"],
    paths: [
      { title: "张量、微分与模型", description: "用真实下标理解视图，区分 JVP 与 VJP，再看模块和常见层。", entries: ["tensor", "ptlayout", "autograd", "ptfunc", "nnmodule", "nnlayers"] },
      { title: "训练、累积与恢复", description: "走完数据、梯度和更新，核对不等长微批及断点恢复。", entries: ["dataloader", "optimizer", "trainloop", "ptresume"] },
      { title: "分布式与显存", description: "跟梯度同步、参数分片与激活的生存期。", entries: ["ddp", "ptfsdp2", "ptmemory"] },
      { title: "注意力、编译与自定义算子", description: "先用精确算例核对 SDPA，再追编译、导出与算子注册。", entries: ["ptattention", "ptcompile", "ptexport", "pttriton", "ptdispatch"] }
    ]
  },
  cuda: {
    title: "CUDA", english: "GPU Computing", color: "#397151", tone: "teal", image: "queries",
    description: "从合并访存与 shared memory，到规约、在线 Softmax、跨流同步和融合内核测量。",
    question: "同一输入从线程到显存经历哪些通信，怎样用正确性检查、时间线和指标定位代价？",
    start: ["cudaintro", "cudatranspose", "cudareduce", "cudaonline", "cudalifetime", "cudaworkbench"],
    experiment: ["layout-lab.html", "逐个查看 Warp 的 lane 与 sector"],
    paths: [
      { title: "执行模型与访存", description: "用线程和地址模型解释连续、跨步和分块转置。", entries: ["cudaintro", "cudathreads", "cudamemory", "cudatranspose"] },
      { title: "并行算子与数值算法", description: "把 warp 通信、前缀和、GEMM 和注意力写成小算例。", entries: ["cudasync", "cudareduce", "cudagemm", "cudaonline"] },
      { title: "流、流水线与硬件能力", description: "用 Event 管理依赖，再看图执行、占用率和架构能力。", entries: ["cudastream", "cudalifetime", "cudapipeline", "cudagraph", "cudaoccupancy", "cudatensorcore", "cudacluster"] },
      { title: "性能测量与工具库", description: "先核对输出，再按时间线和单核指标拆出瓶颈。", entries: ["cudaperf", "cudaworkbench", "cudaeco"] }
    ]
  },
  rl: {
    title: "强化学习", english: "Reinforcement Learning", color: "#9a415f", tone: "rose", image: "trajectory",
    description: "从两步 MDP、Bellman 方程和 CartPole 代码起步，进阶到 GAE、离线学习、世界模型与机器人。",
    question: "一条转移从环境进入回放以后，哪个值变成训练目标，哪个动作的 Q 得到更新？",
    start: ["rlbasics", "rltools", "rlcode", "rlrollout"],
    experiment: ["rl-lab.html", "动手算一次 GAE"],
    paths: [
      { title: "基础与代码", description: "手算回报与 TD 目标，认识开源库，再读一遍 CartPole 从采样到优化的链路。", entries: ["rlintro", "rlbasics", "rlvalue", "rltools", "rlcode"] },
      { title: "算法与训练实现", description: "从 DQN 和策略梯度走到 Rollout、PPO 和连续控制。", entries: ["rldqn", "rlpg", "rlrollout", "rlppo", "rlsac"] },
      { title: "数据复用与机器人", description: "用目标重标、离线转在线和世界模型提高样本效率，接到机器人动作分块。", entries: ["rlexplore", "rlher", "rloffline", "rlfinetune", "rltdmpc", "rldreamer", "rlrobot"] },
      { title: "分布、约束与评估", description: "从平均回报看到分布与成本，再核对评测区间和离策略估计的覆盖。", entries: ["rldist", "rlconstraints", "rleval"] },
      { title: "并行系统与后训练", description: "对照分布式采样、多智能体协作、偏好学习与可验证奖励。", entries: ["rldistributed", "rlmarl", "rlrlhf", "rlrlvr"] }
    ]
  },
  harness: {
    title: "Agent 工程", english: "Agent Runtimes", color: "#4c5f85", tone: "blue", image: "camera",
    description: "对照官方文档和固定版本源码，跟一遍 Agent 循环、工具协议、状态恢复、编排与评估。",
    question: "沿一次工具调用找清请求与结果的关联、恢复后的执行位置，以及最终答案的验收条件。",
    start: ["agentsdk", "agentmcp", "langgraph", "agenteval"],
    experiment: ["agent-lab.html", "回放一次工具调用"],
    paths: [
      { title: "理解运行时", description: "先读公开 Runner，再对照 Pi 和 Codex CLI 怎样串起模型、工具与会话。", entries: ["agentsdk", "piharness", "codexharness"] },
      { title: "工具协议与状态恢复", description: "沿 MCP 读协议和客户端，然后在 LangGraph 追一次暂停与恢复。", entries: ["agentmcp", "langgraph"] },
      { title: "编排与验收", description: "区分子任务与交接的控制权，用轨迹和最终答案一起做回归。", entries: ["agentorchestrate", "agenteval"] }
    ]
  }
};

window.PAPER_ROUTES = [
  {
    id: "perception", title: "从 DETR 到多视角感知", english: "DETECTION & GEOMETRY", track: "bev", image: "camera",
    description: "先读懂匹配与查询，再把同一套问题带进相机坐标和鸟瞰表征。",
    entries: ["detr", "deformable", "detr3d", "petr", "bevformer", "streampetr"],
    goals: ["能画出检测器的 query、reference point 和特征输入", "能跟踪一个 3D 点投影到多个特征图的过程", "能解释稠密 BEV 与稀疏实例队列保存的不同信息"]
  },
  {
    id: "flow", title: "从 DDPM 到 MeanFlow", english: "DIFFUSION & FLOW", track: "gen", image: "flow",
    description: "把噪声、score 和速度写在同一个时间轴上，最后比较一步与多步生成。",
    entries: ["ddpm", "iddpm", "ddim", "scoresde", "flowmatching", "rectifiedflow", "meanflow"],
    goals: ["能用同一组噪声写出前向采样和 DDIM 更新", "能区分条件速度、边缘速度和平均速度", "能用相同网络调用预算对比求解器"]
  },
  {
    id: "action", title: "从动作分布到世界模型", english: "ACTIONS & IMAGINATION", track: "world", image: "world",
    description: "对照动作块生成和潜在空间想象，理解行为克隆和模型驱动学习的接口。",
    entries: ["diffusionpolicy", "openvla", "pi0", "planet", "dreamer", "dreamerv3"],
    goals: ["能区分观察、预测与执行三个时域", "能画出 RSSM 后验、先验及想象轨迹", "能分开评估动作预测误差、闭环成功率和潜模型误差"]
  }
];

window.PAPER_COMPARISONS = {
  slam: {
    title: "定位、建图和实时显示各用哪些信息",
    headers: ["篇目", "核心观测", "关注变量"],
    rows: [
      ["slamorb", "ORB 对应与局部地图点", "跟踪位姿、三角化点、共视与回环"],
      ["slamvio", "视觉重投影与 IMU 预积分", "窗口位姿、速度、bias 和先验"],
      ["slamba", "有相机与点对应的像素残差", "块稀疏消元、尺度锚和鲁棒权重"],
      ["gsmodel", "训练照片与 SfM 相机", "中心、协方差、球谐和增密"],
      ["teslarealityview", "近期 UVE 特征与上一段生成画面", "条件 MeanFlow、视频块、帧龄和意图对齐"],
      ["gssplatam", "RGB-D 与渲染的已有覆盖", "当前位姿、新高斯和深度有效性"],
      ["gsmonogs", "单目 RGB 与高斯渲染", "光度位姿、曝光、可见窗口和尺度"],
      ["slameval", "配对真值、轨迹与新视角图像", "绝对误差、局部漂移、覆盖和图像指标"]
    ]
  },
  pytorch: {
    title: "从张量到训练，逐层查什么",
    headers: ["篇目", "输入与输出", "核对信号"],
    rows: [
      ["ptlayout", "逻辑下标到字节地址", "shape、stride、offset 和 storage 别名"],
      ["ptfunc", "输入方向或上游梯度到局部导数", "Jv、Jᵀu 与批次轴"],
      ["ptattention", "Q、K、V 与掩码到加权输出", "广播、有效 Key、归一化和实际后端"],
      ["ptresume", "微批与训练状态到下一优化步", "全局分母、缩放和恢复后的随机状态"],
      ["ptdispatch", "算子 schema 到实际前向和反向", "输出 stride、Fake 结果和数值梯度"]
    ]
  },
  cuda: {
    title: "同一个计算从地址到性能检查",
    headers: ["篇目", "机制", "核对信号"],
    rows: [
      ["cudatranspose", "用共享 Tile 整理转置的读写次序", "边缘尺寸的输出、sector 和 bank 映射"],
      ["cudareduce", "用 shuffle 与 shared 汇合，或用 CUB 扫描", "尾部、参与 lane 和前缀索引"],
      ["cudaonline", "分块沿共同峰值累积 Softmax", "分子和分母的缩放、与整行对照"],
      ["cudalifetime", "跨 Stream 传递事件，主机等 D2H", "等待关系和缓冲有效期"],
      ["cudaworkbench", "融合逐元素 Kernel 并用事件计时", "逐元素误差、逻辑字节、真实时间与计数器"]
    ]
  },
  detection: {
    title: "一张图有哪些查询和监督",
    headers: ["方法", "空间表示", "主要改动"],
    rows: [
      ["detr","固定对象槽与稠密图像 token","一对一全局匹配分配监督"],
      ["deformable","多尺度参考点与采样偏移","局部稀疏特征聚合"],
      ["dabdetr","解码中的动态 4D 框","显式空间偏置与逐层精修"],
      ["dndetr","训练期额外带噪槽位","用已知匹配的重建任务增加监督"],
      ["dino","混合 query 初始化与对比去噪","结合先验选择、训练监督与框细化"]
    ]
  },
  geometry: {
    title: "谁向谁索取几何证据",
    headers: ["方法", "对象与空间入口", "投影或更新"],
    rows: [
      ["lss","像素的每个深度候选","图像→3D，按深度概率抬升再按 BEV 栅格累计"],
      ["detr3d","稀疏对象参考点","3D→图像，按相机可见性取样聚合"],
      ["petr","全图像 token 与对象 query","给像素射线编码 3D 位置，再用对象 query 解码"],
      ["bevformer","稠密 BEV 格子","把每格若干高度点投到视图，再融合历史 BEV"],
      ["streampetr","稀疏对象记忆","传播历史实例并对齐到当前帧"]
    ]
  },
  generative: {
    title: "生成模型学的是什么",
    headers: ["方法", "核心回归量", "典型采样步骤"],
    rows: [
      ["ddpm","ε，给定噪声样本与时刻","沿离散反向条件分布逐步生成"],
      ["ddim","可复用已训练的 ε 预测器","选稀疏时间子序列，η=0 时确定性"],
      ["scoresde","∇ log pₜ(x)，数据分布的 score","反向 SDE 或概率流 ODE"],
      ["flowmatching","给定时刻的瞬时速度场","选时间网格并数值积分 ODE"],
      ["rectifiedflow","瞬时速度，端点配对可经 Reflow 更新","以更直的输运降低粗积分误差"],
      ["meanflow","区间平均速度","用平均速度跨越较长区间"]
    ]
  },
  action: {
    title: "动作输出与模型状态",
    headers: ["方法", "输出或状态", "训练与使用"],
    rows: [
      ["diffusionpolicy","条件动作块","行为克隆，执行短前缀再重新观测"],
      ["openvla","离散动作 token","VLM 自回归，解码恢复连续控制量"],
      ["pi0","连续动作块","条件速度场积分，动作步与去噪步分别计时"],
      ["planet","RSSM 潜状态","在模型中搜索候选控制"],
      ["dreamerv3","动作条件 RSSM 与策略","在潜动力学里想象并训练策略"]
    ]
  },
  harness: {
    title: "一次 Agent 任务要跟哪些状态",
    headers: ["入口", "主要记录", "优先核对"],
    rows: [
      ["agentsdk", "模型响应、工具请求和结果", "call_id 配对、下一步动作与轮数限制"],
      ["piharness", "消息、工具执行与会话树", "事件派发、分支和会话恢复"],
      ["codexharness", "Turn、流事件与工具状态", "运行时、权限与持久会话的边界"],
      ["agentmcp", "协议版本、能力与 JSON-RPC", "协商路径、请求 id、schema 和工具错误"],
      ["langgraph", "节点更新与检查点", "thread_id、恢复值和可重放的节点前缀"],
      ["agentorchestrate", "当前 Agent 与子运行", "控制权是否转移、接收方能看到哪些历史"],
      ["agenteval", "trace、span 与验收结果", "过程通过和任务答案分别计分"]
    ]
  },
  reinforcement: {
    title: "不同方法怎样把轨迹变成更新",
    headers: ["入口", "主要数据", "先检查的量"],
    rows: [
      ["rlcode", "Gymnasium 单环境和 DQN 回放样本", "实际后继、动作索引、TD 目标与独立评估"],
      ["rlppo", "当前策略附近的新 Rollout", "终止与超时掩码、优势、旧策略 log-prob"],
      ["rlsac", "含历史策略转移的回放", "双 Q、目标网络和温度参数"],
      ["rlher", "原目标和同回合达到的替代目标", "目标依赖的奖励、终止和数据覆盖"],
      ["rlfinetune", "离线日志加在线缓冲", "采样比例、初始化价值与在线早期低谷"],
      ["rltdmpc", "真实经验训练潜模型，执行时采候选", "短期预测奖励、终点价值和单次规划延迟"],
      ["rldreamer", "真实经验训练潜模型，想象轨迹训练策略", "想象的奖励、继续概率和环境表现"],
      ["rlrobot", "示范、自主经验和可选纠正", "实际执行长度、优势标签和接管次数"]
    ]
  }
};

window.PAPER_COMPARISON_KEYS = {
  slam: "slam", pt: "pytorch", cuda: "cuda", detect: "detection", bev: "geometry", gen: "generative", robot: "action", rl: "reinforcement", harness: "harness",
  perception: "geometry", flow: "generative", action: "action"
};

window.PAPER_TRACKS.detect.experiment = ["vision-labs.html#detect", "目标检测 · Colab 实验"];
window.PAPER_TRACKS.bev.experiment = ["vision-labs.html#bev", "BEV 与 3D · Colab 实验"];
for (const track of ["rl", "pt", "cuda", "detect", "bev", "slam", "gen"]) {
  window.PAPER_TRACKS[track].practice = true;
}
