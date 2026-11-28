// Loaded into every Node process of a run (NODE_OPTIONS=--import): a connection to anything but this machine
// is refused, and said on stderr.
import net from "node:net";

const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  const first = Array.isArray(args[0]) ? args[0][0] : args[0];
  const to = typeof first === "object" && first !== null ? first : { port: first, host: typeof args[1] === "string" ? args[1] : undefined };
  if (to.path !== undefined) return connect.apply(this, args);
  const host = to.host ?? "localhost";
  if (!["127.0.0.1", "localhost", "::1"].includes(host)) {
    console.error(`NETWORK TRIED FROM NODE: ${host}:${to.port}`);
    throw new Error(`the network is off for this run: ${host}:${to.port}`);
  }
  return connect.apply(this, args);
};
