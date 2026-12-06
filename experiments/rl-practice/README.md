# 强化学习基础与代码实战

从站点的 app 目录运行下列命令。两步 MDP 只使用 Python 标准库。

    python3 experiments/rl-practice/tiny_mdp.py

基准输出中的 V(P)=3、V(S)=2.35 和 Q(S,go)=2.7 可以手算。默认训练 8000 个回合，seed=7 时 Q-learning 学到的 go 约为 2.711，贪心动作选 go。

## CartPole 的两种 DQN

示例使用 CPU 和一个环境实例。依赖文件固定了 Gymnasium 1.2.0、PyTorch 2.8.0 与 Stable-Baselines3 2.7.0 的主包版本。建议使用 Python 3.11 或 3.12。macOS 可按下列方式创建项目虚拟环境并安装。

    cd experiments/rl-practice
    python3.11 -m venv .venv
    source .venv/bin/activate
    python -m pip install -r requirements.txt

用短预算检查采样、目标网络更新和评估入口。

    python dqn_cartpole.py --steps 1024 --eval-episodes 2
    python sb3_cartpole.py --steps 1024 --eval-episodes 2

PyTorch 版预期在第 504 个环境步首次更新，1024 步内执行 131 次优化。检查 JSON 的 training.first_update.shapes。第一批观测为 [64,4]，两个动作的 Q 为 [64,2]，索引为 [64,1]，选定预测和目标均为 [64]。

对照训练使用相同的环境、评估种子和主要超参数。

    python dqn_cartpole.py --steps 20000 --seed 7 --eval-episodes 10 --eval-seed 10000
    python sb3_cartpole.py --steps 20000 --seed 7 --eval-episodes 10 --eval-seed 10000

读取 actual_env_steps、random_eval 和 greedy_eval。默认短预算用于验证代码路径，成绩随训练种子与运行环境变化。两种实现的初始化、采样和更新细节也会影响结果。比较算法时对多个训练种子重复运行，并保留逐回合得分。

## 按函数读

- tiny_mdp.py 的 evaluate_fixed_policy 用概率表求期望。q_learning 从同一概率表采样，每次更新一个状态动作项。
- dqn_cartpole.py 的 train 收集单环境转移，optimize 采样后用 gather 选取动作 Q，并用目标网络构造 TD 目标。
- sb3_cartpole.py 用匹配的主参数配置公开 DQN API。用 model.num_timesteps 区分请求的步数和实际收集的步数。
- cartpole_common.py 的 evaluate 单独创建评估环境，按同一组种子比较均匀随机策略与贪心策略。
