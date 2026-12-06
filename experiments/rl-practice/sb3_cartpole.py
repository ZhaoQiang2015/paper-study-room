"""Run the Stable-Baselines3 DQN baseline on the paired CartPole evaluation."""

from contextlib import closing

import gymnasium as gym
import torch
from stable_baselines3 import DQN

from cartpole_common import ENV_ID, SETTINGS, print_report, run_options


def main():
    args = run_options(__doc__)
    torch.set_num_threads(1)
    with closing(gym.make(ENV_ID)) as env:
        model = DQN(
            "MlpPolicy",
            env,
            seed=args.seed,
            device="cpu",
            gamma=SETTINGS.gamma,
            learning_rate=SETTINGS.learning_rate,
            buffer_size=SETTINGS.buffer_size,
            batch_size=SETTINGS.batch_size,
            learning_starts=SETTINGS.learning_starts,
            train_freq=(SETTINGS.train_frequency, "step"),
            gradient_steps=1,
            target_update_interval=SETTINGS.target_interval,
            exploration_fraction=SETTINGS.exploration_fraction,
            exploration_initial_eps=1.0,
            exploration_final_eps=SETTINGS.final_epsilon,
            max_grad_norm=SETTINGS.max_grad_norm,
            policy_kwargs={"net_arch": [SETTINGS.hidden_width] * 2},
            verbose=0,
        )
        model.learn(total_timesteps=args.steps)
        print_report(
            "Stable-Baselines3 DQN", args, model.num_timesteps,
            lambda obs: int(model.predict(obs, deterministic=True)[0].item()),
            ("gymnasium", "torch", "stable-baselines3"),
        )


if __name__ == "__main__":
    main()
