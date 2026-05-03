import type { VocationId, ElementalResistances, CreatureType } from "./types";

// ============================================================
// XP FORMULA
// ============================================================

/**
 * XP required to reach level n+1 from level n.
 * Formula from GDD: floor(50 * n^2.3 + 100 * n)
 */
export function xpForLevel(level: number): number {
  return Math.floor(50 * Math.pow(level, 2.3) + 100 * level);
}

/**
 * Total accumulated XP to reach a given level.
 */
export function totalXpForLevel(level: number): number {
  let total = 0;
  for (let i = 1; i < level; i++) total += xpForLevel(i);
  return total;
}

// ============================================================
// DAMAGE FORMULA
// ============================================================

export interface DamageInput {
  atkBase: number;
  skillModifier: number;
  targetDef: number;
  attackerLevel: number;
  elementalMultiplier: number;
  isCritical: boolean;
  critBonus: number; // flat bonus to crit multiplier
}

/**
 * Main damage formula from GDD section 6.4.
 * Dano Final = ATK_Base × Skill_Modifier × (1 - DEF_Reduction)
 *            × Elemental_Multiplier × Critical_Multiplier × Random_Variance
 */
export function calculateDamage(input: DamageInput): number {
  const {
    atkBase,
    skillModifier,
    targetDef,
    attackerLevel,
    elementalMultiplier,
    isCritical,
    critBonus,
  } = input;

  // DEF reduction capped at 75%
  const defReduction = Math.min(
    targetDef / (targetDef + 100 + 10 * attackerLevel),
    0.75,
  );

  const critMultiplier = isCritical ? 1.5 + critBonus * 0.01 : 1.0;

  // ±5% random variance
  const variance = 0.95 + Math.random() * 0.1;

  return Math.floor(
    atkBase *
      skillModifier *
      (1 - defReduction) *
      elementalMultiplier *
      critMultiplier *
      variance,
  );
}

/**
 * Critical hit chance formula.
 * Base 5% + DEX * 0.05% + equipment bonus. Cap: 40%
 */
export function calcCritChance(dex: number, equipBonus: number = 0): number {
  return Math.min(0.05 + dex * 0.0005 + equipBonus, 0.4);
}

// ============================================================
// DEATH PENALTY
// ============================================================

export const DEATH_PENALTY = {
  xpLossPercent: 0.1, // 10% of current level XP
  xpLossWithBless: 0.05, // 5% with Bless active
  itemDropChancePerSlot: 0.1, // 10% per inventory slot
  itemDropWithBless: 0.0, // 0% with Bless
  debuffDuration: 5 * 60, // 5 minutes in seconds
  debuffStatReduction: 0.2, // -20% all stats
  corpseLifetime: 10 * 60, // 10 minutes in seconds
  pvpXpLossPercent: 0.05, // 5% XP in PVP zones
} as const;

// ============================================================
// ATTRIBUTE GAINS PER LEVEL (per vocation)
// ============================================================

export interface VocationGains {
  str: number;
  dex: number;
  int: number;
  vit: number;
  wis: number;
  freePoints: number;
}

export const VOCATION_LEVEL_GAINS: Record<VocationId, VocationGains> = {
  warrior: { str: 3, dex: 1, int: 0, vit: 3, wis: 0, freePoints: 3 },
  mage: { str: 0, dex: 1, int: 3, vit: 1, wis: 2, freePoints: 3 },
  druid: { str: 0, dex: 1, int: 1, vit: 2, wis: 3, freePoints: 3 },
  ranger: { str: 2, dex: 3, int: 0, vit: 1, wis: 1, freePoints: 3 },
};

// ============================================================
// BASE STATS PER VOCATION (level 1)
// ============================================================

export interface VocationBaseStats {
  hp: number;
  hpPerLevel: number;
  mana: number;
  manaPerLevel: number;
  stamina: number;
  speedMultiplier: number; // 1.0 = 100%
}

export const VOCATION_BASE_STATS: Record<VocationId, VocationBaseStats> = {
  warrior: {
    hp: 185,
    hpPerLevel: 15,
    mana: 50,
    manaPerLevel: 3,
    stamina: 150,
    speedMultiplier: 1.0,
  },
  mage: {
    hp: 100,
    hpPerLevel: 5,
    mana: 200,
    manaPerLevel: 15,
    stamina: 80,
    speedMultiplier: 1.05,
  },
  druid: {
    hp: 130,
    hpPerLevel: 10,
    mana: 180,
    manaPerLevel: 12,
    stamina: 100,
    speedMultiplier: 1.03,
  },
  ranger: {
    hp: 150,
    hpPerLevel: 10,
    mana: 80,
    manaPerLevel: 5,
    stamina: 130,
    speedMultiplier: 1.1,
  },
};

// ============================================================
// ELEMENTAL RESISTANCE TABLE (GDD section 6.6)
// ============================================================

