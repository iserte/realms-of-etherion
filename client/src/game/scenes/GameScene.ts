/* eslint-disable @typescript-eslint/no-unused-vars */
import Phaser from "phaser";
import { Network } from "../../NetworkManager";
import { GameBridge } from "../../bridge";
import { WORLD } from "@roe/shared";
import type { Direction } from "@roe/shared";

const TILE = WORLD.TILE_SIZE;
const PLAYER_SPEED = 160; // px/s

interface GameSceneData {
  playerName: string;
  vocation: string;
}

// ─── Local representation of networked entities ───────────

interface RemotePlayer {
  sprite: Phaser.GameObjects.Image;
  nameLabel: Phaser.GameObjects.Text;
  hpBarBg: Phaser.GameObjects.Image;
  hpBarFill: Phaser.GameObjects.Image;
  sessionId: string;
}

interface RemoteCreature {
  sprite: Phaser.GameObjects.Image;
  nameLabel: Phaser.GameObjects.Text;
  hpBarBg: Phaser.GameObjects.Image;
  hpBarFill: Phaser.GameObjects.Image;
  id: string;
  definitionId: string;
}

export class GameScene extends Phaser.Scene {
  // Our player
  private playerSprite!: Phaser.GameObjects.Image;
  private playerName = "Adventurer";
  private playerVocation = "warrior";

  // Movement
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: {
    up: Phaser.Input.Keyboard.Key;
    down: Phaser.Input.Keyboard.Key;
    left: Phaser.Input.Keyboard.Key;
    right: Phaser.Input.Keyboard.Key;
  };

  // Target
  private selectedTargetId: string | null = null;
  private targetHighlight!: Phaser.GameObjects.Rectangle;

  // Remote entities
  private remotePlayers = new Map<string, RemotePlayer>();
  private remoteCreatures = new Map<string, RemoteCreature>();

  // Floating text pool
  private floatingTexts: Phaser.GameObjects.Text[] = [];

  // Network send throttle (don't spam server every frame)
  private lastMoveSent = 0;
  private readonly MOVE_SEND_INTERVAL = 50; // 20 Hz

  constructor() {
    super({ key: "GameScene" });
  }

  // ─── Lifecycle ──────────────────────────────────────────

  init(data: GameSceneData) {
    this.playerName = data.playerName || "Adventurer";
    this.playerVocation = data.vocation || "warrior";
  }

  create() {
    this.createWorld();
    this.createPlayer();
    this.createCamera();
    this.createInput();
    this.createTargetHighlight();
    this.connectToServer();
    this.setupBridgeListeners();
    this.scene.launch("UIScene"); // React HUD layer runs as overlay scene
  }

  update(_time: number, delta: number) {
    this.handleMovement(delta);
  }

  // ─── World ──────────────────────────────────────────────

  private createWorld() {
    const mapW = 100; // tiles
    const mapH = 100;

    // Simple procedural tile grid (placeholder until Tiled maps)
    for (let ty = 0; ty < mapH; ty++) {
      for (let tx = 0; tx < mapW; tx++) {
        const px = tx * TILE;
        const py = ty * TILE;

        // Border = stone, rest = grass with some variation
        const isWater =
          tx === 0 || ty === 0 || tx === mapW - 1 || ty === mapH - 1;
        const isStone = !isWater && (tx % 20 === 0 || ty % 20 === 0);
        const key = isWater
          ? "tile_water"
          : isStone
            ? "tile_stone"
            : "tile_grass";

        this.add.image(px + 16, py + 16, key).setDepth(0);
      }
    }

    // World bounds
    this.physics.world.setBounds(0, 0, mapW * TILE, mapH * TILE);
  }

  private createPlayer() {
    const spawnPx = 50 * TILE + 16;
    const spawnPy = 50 * TILE + 16;

    this.playerSprite = this.add
      .image(spawnPx, spawnPy, `player_${this.playerVocation}_idle_S`)
      .setDepth(5);

    // Name label
    this.add
      .text(spawnPx, spawnPy - 38, this.playerName, {
        fontFamily: "monospace",
        fontSize: "11px",
        color: "#ffffff",
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(6)
      .setName("local_player_name");
  }

  private createCamera() {
    this.cameras.main.setBounds(0, 0, 100 * TILE, 100 * TILE);
    this.cameras.main.startFollow(this.playerSprite, true, 0.1, 0.1);
    this.cameras.main.setZoom(1.5);
  }

  private createInput() {
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      up: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      down: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S),
      left: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      right: this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D),
    };

    // Click to select target
    this.input.on("pointerdown", (ptr: Phaser.Input.Pointer) => {
      this.handleClick(ptr);
    });

