import EventEmitter from "eventemitter3";
import type { PlayerState, ChatChannel } from "@roe/shared";

// ─── Event map (typed) ────────────────────────────────────

interface BridgeEvents {
  // Phaser → React
  "player:update": (player: Partial<PlayerState>) => void;
  "player:levelup": (data: { level: number }) => void;
  "player:died": () => void;
  "chat:received": (data: {
    channel: ChatChannel;
    sender: string;
    message: string;
    ts: number;
  }) => void;
  "game:connected": () => void;
  "game:disconnected": () => void;
  "combat:damage": (data: {
    targetId: string;
    damage: number;
    isCritical: boolean;
  }) => void;
  "xp:gained": (data: { amount: number }) => void;

  // React → Phaser
  "chat:send": (data: { channel: ChatChannel; message: string }) => void;
  "ui:open_inventory": () => void;
  "ui:close_inventory": () => void;
  "ui:skill_use": (data: { skillId: string }) => void;
}

class TypedEventBridge extends EventEmitter<BridgeEvents> {}

/**
 * Singleton bridge for Phaser ↔ React communication.
 *
 * Usage in Phaser scene:
 *   GameBridge.emit("player:update", { hp: 100, mana: 50 });
 *
 * Usage in React component:
 *   useEffect(() => {
 *     GameBridge.on("player:update", handler);
 *     return () => { GameBridge.off("player:update", handler); };
 *   }, []);
 */
export const GameBridge = new TypedEventBridge();
