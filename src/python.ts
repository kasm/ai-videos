// The tool's Python (AGENTS.md, "Offline"). The two Russian voice models that clone a reader's voice are run
// by their authors' own programs, which are Python: the tool starts one as it starts ffmpeg, once for a
// command, and asks it line by line (Worker). The rest of the tool needs no Python.
//
// `setup` alone makes the environment they run in, a folder of the tool's cache: from the machine's Python
// 3.12 it makes a virtual environment, and installs into it the packages python/requirements.txt pins, each
// at one version, each file checked against its sha256 (python/lock.py makes the list). What the machine has
// installed of its own is not seen from it. An environment it finished for other lists is brought to these:
// what differs is installed, what they no longer name is removed. Either way it is done only when pip's own
// list of what is installed is the lists. No other command installs anything.
import { spawn, type ChildProcess } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import { run } from "./render.ts";

/** The repo's folder of the programs the tool starts, and of the lists of the packages they run on. */
export const PROGRAMS = path.resolve(import.meta.dirname, "..", "python");
/** The lists, in the order they are installed: what builds the packages published as sources alone, then all of them. */
const LISTS = ["build.txt", "requirements.txt"] as const;
/** The Python the lists are for: their files are this one's, on Windows. */
const VERSION = "3.12";
const WHAT = "Python's packages for the Russian voices that are a reader's";

/** A list as it was made, however git wrote its lines' ends on this disk. */
const listText = (list: string): string => readFileSync(path.join(PROGRAMS, list), "utf8").replaceAll("\r\n", "\n");

/** The lists as one hash: an environment is good for the lists it was installed from. */
export const pinnedPackages = (): string => LISTS.reduce((hash, list) => hash.update(listText(list)), createHash("sha256")).digest("hex");

/** The version the lists pin a package at: what a voice's cache key names, as another version may say a line otherwise. */
export function pinnedVersion(name: string): string {
  const version = listText("requirements.txt").match(new RegExp(`^${name}==(\\S+)`, "mi"))?.[1];
  if (!version) throw new Error(`python/requirements.txt pins no ${name}`);
  return version;
}

/** A package's name as pip compares names: Typing_Extensions is typing-extensions. */
const packageName = (name: string): string => name.toLowerCase().replace(/[-_.]+/g, "-");

/** What the lists pin, by name: each package's version. */
export function pinnedList(): Map<string, string> {
  const pins = new Map<string, string>();
  for (const list of LISTS) for (const [, name, version] of listText(list).matchAll(/^([A-Za-z0-9][A-Za-z0-9._-]*)==(\S+)/gm)) pins.set(packageName(name!), version!);
  return pins;
}

/**
 * How what is installed differs from the lists: `extra`, the packages they do not name (pip itself is the
 * environment's own), and `wrong`, a line for each they name that is not there at its version.
 */
export function unlisted(installed: { name: string; version: string }[], pins = pinnedList()): { extra: string[]; wrong: string[] } {
  const there = new Map(installed.map(({ name, version }) => [packageName(name), version]));
  return {
    extra: installed.map(({ name }) => name).filter((name) => !pins.has(packageName(name)) && packageName(name) !== "pip"),
    wrong: Array.from(pins).filter(([name, version]) => there.get(name) !== version).map(([name, version]) => `${name} ${version}${there.has(name) ? ` (${there.get(name)} is installed)` : " (not installed)"}`),
  };
}

/** The environment in a folder: its Python, and the record `setup` writes last, of the lists it installed. */
export const pythonIn = (dir: string) => ({ exe: path.join(dir, ...(process.platform === "win32" ? ["Scripts", "python.exe"] : ["bin", "python"])), record: path.join(dir, "installed.json") });

/** The record of an environment `setup` finished: the Python that made it, and the lists it installed, as their hash. */
function recorded(dir: string): { python?: unknown; packages?: unknown } | undefined {
  try {
    return JSON.parse(readFileSync(pythonIn(dir).record, "utf8")) as { python?: unknown; packages?: unknown };
  } catch {
    return undefined;
  }
}

