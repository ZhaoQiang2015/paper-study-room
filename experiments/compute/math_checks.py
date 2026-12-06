"""Exact address and arithmetic checks. Python 3.9+, standard library only."""

import argparse
import json
from math import exp, isclose
from pathlib import Path


def layout_cases():
    source = Path(__file__).with_name("layout-data.js").read_text(encoding="utf-8")
    fixture = json.loads(source.split("=", 1)[1].strip().removesuffix(";"))
    for width in (4, 2):
        for offset in (0, 1):
            for layout in fixture["layouts"]:
                # With row fixed at zero, only the column stride varies.
                addresses = [(offset + lane * layout["strides"][1]) * width
                             for lane in range(fixture["warpSize"])]
                byte_addresses = {a + b for a in addresses for b in range(width)}
                sectors = sorted({b // fixture["sectorBytes"] for b in byte_addresses})
                yield {
                    "layout": layout["id"], "width": width, "offset": offset,
                    "addresses": addresses, "sectors": sectors,
                    "unique_bytes": len(byte_addresses),
                }


def softmax_summary(scores, values):
    peak = max(scores)
    weights = [exp(score - peak) for score in scores]
    return peak, sum(weights), sum(w * v for w, v in zip(weights, values))


def merge_softmax(left, right):
    left_peak, left_mass, left_value = left
    right_peak, right_mass, right_value = right
    peak = max(left_peak, right_peak)
    a = exp(left_peak - peak)
    b = exp(right_peak - peak)
    return peak, a * left_mass + b * right_mass, a * left_value + b * right_value


def tiled_transpose(rows, cols, tile=32):
    # An integer input marks every original position uniquely.
    output = [None] * (rows * cols)
    for row_base in range(0, rows, tile):
        for col_base in range(0, cols, tile):
            shared = [[None] * tile for _ in range(tile)]
            for y in range(min(tile, rows - row_base)):
                for x in range(min(tile, cols - col_base)):
                    shared[y][x] = (row_base + y) * cols + col_base + x
            for y in range(min(tile, cols - col_base)):
                for x in range(min(tile, rows - row_base)):
                    dst = (col_base + y) * rows + row_base + x
                    output[dst] = shared[x][y]
    return output


def check_math():
    cases = list(layout_cases())
    expected = [(4, 32, 4, 1), (5, 32, 5, 1), (2, 32, 2, 1), (3, 32, 3, 1)]
    assert [len(case["sectors"]) for case in cases] == [x for group in expected for x in group]
    assert cases[3]["unique_bytes"] == 4
    print("FP32 对齐行 / 转置视图 / 连续转置 / 广播的 sector 数为", *expected[0])

    jacobian = ((4, 3), (1, 2))
    v, u = (1, -1), (1, 2)
    jvp = tuple(sum(a * b for a, b in zip(row, v)) for row in jacobian)
    vjp = tuple(sum(a * b for a, b in zip(col, u)) for col in zip(*jacobian))
    assert (jvp, vjp) == ((1, -1), (6, 7))
    assert sum(a * b for a, b in zip(u, jvp)) == sum(a * b for a, b in zip(v, vjp)) == -1
    print("Jv =", jvp, "Jᵀu =", vjp)

    scores, values = [1000, 1001, 999], [2, 4, 8]
    _, denominator, numerator = softmax_summary(scores, values)
    reference = numerator / denominator
    for split in (1, 2):
        a = softmax_summary(scores[:split], values[:split])
        b = softmax_summary(scores[split:], values[split:])
        _, mass, value = merge_softmax(a, b)
        assert isclose(value / mass, reference, rel_tol=1e-14)
    print(f"稳定 softmax 的加权结果 {reference:.8f}")

    items = [1, 2, 3, 4, 5]
    per_item = [4 * x * x for x in items]
    full = sum(per_item) / len(items)
    merged = sum(per_item[:2]) / len(items) + sum(per_item[2:]) / len(items)
    naive = (sum(per_item[:2]) / 2 + sum(per_item[2:]) / 3) / 2
    assert (full, merged) == (44, 44)
    print(f"整批与加权累积梯度 {full:g}，等权平均两个微批梯度 {naive:.5f}")

    for rows, cols in ((1, 17), (32, 32), (33, 65), (257, 1003)):
        expected_transpose = [row * cols + col for col in range(cols) for row in range(rows)]
        assert tiled_transpose(rows, cols) == expected_transpose
    n, blocks, threads = 100003, 128, 128
    partials = [sum(sum(i % 5 + 1 for i in range(t, n, blocks * threads))
                    for t in range(b * threads, (b + 1) * threads))
                for b in range(blocks)]
    original = [i % 5 + 1 for i in range(n)]
    assert sum(partials) == sum(original) == 300006
    exclusive = [0]
    for value in original[:-1]:
        exclusive.append(exclusive[-1] + value)
    assert exclusive[:5] == [0, 1, 3, 6, 10] and exclusive[-1] == 300003
    print("转置的四组边界尺寸、整数规约 300006 与 exclusive scan 核对通过")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--layout-json", action="store_true", help="输出所有访存组合的地址和 sector")
    args = parser.parse_args()
    if args.layout_json:
        print(json.dumps(list(layout_cases()), ensure_ascii=False))
    else:
        check_math()
