import Phaser from "phaser";
import { BootScene } from "./scenes/BootScene";
import { LoginScene } from "./scenes/LoginScene";
import { GameScene } from "./scenes/GameScene";
import { WORLD } from "@roe/shared";

export const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  width: WORLD.VIEWPORT_TILES_W * WORLD.TILE_SIZE * 1.5, // 960
  height: WORLD.VIEWPORT_TILES_H * WORLD.TILE_SIZE * 1.5, // 720
  backgroundColor: "#0a0a1a",
  dom: {
    createContainer: true,
  },
  physics: {
    default: "arcade",
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: import.meta.env.DEV,
    },
  },
  scene: [BootScene, LoginScene, GameScene],
  parent: "game-container",
  pixelArt: true, // critical for pixel art — disables anti-aliasing
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
};
