import React from "react";
import ReactDOM from "react-dom/client";
import Phaser from "phaser";
import { gameConfig } from "./game/config";
import { HUD } from "./ui/HUD";
import "./style.css";

// 1. Mount the Phaser canvas
new Phaser.Game(gameConfig);

// 2. Mount React HUD as a DOM overlay on top of the canvas
const hudRoot = document.getElementById("hud-root")!;
ReactDOM.createRoot(hudRoot).render(
  <React.StrictMode>
    <HUD />
  </React.StrictMode>,
);
