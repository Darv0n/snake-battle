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
  drill: number;
  magnet: number;
  ghost: number;
}

export type EffectName = keyof PlayerEffects;

export interface Player {
  snake: Point[];
  prevSnake: Point[];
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
  shrinkOnEat?: number;
}

export interface FoodItem {
  x: number;
  y: number;
  type: FoodType;
}

// ---- Moving Obstacles ----

export interface MovingObstacle {
  x: number;
  y: number;
  dir: Direction;
  speed: number;
  ticker: number;
  prevX: number;
  prevY: number;
}

// ---- Power-ups ----

export type PowerUpName = EffectName | 'bomb' | 'split';

export interface PowerUpType {
  name: PowerUpName;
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

// ---- Obstacles ----

export interface Obstacle {
  x: number;
  y: number;
  life: number;
  ring: number;
}

// ---- Bombs & Projectiles ----

export interface Bomb {
  x: number;
  y: number;
  timer: number;
  owner: string;
}

export interface Projectile {
  x: number;
  y: number;
  dir: Direction;
  life: number;
  owner: string;
}

// ---- Options ----

export interface GameOptions {
  gameMode: number;
  aiDifficulty: number;
  powerUps: boolean;
  shield: boolean;
  speedBoost: boolean;
  freeze: boolean;
  reverse: boolean;
  drill: boolean;
  magnet: boolean;
  ghost: boolean;
  bomb: boolean;
  split: boolean;
  closingWalls: number;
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
  scale?: number;
}

// ---- Game State ----

export type GameState = 'title' | 'options' | 'lobby' | 'playing' | 'roundEnd' | 'matchEnd';

export interface MatchState {
  p1: Player;
  p2: Player;
  food: Point;
  currentFood: FoodType;
  foods: FoodItem[];
  speed: number;
  winner: string;
  shakeAmount: number;
  foodPulse: number;
  time: number;
  gameState: GameState;
  powerUps: PowerUp[];
  powerUpSpawnTimer: number;
  obstacles: Obstacle[];
  obstacleTimer: number;
  closingBorder: number;
  obstacleWarning: number;
  particles: Particle[];
  floatingTexts: FloatingText[];
  p1Wins: number;
  p2Wins: number;
  currentRound: number;
  totalRounds: number;
  p1MatchScore: number;
  p2MatchScore: number;
  wrapMode: boolean;
  movingObstacles: MovingObstacle[];
  bombs: Bomb[];
  projectiles: Projectile[];
  survivalWave: number;
  survivalSpawnTimer: number;
  timeRemaining: number;
  lastTick: number;
  optCursor: number;
  hitPause: number;
  lobbyCode: string;
  lobbyRole: 'none' | 'host' | 'guest';
  lobbyStatus: string;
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
  roundEnded: { winner: string; p1Wins: number; p2Wins: number; p1MatchScore: number; p2MatchScore: number };
  matchEnded: { winner: string; p1Wins: number; p2Wins: number; p1MatchScore: number; p2MatchScore: number };
  obstacleSpawned: Record<string, never>;
  shieldBroken: { player: Player; x: number; y: number };
  drillThrough: { player: Player; x: number; y: number };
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
