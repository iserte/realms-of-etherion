/* eslint-disable @typescript-eslint/no-unused-vars */
import Phaser from "phaser";
import { GameBridge } from "../../bridge";
import { DEFINES } from "@roe/shared";

export class LoginScene extends Phaser.Scene {
  constructor() {
    super({ key: "LoginScene" });
  }

  create() {
    const { width, height } = this.cameras.main;

    // Background
    this.add.rectangle(0, 0, width, height, 0x0a0a1a).setOrigin(0, 0);

    // Title
    this.add
      .bitmapText(
        width / 2,
        height * 0.2,
        DEFINES.FONT_BOLD,
        "REALMS OF ETHERION",
        42,
      )
      .setOrigin(0.5)
      .setTint(0xc8a44a);

    this.add
      .bitmapText(
        width / 2,
        height * 0.28,
        DEFINES.FONT_SQUARE,
        "MMORPG 2D — Etherion Studios",
        14,
      )
      .setOrigin(0.5)
      .setTint(0x666688);

    // Name input (HTML DOM element — Vite serves these)
    const nameInput = this.add.dom(width / 2, height * 0.45).createFromHTML(`
        <div style="text-align:center; font-family: monospace;">
          <div style="color:#c8a44a; margin-bottom:8px; font-size:14px;">CHARACTER NAME</div>
          <input id="char-name" type="text" maxlength="20" placeholder="Adventurer"
            style="
              background:#111122; color:#eee; border:1px solid #c8a44a;
              padding:8px 16px; font-size:16px; font-family:monospace;
              width:220px; outline:none; letter-spacing:1px;
            "
          />
        </div>
      `);

    // Vocation selection
    let selectedVocation = "warrior";
    const vocations = ["warrior", "mage", "druid", "ranger"] as const;
    const vocationColors: Record<string, number> = {
      warrior: 0x3366cc,
      mage: 0x8833cc,
      druid: 0x228833,
      ranger: 0x886622,
    };

    this.add
      .bitmapText(
        width / 2,
        height * 0.56,
        DEFINES.FONT_ROUNDED,
        "CHOOSE YOUR VOCATION",
        13,
      )
      .setOrigin(0.5)
      .setTint(0x888899);

    const vocationButtons: Phaser.GameObjects.Rectangle[] = [];
    const vocationLabels: Phaser.GameObjects.BitmapText[] = [];

    vocations.forEach((voc, i) => {
      const bx = width / 2 - 180 + i * 120;
      const by = height * 0.63;

      const btn = this.add
        .rectangle(bx, by, 100, 50, vocationColors[voc], 0.6)
        .setInteractive()
        .setStrokeStyle(2, 0x333355);

      const label = this.add
        .bitmapText(bx, by, DEFINES.FONT_ROUNDED, voc.toUpperCase(), 12)
        .setOrigin(0.5)
        .setTint(0xccccdd);

      btn.on("pointerover", () => btn.setAlpha(0.9));
      btn.on("pointerout", () => {
        btn.setAlpha(selectedVocation === voc ? 1.0 : 0.6);
      });
      btn.on("pointerdown", () => {
        selectedVocation = voc;
        // Reset all, highlight selected
        vocationButtons.forEach((b, j) => {
          b.setAlpha(vocations[j] === voc ? 1.0 : 0.5);
          b.setStrokeStyle(2, vocations[j] === voc ? 0xc8a44a : 0x333355);
        });
      });

      vocationButtons.push(btn);
      vocationLabels.push(label);
    });

    // Highlight warrior as default
    vocationButtons[0].setAlpha(1.0);
    vocationButtons[0].setStrokeStyle(2, 0xc8a44a);

    // Enter World button
    const enterBtn = this.add
      .rectangle(width / 2, height * 0.78, 220, 54, 0xc8a44a, 0.85)
      .setInteractive()
      .setStrokeStyle(2, 0xffd700);

    this.add
      .bitmapText(
        width / 2,
        height * 0.78,
        DEFINES.FONT_SQUARE,
        "ENTER ETHERION",
        20,
      )
      .setOrigin(0.5)
      .setTint(0x110a00);

    enterBtn.on("pointerover", () => enterBtn.setAlpha(1));
    enterBtn.on("pointerout", () => enterBtn.setAlpha(0.85));

    enterBtn.on("pointerdown", () => {
      const inputEl = document.getElementById("char-name") as HTMLInputElement;
      const name = inputEl?.value.trim() || "Adventurer";

      // Transition to game
      this.scene.start("GameScene", {
        playerName: name,
        vocation: selectedVocation,
      });
    });

    // Status text
    const statusText = this.add
      .bitmapText(
        width / 2,
        height * 0.88,
        DEFINES.FONT_ROUNDED,
        "Connecting to Etherion...",
        12,
      )
      .setOrigin(0.5)
      .setTint(0x556677);

    GameBridge.on("game:connected", () => {
      statusText.setText("✓ Connected to server").setTint(0x44aa44);
    });
    GameBridge.on("game:disconnected", () => {
      statusText.setText("✗ Disconnected — retrying...").setTint(0xaa4444);
    });
  }
}
