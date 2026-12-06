window.SLAM_GS_FIXTURE = {
  "near": 0.1,
  "eps2d": 0.3,
  "cutoff": 3,
  "background": [0, 0, 0],
  "gaussians": [
    {"id": "A", "center": [5, 1, 1.5], "covariance": [[0.04, 0, 0], [0, 0.16, 0.06], [0, 0.06, 0.09]],
     "opacity": 0.6, "color": [1, 0.25, 0.10]},
    {"id": "B", "center": [8, 1.6, 1.5], "covariance": [[0.09, 0, 0], [0, 0.12, -0.04], [0, -0.04, 0.36]],
     "opacity": 0.5, "color": [0.15, 0.65, 1]},
    {"id": "C", "center": [-2, 0, 1.5], "covariance": [[0.09, 0, 0], [0, 0.09, 0], [0, 0, 0.09]],
     "opacity": 0.5, "color": [0.6, 0.97, 0.4]}
  ]
};
