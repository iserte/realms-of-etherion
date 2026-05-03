// ============================================================
// PLAYER
// ============================================================

export type VocationId = "warrior" | "mage" | "druid" | "ranger";

export type SpecializationId =
  | "guardian"
  | "berserker"
  | "elementalist"
  | "arcanist"
  | "restorer"
  | "summoner"
  | "sharpshooter"
  | "hunter";

export interface PlayerStats {
  str: number; // Força
  dex: number; // Destreza
  int: number; // Inteligência
  vit: number; // Vitalidade
  wis: number; // Sabedoria
}

export interface PlayerState {
  id: string;
  name: string;
  vocation: VocationId;
  specialization: SpecializationId | null;
  level: number;
  xp: number;
  xpToNextLevel: number;
  prestige: number;

  // Resources
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;

  // Position
  x: number;
  y: number;
  direction: Direction;
  isMoving: boolean;

  // Stats
  stats: PlayerStats;
  atk: number;
  matk: number;
  def: number;
  speed: number;
  critChance: number;
  critDmg: number;

  // Status
  statusEffects: StatusEffect[];
  isDead: boolean;
  skullType: SkullType;

  // Social
  guildId: string | null;
  partyId: string | null;
  isMentor: boolean;
}

// ============================================================
// MOVEMENT & POSITION
// ============================================================

export type Direction = "N" | "NE" | "E" | "SE" | "S" | "SW" | "W" | "NW";

export interface Vector2 {
  x: number;
  y: number;
}

// ============================================================
// COMBAT
// ============================================================

export type DamageType =
  | "physical"
  | "fire"
  | "ice"
  | "lightning"
  | "earth"
  | "holy"
  | "shadow";

export type StatusEffectType =
  | "poisoned"
  | "burning"
  | "frozen"
  | "stunned"
  | "silenced"
  | "bleeding"
  | "cursed"
  | "blessed";

export type SkullType = "none" | "white" | "red" | "black";

export interface StatusEffect {
  type: StatusEffectType;
  duration: number; // ms remaining
  stackCount?: number; // for stackable effects (bleeding)
  sourceId?: string; // who applied it
}

export interface DamageEvent {
  attackerId: string;
  targetId: string;
  damage: number;
  damageType: DamageType;
  isCritical: boolean;
  skillId?: string;
}

export interface HealEvent {
  healerId: string;
  targetId: string;
  amount: number;
  skillId?: string;
}

export interface DeathEvent {
  entityId: string;
  killerId?: string;
  xpLost: number;
  itemsDropped: ItemDrop[];
}

// ============================================================
// SKILLS
// ============================================================

export type SkillTargetType = "single" | "aoe" | "self" | "ground";
export type SkillResourceType = "mana" | "stamina" | "hp_percent";

export interface SkillDefinition {
  id: string;
  name: string;
  description: string;
  vocation: VocationId;
  specialization: SpecializationId | null; // null = base skill
  levelRequired: number;
  targetType: SkillTargetType;
  resource: SkillResourceType;
  resourceCost: number;
  cooldown: number; // ms
  castTime: number; // ms, 0 = instant
  range: number; // tiles
  aoeRadius?: number; // tiles, for AoE skills
  damageMultiplier?: number;
  healMultiplier?: number;
  statusEffect?: StatusEffectType;
  isPassive: boolean;
}

export interface SkillSlot {
  slotIndex: number; // 0-11 (hotbar)
  skillId: string | null;
  cooldownEnd: number; // timestamp ms
}

// ============================================================
// ITEMS & LOOT
// ============================================================

export type ItemRarity =
  | "common"
  | "uncommon"
  | "rare"
  | "epic"
  | "legendary"
  | "mythic";

export type ItemType =
  | "weapon_melee"
  | "weapon_ranged"
  | "weapon_magic"
  | "shield"
  | "armor_head"
  | "armor_chest"
  | "armor_legs"
  | "armor_boots"
  | "ring"
  | "amulet"
  | "belt"
  | "consumable"
  | "material"
  | "quest";

export interface ItemAffix {
  id: string;
  type: "offensive" | "defensive" | "utility" | "special";
  stat: string;
  value: number;
  isPercent: boolean;
}

export interface ItemDefinition {
  id: string;
  name: string;
  description: string;
  type: ItemType;
  rarity: ItemRarity;
  levelRequired: number;
  allowedVocations: VocationId[];
  baseAtk?: number;
  baseDef?: number;
  baseHp?: number;
  baseMana?: number;
  maxDurability: number;
  isTradeable: boolean;
  iconKey: string; // Phaser texture key
}

