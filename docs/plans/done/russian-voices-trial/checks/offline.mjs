// Runs a command of the tool with the network off for it, as far as a process can be told: every Node process
// refuses a connection that is not this machine's own (no-network.mjs), and every other program (Python) is given
// a proxy that is this script, which lets nothing through and counts who asked.
//   node offline.mjs <cwd> <args of `node src/cli.ts`...>
import { spawn } from "node:child_process";
import net from "node:net";
import path from "node:path";
import { pathToFileURL } from "node:url";

const [cwd, ...args] = process.argv.slice(2);
const asked = [];
const proxy = net.createServer((socket) => {
  socket.once("data", (data) => {
    asked.push(data.toString("latin1").split("\r\n")[0]);
    socket.end("HTTP/1.1 503 The network is off\r\n\r\n");
  });
  socket.on("error", () => {});
});
await new Promise((done) => proxy.listen(0, "127.0.0.1", done));
const address = `http://127.0.0.1:${proxy.address().port}`;
const preload = pathToFileURL(path.join(import.meta.dirname, "no-network.mjs")).href;
const child = spawn(process.execPath, [path.join(cwd, "src", "cli.ts"), ...args], {
  cwd,
  stdio: "inherit",
  env: { ...process.env, INIT_CWD: cwd, NODE_OPTIONS: `--import ${preload}`, HTTP_PROXY: address, HTTPS_PROXY: address, ALL_PROXY: address, http_proxy: address, https_proxy: address, all_proxy: address, NO_PROXY: "", no_proxy: "" },
});
child.on("close", (code) => {
  proxy.close();
  console.log(`\n[offline] exit ${code}; asked of the network by anything but Node: ${asked.length ? asked.join(" | ") : "nothing"}`);
  process.exit(code ?? 1);
});
