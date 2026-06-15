// Entry point: HTTP API + WebSocket (same port) + the polling indexer.
import http from "node:http";
import { createServer } from "./server";
import { initWebSocket } from "./ws";
import { startIndexer } from "./indexer";
import { env } from "./env";

const app = createServer();
const server = http.createServer(app);
initWebSocket(server);

server.listen(env.port, () => {
  console.log(`[api] http://localhost:${env.port}  (REST + WebSocket)`);
  startIndexer().catch((e) => console.error("[indexer] fatal:", e));
});
