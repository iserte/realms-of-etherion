import { Room, Client } from "colyseus";
import {
  GameRoomState,
  PlayerSchema,
  CreatureSchema,
} from "../schemas/GameRoomState";
import { MovementSystem } from "../systems/MovementSystem";
import { CombatSystem } from "../systems/CombatSystem";
import { ProgressionSystem } from "../systems/ProgressionSystem";
import { WORLD } from "@roe/shared";
import type { VocationId } from "@roe/shared";

interface JoinOptions {
  name: string;
  vocation: VocationId;
}

export class GameRoom extends Room<GameRoomState> {
  maxClients = 200; // per room instance
  private tickInterval: ReturnType<typeof setInterval> | null = null;
  private lastTickTime = Date.now();

  // ─── Lifecycle ────────────────────────────────────────────

  onCreate(options: Record<string, unknown>) {
    this.setState(new GameRoomState());
    this.setupMessageHandlers();
    this.spawnInitialCreatures();
    this.startGameLoop();

    console.log(`[GameRoom] Room ${this.roomId} created`);
  }

  onJoin(client: Client, options: JoinOptions) {
    const player = new PlayerSchema();
    player.id = client.sessionId;

    ProgressionSystem.initializePlayer(
      player,
      options.name || "Adventurer",
      options.vocation || "warrior",
    );

    // Spawn at Valorheim center (tile 50, 50 → pixels)
    const spawn = MovementSystem.tileToPixel(50, 50);
    player.x = spawn.px;
    player.y = spawn.py;

    this.state.players.set(client.sessionId, player);

    console.log(
      `[GameRoom] ${player.name} (${player.vocation}) joined. Players: ${this.state.players.size}`,
    );
  }

  onLeave(client: Client, consented: boolean) {
    const player = this.state.players.get(client.sessionId);
    if (player) {
      console.log(`[GameRoom] ${player.name} left.`);
    }

    if (consented) {
      this.state.players.delete(client.sessionId);
    } else {
      // Give 60s reconnect window
      this.allowReconnection(client, 60)
        .then(() => {
          console.log(`[GameRoom] ${client.sessionId} reconnected`);
        })
        .catch(() => {
          this.state.players.delete(client.sessionId);
          console.log(`[GameRoom] ${client.sessionId} timed out`);
        });
    }
  }

  onDispose() {
    if (this.tickInterval) clearInterval(this.tickInterval);
    console.log(`[GameRoom] Room ${this.roomId} disposed`);
  }

  // ─── Game Loop ────────────────────────────────────────────

  private startGameLoop() {
    // 20 Hz server tick (50ms)
    this.tickInterval = setInterval(() => {
      this.tick();
    }, WORLD.SERVER_TICK_MS);
  }

  private tick() {
    const now = Date.now();
    const deltaMs = now - this.lastTickTime;
    this.lastTickTime = now;

    this.state.tick += 1;
    this.state.serverTime = now;

    // Tick all players
    this.state.players.forEach((player) => {
      if (!player.isDead) {
        CombatSystem.tickStatusEffects(player, deltaMs);
        CombatSystem.tickRegeneration(player, deltaMs);
      }
    });

    // Tick creature AI
    this.state.creatures.forEach((creature) => {
      if (!creature.isDead) {
        this.tickCreatureAI(creature, deltaMs);
      }
    });

    // Expire item drops (10 min)
    const now2 = Date.now();
    this.state.drops.forEach((drop, id) => {
      if (drop.expiresAt < now2) {
        this.state.drops.delete(id);
      }
    });
  }

  private tickCreatureAI(creature: CreatureSchema, _deltaMs: number) {
    // Basic aggro: find nearest player in range
    if (!creature.targetId) {
      let nearestDist = Infinity;
      let nearestId = "";

      this.state.players.forEach((player, id) => {
        if (player.isDead) return;
        const dist = MovementSystem.euclideanDistanceTiles(
          creature.x,
          creature.y,
          player.x,
          player.y,
        );
        const aggroRange = 6; // TODO: from creature definition
        if (dist < aggroRange && dist < nearestDist) {
          nearestDist = dist;
          nearestId = id;
        }
      });

      if (nearestId) {
        creature.targetId = nearestId;
      }
    }

    // TODO: pathfinding and movement toward target
    // TODO: attack when in melee range
  }

  // ─── Message Handlers ─────────────────────────────────────