/** Why the environment in `dir` is not the one the lists pin, as a missing piece is named; nothing when it is. */
export function pythonLacks(dir: string): string | undefined {
  if (!existsSync(pythonIn(dir).exe)) return `${WHAT}: none in ${dir}`;
  const record = recorded(dir);
  if (!record) return `${WHAT}: not all installed in ${dir}`;
  return record.packages === pinnedPackages() ? undefined : `${WHAT}: those in ${dir} are of another list than python/requirements.txt is now`;
}

/** A command that starts a Python, and the Python it starts, as it says itself. */
type Found = { command: string[]; version: string };

/** The machine's Python the lists are for, or why there is none: a sentence that names what was found. */
export async function findPython(candidates: string[][] = process.platform === "win32" ? [["py", `-${VERSION}`], ["python"]] : [[`python${VERSION}`], ["python3"], ["python"]]): Promise<Found | string> {
  const found: string[] = [];
  for (const command of candidates) {
    const [exe, ...args] = command;
    try {
      const { code, stdout } = await run(exe!, [...args, "-c", "import sys, platform; print('.'.join(map(str, sys.version_info[:3])), sys.platform, platform.machine())"]);
      const [version, platform, machine] = stdout.trim().split(" ");
      if (code !== 0 || !version || !platform) continue;
      if (version.startsWith(`${VERSION}.`) && platform === "win32" && machine === "AMD64") return { command, version };
      found.push(`${command.join(" ")} is Python ${version} on ${platform} (${machine})`);
    } catch {
      // No such command on the PATH: the next one.
    }
  }
  return `the packages are pinned for Python ${VERSION} on Windows, 64-bit, and ${found.length ? found.join(", ") : "no Python is on the PATH"}`;
}

