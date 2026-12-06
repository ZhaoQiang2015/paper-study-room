"""Shared settings and evaluation for the two CartPole DQN examples."""

import argparse
import json
from contextlib import closing
from dataclasses import asdict, dataclass
from importlib.metadata import version
from random import Random
from statistics import fmean, pstdev

import gymnasium as gym


ENV_ID = "CartPole-v1"


@dataclass(frozen=True)
class DQNSettings:
    gamma: float = 0.99
    learning_rate: float = 0.001
    buffer_size: int = 25_000
    batch_size: int = 64
    learning_starts: int = 500
    train_frequency: int = 4
    target_interval: int = 500
    hidden_width: int = 64
    exploration_fraction: float = 0.35
    final_epsilon: float = 0.05
    max_grad_norm: float = 10.0


SETTINGS = DQNSettings()


def run_options(description):
    parser = argparse.ArgumentParser(description=description)
    parser.add_argument("--steps", type=int, default=20_000)
    parser.add_argument("--seed", type=int, default=7)
    parser.add_argument("--eval-episodes", type=int, default=10)
    parser.add_argument("--eval-seed", type=int, default=10_000)
    args = parser.parse_args()
    if args.steps < 1 or args.eval_episodes < 1:
        parser.error("--steps and --eval-episodes must be positive")
    if not 0 <= args.seed < 2**32 or args.eval_seed < 0:
        parser.error("use a training seed in [0, 2**32) and a nonnegative eval seed")
    return args


def evaluate(select_action, seeds, policy_seed=None):
    returns = []
    with closing(gym.make(ENV_ID)) as env:
        for seed in seeds:
            obs, _ = env.reset(seed=seed)
            if policy_seed is not None:
                policy_seed(seed)
            episode_return = 0.0
            while True:
                obs, reward, terminated, truncated, _ = env.step(select_action(obs))
                episode_return += float(reward)
                if terminated or truncated:
                    break
            returns.append(episode_return)
    return {
        "seeds": seeds,
        "returns": returns,
        "mean": fmean(returns),
        "std": pstdev(returns),
    }


def print_report(algorithm, args, env_steps, select_action, library_names, training=None):
    seeds = list(range(args.eval_seed, args.eval_seed + args.eval_episodes))
    random_policy = Random()
    report = {
        "algorithm": algorithm,
        "environment": ENV_ID,
        "versions": {name: version(name) for name in library_names},
        "train_seed": args.seed,
        "requested_env_steps": args.steps,
        "actual_env_steps": env_steps,
        "settings": asdict(SETTINGS),
        "random_eval": evaluate(lambda _: random_policy.randrange(2), seeds, random_policy.seed),
        "greedy_eval": evaluate(select_action, seeds),
    }
    if training is not None:
        report["training"] = training
    print(json.dumps(report, indent=2))
