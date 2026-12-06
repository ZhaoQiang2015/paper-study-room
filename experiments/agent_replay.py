"""Replay synthetic tool calls and grade the trace using only the standard library."""

import argparse
from collections import Counter
import json


EXPECTED_MINUTES = 55
CASES = {
    "normal": ("正常工具调用", "请求、结果与最后答案都配对。"),
    "bad-args": ("参数错误后修正", "第一次给出字符串时长，新调用修正为整数。"),
    "duplicate": ("同一调用重复送达", "重复记录使用已有结果，工具只执行一次。"),
    "wrong-answer": ("工具正确，回答写错", "工具算出 55，最后回答却写成了 54。"),
}


def make_call(call_id, minutes):
    return {
        "type": "function_call",
        "name": "sum_minutes",
        "call_id": call_id,
        "arguments": json.dumps({"minutes": minutes}),
    }


def execute(call, cache):
    """Run the local fixture's one pure tool and preserve the model call ID."""
    call_id = call["call_id"]
    signature = call["name"], call["arguments"]
    if call_id in cache:
        previous_signature, result = cache[call_id]
        if previous_signature == signature:
            return "reused", result
        error = {"error": "call_id_conflict"}
        return "rejected", pack_output(call_id, error)

    try:
        arguments = json.loads(call["arguments"])
    except json.JSONDecodeError:
        arguments = None
    minutes = arguments.get("minutes") if isinstance(arguments, dict) else None
    valid = (
        isinstance(arguments, dict) and set(arguments) == {"minutes"}
        and isinstance(minutes, list) and 1 <= len(minutes) <= 8
        and all(type(item) is int and 0 <= item <= 180 for item in minutes)
    )
    if call["name"] != "sum_minutes":
        kind, data = "rejected", {"error": "unknown_tool"}
    elif not valid:
        kind, data = "rejected", {"error": "invalid_arguments", "field": "minutes"}
    else:
        kind, data = "executed", {"minutes": sum(minutes)}
    result = pack_output(call_id, data)
    cache[call_id] = (signature, result)
    return kind, result


def pack_output(call_id, data):
    return {
        "type": "function_call_output",
        "call_id": call_id,
        "output": json.dumps(data, ensure_ascii=False),
    }


def grade_trace(events):
    pending = Counter()
    ordered = True
    executions = []
    answers = []
    for event in events:
        kind, payload = event["kind"], event["payload"]
        if kind == "call":
            pending[payload["call_id"]] += 1
        elif kind in {"executed", "rejected", "reused"}:
            call_id = payload["call_id"]
            if not pending[call_id]:
                ordered = False
            else:
                pending[call_id] -= 1
            if kind == "executed":
                executions.append(json.loads(payload["output"]))
        elif kind == "answer":
            answers.append(payload["minutes"])

    return {
        "call_ids_matched": ordered and bool(pending) and not any(pending.values()),
        "one_correct_execution": executions == [{"minutes": EXPECTED_MINUTES}],
        "answer_correct": answers == [EXPECTED_MINUTES],
        "expected_minutes": EXPECTED_MINUTES,
        "answered_minutes": answers[-1] if answers else None,
    }


def replay(scenario):
    name, description = CASES[scenario]
    events = []
    cache = {}

    def add(kind, title, note, payload):
        events.append({"kind": kind, "title": title, "note": note, "payload": payload})

    def dispatch(call, title):
        add("call", title, "宿主从完整工具请求读出名称、参数和 call_id。", call)
        kind, result = execute(call, cache)
        labels = {
            "executed": ("执行并回填结果", "参数通过校验。计算结果带着原 call_id 回到模型输入。"),
            "rejected": ("拒绝参数并回填错误", "这一步没有调用计算函数。错误也与原请求对应。"),
            "reused": ("复用已记录的结果", "同一运行收到相同调用，返回缓存结果。"),
        }
        title, note = labels[kind]
        add(kind, title, note, result)

    add("input", "用户输入", "离线使用固定的用户消息与模型响应。", {
        "role": "user", "content": "两篇文章需要 20 和 35 分钟，合计多久？",
    })
    if scenario == "bad-args":
        dispatch(make_call("call_01", [20, "35"]), "第一次工具请求")
        dispatch(make_call("call_02", [20, 35]), "修正后的新请求")
    else:
        request = make_call("call_01", [20, 35])
        dispatch(request, "模型发出工具请求")
        if scenario == "duplicate":
            dispatch(request, "原请求重复送达")

    result_minutes = 54 if scenario == "wrong-answer" else EXPECTED_MINUTES
    add("answer", "最终回答", "模型示例读取结果，然后结束本轮。", {
        "role": "assistant", "minutes": result_minutes, "content": f"合计 {result_minutes} 分钟。",
    })
    grade = grade_trace(events)
    add("grade", "评估轨迹与答案", "过程检查和任务正确性分别记录。", grade)
    return {"scenario": scenario, "name": name, "description": description, "events": events}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--scenario", choices=tuple(CASES) + ("all",), default="normal")
    parser.add_argument("--browser-data", action="store_true", help="emit all fixtures as a local browser script")
    args = parser.parse_args()
    if args.browser_data:
        data = {name: replay(name) for name in CASES}
        payload = json.dumps(data, ensure_ascii=False, indent=2)
        print("// Generated by python3 experiments/agent_replay.py --browser-data")
        print(f"window.AGENT_REPLAY_DATA = {payload};")
    else:
        data = {name: replay(name) for name in CASES} if args.scenario == "all" else replay(args.scenario)
        print(json.dumps(data, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
