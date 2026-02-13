// ---- Geometry ----

export interface Point {
  x: number;
  y: number;
}

export interface Direction {
  x: -1 | 0 | 1;
  y: -1 | 0 | 1;
}

// ---- Player ----

export interface PlayerEffects {
  shield: number;
  speedBoost: number;
  freeze: number;
  reverse: number;
}

export type EffectName = keyof PlayerEffects;

export interface Player {
  snake: Point[];
  dir: Direction;
  nextDir: Direction;
  score: number;
  hue: number;
  baseHue: number;
  alive: boolean;
  combo: number;
  comboTimer: number;
  name: string;
  effects: PlayerEffects;
  _freezeTick?: boolean;
}

// ---- Food ----

export interface FoodType {
  color: string;
  glow: string;
  points: number;
  name: string;
}

// ---- Power-ups ----

export interface PowerUpType {
  name: EffectName;
  color: string;
  icon: string;
  duration: number;
}

export interface PowerUp {
  x: number;
  y: number;
  type: PowerUpType;
  timer: number;
}

// ---- Options ----

export interface GameOptions {
  powerUps: boolean;
  shield: boolean;
  speedBoost: boolean;
  freeze: boolean;
  reverse: boolean;
  closingWalls: boolean;
  wrapMode: boolean;
  startSpeed: number;
  rounds: number;
}

export interface OptionRowToggle {
  key: keyof GameOptions;
  label: string;
  type: 'toggle';
  group?: string;
  parent?: keyof GameOptions;
}

export interface OptionRowCycle {
  key: keyof GameOptions;
  label: string;
  type: 'cycle';
  labels: string[];
  group?: string;
  parent?: keyof GameOptions;
}

export type OptionRow = OptionRowToggle | OptionRowCycle;

// ---- Particles ----

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  decay: number;
  size: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  decay: number;
}

// ---- Game State ----

export type GameState = 'title' | 'options' | 'playing' | 'roundEnd' | 'matchEnd';

export interface MatchState {
  p1: Player;
  p2: Player;
  food: Point;
  currentFood: FoodType;
  speed: number;
  winner: string;
  shakeAmount: number;
  foodPulse: number;
  time: number;
  gameState: GameState;
  powerUp: PowerUp | null;
  powerUpSpawnTimer: number;
  obstacles: Point[];
  obstacleTimer: number;
  closingBorder: number;
  obstacleWarning: number;
  particles: Particle[];
  floatingTexts: FloatingText[];
  p1Wins: number;
  p2Wins: number;
  currentRound: number;
  winsNeeded: number;
  wrapMode: boolean;
  lastTick: number;
  optCursor: number;
}

// ---- Collision ----

export type CollisionResult =
  | { type: 'none' }
  | { type: 'wall'; head: Point }
  | { type: 'obstacle'; head: Point }
  | { type: 'self'; head: Point }
  | { type: 'other'; head: Point }
  | { type: 'wrapped'; head: Point };

// ---- Input ----

export interface InputSource {
  getDirection(): Direction | null;
}

// ---- Events ----

export type GameEventMap = {
  playerDied: { player: Player };
  foodEaten: { player: Player; food: Point; foodType: FoodType; points: number };
  powerUpCollected: { player: Player; powerUpType: PowerUpType };
  roundStarted: { round: number };
  roundEnded: { winner: string; p1Wins: number; p2Wins: number };
  matchEnded: { winner: string; p1Wins: number; p2Wins: number };
  obstacleSpawned: Record<string, never>;
  shieldBroken: { player: Player; x: number; y: number };
  navigate: Record<string, never>;
  toggle: Record<string, never>;
};

// ---- DOM Elements ----

export interface DomElements {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  bgCanvas: HTMLCanvasElement;
  bgCtx: CanvasRenderingContext2D;
  p1ScoreEl: HTMLElement;
  p2ScoreEl: HTMLElement;
  msgEl: HTMLElement;
}
