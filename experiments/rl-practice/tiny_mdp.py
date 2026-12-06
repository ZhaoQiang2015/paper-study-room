"""Exact Bellman evaluation and sampled Q-learning on the same two-state MDP."""

import argparse
import json
import math
from random import Random


GAMMA = 0.9
# Each outcome is (probability, next state, reward, terminated).
OUTCOMES = {
    ("S", "stop"): ((1.0, "end", 2.0, True),),
    ("S", "go"): ((1.0, "P", 0.0, False),),
    ("P", "finish"): ((0.75, "end", 4.0, True), (0.25, "end", 0.0, True)),
}
ACTIONS = {"S": ("stop", "go"), "P": ("finish",)}
POLICY = {"S": {"stop": 0.5, "go": 0.5}, "P": {"finish": 1.0}}


def td_target(reward, next_value, terminated, gamma=GAMMA):
    return reward if terminated else reward + gamma * next_value


def expected_q(state, action, values):
    return sum(
        probability * td_target(reward, values.get(next_state, 0.0), terminated)
        for probability, next_state, reward, terminated in OUTCOMES[state, action]
    )


def evaluate_fixed_policy():
    values = {"end": 0.0}
    # In this acyclic example all successors of P are terminal.
    for state in ("P", "S"):
        values[state] = sum(
            probability * expected_q(state, action, values)
            for action, probability in POLICY[state].items()
        )
    q_values = {
        state: {action: expected_q(state, action, values) for action in actions}
        for state, actions in ACTIONS.items()
    }
    advantages = {
        state: {action: value - values[state] for action, value in values_at_state.items()}
        for state, values_at_state in q_values.items()
    }
    return {"V": values, "Q": q_values, "A": advantages}


def q_learning(episodes, seed):
    rng = Random(seed)
    q_values = {key: 0.0 for key in OUTCOMES}
    visits = dict.fromkeys(OUTCOMES, 0)

    for _ in range(episodes):
        state = "S"
        while state != "end":
            actions = ACTIONS[state]
            if rng.random() < 0.2:
                action = rng.choice(actions)
            else:
                action = max(actions, key=lambda a: q_values[state, a])
            key = state, action
            outcomes = OUTCOMES[key]
            _, next_state, reward, terminated = rng.choices(
                outcomes, weights=[row[0] for row in outcomes]
            )[0]
            next_value = 0.0 if terminated else max(
                q_values[next_state, a] for a in ACTIONS[next_state]
            )
            target = td_target(reward, next_value, terminated)
            visits[key] += 1
            alpha = visits[key] ** -0.65
            q_values[key] += alpha * (target - q_values[key])
            state = next_state

    return {
        state: {action: q_values[state, action] for action in actions}
        for state, actions in ACTIONS.items()
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--episodes", type=int, default=8000)
    parser.add_argument("--seed", type=int, default=7)
    args = parser.parse_args()
    if args.episodes < 0:
        parser.error("--episodes must be nonnegative")

    exact = evaluate_fixed_policy()
    assert math.isclose(exact["V"]["S"], 2.35)
    assert math.isclose(exact["Q"]["S"]["go"], 2.7)
    assert math.isclose(sum(POLICY["S"][a] * exact["A"]["S"][a] for a in ACTIONS["S"]), 0.0, abs_tol=1e-12)

    learned = q_learning(args.episodes, args.seed)
    report = {
        "gamma": GAMMA,
        "fixed_policy": exact,
        "q_learning": {
            "episodes": args.episodes,
            "seed": args.seed,
            "Q": learned,
            "greedy_at_S": max(ACTIONS["S"], key=learned["S"].get),
        },
    }
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
