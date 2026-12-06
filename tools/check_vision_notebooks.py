"""Execute notebook code cells top to bottom in fresh namespaces and validate outputs."""
import argparse
import json
import os
import tempfile
from pathlib import Path
import nbformat

root = Path(__file__).resolve().parents[1]
web = root / "dist" if (root / "dist/index.html").is_file() else root
parser = argparse.ArgumentParser()
parser.add_argument("--pick", default="*")
parser.add_argument("--full", action="store_true")
parser.add_argument("--export-figures", type=Path)
parser.add_argument("--coco", action="store_true")
parser.add_argument("--point-fixture", action="store_true")
args = parser.parse_args()
if args.export_figures:
    args.export_figures = args.export_figures.resolve()
    args.export_figures.mkdir(exist_ok=True, parents=True)
files = sorted((web / "experiments/vision").glob(args.pick + ".ipynb"))
assert files, args.pick
with tempfile.TemporaryDirectory() as work:
    os.environ["MPLBACKEND"] = "Agg"
    os.environ["MPLCONFIGDIR"] = work
    os.environ["XDG_CACHE_HOME"] = work
    os.chdir(work)
    import matplotlib.pyplot as plt
    for path in files:
        nb = nbformat.read(path, as_version=4)
        nbformat.validate(nb)
        ns = {"__name__": "__main__"}
        figures = []
        def record():
            figures.append(len(figures) + 1)
            if args.export_figures and len(figures)==1:
                plt.gcf().savefig(args.export_figures / (path.stem + ".png"), dpi=110, bbox_inches="tight")
        plt.show = record
        for i, cell in enumerate(nb.cells):
            if cell.cell_type == "code":
                source = cell.source
                if args.full:
                    source = source.replace('MODE = "quick"', 'MODE = "full"')
                if args.coco:
                    source = source.replace('RUN_COCO = False','RUN_COCO = True')
                if args.point_fixture and path.name.startswith("04") and 'POINT_FILE = ""' in source:
                    import numpy as np
                    np.asarray([[5,-2,-1,0.5],[8,2,.2,.4],[8,2,4,.8]],dtype="<f4").tofile("fixture.bin")
                    source = source.replace('POINT_FILE = ""','POINT_FILE = "fixture.bin"')
                exec(compile(source, f"{path.name}#{i}", "exec"), ns)
        ns["plt"].close("all")
        assert figures
        report, = Path(".").glob(path.name[:2] + "-*.json")
        data = json.loads(report.read_text())
        if path.name[:2] == "02":
            assert data["after"]["mean_iou"] > data["before"]["mean_iou"] + .15, data
            if args.coco:
                assert ns["counts"]["0.3"] >= 1
        if path.name[:2]=="04" and args.point_fixture:
            assert ns["counts"].sum().item()==2
        print("PASS", path.name, flush=True)
