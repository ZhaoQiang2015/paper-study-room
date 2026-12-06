"""Build self-contained Colab notebooks from reviewable cell sources. Python 3.9+."""
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "dist" if (ROOT / "dist/index.html").is_file() else ROOT
OUT = WEB / "experiments/vision"
SETUP = """from pathlib import Path
import json, math, time
import numpy as np
import matplotlib.pyplot as plt
import torch

SEED = 17
torch.manual_seed(SEED)
np.random.seed(SEED)
device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
if device.type == "cpu":
    torch.set_num_threads(min(torch.get_num_threads(), 4))
print("PyTorch", torch.__version__, "·", device,
      torch.cuda.get_device_name(0) if device.type == "cuda" else "CPU 可运行全部默认单元")

def save_metrics(filename, values):
    report = dict(seed=SEED, device=str(device), torch_version=str(torch.__version__), **values)
    Path(filename).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(filename, report)
"""


def build(src):
    parts = re.split(r"^# %% \[(markdown|code|setup)\]\s*$", src.read_text(), flags=re.M)
    assert not parts[0].strip()
    cells = []
    for i in range(1, len(parts), 2):
        kind, body = parts[i:i + 2]
        if kind == "setup":
            kind, body = "code", SETUP
        body = body.strip("\n")
        assert body and (kind != "code" or compile(body, str(src), "exec"))
        cell = {"cell_type": kind, "id": hashlib.sha256((src.stem + str(i)).encode()).hexdigest()[:12],
                "metadata": {}, "source": body.splitlines(keepends=True)}
        if kind == "code":
            cell.update(execution_count=None, outputs=[])
        cells.append(cell)
    return {"cells": cells, "metadata": {"kernelspec": {"display_name": "Python 3", "name": "python3",
             "language": "python"}, "language_info": {"name": "python"}, "colab": {"provenance": [],
             "name": src.stem + ".ipynb"}}, "nbformat": 4, "nbformat_minor": 5}


if __name__ == "__main__":
    OUT.mkdir(parents=True, exist_ok=True)
    for src in sorted((ROOT / "tools/vision-src").glob("*.cells")):
        dest = OUT / (src.stem + ".ipynb")
        dest.write_text(json.dumps(build(src), ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(dest.name)
    from build_colab_benchmark import build_benchmark
    bench = build_benchmark(OUT / "02-train-detector.ipynb")
    print(bench.name)
