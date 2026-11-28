// The tool's Python (python.ts), with no Python: a program asked line by line, here one of Node's that talks
// as python/reader_voice.py has the tool's own talk, and what is said of an environment that is not the one
// the lists pin. The environment itself is made by `npm run video -- setup`, from the network.
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { after, test } from "node:test";
import { Worker, findPython, pinnedList, pinnedPackages, pinnedVersion, pythonIn, pythonLacks, unlisted } from "./python.ts";
import { run } from "./render.ts";

const scratch = await mkdtemp(path.join(os.tmpdir(), "ai-videos-python-"));
after(() => rm(scratch, { recursive: true, force: true }));

/**
 * A program that talks as the tool's do: ready, then an answer a line, or an error. As `broken` it fails
 * before it is ready, and as `noisy` it prints a line of its own first.
 */
const program = path.join(scratch, "program.mjs");
await writeFile(
  program,
  `import { createInterface } from "node:readline";
const say = (what) => console.log(JSON.stringify(what));
const mode = process.argv[2];
if (mode === "broken") {
  console.error("Traceback: no model here");
  say({ error: "FileNotFoundError: no model here" });
  process.exit(1);
}
if (mode === "noisy") console.log("Download Vocos from huggingface");
say({ ready: true, device: "test" });
for await (const line of createInterface({ input: process.stdin })) {
  const asked = JSON.parse(line);
  if (asked.die) {
    console.error("out of memory");
    process.exit(3);
  }
  if (asked.fail) say({ error: "ValueError: " + asked.fail });
  else setTimeout(() => say({ n: asked.n, pid: process.pid, offline: process.env.HF_HUB_OFFLINE }), asked.wait ?? 0);
}
`,
);
type Ready = { ready: true; device: string };
type Answer = { n: number; pid: number; offline: string };
/** The program, run by Node in place of the environment's Python. */
const worker = (mode: string, exe = process.execPath) => new Worker<Ready>(scratch, program, [mode], exe, []);

test("a program is started when first asked; its answers come in the order asked, and the network is off for it", async () => {
  const one = worker("ok");
  after(() => one.stop());
  assert.deepEqual(await one.ready(), { ready: true, device: "test" });
  // The first is the slowest: the second waits for it.
  const answers = await Promise.all([one.ask<Answer>({ n: 1, wait: 80 }), one.ask<Answer>({ n: 2 }), one.ask<Answer>({ n: 3 })]);
  assert.deepEqual(answers.map((answer) => answer.n), [1, 2, 3]);
  assert.equal(new Set(answers.map((answer) => answer.pid)).size, 1);
  assert.equal(answers[0].offline, "1");
});

test("an error it answers is thrown, and it goes on; one that stops is said with what it said, and is started again", async () => {
  const one = worker("ok");
  after(() => one.stop());
  await assert.rejects(one.ask({ fail: "no reader m9" }), /^Error: program\.mjs: ValueError: no reader m9$/);
  const { pid } = await one.ask<Answer>({ n: 1 });
  await assert.rejects(one.ask({ die: true }), /^Error: program\.mjs stopped \(exit 3\)\nout of memory$/);
  const again = await one.ask<Answer>({ n: 2 });
  assert.notEqual(again.pid, pid);
});

test("stopped, it is gone when the stop is done, and is started again when it is next asked", async () => {
  const one = worker("ok");
  after(() => one.stop());
  const { pid } = await one.ask<Answer>({ n: 1 });
  await one.stop();
  assert.throws(() => process.kill(pid, 0), `the program ${pid} still runs`);
  // One that was never started, or is stopped already, has nothing to stop.
  await one.stop();
  await worker("ok").stop();
  assert.notEqual((await one.ask<Answer>({ n: 2 })).pid, pid);
});

test("one that fails before it is ready says why, and so does one that says what is no answer", async () => {
  await assert.rejects(worker("broken").ask({ n: 1 }), /^Error: program\.mjs: FileNotFoundError: no model here$/);
  await assert.rejects(worker("ok", path.join(scratch, "no-python.exe")).ask({ n: 1 }), /program\.mjs could not be started: /);
  // What a library prints is no answer: the tool's programs send that elsewhere (python/reader_voice.py).
  const noisy = worker("noisy");
  after(() => noisy.stop());
  await assert.rejects(noisy.ready(), /program\.mjs answered what is no JSON: Download Vocos from huggingface/);
});

