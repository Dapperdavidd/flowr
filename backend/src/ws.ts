// WebSocket layer: the ONLY push channel we run ourselves. (We poll Sui;
// we push to the frontend.) When the indexer sees a new event, it broadcasts
// here so connected UIs update live without re-fetching.
import { WebSocketServer, WebSocket } from "ws";
import type { Server } from "node:http";

let wss: WebSocketServer | null = null;

export function initWebSocket(server: Server): WebSocketServer {
  wss = new WebSocketServer({ server });
  wss.on("connection", (socket) => {
    socket.send(JSON.stringify({ type: "CONNECTED" }));
  });
  return wss;
}

// BigInt isn't JSON-serializable by default — stringify it.
function jsonSafe(_key: string, value: unknown) {
  return typeof value === "bigint" ? value.toString() : value;
}

export function broadcast(message: unknown): void {
  if (!wss) return;
  const data = JSON.stringify(message, jsonSafe);
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) client.send(data);
  }
}