export const CREATURE_RESISTANCES: Record<CreatureType, ElementalResistances> =
  {
    beast: {
      physical: 1.0,
      fire: 1.5,
      ice: 1.0,
      lightning: 1.0,
      earth: 1.0,
      holy: 1.0,
      shadow: 1.0,
    },
    undead: {
      physical: 0.5,
      fire: 1.5,
      ice: 1.0,
      lightning: 1.0,
      earth: 1.0,
      holy: 2.0,
      shadow: 0.5,
    },
    demon: {
      physical: 1.0,
      fire: 0.5,
      ice: 1.5,
      lightning: 1.0,
      earth: 1.0,
      holy: 2.0,
      shadow: 0.5,
    },
    elemental: {
      physical: 1.0,
      fire: 0.0,
      ice: 2.0,
      lightning: 1.0,
      earth: 1.0,
      holy: 1.0,
      shadow: 1.0,
    },
    humanoid: {
      physical: 1.0,
      fire: 1.0,
      ice: 1.0,
      lightning: 1.0,
      earth: 1.0,
      holy: 1.0,
      shadow: 1.5,
    },
    dragon: {
      physical: 0.5,
      fire: 0.5,
      ice: 1.0,
      lightning: 1.5,
      earth: 0.5,
      holy: 1.0,
      shadow: 1.0,
    },
    plant: {
      physical: 1.0,
      fire: 2.0,
      ice: 1.0,
      lightning: 1.0,
      earth: 0.5,
      holy: 1.0,
      shadow: 1.5,
    },
    golem: {
      physical: 0.5,
      fire: 1.0,
      ice: 1.0,
      lightning: 1.5,
      earth: 0.5,
      holy: 1.0,
      shadow: 1.0,
    },
    aberration: {
      physical: 1.0,
      fire: 1.0,
      ice: 1.0,
      lightning: 1.0,
      earth: 1.0,
      holy: 1.5,
      shadow: 0.5,
    },
  };

// ============================================================
// COMBAT CONSTANTS
// ============================================================

export const COMBAT = {
  GLOBAL_COOLDOWN_MS: 500, // 0.5s GCD between skills
  DODGE_STAMINA_COST: 25,
  DODGE_IFRAME_MS: 300, // invincibility frames
  DODGE_COOLDOWN_MS: 1500,
  BLOCK_STAMINA_DRAIN_PER_SEC: 5,
  BLOCK_STAMINA_DRAIN_PER_HIT: 10,
  BLOCK_DMG_REDUCTION_MIN: 0.4,
  BLOCK_DMG_REDUCTION_MAX: 0.6,
  BACKSTAB_BONUS: 0.15, // +15% dmg from behind
  THREAT_TANK_MULTIPLIER: 2.0, // tanks generate 2x threat
  HEAL_THREAT_RATIO: 0.5, // 1 threat per 2 HP healed
  CRIT_CHANCE_CAP: 0.4, // 40%
  DEF_REDUCTION_CAP: 0.75, // 75%
  LAG_COMPENSATION_MS: 100, // server accepts actions up to 100ms late
} as const;

// ============================================================
// WORLD CONSTANTS
// ============================================================

export const WORLD = {
  TILE_SIZE: 32, // pixels per tile
  CHUNK_SIZE: 64, // tiles per chunk
  VIEWPORT_TILES_W: 20,
  VIEWPORT_TILES_H: 15,
  MAX_LEVEL: 500,
  SPECIALIZATION_LEVEL: 50, // level at which player picks spec
  PRESTIGE_LEVEL: 500,
  PRESTIGE_RESET_LEVEL: 450,
  SERVER_TICK_MS: 50, // 20 Hz
  WAYPOINT_COST_SHORT: 100, // < 200 tiles
  WAYPOINT_COST_MEDIUM: 500, // 200-500 tiles
  WAYPOINT_COST_LONG: 2000, // > 500 tiles
  PREMIUM_WAYPOINT_DISCOUNT: 0.3,
} as const;

// ============================================================
// STATUS EFFECT DURATIONS (ms)
// ============================================================

export const STATUS_DURATIONS: Record<string, number> = {
  poisoned: 10000,
  burning: 6000,
  frozen: 3000,
  stunned: 2000,
  silenced: 5000,
  bleeding: 8000,
  cursed: 15000,
};

// ============================================================
// SKULL SYSTEM
// ============================================================

export const SKULL = {
  WHITE_KILLS_THRESHOLD: 1,
  RED_KILLS_THRESHOLD: 3,
  BLACK_KILLS_THRESHOLD: 10,
  WHITE_DURATION_MS: 15 * 60 * 1000,
  RED_DURATION_MS: 24 * 60 * 60 * 1000,
  BLACK_DURATION_MS: 7 * 24 * 60 * 60 * 1000,
  WHITE_DROP_BONUS: 0.05,
  RED_DROP_BONUS: 0.15,
  RED_XP_LOSS: 0.2,
  BLACK_XP_LOSS: 0.3,
  BLACK_EQUIPPED_DROP_CHANCE: 0.05,
} as const;

// ============================================================
// MARKETPLACE
// ============================================================

export const MARKETPLACE = {
  TAX_FREE: 0.05, // 5% for free accounts
  TAX_PREMIUM: 0.02, // 2% for premium
  LISTING_FREE: 20, // max simultaneous listings
  LISTING_PREMIUM: 50,
  DURATION_FREE_H: 24,
  DURATION_PREMIUM_H: 48,
} as const;

// ============================================================
// DEFINES
// ============================================================

export const DEFINES = {
  FONT_BOLD: "thick_8x8",
  FONT_SQUARE: "square_6x6",
  FONT_ROUNDED: "round_6x6",
} as const;
