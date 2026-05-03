import { WORLD } from "@roe/shared";
import { PlayerSchema } from "../schemas/GameRoomState";

const MAX_SPEED_TILES_PER_TICK = 2; // max tiles moved per server tick
const TILE = WORLD.TILE_SIZE;

export class MovementSystem {
  /**
   * Validates and applies a movement request from the client.
   * Server is authoritative: if position delta is impossible, it rejects.
   * Returns true if movement was accepted.
   */
  static applyMove(
    player: PlayerSchema,
    targetX: number,
    targetY: number,
    direction: string,
  ): boolean {
    if (player.isDead) return false;

    const dx = Math.abs(targetX - player.x);
    const dy = Math.abs(targetY - player.y);
    const distanceTiles = Math.sqrt(dx * dx + dy * dy) / TILE;

    // Reject teleportation / speed hacks
    if (distanceTiles > MAX_SPEED_TILES_PER_TICK) {
      console.warn(
        `[MovementSystem] Speed hack detected for player ${player.id}: ` +
          `moved ${distanceTiles.toFixed(2)} tiles in one tick`,
      );
      return false;
    }

    player.x = targetX;
    player.y = targetY;
    player.direction = direction;
    player.isMoving = dx > 0 || dy > 0;

    return true;
  }

  /**
   * Checks if a tile position is walkable.
   * TODO: integrate with actual tilemap collision data.
   */
  static isTileWalkable(tileX: number, tileY: number): boolean {
    // Placeholder — will be replaced with actual collision map lookup
    return true;
  }

  /**
   * Converts pixel coordinates to tile coordinates.
   */
  static pixelToTile(px: number, py: number): { tx: number; ty: number } {
    return {
      tx: Math.floor(px / TILE),
      ty: Math.floor(py / TILE),
    };
  }

  /**
   * Converts tile coordinates to pixel center.
   */
  static tileToPixel(tx: number, ty: number): { px: number; py: number } {
    return {
      px: tx * TILE + TILE / 2,
      py: ty * TILE + TILE / 2,
    };
  }

  /**
   * Calculates Manhattan distance in tiles between two pixel positions.
   */
  static distanceInTiles(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): number {
    return (Math.abs(x1 - x2) + Math.abs(y1 - y2)) / TILE;
  }

  /**
   * Calculates Euclidean distance in tiles.
   */
  static euclideanDistanceTiles(
    x1: number,
    y1: number,
    x2: number,
    y2: number,
  ): number {
    const dx = x1 - x2;
    const dy = y1 - y2;
    return Math.sqrt(dx * dx + dy * dy) / TILE;
  }
}
