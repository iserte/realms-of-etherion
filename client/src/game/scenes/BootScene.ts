import { DEFINES } from "@roe/shared";
import Phaser from "phaser";

export class BootScene extends Phaser.Scene {
  constructor() {
    super({ key: "BootScene" });
  }

  preload() {
    this.loadFonts();

    // Progress bar
    const { width, height } = this.cameras.main;

    const progressBox = this.add.graphics();
    progressBox.fillStyle(0x222222, 0.8);
    progressBox.fillRect(width / 2 - 160, height / 2 - 25, 320, 50);

    const progressBar = this.add.graphics();

    const loadingText = this.add
      .text(width / 2, height / 2 - 50, "Loading Etherion...", {
        fontFamily: "monospace",
        fontSize: "20px",
        color: "#c0a060",
      })
      .setOrigin(0.5);

    this.load.on("progress", (value: number) => {
      progressBar.clear();
      progressBar.fillStyle(0xc0a060, 1);
      progressBar.fillRect(width / 2 - 155, height / 2 - 20, 310 * value, 40);
    });

    this.load.on("complete", () => {
      progressBar.destroy();
      progressBox.destroy();
      loadingText.destroy();
    });

    // ─── Placeholder tilemap & sprites ────────────────────
    // These will be replaced with actual Aseprite exports.
    // For now we generate procedural graphics in code.

    // Generate a simple grass tileset programmatically
    this.generatePlaceholderAssets();
  }

  create() {
    this.scene.start("LoginScene");
  }

  private generatePlaceholderAssets() {
    // We'll create simple colored rectangles as placeholder sprites
    // until real pixel art assets are available.
    // Phaser can use Graphics objects converted to textures.

    const gfx = this.make.graphics({});

    // Grass tile (32x32)
    gfx.fillStyle(0x4a7c3f);
    gfx.fillRect(0, 0, 32, 32);
    gfx.fillStyle(0x3d6b35);
    gfx.fillRect(0, 0, 16, 16);
    gfx.fillRect(16, 16, 16, 16);
    gfx.generateTexture("tile_grass", 32, 32);
    gfx.clear();

    // Stone/dirt tile
    gfx.fillStyle(0x7a6a5a);
    gfx.fillRect(0, 0, 32, 32);
    gfx.fillStyle(0x6a5a4a);
    gfx.fillRect(1, 1, 30, 30);
    gfx.generateTexture("tile_stone", 32, 32);
    gfx.clear();

    // Water tile
    gfx.fillStyle(0x2255aa);
    gfx.fillRect(0, 0, 32, 32);
    gfx.fillStyle(0x3366bb);
    gfx.fillRect(0, 8, 32, 4);
    gfx.fillRect(0, 20, 32, 4);
    gfx.generateTexture("tile_water", 32, 32);
    gfx.clear();

    // Player sprites (64x64) — one per direction state
    // Warrior placeholder: blue square
    gfx.fillStyle(0x3366cc);
    gfx.fillRect(16, 8, 32, 40); // body
    gfx.fillStyle(0xffcc99);
    gfx.fillRect(20, 4, 24, 18); // head
    gfx.generateTexture("player_warrior_idle_S", 64, 64);
    gfx.clear();

    // Mage placeholder: purple
    gfx.fillStyle(0x8833cc);
    gfx.fillRect(16, 8, 32, 40);
    gfx.fillStyle(0xffcc99);
    gfx.fillRect(20, 4, 24, 18);
    gfx.generateTexture("player_mage_idle_S", 64, 64);
    gfx.clear();

    // Creature: slime — green circle
    gfx.fillStyle(0x44bb44);
    gfx.fillEllipse(32, 32, 40, 30);
    gfx.fillStyle(0x33aa33);
    gfx.fillEllipse(32, 36, 36, 22);
    gfx.generateTexture("creature_slime", 64, 64);
    gfx.clear();

    // Creature: wolf — gray
    gfx.fillStyle(0x888888);
    gfx.fillRect(12, 20, 40, 28); // body
    gfx.fillRect(20, 10, 22, 20); // head
    gfx.generateTexture("creature_wolf", 64, 64);
    gfx.clear();

    // Creature: goblin — brown
    gfx.fillStyle(0x996633);
    gfx.fillRect(18, 16, 28, 36);
    gfx.fillRect(20, 8, 24, 20);
    gfx.generateTexture("creature_goblin", 64, 64);
    gfx.clear();

    // HP bar background
    gfx.fillStyle(0x550000);
    gfx.fillRect(0, 0, 48, 6);
    gfx.generateTexture("hpbar_bg", 48, 6);
    gfx.clear();

    // HP bar fill
    gfx.fillStyle(0xdd2222);
    gfx.fillRect(0, 0, 48, 6);
    gfx.generateTexture("hpbar_fill", 48, 6);
    gfx.clear();

    // Item drop glow
    gfx.fillStyle(0xffdd44, 0.8);
    gfx.fillCircle(16, 16, 14);
    gfx.generateTexture("item_drop", 32, 32);
    gfx.clear();

    gfx.destroy();
  }

  private loadFonts() {
    this.load.setPath("assets/fonts");

    this.load.bitmapFont(
      DEFINES.FONT_BOLD,
      `${DEFINES.FONT_BOLD}.png`,
      `${DEFINES.FONT_BOLD}.xml`,
    );

    this.load.bitmapFont(
      DEFINES.FONT_SQUARE,
      `${DEFINES.FONT_SQUARE}.png`,
      `${DEFINES.FONT_SQUARE}.xml`,
    );

    this.load.bitmapFont(
      DEFINES.FONT_ROUNDED,
      `${DEFINES.FONT_ROUNDED}.png`,
      `${DEFINES.FONT_ROUNDED}.xml`,
    );
  }
}