export interface ItemInstance {
  instanceId: string; // unique ID for this specific item
  definitionId: string;
  durability: number;
  affixes: ItemAffix[];
  isSoulbound: boolean;
}

export interface ItemDrop {
  definitionId: string;
  quantity: number;
  x: number;
  y: number;
}

export interface EquipmentSlots {
  head: ItemInstance | null;
  chest: ItemInstance | null;
  legs: ItemInstance | null;
  boots: ItemInstance | null;
  weapon: ItemInstance | null;
  offhand: ItemInstance | null;
  ring1: ItemInstance | null;
  ring2: ItemInstance | null;
  amulet: ItemInstance | null;
  belt: ItemInstance | null;
}

// ============================================================
// CREATURES / ENEMIES
// ============================================================

export type CreatureClassification =
  | "common"
  | "uncommon"
  | "rare"
  | "elite"
  | "boss"
  | "raid_boss";

export type CreatureType =
  | "beast"
  | "undead"
  | "demon"
  | "elemental"
  | "humanoid"
  | "dragon"
  | "plant"
  | "golem"
  | "aberration";

export interface ElementalResistances {
  physical: number;
  fire: number;
  ice: number;
  lightning: number;
  earth: number;
  holy: number;
  shadow: number;
}

export interface CreatureDefinition {
  id: string;
  name: string;
  type: CreatureType;
  classification: CreatureClassification;
  level: number;
  hp: number;
  atk: number;
  def: number;
  speed: number;
  xpReward: number;
  aggroRange: number; // tiles
  leashRange: number; // tiles
  resistances: ElementalResistances;
  lootTable: LootTableEntry[];
  spriteKey: string;
  biomes: string[];
}

export interface LootTableEntry {
  definitionId: string;
  chance: number; // 0.0 - 1.0
  minQuantity: number;
  maxQuantity: number;
  goldMin?: number;
  goldMax?: number;
}

// ============================================================
// WORLD / MAP
// ============================================================

export type BiomeId =
  | "plains"
  | "forest"
  | "mountains"
  | "desert"
  | "swamp"
  | "tundra"
  | "volcanic"
  | "underground";

export interface ChunkCoord {
  cx: number;
  cy: number;
}

// ============================================================
// NETWORKING — Messages (Client → Server)
// ============================================================

export interface C2S_Move {
  type: "move";
  x: number;
  y: number;
  direction: Direction;
}

export interface C2S_UseSkill {
  type: "use_skill";
  skillId: string;
  targetId?: string; // entity id for single-target
  targetX?: number; // tile coords for ground-target AoE
  targetY?: number;
}

export interface C2S_Attack {
  type: "attack";
  targetId: string;
}

export interface C2S_PickupItem {
  type: "pickup_item";
  dropId: string;
}

export interface C2S_Chat {
  type: "chat";
  channel: ChatChannel;
  message: string;
}

export type C2S_Message =
  | C2S_Move
  | C2S_UseSkill
  | C2S_Attack
  | C2S_PickupItem
  | C2S_Chat;

// ============================================================
// NETWORKING — Messages (Server → Client)
// ============================================================

export interface S2C_WorldState {
  type: "world_state";
  players: PlayerState[];
  creatures: CreatureState[];
  drops: ItemDrop[];
  tick: number;
}

export interface S2C_DamageEvent {
  type: "damage_event";
  event: DamageEvent;
}

export interface S2C_StatusEffect {
  type: "status_effect";
  entityId: string;
  effect: StatusEffect;
  action: "add" | "remove";
}

export interface S2C_ChatMessage {
  type: "chat_message";
  channel: ChatChannel;
  senderId: string;
  senderName: string;
  message: string;
  timestamp: number;
}

export interface S2C_LevelUp {
  type: "level_up";
  newLevel: number;
  statGains: Partial<PlayerStats>;
}

export type S2C_Message =
  | S2C_WorldState
  | S2C_DamageEvent
  | S2C_StatusEffect
  | S2C_ChatMessage
  | S2C_LevelUp;

// ============================================================
// CHAT
// ============================================================

export type ChatChannel =
  | "local"
  | "yell"
  | "trade"
  | "global"
  | "party"
  | "guild"
  | "whisper";

// ============================================================
// CREATURE STATE (runtime, not definition)
// ============================================================

export interface CreatureState {
  id: string;
  definitionId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  direction: Direction;
  isMoving: boolean;
  isDead: boolean;
  statusEffects: StatusEffect[];
  targetId: string | null;
}
