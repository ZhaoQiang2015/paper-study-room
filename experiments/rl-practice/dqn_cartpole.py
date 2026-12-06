"""Train a small DQN on CartPole-v1 using Gymnasium and PyTorch."""

from contextlib import closing
from copy import deepcopy
from random import Random
from typing import NamedTuple

import gymnasium as gym
import numpy as np
import torch
from torch import nn
from torch.nn import functional as F

from cartpole_common import ENV_ID, SETTINGS, print_report, run_options


class Transition(NamedTuple):
    obs: np.ndarray
    action: int
    reward: float
    next_obs: np.ndarray
    terminated: bool
    truncated: bool


class ReplayBuffer:
    def __init__(self, capacity):
        self.capacity = capacity
        self.items = []
        self.position = 0

    def append(self, transition):
        if len(self.items) < self.capacity:
            self.items.append(transition)
        else:
            self.items[self.position] = transition
        self.position = (self.position + 1) % self.capacity

    def sample(self, count, rng):
        return rng.sample(self.items, count)


def make_network(obs_size, num_actions):
    width = SETTINGS.hidden_width
    return nn.Sequential(
        nn.Linear(obs_size, width), nn.ReLU(),
        nn.Linear(width, width), nn.ReLU(),
        nn.Linear(width, num_actions),
    )


def epsilon_at(step, budget):
    fraction = min(1.0, step / (SETTINGS.exploration_fraction * budget))
    return 1.0 + fraction * (SETTINGS.final_epsilon - 1.0)


def td_target(rewards, next_values, terminated):
    continuation = torch.where(terminated, torch.zeros_like(next_values), next_values)
    return rewards + SETTINGS.gamma * continuation


def optimize(online, target, optimizer, batch, trace=False):
    # The batch holds B independent replay rows. The flag only marks true termination.
    obs, actions, rewards, next_obs, terminated, truncated = zip(*batch)
    obs_batch = torch.as_tensor(np.stack(obs), dtype=torch.float32)
    next_obs_batch = torch.as_tensor(np.stack(next_obs), dtype=torch.float32)
    action_batch = torch.as_tensor(actions, dtype=torch.long).unsqueeze(1)
    reward_batch = torch.as_tensor(rewards, dtype=torch.float32)
    end_batch = torch.as_tensor(terminated, dtype=torch.bool)

    q_all = online(obs_batch)  # [B, 2]
    chosen_q = q_all.gather(1, action_batch).squeeze(1)  # [B]
    with torch.no_grad():
        next_values = target(next_obs_batch).amax(dim=1)
        target_q = td_target(reward_batch, next_values, end_batch)
    loss = F.smooth_l1_loss(chosen_q, target_q)

    optimizer.zero_grad(set_to_none=True)
    loss.backward()
    nn.utils.clip_grad_norm_(online.parameters(), SETTINGS.max_grad_norm)
    optimizer.step()

    diagnostics = None
    if trace:
        diagnostics = {
            "shapes": {
                "obs": list(obs_batch.shape),
                "all_q": list(q_all.shape),
                "action_indices": list(action_batch.shape),
                "prediction": list(chosen_q.shape),
                "target": list(target_q.shape),
            },
            "first_row": {
                "action": actions[0],
                "reward": rewards[0],
                "terminated": terminated[0],
                "truncated": truncated[0],
                "prediction": chosen_q[0].item(),
                "next_max_q": next_values[0].item(),
                "target": target_q[0].item(),
            },
        }
    return loss.item(), diagnostics


@torch.inference_mode()
def greedy_action(network, obs):
    observation = torch.as_tensor(obs, dtype=torch.float32).unsqueeze(0)
    return int(network(observation).argmax(dim=1).item())


def train(args):
    torch.set_num_threads(1)
    torch.manual_seed(args.seed)
    rng = Random(args.seed)
    replay = ReplayBuffer(SETTINGS.buffer_size)
    updates = 0
    last_loss = None
    first_update = None

    with closing(gym.make(ENV_ID)) as env:
        obs, _ = env.reset(seed=args.seed)
        num_actions = int(env.action_space.n)
        online = make_network(env.observation_space.shape[0], num_actions)
        target = deepcopy(online).eval()
        optimizer = torch.optim.Adam(online.parameters(), lr=SETTINGS.learning_rate)

        for step in range(1, args.steps + 1):
            # Early collection is uniform. After warm-up use epsilon-greedy.
            epsilon = epsilon_at(step - 1, args.steps)
            if step <= SETTINGS.learning_starts or rng.random() < epsilon:
                action = rng.randrange(num_actions)
            else:
                action = greedy_action(online, obs)
            next_obs, reward, terminated, truncated, _ = env.step(action)

            replay.append(Transition(
                obs.copy(), action, float(reward), next_obs.copy(), bool(terminated), bool(truncated)
            ))
            obs = next_obs
            if terminated or truncated:
                obs, _ = env.reset()

            if step % SETTINGS.target_interval == 0:
                target.load_state_dict(online.state_dict())
            if step > SETTINGS.learning_starts and step % SETTINGS.train_frequency == 0:
                batch = replay.sample(SETTINGS.batch_size, rng)
                last_loss, diagnostics = optimize(online, target, optimizer, batch, trace=updates == 0)
                if diagnostics is not None:
                    first_update = {"env_step": step, **diagnostics}
                updates += 1

    training = {"optimizer_steps": updates, "last_loss": last_loss, "first_update": first_update}
    return online.eval(), training


def main():
    args = run_options(__doc__)
    network, training = train(args)
    print_report(
        "PyTorch DQN", args, args.steps, lambda obs: greedy_action(network, obs),
        ("gymnasium", "numpy", "torch"), training,
    )


if __name__ == "__main__":
    main()
