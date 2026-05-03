import {
  xpForLevel,
  VOCATION_LEVEL_GAINS,
  VOCATION_BASE_STATS,
  DEATH_PENALTY,
  WORLD,
} from "@roe/shared";
import type { VocationId } from "@roe/shared";
import { PlayerSchema } from "../schemas/GameRoomState";

export interface LevelUpResult {
  levelsGained: number;
  newLevel: number;
  statGains: {
    str: number;
    dex: number;
    int: number;
    vit: number;
    wis: number;
    freePoints: number;
  };
  hpGained: number;
  manaGained: number;
}

export class ProgressionSystem {
  /**
   * Adds XP to a player and handles level ups.
   * Returns an array of level up results (could level up multiple times).
   */
  static addXp(player: PlayerSchema, amount: number): LevelUpResult[] {
    if (player.level >= WORLD.MAX_LEVEL) return [];

    player.xp += amount;
    const results: LevelUpResult[] = [];

    while (
      player.xp >= player.xpToNextLevel &&
      player.level < WORLD.MAX_LEVEL
    ) {
      player.xp -= player.xpToNextLevel;
      const result = this.levelUp(player);
      results.push(result);
    }

    if (player.level < WORLD.MAX_LEVEL) {
      player.xpToNextLevel = xpForLevel(player.level);
    }

    return results;
  }

  /**
   * Applies death XP penalty.
   * Returns the amount of XP lost.
   */
  static applyDeathPenalty(player: PlayerSchema, hasBless: boolean): number {
    const lossPercent = hasBless
      ? DEATH_PENALTY.xpLossWithBless
      : DEATH_PENALTY.xpLossPercent;

    const currentLevelXp = xpForLevel(player.level);
    const xpLost = Math.floor(currentLevelXp * lossPercent);

    player.xp = Math.max(0, player.xp - xpLost);

    return xpLost;
  }

  /**
   * Revives a player at a temple (respawn point).
   */
  static respawn(player: PlayerSchema, spawnX: number, spawnY: number): void {
    player.isDead = false;
    player.hp = Math.floor(player.maxHp * 0.3);
    player.mana = Math.floor(player.maxMana * 0.3);
    player.x = spawnX;
    player.y = spawnY;
    // Death debuff (-20% stats for 5 min) would be applied here as a status effect
  }

  /**
   * Initializes a brand new player character.
   */
  static initializePlayer(
    player: PlayerSchema,
    name: string,
    vocation: VocationId,
  ): void {
    const base = VOCATION_BASE_STATS[vocation];

    player.name = name;
    player.vocation = vocation;
    player.level = 1;
    player.xp = 0;
    player.xpToNextLevel = xpForLevel(1);

    player.maxHp = base.hp;
    player.hp = base.hp;
    player.maxMana = base.mana;
    player.mana = base.mana;
    player.maxStamina = base.stamina;
    player.stamina = base.stamina;

    player.speed = Math.floor(160 * base.speedMultiplier);
    player.atk = 10;
    player.matk = 10;
    player.def = 5;
    player.critChance = 0.05;
  }

  // ─── Private ──────────────────────────────────────────────

  private static levelUp(player: PlayerSchema): LevelUpResult {
    player.level += 1;

    const vocation = player.vocation as VocationId;
    const gains = VOCATION_LEVEL_GAINS[vocation];
    const base = VOCATION_BASE_STATS[vocation];

    const hpGained = base.hpPerLevel;
    const manaGained = base.manaPerLevel;

    player.maxHp += hpGained;
    player.hp = player.maxHp; // full heal on level up
    player.maxMana += manaGained;
    player.mana = player.maxMana;

    // Every 10 levels, +1 free point
    const bonusFree = player.level % 10 === 0 ? 1 : 0;

    return {
      levelsGained: 1,
      newLevel: player.level,
      statGains: { ...gains, freePoints: gains.freePoints + bonusFree },
      hpGained,
      manaGained,
    };
  }
}
