import { Schema, type, MapSchema, ArraySchema } from "@colyseus/schema";

export class StatusEffectSchema extends Schema {
  @type("string") type: string = "";
  @type("number") duration: number = 0;
  @type("number") stackCount: number = 0;
  @type("string") sourceId: string = "";
}

export class PlayerSchema extends Schema {
  @type("string") id: string = "";
  @type("string") name: string = "Adventurer";
  @type("string") vocation: string = "warrior";
  @type("string") specialization: string = "";
  @type("number") level: number = 1;
  @type("number") xp: number = 0;
  @type("number") xpToNextLevel: number = 250;
  @type("number") prestige: number = 0;

  // Resources
  @type("number") hp: number = 185;
  @type("number") maxHp: number = 185;
  @type("number") mana: number = 50;
  @type("number") maxMana: number = 50;
  @type("number") stamina: number = 150;
  @type("number") maxStamina: number = 150;

  // Position
  @type("number") x: number = 0;
  @type("number") y: number = 0;
  @type("string") direction: string = "S";
  @type("boolean") isMoving: boolean = false;

  // Combat stats
  @type("number") atk: number = 10;
  @type("number") matk: number = 10;
  @type("number") def: number = 5;
  @type("number") speed: number = 160; // pixels per second
  @type("number") critChance: number = 0.05;

  // Status
  @type("boolean") isDead: boolean = false;
  @type("string") skullType: string = "none";
  @type("string") guildId: string = "";
  @type("string") partyId: string = "";

  @type([StatusEffectSchema])
  statusEffects = new ArraySchema<StatusEffectSchema>();
}

export class CreatureSchema extends Schema {
  @type("string") id: string = "";
  @type("string") definitionId: string = "";
  @type("number") x: number = 0;
  @type("number") y: number = 0;
  @type("number") hp: number = 100;
  @type("number") maxHp: number = 100;
  @type("string") direction: string = "S";
  @type("boolean") isMoving: boolean = false;
  @type("boolean") isDead: boolean = false;
  @type("string") targetId: string = "";
}

export class ItemDropSchema extends Schema {
  @type("string") id: string = "";
  @type("string") definitionId: string = "";
  @type("number") quantity: number = 1;
  @type("number") x: number = 0;
  @type("number") y: number = 0;
  @type("number") expiresAt: number = 0; // timestamp
}

export class GameRoomState extends Schema {
  @type({ map: PlayerSchema })
  players = new MapSchema<PlayerSchema>();

  @type({ map: CreatureSchema })
  creatures = new MapSchema<CreatureSchema>();

  @type({ map: ItemDropSchema })
  drops = new MapSchema<ItemDropSchema>();

  @type("number") tick: number = 0;
  @type("number") serverTime: number = Date.now();
}
