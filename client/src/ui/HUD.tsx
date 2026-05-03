/* eslint-disable @typescript-eslint/no-unused-vars */
import { useEffect, useState, useRef, useCallback } from "react";
import { GameBridge } from "../bridge";
import { Network } from "../NetworkManager";
import type { ChatChannel } from "@roe/shared";

interface PlayerHUDState {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  level: number;
  xp: number;
  xpToNextLevel: number;
}

interface ChatMessage {
  id: number;
  channel: ChatChannel;
  sender: string;
  message: string;
  ts: number;
}

const CHANNEL_COLORS: Record<ChatChannel, string> = {
  local: "#ffffff",
  yell: "#ffee44",
  trade: "#44ee44",
  global: "#88aaff",
  party: "#44eeff",
  guild: "#44ff88",
  whisper: "#ff88ff",
};

// ─── Resource Bar ─────────────────────────────────────────

function ResourceBar({
  current,
  max,
  color,
  label,
}: {
  current: number;
  max: number;
  color: string;
  label: string;
}) {
  const pct = max > 0 ? Math.max(0, Math.min(1, current / max)) : 0;
  return (
    <div
      style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 3 }}
    >
      <span
        style={{
          color: "#aaa",
          fontSize: 11,
          width: 22,
          fontFamily: "monospace",
        }}
      >
        {label}
      </span>
      <div
        style={{
          width: 180,
          height: 14,
          background: "#1a1a2a",
          border: "1px solid #333",
          borderRadius: 2,
          overflow: "hidden",
          position: "relative",
        }}
      >
        <div
          style={{
            width: `${pct * 100}%`,
            height: "100%",
            background: color,
            transition: "width 0.15s ease",
          }}
        />
        <span
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 10,
            fontFamily: "monospace",
            color: "#eee",
            textShadow: "1px 1px 0 #000",
          }}
        >
          {Math.ceil(current)}/{max}
        </span>
      </div>
    </div>
  );
}

// ─── XP Bar ───────────────────────────────────────────────

function XPBar({
  xp,
  xpToNext,
  level,
}: {
  xp: number;
  xpToNext: number;
  level: number;
}) {
  const pct = xpToNext > 0 ? (xp / xpToNext) * 100 : 0;
  return (
    <div
      style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 14 }}
    >
      <div
        style={{ position: "relative", height: "100%", background: "#0a0a15" }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: "linear-gradient(90deg, #4455bb, #6677ff)",
            transition: "width 0.3s ease",
          }}
        />
        <span
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 9,
            fontFamily: "monospace",
            color: "#aabbff",
          }}
        >
          Level {level} — {xp.toLocaleString()} / {xpToNext.toLocaleString()} XP
          ({pct.toFixed(1)}%)
        </span>
      </div>
    </div>
  );
}

// ─── Skill Hotbar ─────────────────────────────────────────

function SkillHotbar() {
  const slots = Array.from({ length: 12 }, (_, i) => i);
  const labels = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="];

  return (
    <div
      style={{
        position: "absolute",
        bottom: 20,
        left: "50%",
        transform: "translateX(-50%)",
        display: "flex",
        gap: 4,
        background: "rgba(5,5,20,0.85)",
        padding: "6px 8px",
        border: "1px solid #334",
        borderRadius: 4,
      }}
    >
      {slots.map((i) => (
        <div
          key={i}
          style={{
            width: 44,
            height: 44,
            background: "#111122",
            border: "1px solid #445",
            borderRadius: 3,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            cursor: "pointer",
            position: "relative",
          }}
        >
          <span
            style={{ color: "#556677", fontSize: 9, fontFamily: "monospace" }}
          >
            {labels[i]}
          </span>
        </div>
      ))}
    </div>
  );
}

// ─── Chat ─────────────────────────────────────────────────