  private setupMessageHandlers() {
    // Client requests to move
    this.onMessage(
      "move",
      (client, data: { x: number; y: number; direction: string }) => {
        const player = this.state.players.get(client.sessionId);
        if (!player) return;

        MovementSystem.applyMove(player, data.x, data.y, data.direction);
      },
    );

    // Client requests to attack a target
    this.onMessage("attack", (client, data: { targetId: string }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;

      const target = this.state.creatures.get(data.targetId);
      if (!target) return;

      // Range check (melee = 1.5 tiles)
      const dist = MovementSystem.euclideanDistanceTiles(
        player.x,
        player.y,
        target.x,
        target.y,
      );
      if (dist > 1.5) return;

      const result = CombatSystem.playerAttackCreature(player, target);

      // Broadcast damage event to all clients in room
      this.broadcast("damage_event", {
        attackerId: player.id,
        targetId: target.id,
        damage: result.damage,
        isCritical: result.isCritical,
      });

      // Handle creature death
      if (result.targetDied) {
        this.handleCreatureDeath(player, target);
      }
    });

    // Client sends a chat message
    this.onMessage(
      "chat",
      (client, data: { channel: string; message: string }) => {
        const player = this.state.players.get(client.sessionId);
        if (!player) return;

        // Basic sanitization
        const message = String(data.message).slice(0, 255);

        this.broadcast("chat_message", {
          channel: data.channel,
          senderId: player.id,
          senderName: player.name,
          message,
          timestamp: Date.now(),
        });
      },
    );

    // Client picks up a drop
    this.onMessage("pickup_item", (client, data: { dropId: string }) => {
      const player = this.state.players.get(client.sessionId);
      if (!player) return;

      const drop = this.state.drops.get(data.dropId);
      if (!drop) return;

      const dist = MovementSystem.euclideanDistanceTiles(
        player.x,
        player.y,
        drop.x,
        drop.y,
      );
      if (dist > 2) return; // must be within 2 tiles

      // Remove drop from world
      this.state.drops.delete(data.dropId);

      // TODO: add to player's inventory (database)
      // For now, just acknowledge
      client.send("item_picked_up", {
        definitionId: drop.definitionId,
        quantity: drop.quantity,
      });
    });
  }

  // ─── Creature Death ───────────────────────────────────────

  private handleCreatureDeath(killer: PlayerSchema, creature: CreatureSchema) {
    // Award XP — crude placeholder, will use creature definition table
    const xpReward = creature.maxHp / 2;
    const results = ProgressionSystem.addXp(killer, xpReward);

    if (results.length > 0) {
      const lastResult = results[results.length - 1];
      this.broadcast("level_up", {
        playerId: killer.id,
        newLevel: lastResult.newLevel,
      });
    }

    // Simple loot drop (to be replaced with proper loot tables)
    const dropId = `drop_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    const drop =
      this.state.drops.get(dropId) ||
      (() => {
        const d = new (require("../schemas/GameRoomState").ItemDropSchema)();
        d.id = dropId;
        d.definitionId = "gold_coin";
        d.quantity = Math.floor(Math.random() * 10) + 1;
        d.x = creature.x;
        d.y = creature.y;
        d.expiresAt = Date.now() + 10 * 60 * 1000; // 10 minutes
        this.state.drops.set(dropId, d);
        return d;
      })();

    // Schedule creature respawn (30-60s for commons)
    setTimeout(
      () => {
        creature.hp = creature.maxHp;
        creature.isDead = false;
        creature.targetId = "";
      },
      30000 + Math.random() * 30000,
    );
  }

  // ─── World Setup ──────────────────────────────────────────

  private spawnInitialCreatures() {
    const spawns = [
      { id: "slime_1", def: "slime", x: 45, y: 45 },
      { id: "slime_2", def: "slime", x: 47, y: 48 },
      { id: "slime_3", def: "slime", x: 52, y: 44 },
      { id: "wolf_1", def: "wolf", x: 60, y: 55 },
      { id: "wolf_2", def: "wolf", x: 63, y: 58 },
      { id: "goblin_1", def: "goblin", x: 40, y: 60 },
      { id: "goblin_2", def: "goblin", x: 42, y: 62 },
    ];

    for (const spawn of spawns) {
      const creature = new CreatureSchema();
      const pixel = MovementSystem.tileToPixel(spawn.x, spawn.y);

      creature.id = spawn.id;
      creature.definitionId = spawn.def;
      creature.x = pixel.px;
      creature.y = pixel.py;

      // TODO: load stats from creature definitions registry
      creature.maxHp =
        spawn.def === "slime" ? 50 : spawn.def === "wolf" ? 180 : 220;
      creature.hp = creature.maxHp;

      this.state.creatures.set(spawn.id, creature);
    }

    console.log(`[GameRoom] Spawned ${spawns.length} creatures`);
  }
}
