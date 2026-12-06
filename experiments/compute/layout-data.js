window.COMPUTE_LAYOUT = {
  "warpSize": 32,
  "sectorBytes": 32,
  "layouts": [
    {"id": "row", "name": "连续行", "shape": [32, 64], "strides": [64, 1]},
    {"id": "view", "name": "转置视图", "shape": [64, 32], "strides": [1, 64]},
    {"id": "copy", "name": "连续转置副本", "shape": [64, 32], "strides": [32, 1]},
    {"id": "expand", "name": "广播视图", "shape": [32, 64], "strides": [64, 0]}
  ]
};
