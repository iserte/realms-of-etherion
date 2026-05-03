import {
  calculateDamage,
  COMBAT,
  STATUS_DURATIONS,
  CREATURE_RESISTANCES,
} from "@roe/shared";
import type { DamageType, StatusEffectType, CreatureType } from "@roe/shared";
import {
  PlayerSchema,
  CreatureSchema,
  StatusEffectSchema,
} from "../schemas/GameRoomState";

export interface AttackResult {
  damage: number;
  isCritical: boolean;
  statusApplied?: StatusEffectType;
  targetDied: boolean;
}

export class CombatSystem {
  /**
   * Resolves an auto-attack from an entity to a target creature.
   * All damage is calculated server-side.
   */
  static playerAttackCreature(
    attacker: PlayerSchema,
    target: CreatureSchema,
  ): AttackResult {
    if (attacker.isDead || target.isDead) {
      return { damage: 0, isCritical: false, targetDied: false };
    }

    const isCritical = Math.random() < attacker.critChance;
    const creatureType = this.getCreatureType(target.definitionId);
    const elementalMult = this.getElementalMultiplier("physical", creatureType);

    const damage = calculateDamage({
      atkBase: attacker.atk,
      skillModifier: 1.0, // auto-attack has no modifier
      targetDef: 5, // TODO: fetch from creature definition
      attackerLevel: attacker.level,
      elementalMultiplier: elementalMult,
      isCritical,
      critBonus: 0,
    });

    target.hp = Math.max(0, target.hp - damage);
    const targetDied = target.hp <= 0;

    if (targetDied) {
      target.isDead = true;
    }

    return { damage, isCritical, targetDied };
  }

  /**
   * Resolves a creature auto-attacking a player.
   */
  static creatureAttackPlayer(
    attacker: CreatureSchema,
    target: PlayerSchema,
    atkPower: number,
  ): AttackResult {
    if (attacker.isDead || target.isDead) {
      return { damage: 0, isCritical: false, targetDied: false };
    }

    const isCritical = Math.random() < 0.03; // creatures have 3% base crit

    const damage = calculateDamage({
      atkBase: atkPower,
      skillModifier: 1.0,
      targetDef: target.def,
      attackerLevel: 1,
      elementalMultiplier: 1.0,
      isCritical,
      critBonus: 0,
    });

    target.hp = Math.max(0, target.hp - damage);
    const targetDied = target.hp <= 0;

    if (targetDied) {
      target.isDead = true;
    }

    return { damage, isCritical, targetDied };
  }

  /**
   * Applies a status effect to a player.
   */
  static applyStatusEffect(
    target: PlayerSchema,
    effectType: StatusEffectType,
    sourceId: string,
  ): void {
    // Check if already has this effect
    const existing = target.statusEffects.find((e) => e.type === effectType);

    if (existing) {
      // Refresh duration
      existing.duration = STATUS_DURATIONS[effectType] ?? 5000;
      return;
    }

    const effect = new StatusEffectSchema();
    effect.type = effectType;
    effect.duration = STATUS_DURATIONS[effectType] ?? 5000;
    effect.sourceId = sourceId;
    target.statusEffects.push(effect);
  }

  /**
   * Removes a status effect from a player (e.g., via Purify skill).
   */
  static removeStatusEffect(
    target: PlayerSchema,
    effectType: StatusEffectType,
  ): boolean {
    const index = target.statusEffects.findIndex((e) => e.type === effectType);
    if (index === -1) return false;
    target.statusEffects.splice(index, 1);
    return true;
  }

  /**
   * Ticks all active status effects on a player (call every server tick).
   * Returns total damage dealt by DoT effects this tick.
   */
  static tickStatusEffects(target: PlayerSchema, deltaMs: number): number {
    let dotDamage = 0;

    for (let i = target.statusEffects.length - 1; i >= 0; i--) {
      const effect = target.statusEffects[i]!;
      effect.duration -= deltaMs;

      if (effect.duration <= 0) {
        target.statusEffects.splice(i, 1);
        continue;
      }

      // Apply per-tick DoT damage (normalized to per-second rates)
      const tickSeconds = deltaMs / 1000;
      switch (effect.type) {
        case "poisoned":
          // -3% HP/s
          dotDamage += Math.floor(target.maxHp * 0.03 * tickSeconds);
          break;
        case "burning":
          // -5% HP/s
          dotDamage += Math.floor(target.maxHp * 0.05 * tickSeconds);
          break;
        case "bleeding":
          // -2% HP/s per stack (max 5 stacks)
          const stacks = Math.min(effect.stackCount || 1, 5);
          dotDamage += Math.floor(target.maxHp * 0.02 * stacks * tickSeconds);
          break;
      }
    }

    if (dotDamage > 0) {
      target.hp = Math.max(0, target.hp - dotDamage);
      if (target.hp <= 0) target.isDead = true;
    }

    return dotDamage;
  }

  /**
   * Ticks stamina and mana regeneration.
   */
  static tickRegeneration(player: PlayerSchema, deltaMs: number): void {
    const deltaS = deltaMs / 1000;

    // Mana: passive regen ~2/s base
    if (player.mana < player.maxMana && !player.isDead) {
      player.mana = Math.min(player.maxMana, player.mana + 2 * deltaS);
    }

    // Stamina: fast regen ~30/s
    if (player.stamina < player.maxStamina) {
      player.stamina = Math.min(
        player.maxStamina,
        player.stamina + 30 * deltaS,
      );
    }

    // HP: slow regen out of combat ~1/s
    if (player.hp < player.maxHp && player.statusEffects.length === 0) {
      player.hp = Math.min(player.maxHp, player.hp + 1 * deltaS);
    }
  }

  // ─── Private helpers ──────────────────────────────────────

  private static getCreatureType(definitionId: string): CreatureType {
    // TODO: look up from creature registry
    // Defaulting to beast for now
    return "beast";
  }

  private static getElementalMultiplier(
    damageType: DamageType,
    creatureType: CreatureType,
  ): number {
    const resistances = CREATURE_RESISTANCES[creatureType];
    return resistances[damageType as keyof typeof resistances] ?? 1.0;
  }
}