function ChatBox() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [channel, setChannel] = useState<ChatChannel>("local");
  const [isOpen, setIsOpen] = useState(false);
  const msgIdRef = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handler = (data: {
      channel: ChatChannel;
      sender: string;
      message: string;
      ts: number;
    }) => {
      setMessages((prev) => {
        const updated = [...prev, { id: msgIdRef.current++, ...data }].slice(
          -80,
        ); // keep last 80 messages
        return updated;
      });
    };
    GameBridge.on("chat:received", handler);
    return () => {
      GameBridge.off("chat:received", handler);
    };
  }, []);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = useCallback(() => {
    if (!input.trim()) return;
    Network.sendChat(channel, input.trim());
    setInput("");
  }, [input, channel]);

  const channels: ChatChannel[] = [
    "local",
    "yell",
    "trade",
    "global",
    "party",
    "guild",
  ];

  return (
    <div
      style={{
        position: "absolute",
        bottom: 80,
        left: 12,
        width: 360,
        background: "rgba(5,5,20,0.82)",
        border: "1px solid #334",
        borderRadius: 4,
        display: "flex",
        flexDirection: "column",
      }}
    >
      {/* Message log */}
      <div
        ref={logRef}
        style={{
          height: 140,
          overflowY: "auto",
          padding: "6px 8px",
          fontSize: 12,
          fontFamily: "monospace",
          lineHeight: 1.5,
        }}
      >
        {messages.map((m) => (
          <div key={m.id}>
            <span style={{ color: CHANNEL_COLORS[m.channel], marginRight: 4 }}>
              [{m.channel}]
            </span>
            <span style={{ color: "#88aacc", marginRight: 4 }}>
              {m.sender}:
            </span>
            <span style={{ color: "#dde" }}>{m.message}</span>
          </div>
        ))}
      </div>

      {/* Input row */}
      <div
        style={{
          display: "flex",
          borderTop: "1px solid #223",
          padding: 4,
          gap: 4,
        }}
      >
        <select
          value={channel}
          onChange={(e) => setChannel(e.target.value as ChatChannel)}
          style={{
            background: "#111122",
            color: CHANNEL_COLORS[channel],
            border: "1px solid #334",
            fontFamily: "monospace",
            fontSize: 11,
            padding: "2px 4px",
          }}
        >
          {channels.map((c) => (
            <option key={c} value={c} style={{ color: CHANNEL_COLORS[c] }}>
              {c}
            </option>
          ))}
        </select>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") sendMessage();
          }}
          placeholder="Type a message..."
          style={{
            flex: 1,
            background: "#111122",
            color: "#dde",
            border: "1px solid #334",
            fontFamily: "monospace",
            fontSize: 12,
            padding: "2px 6px",
            outline: "none",
          }}
        />
        <button
          onClick={sendMessage}
          style={{
            background: "#334",
            color: "#aac",
            border: "1px solid #446",
            fontFamily: "monospace",
            fontSize: 11,
            padding: "2px 8px",
            cursor: "pointer",
          }}
        >
          Send
        </button>
      </div>
    </div>
  );
}

// ─── Root HUD Component ───────────────────────────────────

export function HUD() {
  const [player, setPlayer] = useState<PlayerHUDState>({
    hp: 185,
    maxHp: 185,
    mana: 50,
    maxMana: 50,
    stamina: 150,
    maxStamina: 150,
    level: 1,
    xp: 0,
    xpToNextLevel: 250,
  });

  const [levelUpVisible, setLevelUpVisible] = useState(false);

  useEffect(() => {
    const onUpdate = (data: Partial<PlayerHUDState>) => {
      setPlayer((prev) => ({ ...prev, ...data }));
    };
    const onLevelUp = (data: { level: number }) => {
      setPlayer((prev) => ({ ...prev, level: data.level }));
      setLevelUpVisible(true);
      setTimeout(() => setLevelUpVisible(false), 3000);
    };

    GameBridge.on("player:update", onUpdate);
    GameBridge.on("player:levelup", onLevelUp);
    return () => {
      GameBridge.off("player:update", onUpdate);
      GameBridge.off("player:levelup", onLevelUp);
    };
  }, []);

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        pointerEvents: "none",
        userSelect: "none",
      }}
    >
      {/* Top-left: resource bars */}
      <div
        style={{
          position: "absolute",
          top: 12,
          left: 12,
          background: "rgba(5,5,20,0.85)",
          border: "1px solid #334",
          borderRadius: 4,
          padding: "8px 12px",
          pointerEvents: "auto",
        }}
      >
        <ResourceBar
          current={player.hp}
          max={player.maxHp}
          color="#cc2222"
          label="HP"
        />
        <ResourceBar
          current={player.mana}
          max={player.maxMana}
          color="#2255cc"
          label="MP"
        />
        <ResourceBar
          current={player.stamina}
          max={player.maxStamina}
          color="#229955"
          label="ST"
        />
      </div>

      {/* Level up notification */}
      {levelUpVisible && (
        <div
          style={{
            position: "absolute",
            top: "30%",
            left: "50%",
            transform: "translateX(-50%)",
            background: "rgba(20,15,0,0.95)",
            border: "2px solid #c8a44a",
            borderRadius: 6,
            padding: "16px 32px",
            textAlign: "center",
            fontFamily: "serif",
            animation: "fadeInOut 3s ease",
          }}
        >
          <div style={{ color: "#c8a44a", fontSize: 28, fontWeight: "bold" }}>
            ⚔ LEVEL UP! ⚔
          </div>
          <div style={{ color: "#eeddaa", fontSize: 18, marginTop: 4 }}>
            Level {player.level}
          </div>
        </div>
      )}

      {/* Hotbar */}
      <div style={{ pointerEvents: "auto" }}>
        <SkillHotbar />
      </div>

      {/* Chat */}
      <div style={{ pointerEvents: "auto" }}>
        <ChatBox />
      </div>

      {/* XP bar at bottom */}
      <XPBar
        xp={player.xp}
        xpToNext={player.xpToNextLevel}
        level={player.level}
      />
    </div>
  );
}