    // Tab-targeting
    this.input
      .keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.TAB)
      .on("down", () => this.cycleTarget());

    // Attack with Space or F
    this.input
      .keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.F)
      .on("down", () => this.attackTarget());
  }

  private createTargetHighlight() {
    this.targetHighlight = this.add
      .rectangle(0, 0, 64, 64, 0xff0000, 0)
      .setStrokeStyle(2, 0xff3333, 0.8)
      .setDepth(4)
      .setVisible(false);
  }

  // ─── Movement ───────────────────────────────────────────

  private handleMovement(delta: number) {
    const speed = PLAYER_SPEED * (delta / 1000);

    let dx = 0;
    let dy = 0;

    if (this.wasd.left.isDown || this.cursors.left.isDown) dx -= speed;
    if (this.wasd.right.isDown || this.cursors.right.isDown) dx += speed;
    if (this.wasd.up.isDown || this.cursors.up.isDown) dy -= speed;
    if (this.wasd.down.isDown || this.cursors.down.isDown) dy += speed;

    // Normalize diagonal
    if (dx !== 0 && dy !== 0) {
      dx *= 0.707;
      dy *= 0.707;
    }

    if (dx !== 0 || dy !== 0) {
      const newX = Phaser.Math.Clamp(
        this.playerSprite.x + dx,
        TILE,
        100 * TILE - TILE,
      );
      const newY = Phaser.Math.Clamp(
        this.playerSprite.y + dy,
        TILE,
        100 * TILE - TILE,
      );

      this.playerSprite.setPosition(newX, newY);

      // Update name label
      const nameLabel = this.children.getByName(
        "local_player_name",
      ) as Phaser.GameObjects.Text;
      if (nameLabel) nameLabel.setPosition(newX, newY - 38);

      const dir = this.getDirection(dx, dy);

      // Send position to server (throttled)
      const now = Date.now();
      if (now - this.lastMoveSent >= this.MOVE_SEND_INTERVAL) {
        Network.sendMove(newX, newY, dir);
        this.lastMoveSent = now;
      }
    }
  }

  private getDirection(dx: number, dy: number): Direction {
    if (dx < 0 && dy < 0) return "NW";
    if (dx > 0 && dy < 0) return "NE";
    if (dx < 0 && dy > 0) return "SW";
    if (dx > 0 && dy > 0) return "SE";
    if (dx < 0) return "W";
    if (dx > 0) return "E";
    if (dy < 0) return "N";
    return "S";
  }

  // ─── Targeting ──────────────────────────────────────────

  private handleClick(ptr: Phaser.Input.Pointer) {
    const wx = ptr.worldX;
    const wy = ptr.worldY;

    // Check if clicked on a creature
    for (const [id, creature] of this.remoteCreatures) {
      const bounds = creature.sprite.getBounds();
      if (bounds.contains(wx, wy)) {
        this.selectTarget(id, "creature");
        return;
      }
    }

    // Clicked on empty space — deselect
    this.selectedTargetId = null;
    this.targetHighlight.setVisible(false);
  }

  private selectTarget(id: string, _type: "creature" | "player") {
    this.selectedTargetId = id;

    const creature = this.remoteCreatures.get(id);
    if (creature) {
      this.targetHighlight
        .setPosition(creature.sprite.x, creature.sprite.y)
        .setVisible(true);
    }
  }

  private cycleTarget() {
    const ids = [...this.remoteCreatures.keys()];
    if (ids.length === 0) return;

    const currentIdx = ids.indexOf(this.selectedTargetId ?? "");
    const nextIdx = (currentIdx + 1) % ids.length;
    this.selectTarget(ids[nextIdx], "creature");
  }

  private attackTarget() {
    if (!this.selectedTargetId) return;
    Network.sendAttack(this.selectedTargetId);
  }

  // ─── Network & Server State Sync ────────────────────────

  private async connectToServer() {
    try {
      const room = await Network.joinRoom(this.playerName, this.playerVocation);

      // When a new player joins
      room.state.players.onAdd((player, sessionId) => {
        if (sessionId === room.sessionId) return; // skip local player

        const sprite = this.add
          .image(player.x, player.y, `player_${player.vocation}_idle_S`)
          .setDepth(5);

        const nameLabel = this.add
          .text(player.x, player.y - 38, player.name, {
            fontFamily: "monospace",
            fontSize: "11px",
            color: "#88aaff",
            stroke: "#000000",
            strokeThickness: 3,
          })
          .setOrigin(0.5)
          .setDepth(6);

        const hpBarBg = this.add
          .image(player.x, player.y - 46, "hpbar_bg")
          .setDepth(6);
        const hpBarFill = this.add
          .image(player.x - 24, player.y - 46, "hpbar_fill")
          .setOrigin(0, 0.5)
          .setDepth(7);

        this.remotePlayers.set(sessionId, {
          sprite,
          nameLabel,
          hpBarBg,
          hpBarFill,
          sessionId,
        });

        player.onChange(() => {
          sprite.setPosition(player.x, player.y);
          nameLabel.setPosition(player.x, player.y - 38);
          hpBarBg.setPosition(player.x, player.y - 46);
          hpBarFill.setPosition(player.x - 24, player.y - 46);
          const hpRatio = player.hp / player.maxHp;
          hpBarFill.setScale(hpRatio, 1);
          hpBarFill.setTint(
            hpRatio < 0.25 ? 0xff3333 : hpRatio < 0.5 ? 0xffaa22 : 0xdd2222,
          );
        });
      });

      room.state.players.onRemove((_player, sessionId) => {
        const rp = this.remotePlayers.get(sessionId);
        if (rp) {
          rp.sprite.destroy();
          rp.nameLabel.destroy();
          rp.hpBarBg.destroy();
          rp.hpBarFill.destroy();
          this.remotePlayers.delete(sessionId);
        }
      });

      // Creatures
      room.state.creatures.onAdd((creature, id) => {
        const textureKey = `creature_${creature.definitionId}`;
        const fallback = this.textures.exists(textureKey)
          ? textureKey
          : "creature_slime";

        const sprite = this.add
          .image(creature.x, creature.y, fallback)
          .setDepth(5);

        const nameLabel = this.add
          .text(creature.x, creature.y - 38, creature.definitionId, {
            fontFamily: "monospace",
            fontSize: "10px",
            color: "#ff8888",
            stroke: "#000000",
            strokeThickness: 2,
          })
          .setOrigin(0.5)
          .setDepth(6);

        const hpBarBg = this.add
          .image(creature.x, creature.y - 46, "hpbar_bg")
          .setDepth(6);
        const hpBarFill = this.add
          .image(creature.x - 24, creature.y - 46, "hpbar_fill")
          .setOrigin(0, 0.5)
          .setDepth(7);

        const rc: RemoteCreature = {
          sprite,
          nameLabel,
          hpBarBg,
          hpBarFill,
          id,
          definitionId: creature.definitionId,
        };
        this.remoteCreatures.set(id, rc);

        sprite.setInteractive();
        sprite.on("pointerdown", () => this.selectTarget(id, "creature"));
        sprite.on("pointerover", () => sprite.setTint(0xffdddd));
        sprite.on("pointerout", () => sprite.clearTint());

        creature.onChange(() => {
          sprite.setPosition(creature.x, creature.y);
          sprite.setAlpha(creature.isDead ? 0.3 : 1);
          nameLabel.setPosition(creature.x, creature.y - 38);
          hpBarBg.setPosition(creature.x, creature.y - 46);
          hpBarFill.setPosition(creature.x - 24, creature.y - 46);
          const hpRatio = creature.hp / creature.maxHp;
          hpBarFill.setScale(Math.max(0, hpRatio), 1);

          // Update highlight if this is the selected target
          if (this.selectedTargetId === id) {
            this.targetHighlight.setPosition(creature.x, creature.y);
          }
        });
      });

      room.state.creatures.onRemove((_creature, id) => {
        const rc = this.remoteCreatures.get(id);
        if (rc) {
          rc.sprite.destroy();
          rc.nameLabel.destroy();
          rc.hpBarBg.destroy();
          rc.hpBarFill.destroy();
          this.remoteCreatures.delete(id);
        }
      });
    } catch (err) {
      console.error("[GameScene] Failed to connect:", err);
    }
  }

  private setupBridgeListeners() {
    GameBridge.on("combat:damage", (data) => {
      // Show floating damage text
      const creature = this.remoteCreatures.get(data.targetId);
      if (creature) {
        this.showFloatingText(
          creature.sprite.x,
          creature.sprite.y,
          `${data.damage}`,
          data.isCritical ? "#ffdd00" : "#ffffff",
          data.isCritical ? "22px" : "16px",
        );
      }
    });

    GameBridge.on("player:levelup", (data) => {
      this.showFloatingText(
        this.playerSprite.x,
        this.playerSprite.y,
        `LEVEL UP! → ${data.level}`,
        "#ffdd00",
        "20px",
      );
    });
  }

  // ─── Floating Text ──────────────────────────────────────

  private showFloatingText(
    x: number,
    y: number,
    text: string,
    color: string,
    size = "16px",
  ) {
    const t = this.add
      .text(x, y - 20, text, {
        fontFamily: "monospace",
        fontSize: size,
        color,
        stroke: "#000000",
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: t,
      y: y - 70,
      alpha: 0,
      duration: 1200,
      ease: "Power2",
      onComplete: () => t.destroy(),
    });
  }
}