test("a command ends when it is done, though the program still runs, and the program ends with it", async () => {
  const command = path.join(scratch, "command.mjs");
  await writeFile(
    command,
    `import { Worker } from ${JSON.stringify(pathToFileURL(path.resolve(import.meta.dirname, "python.ts")).href)};
const one = new Worker(${JSON.stringify(scratch)}, ${JSON.stringify(program)}, ["ok"], process.execPath, []);
console.log((await one.ask({ n: 7 })).pid);
`,
  );
  const { code, stdout, stderr } = await run(process.execPath, [command]);
  assert.equal(code, 0, stderr);
  const pid = Number(stdout.trim());
  assert.ok(pid > 0, stdout);
  // The program reads the end of its stdin, and ends: within a few seconds.
  const alive = () => {
    try {
      process.kill(pid, 0);
      return true;
    } catch {
      return false;
    }
  };
  for (let waited = 0; alive() && waited < 5000; waited += 100) await new Promise((done) => setTimeout(done, 100));
  assert.ok(!alive(), `the program ${pid} still runs`);
});

test("an environment is the one the lists pin, or said to be none, half-made, or of another list", async () => {
  const dir = path.join(scratch, "python");
  const what = "Python's packages for the Russian voices that are a reader's";
  assert.equal(pythonLacks(dir), `${what}: none in ${dir}`);
  const { exe, record } = pythonIn(dir);
  await mkdir(path.dirname(exe), { recursive: true });
  await writeFile(exe, "");
  // A setup stopped half-way wrote no record.
  assert.equal(pythonLacks(dir), `${what}: not all installed in ${dir}`);
  await writeFile(record, JSON.stringify({ python: "3.12.6", packages: "of an older list" }));
  assert.equal(pythonLacks(dir), `${what}: those in ${dir} are of another list than python/requirements.txt is now`);
  await writeFile(record, JSON.stringify({ python: "3.12.6", packages: pinnedPackages() }));
  assert.equal(pythonLacks(dir), undefined);
});

test("the lists pin each package at one version", () => {
  assert.match(pinnedPackages(), /^[0-9a-f]{64}$/);
  assert.equal(pinnedVersion("f5-tts"), "1.2.0");
  assert.equal(pinnedVersion("ruaccent"), "1.6.0");
  assert.match(pinnedVersion("torch"), /^\d+\.\d+\.\d+\+cu\d+$/);
  // Both models' programs, and the transformers both run on: not transformers-stream-generator's version.
  assert.equal(pinnedVersion("qwen-tts"), "0.1.1");
  assert.equal(pinnedVersion("transformers"), "4.57.3");
  assert.throws(() => pinnedVersion("no-such-package"), /python\/requirements\.txt pins no no-such-package/);
  // By name, as pip compares names: what builds the packages published as sources is among them.
  const pins = pinnedList();
  assert.ok(pins.size > 150, `${pins.size} packages`);
  assert.deepEqual(["f5-tts", "qwen-tts", "huggingface-hub", "setuptools"].map((name) => pins.has(name)), [true, true, true, true]);
  assert.equal(pins.get("torch"), pinnedVersion("torch"));
});

test("what is installed is the lists when nothing they pin is missing or of another version, and nothing is there beside", () => {
  const pins = new Map([["torch", "2.12.0+cu126"], ["huggingface-hub", "0.36.2"], ["sox", "1.5.0"]]);
  const installed = [{ name: "torch", version: "2.12.0+cu126" }, { name: "huggingface_hub", version: "0.36.2" }, { name: "sox", version: "1.5.0" }, { name: "pip", version: "24.2" }];
  // pip is the environment's own, and a name is the same however it is spelled.
  assert.deepEqual(unlisted(installed, pins), { extra: [], wrong: [] });
  assert.deepEqual(unlisted([...installed.slice(0, 2), { name: "Left.Over", version: "1.0" }, { name: "sox", version: "1.4.1" }], pins), { extra: ["Left.Over"], wrong: ["sox 1.5.0 (1.4.1 is installed)"] });
  assert.deepEqual(unlisted(installed.slice(1), pins).wrong, ["torch 2.12.0+cu126 (not installed)"]);
});

test("a machine with no Python the lists are for says so", async () => {
  assert.equal(await findPython([["no-such-python-on-this-path"]]), "the packages are pinned for Python 3.12 on Windows, 64-bit, and no Python is on the PATH");
});
