import { Client, Room } from "colyseus.js";
import { GameBridge } from "./bridge";
import type { GameRoomState } from "./types";

const SERVER_URL = import.meta.env.VITE_SERVER_URL || "ws://localhost:2567";

class NetworkManager {
  private client: Client;
  private room: Room<GameRoomState> | null = null;

  constructor() {
    this.client = new Client(SERVER_URL);
  }

  async joinRoom(name: string, vocation: string): Promise<Room<GameRoomState>> {
    try {
      this.room = await this.client.joinOrCreate<GameRoomState>("game_room", {
        name,
        vocation,
        region: "sa-east-1",
      });

      this.setupRoomListeners(this.room);
      GameBridge.emit("game:connected");
      console.log("[Network] Joined room:", this.room.roomId);

      return this.room;
    } catch (err) {
      console.error("[Network] Failed to join room:", err);
      GameBridge.emit("game:disconnected");
      throw err;
    }
  }

  private setupRoomListeners(room: Room<GameRoomState>) {
    // State changes from server — Colyseus handles delta patching
    room.state.players.onAdd((player, sessionId) => {
      if (sessionId === room.sessionId) {
        // This is our own player
        player.onChange(() => {
          GameBridge.emit("player:update", {
            hp: player.hp,
            maxHp: player.maxHp,
            mana: player.mana,
            maxMana: player.maxMana,
            stamina: player.stamina,
            maxStamina: player.maxStamina,
            level: player.level,
            xp: player.xp,
            xpToNextLevel: player.xpToNextLevel,
          });
        });
      }
    });

    // Server-to-client events (not state — one-off messages)
    room.onMessage("damage_event", (data) => {
      GameBridge.emit("combat:damage", {
        targetId: data.targetId,
        damage: data.damage,
        isCritical: data.isCritical,
      });
    });

    room.onMessage("chat_message", (data) => {
      GameBridge.emit("chat:received", {
        channel: data.channel,
        sender: data.senderName,
        message: data.message,
        ts: data.timestamp,
      });
    });

    room.onMessage("level_up", (data) => {
      if (data.playerId === room.sessionId) {
        GameBridge.emit("player:levelup", { level: data.newLevel });
      }
    });

    room.onLeave(() => {
      GameBridge.emit("game:disconnected");
      console.log("[Network] Left room");
    });
  }

  // ─── Outbound messages ────────────────────────────────────

  sendMove(x: number, y: number, direction: string) {
    this.room?.send("move", { x, y, direction });
  }

  sendAttack(targetId: string) {
    this.room?.send("attack", { targetId });
  }

  sendChat(channel: string, message: string) {
    this.room?.send("chat", { channel, message });
  }

  sendPickup(dropId: string) {
    this.room?.send("pickup_item", { dropId });
  }

  get sessionId(): string {
    return this.room?.sessionId ?? "";
  }

  get state(): GameRoomState | undefined {
    return this.room?.state;
  }

  get isConnected(): boolean {
    return this.room !== null;
  }
}

// Singleton
export const Network = new NetworkManager();
