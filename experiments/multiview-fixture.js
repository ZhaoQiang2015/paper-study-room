window.MULTIVIEW_FIXTURE = {
  "image": {"width": 640, "height": 360, "fx": 400, "fy": 400, "cx": 320, "cy": 180},
  "epsilon": 0.00001,
  "cameras": [
    {"id": "front", "name": "前相机", "center": [0, 0, 1.5], "cos_sin": [1, 0]},
    {"id": "left", "name": "左前相机", "center": [1, 0.5, 1.5], "cos_sin": [0.8, 0.6]}
  ],
  "queries": [
    {"id": "P0", "point": [8, 2, 0.5]},
    {"id": "P1", "point": [6, -3, 1.5]},
    {"id": "P2", "point": [4, 5, 1.5]},
    {"id": "P3", "point": [-3, 0, 1.5]},
    {"id": "P4", "point": [5, 4, 1.5]}
  ],
  "depths": [2, 4, 6.5, 8, 12],
  "heights": [0, 0.5, 1.5, 5],
  "pillars": [
    {"id": "A", "xy": [8, 2]},
    {"id": "B", "xy": [4, 5]}
  ],
  "roi": {"min": [0, -8, 0], "max": [16, 8, 5]}
};
