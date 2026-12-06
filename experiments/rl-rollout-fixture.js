window.RL_ROLLOUT_FIXTURE = {
  "gamma": 0.9,
  "lambda": 0.8,
  "steps": [
    {"state": "A", "nextState": "B", "reward": 1, "value": 1, "nextValue": 2, "end": "continue"},
    {"state": "B", "nextState": "C", "reward": 0, "value": 2, "nextValue": 3, "end": "continue"},
    {"state": "C", "nextState": "D", "reward": 2, "value": 3, "nextValue": 4, "end": "boundary"},
    {"state": "X", "nextState": "Y", "reward": -1, "value": -2, "nextValue": 1, "end": "continue"},
    {"state": "Y", "nextState": "Z", "reward": 2, "value": 1, "nextValue": 5, "end": "terminated"}
  ]
};