/** Runs a program to its end, each line it says given to `line`; gives its exit code and all it said. */
function runLines(exe: string, args: string[], line: (text: string) => void): Promise<{ code: number; said: string }> {
  return new Promise((resolve, reject) => {
    const child = spawn(exe, args, { stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
    let said = "";
    for (const stream of [child.stdout!, child.stderr!]) {
      createInterface({ input: stream }).on("line", (text) => {
        said += `${text}\n`;
        line(text);
      });
    }
    child.on("error", reject);
    child.on("close", (code) => resolve({ code: code ?? 1, said }));
  });
}

/**
 * `setup`'s part: the environment made in `dir`, or kept when it is the one the lists pin. One that `setup`
 * finished for other lists, by the same Python, is brought to these in place: pip installs what differs,
 * and what they no longer name is removed. Any other is made anew. Gives why it could not be made on this
 * machine (no Python the lists are for), and throws when its making failed.
 */
export async function setupPython(dir: string, log: (msg: string) => void): Promise<string | undefined> {
  if (pythonLacks(dir) === undefined) return void log(`  kept: ${dir}`);
  const python = await findPython();
  if (typeof python === "string") return python;
  const env = pythonIn(dir);
  if (existsSync(env.exe) && recorded(dir)?.python === python.version) log("  it is of other lists than python/requirements.txt is now: what differs is installed, the rest kept");
  else {
    const [exe, ...args] = python.command;
    // Made anew, what a stopped setup left is cleared: nothing of the machine's own packages is seen from it.
    const made = await run(exe!, [...args, "-m", "venv", "--clear", dir]);
    if (made.code !== 0) throw new Error(`Python ${python.version} could not make an environment in ${dir}:\n${made.stdout}${made.stderr}`);
  }
  // Not whole until it is checked, below: one stopped half-way is made anew.
  await rm(env.record, { force: true });
  // pip by itself: no setting of the user's, no cache of its own, no question; a file whose sha256 is not the one pinned is refused.
  const pip = ["-I", "-m", "pip", "--isolated"];
  const quiet = ["--no-input", "--disable-pip-version-check"];
  const install = [...pip, "install", ...quiet, "--no-cache-dir", "--progress-bar", "off", "--require-hashes", "--no-deps"];
  const steps: [string, string[]][] = [
    ["build.txt", ["--only-binary", ":all:"]],
    // The packages published as sources alone are built by what the first list installed, and by nothing fetched for it.
    ["requirements.txt", ["--no-build-isolation"]],
  ];
  for (const [list, how] of steps) {
    const { code, said } = await runLines(env.exe, [...install, ...how, "-r", path.join(PROGRAMS, list)], (text) => {
      // Of what pip says, the big downloads and the end: a line for each of 150 packages is no news.
      const size = text.match(/^\s*Downloading (\S+) \(([\d.]+) ([kMG])B\)/);
      if (size && (size[3] === "G" || (size[3] === "M" && Number(size[2]) >= 30))) log(`  ${decodeURIComponent(size[1]!.split("/").pop()!)}: ${size[2]} ${size[3]}B`);
      else if (/^(Successfully installed|ERROR)/.test(text)) log(`  ${text.length > 160 ? `${text.slice(0, 157)}...` : text}`);
    });
    if (code !== 0) throw new Error(`pip could not install python/${list} into ${dir} (exit ${code}):\n${said.split("\n").slice(-25).join("\n")}`);
  }
  // What pip has installed is the lists, and nothing more: an environment brought from other lists may hold what these dropped.
  const installed = async (): Promise<{ name: string; version: string }[]> => {
    const listed = await run(env.exe, [...pip, "list", ...quiet, "--format", "json"]);
    if (listed.code !== 0) throw new Error(`pip could not list what is installed in ${dir}:\n${listed.stdout}${listed.stderr}`);
    return JSON.parse(listed.stdout) as { name: string; version: string }[];
  };
  const { extra } = unlisted(await installed());
  if (extra.length) {
    const removed = await run(env.exe, [...pip, "uninstall", ...quiet, "--yes", ...extra]);
    if (removed.code !== 0) throw new Error(`pip could not remove ${extra.join(", ")} from ${dir}:\n${removed.stdout}${removed.stderr}`);
    log(`  removed, as the lists name them no more: ${extra.join(", ")}`);
  }
  const { wrong } = unlisted(await installed());
  if (wrong.length) throw new Error(`pip ran, and ${dir} still lacks what the lists pin: ${wrong.join(", ")}. Delete the folder and run setup again.`);
  await writeFile(env.record, `${JSON.stringify({ python: python.version, packages: pinnedPackages() }, null, 2)}\n`);
  return undefined;
}

/** What a program of the environment is started with, beside the machine's own: nothing of it asks the network, and what it keeps, it keeps in the environment's folder. */
const quietEnv = (dir: string): Record<string, string> => ({
  HF_HUB_OFFLINE: "1",
  TRANSFORMERS_OFFLINE: "1",
  HF_HUB_DISABLE_TELEMETRY: "1",
  HF_HOME: path.join(dir, "hf"),
  MPLCONFIGDIR: path.join(dir, "matplotlib"),
  WANDB_MODE: "disabled",
  GRADIO_ANALYTICS_ENABLED: "False",
});

/** What a pipe of a child can do, of a socket: keep this process going, or let it end. */
type Held = { ref?(): void; unref?(): void };

/**
 * A program of the environment, started when it is first asked and kept for the command: a line of JSON
 * asked on its stdin, a line of JSON answered on its stdout, one at a time, in order. Before the first it
 * says `{"ready": true, ...}`, when its models are loaded; an answer `{"error": why}` is thrown. It holds
 * the command open only while it is asked: the command ends as it would, and the program with it.
 */
export class Worker<Ready extends object = object> {
  readonly #start: () => ChildProcess;
  readonly #name: string;
  #child: ChildProcess | undefined;
  #ready: Promise<Ready> | undefined;
  /** Those waiting for an answer, the first asked first. */
  readonly #waiting: { resolve(answer: object): void; reject(err: Error): void }[] = [];
  /** The last it said of itself: why, when it stops. */
  #said: string[] = [];
  #last: Promise<unknown> = Promise.resolve();

  /**
   * `program` is a file of the repo's python/, or with `exe` any program that talks so (a test's). Python is
   * started by itself (-I), and keeps no compiled copy of what it runs beside it, in the repo (-B).
   */
  constructor(dir: string, program: string, args: string[], exe: string = pythonIn(dir).exe, lead: string[] = ["-I", "-B", "-X", "utf8", "-u"]) {
    this.#name = path.basename(program);
    this.#start = () => spawn(exe, [...lead, program, ...args], { stdio: ["pipe", "pipe", "pipe"], windowsHide: true, env: { ...process.env, ...quietEnv(dir) } });
  }

  #hold(on: boolean): void {
    const child = this.#child;
    if (!child) return;
    for (const held of [child, child.stdin, child.stdout, child.stderr] as (Held | null)[]) (on ? held?.ref : held?.unref)?.call(held);
  }

  /** One line of its stdout: the answer to the first that waits. */
  #answered(text: string): void {
    const waiting = this.#waiting.shift();
    if (!waiting) return;
    let answer: { error?: unknown };
    try {
      answer = JSON.parse(text) as { error?: unknown };
    } catch {
      return waiting.reject(new Error(`${this.#name} answered what is no JSON: ${text.slice(0, 200)}`));
    }
    if (typeof answer.error === "string") waiting.reject(new Error(`${this.#name}: ${answer.error}`));
    else waiting.resolve(answer);
  }

  #stopped(why: string): void {
    const said = this.#said.length ? `\n${this.#said.join("\n")}` : "";
    for (const waiting of this.#waiting.splice(0)) waiting.reject(new Error(`${this.#name} ${why}${said}`));
    this.#child = undefined;
    this.#ready = undefined;
  }

  /** The next answer it gives. */
  #next(): Promise<object> {
    return new Promise((resolve, reject) => this.#waiting.push({ resolve, reject }));
  }

  /** Started, and its models loaded: what it said of itself when it was ready. */
  ready(): Promise<Ready> {
    if (this.#ready) return this.#ready;
    const child = (this.#child = this.#start());
    this.#said = [];
    createInterface({ input: child.stdout! }).on("line", (text) => this.#answered(text));
    createInterface({ input: child.stderr! }).on("line", (text) => {
      this.#said.push(text);
      if (this.#said.length > 30) this.#said.shift();
    });
    // A pipe that the program closed says so on the program's end, not here.
    child.stdin!.on("error", () => {});
    // Of this start alone: one that failed may say so twice, the second time after it was started again.
    const gone = (why: string) => this.#child === child && this.#stopped(why);
    child.on("error", (err) => gone(`could not be started: ${err.message}`));
    child.on("close", (code) => gone(`stopped (exit ${code ?? "by a signal"})`));
    const ready = this.#next() as Promise<Ready>;
    this.#ready = ready;
    // Idle again once it is ready, or has failed: whoever asked holds it.
    return ready.finally(() => this.#waiting.length === 0 && this.#hold(false));
  }

  /** A line asked, and its answer. */
  ask<Answer extends object>(what: object): Promise<Answer> {
    const asked = this.#last.then(async () => {
      await this.ready();
      const child = this.#child;
      if (!child) throw new Error(`${this.#name} stopped before it was asked`);
      this.#hold(true);
      try {
        const answer = this.#next();
        child.stdin!.write(`${JSON.stringify(what)}\n`);
        return (await answer) as Answer;
      } finally {
        this.#hold(false);
      }
    });
    this.#last = asked.catch(() => {});
    return asked;
  }

  /** Its end, done when the program is gone: what waits is refused. A command that ends needs none. */
  stop(): Promise<void> {
    const child = this.#child;
    if (!child) return Promise.resolve();
    // Held until it is gone, so that a command which waits for this does not end before it.
    this.#hold(true);
    return new Promise((resolve) => {
      child.once("close", () => resolve());
      child.kill();
    });
  }
}
