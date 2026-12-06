window.PAPER_PRACTICE_CASES = {
  "detr-assignment": [
    {"id":"counterexample","label":"贪心的反例","input":{"costA":[1,1.2,8],"costB":[2,100,3]},"expected":3.2},
    {"id":"same-slot","label":"两个目标都偏好 q0","input":{"costA":[1,2,5],"costB":[1,6,4]},"expected":3},
    {"id":"free-slot","label":"留下一个背景槽","input":{"costA":[8,0.5,6],"costB":[9,7,0.25]},"expected":0.75},
    {"id":"tie","label":"两种同成本指派","input":{"costA":[1,1,5],"costB":[1,1,4]},"expected":2}
  ],
  "bev-splat": [
    {"id":"collision","label":"两条射线落入同格","input":{"origin":[-2,0],"cell":1,"shape":[4,3],"points":[[-1.6,0.4,0.25],[-1.1,0.8,0.75],[0.2,0.4,0.5]],"target":[0,0]},"expected":1},
    {"id":"lower","label":"左边界与负坐标","input":{"origin":[-2,0],"cell":1,"shape":[4,3],"points":[[-2.01,0.1,3],[-2,0,0.5],[-1,0.3,2]],"target":[0,0]},"expected":0.5},
    {"id":"upper","label":"上界落在网格外","input":{"origin":[-2,0],"cell":1,"shape":[4,3],"points":[[2,2.9,3],[1.8,3,1],[1.5,2.5,0.75],[0,0,2]],"target":[3,2]},"expected":0.75},
    {"id":"resolution","label":"改成半米网格","input":{"origin":[0,0],"cell":0.5,"shape":[4,3],"points":[[0.51,1.1,0.2],[0.99,1.49,0.4],[0.5,0.99,0.8]],"target":[1,2]},"expected":0.6}
  ],
  "bellman": [
    {"id":"original","label":"γ=0.9 的基准","input":{"gamma":0.9,"probability":0.75,"prize":4,"immediate":2},"expected":"go"},
    {"id":"discount","label":"降低折扣","input":{"gamma":0.5,"probability":0.75,"prize":4,"immediate":2},"expected":"stop"},
    {"id":"equal","label":"提高成功概率","input":{"gamma":0.5,"probability":1,"prize":4,"immediate":2},"expected":"tie"},
    {"id":"chance","label":"换一个成功概率","input":{"gamma":0.75,"probability":0.5,"prize":4,"immediate":1},"expected":"go"}
  ],
  "dqn-target": [
    {"id":"timeout","label":"到达时间上限","input":{"reward":1,"gamma":0.9,"nextQ":[3,1],"currentQ":[0.4,1.8],"action":0,"terminated":false,"truncated":true},"expected":3.7},
    {"id":"terminal","label":"任务真正结束","input":{"reward":2,"gamma":0.9,"nextQ":[4,2],"currentQ":[1.3,0.8],"action":1,"terminated":true,"truncated":false},"expected":2},
    {"id":"continue","label":"下一状态的 Q 都是负值","input":{"reward":-0.5,"gamma":0.8,"nextQ":[-2,-1],"currentQ":[-1.5,-0.4],"action":0,"terminated":false,"truncated":false},"expected":-1.3},
    {"id":"both","label":"终止与截断同时标记","input":{"reward":-1,"gamma":0.95,"nextQ":[2,3],"currentQ":[2.1,0.7],"action":1,"terminated":true,"truncated":true},"expected":-1}
  ],
  "gae-mask": [
    {"id":"timeout","label":"超时之后进入新回合","input":{"reward":2,"value":3,"nextValue":4,"gamma":0.9,"lambda":0.8,"nextAdvantage":2.62,"terminated":false,"truncated":true},"expected":2.6},
    {"id":"terminal","label":"真正终止","input":{"reward":2,"value":3,"nextValue":4,"gamma":0.9,"lambda":0.8,"nextAdvantage":2.62,"terminated":true,"truncated":false},"expected":-1},
    {"id":"continue","label":"同一回合继续","input":{"reward":1,"value":2,"nextValue":3,"gamma":0.9,"lambda":0.8,"nextAdvantage":1.5,"terminated":false,"truncated":false},"expected":2.78},
    {"id":"both","label":"双标记边界","input":{"reward":1,"value":2,"nextValue":3,"gamma":0.8,"lambda":0.5,"nextAdvantage":2,"terminated":true,"truncated":true},"expected":-1}
  ],
  "tensor-stride": [
    {"id":"row","label":"连续二维张量","input":{"shape":[3,5],"strides":[5,1],"offset":0,"index":[2,3]},"expected":13},
    {"id":"transpose","label":"转置后的 view","input":{"shape":[5,3],"strides":[1,5],"offset":0,"index":[2,1]},"expected":7},
    {"id":"slice","label":"带 storage_offset 的切片","input":{"shape":[2,3],"strides":[6,1],"offset":7,"index":[1,2]},"expected":15},
    {"id":"expand","label":"广播产生零步长","input":{"shape":[3,4],"strides":[0,1],"offset":0,"index":[2,3]},"expected":3}
  ],
  "cuda-sector": [
    {"id":"row","label":"FP32 连续对齐读取","input":{"lanes":32,"stride":1,"offset":0,"elementBytes":4,"sectorBytes":32},"expected":4},
    {"id":"transpose","label":"FP32 转置视图跨步读取","input":{"lanes":32,"stride":64,"offset":0,"elementBytes":4,"sectorBytes":32},"expected":32},
    {"id":"unaligned","label":"FP16 偏一个元素","input":{"lanes":32,"stride":1,"offset":1,"elementBytes":2,"sectorBytes":32},"expected":3},
    {"id":"broadcast","label":"同一个 FP32 元素广播","input":{"lanes":32,"stride":0,"offset":0,"elementBytes":4,"sectorBytes":32},"expected":1}
  ],
  "camera-projection": [
    {"id":"visible","label":"前方左偏的点","input":{"point":[-1,0,5],"intrinsics":[400,400,320,180],"size":[640,360]},"expected":"visible"},
    {"id":"outside","label":"正深度与大横向坐标","input":{"point":[5,0,5],"intrinsics":[400,400,320,180],"size":[640,360]},"expected":"outside"},
    {"id":"behind","label":"位于相机后方","input":{"point":[1,0,-5],"intrinsics":[400,400,320,180],"size":[640,360]},"expected":"behind"},
    {"id":"edge","label":"恰好落在图像右边界","input":{"point":[4,0,5],"intrinsics":[400,400,320,180],"size":[640,360]},"expected":"outside"}
  ],
  "gaussian-alpha": [
    {"id":"front-first","label":"前层先消耗透射率","input":{"nearAlpha":0.6,"farAlpha":0.5},"expected":0.2},
    {"id":"swap","label":"交换两个高斯的位置","input":{"nearAlpha":0.5,"farAlpha":0.6},"expected":0.3},
    {"id":"transparent","label":"前层完全透明","input":{"nearAlpha":0,"farAlpha":0.7},"expected":0.7},
    {"id":"opaque","label":"前层完全不透明","input":{"nearAlpha":1,"farAlpha":0.8},"expected":0}
  ],
  "mean-flow": [
    {"id":"half","label":"从 t=1 向 r=0.5 回推","input":{"base":1,"curvature":1,"time":1,"targetTime":0.5},"expected":1.25},
    {"id":"origin","label":"同一路径回到 r=0","input":{"base":1,"curvature":1,"time":1,"targetTime":0},"expected":1},
    {"id":"reverse","label":"曲率符号反转","input":{"base":2,"curvature":-0.5,"time":1,"targetTime":0.5},"expected":1.875},
    {"id":"shorter","label":"从 t=0.75 回到 r=0.25","input":{"base":1,"curvature":2,"time":0.75,"targetTime":0.25},"expected":1.125}
  ]
};
