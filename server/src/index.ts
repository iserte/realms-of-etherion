import express from "express";
import cors from "cors";
import { createServer } from "http";
import { matchMaker, Server } from "colyseus";
import { monitor } from "@colyseus/monitor";
import { GameRoom } from "./rooms/GameRoom";

const PORT = Number(process.env.PORT) || 2567;

const app = express();
app.use(cors());
app.use(express.json());

const httpServer = createServer(app);

// Colyseus game server
const gameServer = new Server({ server: httpServer });

// Register room types
gameServer.define("game_room", GameRoom).filterBy(["region"]);

// Colyseus monitor (development dashboard at /colyseus)
if (process.env.NODE_ENV !== "production") {
  app.use("/colyseus", monitor());
}

// Health check
app.get("/health", (_req, res) => {
  res.json({
    status: "ok",
    rooms: matchMaker ? "active" : "inactive",
    timestamp: new Date().toISOString(),
  });
});

gameServer.listen(PORT).then(() => {
  console.log(`
╔══════════════════════════════════════════╗
║   Realms of Etherion — Game Server       ║
║   Listening on port ${PORT}                ║
║   Monitor: http://localhost:${PORT}/colyseus ║
╚══════════════════════════════════════════╝
  `);
});
