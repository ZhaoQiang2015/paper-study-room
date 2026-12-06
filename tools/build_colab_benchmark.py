"""Build a GPU-only Colab comparison from experiment 02's teaching notebook."""
import hashlib
import json


def build_benchmark(original):
    nb = json.loads(original.read_text(encoding="utf-8"))
    digest = hashlib.sha256(original.read_bytes()).hexdigest()
    chunks = []
    for cell in nb["cells"]:
        if cell["cell_type"] != "code":
            continue
        code = "".join(cell["source"])
        chunks.append(code)
        if 'save_metrics("02-detector.json"' in code:
            break
    else:
        raise ValueError("Missing training report cell")
    program = "\n\n".join(chunks)
    assert program.count('MODE = "quick"') == 1 and '"""' not in program
    program = program.replace('MODE = "quick"', 'import sys\nMODE = sys.argv[1]')
    intro = """# 实验 02 · 在同一台 Colab GPU 上对比 quick 与 full

运行“全部运行”即可。必须使用 Google Colab 的 NVIDIA GPU，CPU 不会被记录为 GPU 数据。每种模式在一个全新的 Python 子进程里运行一次，使用相同的模型、随机种子与 128 张验证图像。比较的是两套训练配置，步数和批大小均有变化。

耗时是两次 CUDA 同步之间的训练墙钟时间，包含造训练数据、传输和参数更新。显存取训练窗口中 PyTorch 张量的峰值分配量（MiB）。两项均排除随后的验证与绘图。验证指标为每图一个预测框的平均 IoU。完成后下载 JSON，并断开和删除当前运行时。"""
    setup = """import datetime, hashlib, json, os, subprocess, sys, tempfile
from pathlib import Path
import google.colab
import torch
assert torch.cuda.is_available(), "请在 Colab 选择 GPU 运行时后再运行；不会用 CPU 填写 GPU 数据。"
print("Colab GPU", torch.cuda.get_device_name(0), "· PyTorch", torch.__version__, "· CUDA", torch.version.cuda)
"""
    execute = '''rows = []
start = datetime.datetime.now(datetime.timezone.utc).isoformat()
with tempfile.TemporaryDirectory(prefix="paper-study-02-") as tmp:
    script = Path(tmp)/"train.py"
    script.write_text(TRAINING_CODE, encoding="utf-8")
    for mode in ("quick","full"):
        folder = Path(tmp)/mode
        folder.mkdir()
        print("开始", mode, flush=True)
        run = subprocess.run([sys.executable, str(script), mode], cwd=folder,
            env={**os.environ, "MPLBACKEND":"Agg"}, text=True, capture_output=True)
        if run.returncode:
            raise RuntimeError(run.stderr[-3000:])
        row = json.loads((folder/"02-detector.json").read_text())
        assert row["mode"]==mode and row["device"]=="cuda" and row["peak_allocated_mib"]>0
        assert 0 <= row["after"]["mean_iou"] <= 1 and row["training_seconds"]>0
        rows.append(row)
        print(mode, row["training_seconds"], "s |", row["peak_allocated_mib"], "MiB | mean IoU", row["after"]["mean_iou"], flush=True)
assert rows[0]["gpu_name"]==rows[1]["gpu_name"] and rows[0]["validation_sha256"]==rows[1]["validation_sha256"]
assert [(r["steps"],r["batch"],r["images_in_eval"]) for r in rows]==[(110,32,128),(450,64,128)]
report = dict(schema=1, runtime="Google Colab", started_utc=start,
              completed_utc=datetime.datetime.now(datetime.timezone.utc).isoformat(),
              notebook_sha256=NOTEBOOK_SHA256, runs=rows)
out = Path("paper-study-02-colab-gpu.json")
out.write_text(json.dumps(report, ensure_ascii=False, indent=2)+chr(10), encoding="utf-8")
print("PAPER_STUDY_GPU_RESULT",json.dumps(report,ensure_ascii=False))
'''
    cells = [("markdown",intro), ("code",setup),
             ("markdown","## 实验 02 的训练代码\n下面的代码从主笔记自动提取，只将模式改为命令行参数。"),
             ("code",f'NOTEBOOK_SHA256 = "{digest}"\nTRAINING_CODE = r"""{program}"""'),
             ("markdown","## 顺序运行，输出计时、显存与验证结果\n每次重新初始化模型和优化器，两个模式的 CUDA 分配器互不继承。"),
             ("code",execute)]
    nb["cells"] = []
    for i,(kind,body) in enumerate(cells):
        if kind=="code":
            compile(body,"bench","exec")
        cell = {"cell_type":kind, "id":f"gpu-bench-{i}", "metadata":{}, "source":body.strip().splitlines(keepends=True)}
        if kind=="code":
            cell.update(execution_count=None,outputs=[])
        nb["cells"].append(cell)
    target = original.parent / "benchmarks/02-quick-full.ipynb"
    target.parent.mkdir(parents=True, exist_ok=True)
    nb["metadata"].update(accelerator="GPU", colab={"name":target.name,"gpuType":"T4","provenance":[]})
    target.write_text(json.dumps(nb,ensure_ascii=False,indent=1)+"\n",encoding="utf-8")
    return target
