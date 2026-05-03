// Mirrors the server Colyseus schemas on the client side.
// Colyseus auto-deserializes these from the server state patches.

export interface PlayerStateClient {
  id: string;
  name: string;
  vocation: string;
  level: number;
  xp: number;
  xpToNextLevel: number;
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  x: number;
  y: number;
  direction: string;
  isMoving: boolean;
  isDead: boolean;
  skullType: string;
  onChange: (callback: () => void) => void;
}

export interface CreatureStateClient {
  id: string;
  definitionId: string;
  x: number;
  y: number;
  hp: number;
  maxHp: number;
  direction: string;
  isMoving: boolean;
  isDead: boolean;
  targetId: string;
  onChange: (callback: () => void) => void;
}

export interface ItemDropClient {
  id: string;
  definitionId: string;
  quantity: number;
  x: number;
  y: number;
}

export interface GameRoomState {
  players: Map<string, PlayerStateClient> & {
    onAdd: (cb: (player: PlayerStateClient, key: string) => void) => void;
    onRemove: (cb: (player: PlayerStateClient, key: string) => void) => void;
  };
  creatures: Map<string, CreatureStateClient> & {
    onAdd: (cb: (creature: CreatureStateClient, key: string) => void) => void;
    onRemove: (
      cb: (creature: CreatureStateClient, key: string) => void,
    ) => void;
  };
  drops: Map<string, ItemDropClient> & {
    onAdd: (cb: (drop: ItemDropClient, key: string) => void) => void;
    onRemove: (cb: (drop: ItemDropClient, key: string) => void) => void;
  };
  tick: number;
  serverTime: number;
}
