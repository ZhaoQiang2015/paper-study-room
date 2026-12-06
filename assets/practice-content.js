window.PAPER_PRACTICE_TASKS = [
  {
    "id": "bellman",
    "track": "rl",
    "title": "折扣如何改变最优动作",
    "minutes": 10,
    "objective": "用两步 MDP 比较即时收益、期望延迟收益与折扣。",
    "prompt": "在 S 中可选 stop 立刻拿到即时奖励并结束，或选 go 先得 0，下一步以给定概率获得奖赏，失败奖励为 0。",
    "question": "给定当前输入，哪一个动作的期望折扣回报更大？",
    "fields": {
      "gamma": "折扣 γ",
      "probability": "延迟奖赏的成功概率",
      "prize": "成功奖赏",
      "immediate": "即时奖赏"
    },
    "choices": [
      [
        "stop",
        "stop · 立即结束"
      ],
      [
        "go",
        "go · 等延迟奖赏"
      ],
      [
        "tie",
        "两者相同"
      ]
    ],
    "metrics": {
      "stop": "Q(S, stop)",
      "go": "Q(S, go)",
      "policyValue": "均匀策略 V(S)"
    },
    "hint": "先算下一步的期望奖赏，只有 go 的这笔奖赏需要再乘一次 γ。",
    "explanation": "先对延迟奖赏的两种结果求期望，再施加时间折扣。均匀策略的状态值是两个动作价值的平均。临界折扣由 γ × 成功概率 × 成功奖赏 = 即时奖赏求出。",
    "change": "把同组数据的 γ 改小，先预测动作，再在 Python 中改 bellman 的输入并核对两条 Q。接着求让两个动作打平的 γ。",
    "links": [
      [
        "MDP 与 Bellman 讲解",
        "rlbasics.html#expectation"
      ],
      [
        "两步 Q-learning 脚本",
        "experiments/rl-practice/tiny_mdp.py"
      ]
    ],
    "snippet": "def bellman(data, _rule):\n    go = data[\"gamma\"] * data[\"probability\"] * data[\"prize\"]\n    stop = data[\"immediate\"]\n    if isclose(go, stop, rel_tol=0, abs_tol=1e-9):\n        action = \"tie\"\n    else:\n        action = \"go\" if go > stop else \"stop\"\n    return {\"answer\": action, \"go\": go, \"stop\": stop, \"policyValue\": (go + stop) / 2}"
  },
  {
    "id": "dqn-target",
    "track": "rl",
    "title": "从一条转移算 DQN 目标",
    "minutes": 12,
    "objective": "定位实际动作的 Q，区分终止与时间上限对自举的影响。",
    "prompt": "使用目标网络给出的下一状态 Q 计算 y。currentQ 的下标对应动作编号。",
    "question": "这条转移的 TD 目标 y 是多少？",
    "fields": {
      "reward": "即时奖励 r",
      "gamma": "折扣 γ",
      "nextQ": "目标网络 Q(s′, ·)",
      "currentQ": "当前网络 Q(s, ·)",
      "action": "实际动作下标",
      "terminated": "terminated",
      "truncated": "truncated"
    },
    "metrics": {
      "target": "TD 目标 y",
      "chosenQ": "实际动作 Q(s, a)",
      "bootstrap": "自举掩码",
      "tdError": "误差 y − Q"
    },
    "hint": "用 terminated 决定要不要加下一状态的价值。要自举时，取下一状态目标网络 Q 的最大值。",
    "explanation": "时间截断可以保留真实后继状态的价值，真正终止只保留奖励。损失中的预测取执行过的动作对应的 Q。批量 PyTorch 实现可用 gather 沿动作维选取。",
    "change": "打开 CartPole 脚本找出 Q(s, a) 的选择。对 timeout 案例加 --rule combined，运行误用 terminated or truncated 的版本。再解释为什么把当前 Q 换成最大值会更新错动作。",
    "links": [
      [
        "DQN 训练代码走读",
        "rlcode.html"
      ],
      [
        "CartPole PyTorch 实现",
        "experiments/rl-practice/dqn_cartpole.py"
      ]
    ],
    "snippet": "def dqn_target(data, rule):\n    next_best = max(data[\"nextQ\"])\n    terminal = data[\"terminated\"] or (rule == \"combined\" and data[\"truncated\"])\n    bootstrap = int(not terminal)\n    target = data[\"reward\"] + data[\"gamma\"] * bootstrap * next_best\n    chosen_q = data[\"currentQ\"][data[\"action\"]]\n    return {\"answer\": target, \"target\": target, \"chosenQ\": chosen_q,\n            \"bootstrap\": bootstrap, \"tdError\": target - chosen_q}"
  },
  {
    "id": "gae-mask",
    "track": "rl",
    "title": "修复 GAE 的两种掩码",
    "minutes": 15,
    "objective": "找出能同时通过普通转移、超时和终止测试的掩码。",
    "prompt": "b 控制下一状态的 value 自举，c 控制优势是否递推到下一步。选定一组表达式后，验证会跑完四类转移。",
    "question": "选择能同时通过这些边界测试的掩码组合。",
    "fields": {
      "reward": "即时奖励",
      "value": "V(s)",
      "nextValue": "V(s′)",
      "gamma": "γ",
      "lambda": "λ",
      "nextAdvantage": "下一步优势",
      "terminated": "terminated",
      "truncated": "truncated"
    },
    "choices": [
      [
        "combined",
        "b = c = not (terminated or truncated)"
      ],
      [
        "terminated-only",
        "b = c = not terminated"
      ],
      [
        "split",
        "b = not terminated，c = not (terminated or truncated)"
      ]
    ],
    "metrics": {
      "bootstrap": "自举 b",
      "carry": "递推 c",
      "delta": "TD 残差 δ",
      "advantage": "优势 Â",
      "target": "价值目标"
    },
    "hint": "超时时要读本回合的真实后继 V(s′)。下一回合的优势应该开始新的递推。",
    "explanation": "两种掩码在超时处必须分开。把它们都设为 0 会漏掉后继价值。都设为 1 会让优势跨过 reset。",
    "change": "把 Python 命令的 --rule 改成 combined 或 terminated-only。比较各用例输出，再修复代码，运行全组边界检查。",
    "links": [
      [
        "五步 GAE 交互实验",
        "rl-lab.html"
      ],
      [
        "GAE 推导与采样字段",
        "rlrollout.html"
      ]
    ],
    "snippet": "def gae_mask(data, rule):\n    terminated, truncated = data[\"terminated\"], data[\"truncated\"]\n    episode_ended = terminated or truncated\n    bootstrap = int(not (episode_ended if rule == \"combined\" else terminated))\n    carry = int(not (terminated if rule == \"terminated-only\" else episode_ended))\n    delta = data[\"reward\"] + data[\"gamma\"] * bootstrap * data[\"nextValue\"] - data[\"value\"]\n    advantage = delta + data[\"gamma\"] * data[\"lambda\"] * carry * data[\"nextAdvantage\"]\n    return {\"answer\": advantage, \"bootstrap\": bootstrap, \"carry\": carry,\n            \"delta\": delta, \"advantage\": advantage, \"target\": data[\"value\"] + advantage}"
  },
  {
    "id": "tensor-stride",
    "track": "pt",
    "title": "从下标反推张量地址",
    "minutes": 10,
    "objective": "用 stride 和 storage_offset 核对 view 的实际元素位置。",
    "prompt": "从底层 storage 的第 0 个元素开始计数。下标是张量逻辑坐标，步长与起点都以元素为单位。",
    "question": "给定下标指向 storage 的第几个位置？请输入从 0 开始的偏移。",
    "fields": {
      "shape": "shape",
      "strides": "stride",
      "offset": "storage_offset",
      "index": "逻辑下标"
    },
    "metrics": {
      "offset": "元素偏移",
      "baseOffset": "视图起点"
    },
    "hint": "把各维下标乘对应 stride，求和后加 storage_offset。shape 用于判断下标范围。",
    "explanation": "转置改变 shape 与 stride 的对应关系。切片可以改变起点。stride 为 0 时，同一维上的不同下标会映射到同一块存储。",
    "change": "换到切片案例，在本地 PyTorch 打印 shape、stride()、storage_offset()，对比 x[index] 与未变形存储对应位置的值。",
    "links": [
      [
        "Tensor 布局与索引",
        "ptlayout.html"
      ],
      [
        "布局与 Warp 实验",
        "layout-lab.html"
      ]
    ],
    "snippet": "def tensor_stride(data, _rule):\n    offset = data[\"offset\"]\n    for index, stride in zip(data[\"index\"], data[\"strides\"]):\n        offset += index * stride\n    return {\"answer\": offset, \"offset\": offset, \"baseOffset\": data[\"offset\"]}"
  },
  {
    "id": "cuda-sector",
    "track": "cuda",
    "title": "逐 lane 核对 32 B 访存块",
    "minutes": 12,
    "objective": "按字节地址判断哪些内存块被同一条 warp 读指令触及。",
    "prompt": "每个 lane 访问一个元素，从对齐的基地址计算。第 i 个 lane 的首地址为 (offset + i × stride) × 元素字节数。",
    "question": "一共触及多少个不同的 32 B 块？",
    "fields": {
      "lanes": "lane 数",
      "stride": "相邻 lane 的步长（元素）",
      "offset": "起始偏移（元素）",
      "elementBytes": "每元素字节数",
      "sectorBytes": "每块字节数"
    },
    "metrics": {
      "sectors": "不同的块数",
      "uniqueBytes": "唯一读取字节数",
      "sectorBytes": "涉及的块总字节数"
    },
    "hint": "把各 lane 覆盖的字节地址分别整除 32，再对得到的块编号去重。",
    "explanation": "跨步读取可能覆盖更多的块。一个元素起始偏移也会改变块边界。这个模型计算地址覆盖范围，硬件实测还受缓存和架构影响。",
    "change": "保持 lane 和类型不变，把连续访问改为转置视图。记录块数，再用布局实验查同一个 lane 的地址。",
    "links": [
      [
        "逐 lane 布局实验",
        "layout-lab.html"
      ],
      [
        "CUDA 分块转置代码",
        "cudatranspose.html"
      ]
    ],
    "snippet": "def cuda_sector(data, _rule):\n    byte_count, sector_bytes = data[\"elementBytes\"], data[\"sectorBytes\"]\n    touched_bytes = set()\n    for lane in range(data[\"lanes\"]):\n        address = (data[\"offset\"] + lane * data[\"stride\"]) * byte_count\n        touched_bytes.update(range(address, address + byte_count))\n    sectors = {address // sector_bytes for address in touched_bytes}\n    return {\"answer\": len(sectors), \"sectors\": len(sectors), \"uniqueBytes\": len(touched_bytes),\n            \"sectorBytes\": len(sectors) * sector_bytes}"
  },
  {
    "id": "camera-projection",
    "track": "bev",
    "title": "投影点能否参与图像采样",
    "minutes": 10,
    "objective": "同时检查相机深度和像素边界。",
    "prompt": "给出的点已在相机坐标系中。使用针孔投影。这里沿用双相机实验的严格边界，0 < u < W 且 0 < v < H。",
    "question": "这一点应该被归入哪种投影状态？",
    "choices": [
      [
        "visible",
        "正深度且入画"
      ],
      [
        "outside",
        "正深度但出界"
      ],
      [
        "behind",
        "深度非正，剔除"
      ]
    ],
    "fields": {
      "point": "相机点 (x, y, z)",
      "intrinsics": "(fx, fy, cx, cy)",
      "size": "(宽, 高)"
    },
    "metrics": {
      "u": "横向像素 u",
      "v": "纵向像素 v",
      "depth": "相机深度 z"
    },
    "hint": "先判断 z 是否大于 0。通过后再投影，比较 u、v 与图像边界。",
    "explanation": "深度非正的点不能进入本例的针孔采样。正深度仅说明点在相机前方，仍需检查图像坐标。训练代码也要核对归一化的边界约定。",
    "change": "换到右边界案例，先把 x 减小 0.1，再按相同投影式检查像素变化。到双相机实验里比较同一参考点在两个视角的 mask。",
    "links": [
      [
        "双相机投影实验",
        "multiview.html"
      ],
      [
        "DETR3D 参考点采样",
        "detr3d.html"
      ]
    ],
    "snippet": "def camera_projection(data, _rule):\n    x, y, z = data[\"point\"]\n    if z <= 0:\n        return {\"answer\": \"behind\", \"u\": None, \"v\": None, \"depth\": z}\n    fx, fy, cx, cy = data[\"intrinsics\"]\n    width, height = data[\"size\"]\n    u = fx * x / z + cx\n    v = fy * y / z + cy\n    visible = 0 < u < width and 0 < v < height\n    return {\"answer\": \"visible\" if visible else \"outside\", \"u\": u, \"v\": v, \"depth\": z}"
  },
  {
    "id": "gaussian-alpha",
    "track": "slam",
    "title": "计算后层高斯的颜色权重",
    "minutes": 10,
    "objective": "追踪前层对透射率和后层贡献的影响。",
    "prompt": "从近到远合成两个高斯，初始透射率 T 为 1。每层贡献为当前 T × α，随后用 T × (1 − α) 更新透射率。",
    "question": "后层高斯实际乘在颜色上的权重是多少？",
    "fields": {
      "nearAlpha": "前层 α",
      "farAlpha": "后层 α"
    },
    "metrics": {
      "nearWeight": "前层权重",
      "farWeight": "后层权重",
      "transmittance": "剩余透射率"
    },
    "hint": "先更新经过前层后的透射率，再把这个值乘后层 α。",
    "explanation": "前层从完整透射率开始累积。越远的层使用经过所有前层衰减后的透射率。调换顺序会改变分配给各层颜色的权重。",
    "change": "交换相同的两层，在 Python 中核对后层权重，再用双相机高斯实验检查顺序对最终颜色的影响。",
    "links": [
      [
        "高斯光栅化",
        "gsraster.html"
      ],
      [
        "切换 Alpha 合成顺序",
        "slam-gs-lab.html"
      ]
    ],
    "snippet": "def gaussian_alpha(data, _rule):\n    near, far = data[\"nearAlpha\"], data[\"farAlpha\"]\n    far_weight = (1 - near) * far\n    return {\"answer\": far_weight, \"nearWeight\": near, \"farWeight\": far_weight,\n            \"transmittance\": (1 - near) * (1 - far)}"
  },
  {
    "id": "mean-flow",
    "track": "gen",
    "title": "一步回推中的平均速度",
    "minutes": 12,
    "objective": "用可手算路径对比平均速度一步更新与瞬时速度 Euler 步。",
    "prompt": "教学路径 z(t) = base + a·t²，任务是从 t 回推到 r。平均速度为 a·(t + r)，瞬时速度为 2·a·t。",
    "question": "用区间平均速度一步回推，z(r) 是多少？",
    "fields": {
      "base": "起点 base",
      "curvature": "二次项系数 a",
      "time": "当前 t",
      "targetTime": "目标 r"
    },
    "metrics": {
      "target": "平均速度所得 z(r)",
      "average": "区间平均速度",
      "instant": "t 处瞬时速度",
      "euler": "Euler 一步比较"
    },
    "hint": "从 z(t) 减去 (t − r) × 区间平均速度，注意时间方向。",
    "explanation": "在已知这条路径的例子里，平均速度精确对应区间位移。单个 Euler 步只使用端点瞬时速度。真实模型需要学习这个平均场，效果还要靠实验核对。",
    "change": "把区间缩短一半，记录 Euler 误差。在脚本中让二次项为负，预判逆向步进的位移方向。",
    "links": [
      [
        "MeanFlow 公式与源码",
        "meanflow.html"
      ],
      [
        "扩散与流路径实验",
        "lab.html#diffusion"
      ]
    ],
    "snippet": "def mean_flow(data, _rule):\n    base, curvature = data[\"base\"], data[\"curvature\"]\n    time, target_time = data[\"time\"], data[\"targetTime\"]\n    z_t = base + curvature * time**2\n    average = curvature * (time + target_time)\n    instant = 2 * curvature * time\n    gap = time - target_time\n    exact = z_t - gap * average\n    return {\"answer\": exact, \"target\": exact, \"average\": average, \"instant\": instant,\n            \"euler\": z_t - gap * instant}"
  },
  {
    "id": "detr-assignment",
    "track": "detect",
    "title": "给两个真值框分配预测槽",
    "minutes": 8,
    "objective": "比较逐次选最小值与全局一对一匹配的总成本。",
    "prompt": "A、B 各需一个槽。两列代价均按 q0、q1、q2 排列，两个目标不能共用一个槽。多解时展示索引字典序最小的一组。",
    "question": "合法指派的最小总代价是多少？",
    "fields": {
      "costA": "各槽匹配目标 A 的代价",
      "costB": "各槽匹配目标 B 的代价"
    },
    "metrics": {
      "qA": "分配给 A 的槽索引",
      "qB": "分配给 B 的槽索引",
      "total": "最小总代价"
    },
    "hint": "枚举 A 的三个候选槽，再从剩下的两个槽选 B。共六种合法情况。",
    "explanation": "比较每一组不同槽位的总成本。全局指派可以放弃一个局部最低值，给另一个目标留下更合适的槽。",
    "change": "把原案例的 costA[1] 从 1.2 改为 3，写下新的最优指派。在 Colab 用线性指派验证，再提高匹配时的框权重。",
    "links": [
      [
        "DETR 研读",
        "detr.html"
      ],
      [
        "DETR 匹配的 Colab 实验",
        "vision-labs.html#matching"
      ]
    ],
    "snippet": "total, qa, qb = min((ca + cb, i, j)\n    for i, ca in enumerate(data['costA'])\n    for j, cb in enumerate(data['costB']) if i != j)"
  },
  {
    "id": "bev-splat",
    "track": "bev",
    "title": "把射线权重累加到 BEV 格子",
    "minutes": 8,
    "objective": "用米制坐标核对栅格索引、边界和同格样本的权重和。",
    "prompt": "points 每项为 (x 米, y 米, 权重)。origin 为左下角，shape 为 (列数, 行数)，target 为 (列, 行)。索引从 0 开始，边界左闭右开。",
    "question": "目标格收到的总权重是多少？",
    "fields": {
      "origin": "原点 (x, y) / m",
      "cell": "每格边长 / m",
      "shape": "网格 (列数, 行数)",
      "points": "样本 (x, y, 权重)",
      "target": "目标格 (列, 行)"
    },
    "metrics": {
      "pooled": "目标格权重",
      "retained": "全网格保留权重",
      "outside": "网格外权重"
    },
    "hint": "先减去原点，再除以边长，向下取整。位于上界的索引已经越界。同格的多个样本要相加。",
    "explanation": "每个有效样本只累加到一个格子。网格内总权重加上丢弃的权重等于输入总权重。",
    "change": "把格子边长减半，并同步调整格数以保持米制范围相同。预测哪些点会分开，再到双相机 notebook 里核对。",
    "links": [
      [
        "Lift-Splat-Shoot 研读",
        "lss.html"
      ],
      [
        "双相机抬升的 Colab 实验",
        "vision-labs.html#lift"
      ]
    ],
    "snippet": "col, row = floor((x-ox)/cell), floor((y-oy)/cell)\nif 0 <= col < nx and 0 <= row < ny:\n    retained += weight\n    if [col, row] == target:\n        pooled += weight"
  }
];
