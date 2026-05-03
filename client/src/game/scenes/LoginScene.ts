/* eslint-disable @typescript-eslint/no-unused-vars */
import Phaser from "phaser";
import { GameBridge } from "../../bridge";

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
      .text(width / 2, height * 0.2, "REALMS OF ETHERION", {
        fontFamily: "serif",
        fontSize: "42px",
        color: "#c8a44a",
        stroke: "#3a2a00",
        strokeThickness: 4,
      })
      .setOrigin(0.5);

    this.add
      .text(width / 2, height * 0.28, "MMORPG 2D — Etherion Studios", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#666688",
      })
      .setOrigin(0.5);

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
      .text(width / 2, height * 0.56, "CHOOSE YOUR VOCATION", {
        fontFamily: "monospace",
        fontSize: "13px",
        color: "#888899",
      })
      .setOrigin(0.5);

    const vocationButtons: Phaser.GameObjects.Rectangle[] = [];
    const vocationLabels: Phaser.GameObjects.Text[] = [];

    vocations.forEach((voc, i) => {
      const bx = width / 2 - 180 + i * 120;
      const by = height * 0.63;

      const btn = this.add
        .rectangle(bx, by, 100, 50, vocationColors[voc], 0.6)
        .setInteractive()
        .setStrokeStyle(2, 0x333355);

      const label = this.add
        .text(bx, by, voc.toUpperCase(), {
          fontFamily: "monospace",
          fontSize: "12px",
          color: "#ccccdd",
        })
        .setOrigin(0.5);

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
      .text(width / 2, height * 0.78, "ENTER ETHERION", {
        fontFamily: "serif",
        fontSize: "20px",
        color: "#110a00",
      })
      .setOrigin(0.5);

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
      .text(width / 2, height * 0.88, "Connecting to Etherion...", {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#556677",
      })
      .setOrigin(0.5);

    GameBridge.on("game:connected", () => {
      statusText.setText("✓ Connected to server").setColor("#44aa44");
    });
    GameBridge.on("game:disconnected", () => {
      statusText.setText("✗ Disconnected — retrying...").setColor("#aa4444");
    });
  }
}
