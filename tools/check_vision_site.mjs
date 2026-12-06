import assert from "node:assert/strict";
import {execFileSync} from "node:child_process";
import {createHash} from "node:crypto";
import {existsSync, readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import vm from "node:vm";

const dist = existsSync(new URL("../dist/index.html", import.meta.url)) ?
  new URL("../dist/", import.meta.url) : new URL("../", import.meta.url);
const read = file => readFileSync(new URL(file, dist), "utf8");
const ctx = vm.createContext({window:{}});
for (const f of ["experiments/practice_cases.js", "assets/practice-content.js","assets/practice-engine.js", "assets/tracks.js"]) {
  vm.runInContext(read(f), ctx, {filename:f});
}
const {PAPER_PRACTICE_CASES:cases, PAPER_PRACTICE_TASKS:tasks, PaperPracticeEngine:engine, PAPER_TRACKS:tracks} = ctx.window;
const rows = JSON.parse(execFileSync("python3", ["-B", fileURLToPath(new URL("experiments/practice_tasks.py",dist)), "all", "--json"]));
function same(a,b) {
  if (typeof a === "number") return typeof b === "number" && Math.abs(a-b)<1e-7;
  return a === b;
}
assert.equal(rows.length,40);
assert.equal(tasks.length,10);
for (const row of rows) {
  const test = cases[row.task].find(c=>c.id===row.case);
  const actual = engine.solve(row.task, test.input);
  assert.ok(row.passed && engine.matches(actual.answer,test.expected), row.task+"/"+row.case);
  assert.deepEqual(Object.keys(actual).sort(),Object.keys(row.result).sort());
  for (const key of Object.keys(actual)) assert.ok(same(actual[key],row.result[key]), key);
}
const hub = read("vision-labs.html"), ids = new Set([...hub.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
for (const [,target] of hub.matchAll(/(?:src|href)="([^"]+)"/g)) {
  if (/^https?:/.test(target)) continue;
  const [route, hash] = target.split("#");
  if (!route && hash) assert.ok(ids.has(hash),hash);
  if (route) assert.ok(existsSync(new URL(route.split("?")[0],dist)),target);
}
for (const track of ["detect","bev"]) assert.equal(tracks[track].experiment[0],"vision-labs.html#"+track);
const notebooks = [...hub.matchAll(/href="([^"]+\.ipynb)" download/g)].map(m=>m[1]);
assert.equal(new Set(notebooks).size,4);
const colab = "https://colab.research.google.com/github/ZhaoQiang2015/paper-study-room/blob/main/";
const buttons = [...hub.matchAll(/<a [^>]*href="([^"]+)"([^>]*)>在 Colab 中打开<\/a>/g)];
assert.deepEqual(buttons.map(m=>m[1]).sort(), notebooks.map(p=>colab+p).sort());
assert.ok(buttons.every(m=>m[2].includes('target="_blank"') && m[2].includes('rel="noopener noreferrer"')));
for (const file of notebooks) {
  const nb=JSON.parse(read(file));
  assert.equal(nb.nbformat,4);
  assert.ok(nb.cells.some(c=>c.cell_type==="code" && c.source.join("").includes("torch.cuda.is_available")));
}
const training = notebooks.find(p=>p.endsWith("/02-train-detector.ipynb"));
const benchmark = "experiments/vision/benchmarks/02-quick-full.ipynb";
const reportPath = "experiments/vision/benchmarks/02-colab-gpu.json";
const report = JSON.parse(read(reportPath));
const sha = createHash("sha256").update(read(training)).digest("hex");
assert.equal(report.runtime, "Google Colab");
assert.equal(report.notebook_sha256, sha);
assert.ok(Date.parse(report.completed_utc) >= Date.parse(report.started_utc));
assert.ok(hub.includes('href="'+colab+benchmark+'"') && hub.includes('href="'+reportPath+'"'));
const bench = JSON.parse(read(benchmark));
assert.equal(bench.metadata.accelerator,"GPU");
assert.ok(bench.cells.some(c=>c.source.join("").includes('NOTEBOOK_SHA256 = "'+sha+'"')));
assert.deepEqual(report.runs.map(r=>[r.mode,r.steps,r.batch]), [["quick",110,32],["full",450,64]]);
const table=hub.match(/<table class="vl-bench-table">([\s\S]*?)<\/table>/)[1];
assert.equal([...table.matchAll(/<tr data-mode=/g)].length, 2);
for (const r of report.runs) {
  assert.equal(r.device,"cuda");
  assert.equal(r.seed,17);
  assert.equal(r.gpu_name,report.runs[0].gpu_name);
  assert.equal(r.images_in_eval,128);
  assert.match(r.validation_sha256,/^[a-f\d]{64}$/);
  assert.equal(r.validation_sha256,report.runs[0].validation_sha256);
  assert.ok(r.training_seconds>0 && r.peak_allocated_mib>0 && r.after.mean_iou>=0 && r.after.mean_iou<=1);
  for(const val of [r.gpu_name, r.torch_version, r.cuda_version, report.started_utc.slice(0,10)]) assert.ok(table.includes(val));
  const row = table.split('<tr data-mode="'+r.mode+'">')[1].split('</tr>')[0];
  assert.ok(row.includes(r.steps+" 步 × "+r.batch+" 张"));
  assert.deepEqual([...row.matchAll(/<td>([^<]*)<\/td>/g)].map(m=>m[1]),[
    r.training_seconds.toFixed(3), r.peak_allocated_mib.toFixed(2), r.after.mean_iou.toFixed(4)]);
}
console.log("PASS 40 Python/JS cases, 10 chapters, 4 Colab buttons, and both GPU result rows with matching notebook and validation hashes");
