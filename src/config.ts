import type { FoodType, GameOptions, OptionRow, PowerUpType } from './types.js';

// ---- Grid ----
export const GRID = 30;
export const CANVAS_SIZE = 600;
export const CELL = CANVAS_SIZE / GRID;

// ---- Timing ----
export const ROUND_END_DELAY = 2.5;
export const POWERUP_SPAWN_INTERVAL = 50;
export const POWERUP_DESPAWN_TIME = 80;
export const MAX_POWERUPS = 3;
export const OBSTACLE_START_DELAY = 150;
export const OBSTACLE_CLOSE_RATE = 60;

// ---- Closing Walls ----
export const MAX_CLOSING_BORDER = 9; // leaves 12x12 playable area on 30-grid
export const WALL_LIFE = 250; // ticks before a wall ring dissolves

// ---- Wall Mode ----
export const WALL_MODE_LABELS = ['OFF', 'SOLID', 'MAZE'] as const;

// ---- Speed ----
export const SPEED_LABELS = ['SLOW', 'NORMAL', 'FAST'] as const;
export const SPEED_VALUES = [130, 100, 70] as const;
export const MIN_SPEED = 50;
export const SPEED_BOOST_MULTIPLIER = 0.65;
export const MIN_BOOSTED_SPEED = 40;

// ---- Game Mode ----
export const MODE_LABELS = ['PVP', 'VS AI', 'SURVIVAL', 'TIME ATTACK', 'ONLINE'] as const;
export const AI_DIFFICULTY_LABELS = ['EASY', 'MEDIUM', 'HARD', 'GOD'] as const;

// ---- Survival Mode ----
export const SURVIVAL_SPAWN_INTERVAL = 80; // ticks between AI respawns
export const SURVIVAL_DIFFICULTY_RAMP = 0.5; // difficulty increase per wave

// ---- Time Attack Mode ----
export const TIME_ATTACK_LABELS = ['60s', '90s', '120s'] as const;
export const TIME_ATTACK_VALUES = [60, 90, 120] as const;

// ---- Rounds ----
export const ROUND_LABELS = ['3 ROUNDS', '5 ROUNDS', '7 ROUNDS'] as const;
export const ROUND_VALUES = [3, 5, 7] as const;
export const ROUND_WIN_BONUS = 50;

// ---- Player Defaults ----
export const INITIAL_SNAKE_LENGTH = 4;
export const P1_START_X = 5;
export const P2_START_X = GRID - 6;
export const START_Y = Math.floor(GRID / 2);
export const P1_HUE = 180;
export const P2_HUE = 290;

// ---- Power-up Types ----
export const POWER_UP_TYPES: PowerUpType[] = [
  { name: 'shield', color: '#00ff88', icon: 'S', duration: 8 },
  { name: 'speedBoost', color: '#ffaa00', icon: 'F', duration: 6 },
  { name: 'freeze', color: '#44aaff', icon: 'X', duration: 4 },
  { name: 'reverse', color: '#ff44ff', icon: 'R', duration: 3 },
  { name: 'drill', color: '#ff6600', icon: 'D', duration: 10 },
  { name: 'magnet', color: '#ff00aa', icon: 'M', duration: 8 },
  { name: 'ghost', color: '#aaaaff', icon: 'G', duration: 6 },
];

// Instant power-ups (not in POWER_UP_TYPES since they don't map to EffectName)
export const INSTANT_POWER_UP_TYPES = [
  { name: 'bomb' as const, color: '#ff3300', icon: 'B', duration: 0 },
  { name: 'split' as const, color: '#33ffcc', icon: 'Z', duration: 0 },
];

// Combined for spawning
export const ALL_POWER_UP_TYPES = [...POWER_UP_TYPES, ...INSTANT_POWER_UP_TYPES];

// ---- Bomb ----
export const BOMB_TIMER = 5; // ticks until detonation
export const BOMB_RADIUS = 1; // 3x3 area (center +/- 1)

// ---- Drill ----
export const DRILL_FLASH_TIME = 3; // seconds before expiry to start flashing

// ---- Shield ----
export const SHIELD_IMPACT_EXTENSION = 2; // seconds of protection after first hit (cracked state)

// ---- Food Types ----
export const FOOD_TYPES: FoodType[] = [
  { color: '#ff0055', glow: '#ff0055', points: 10, name: '' },
  { color: '#ffcc00', glow: '#ffcc00', points: 25, name: 'GOLD' },
  { color: '#00ffcc', glow: '#00ffcc', points: 50, name: 'DIAMOND' },
  { color: '#88ff00', glow: '#88ff00', points: -15, name: 'POISON', shrinkOnEat: 2 },
];

export const MAX_FOOD = 3;
export const POISON_SPAWN_CHANCE = 0.03;

// Rarity thresholds (cumulative probability)
export const FOOD_DIAMOND_CHANCE = 0.05;
export const FOOD_GOLD_CHANCE = 0.18;

// ---- Default Options ----
export const DEFAULT_OPTIONS: GameOptions = {
  gameMode: 0,
  aiDifficulty: 1,
  powerUps: true,
  shield: true,
  speedBoost: true,
  freeze: true,
  reverse: true,
  drill: true,
  magnet: true,
  ghost: true,
  bomb: true,
  split: true,
  closingWalls: 1,
  wrapMode: false,
  startSpeed: 1,
  rounds: 1,
};

// ---- Options Menu Layout ----
export const OPTION_ROWS: OptionRow[] = [
  { key: 'gameMode', label: 'GAME MODE', type: 'cycle', labels: [...MODE_LABELS], group: 'header' },
  { key: 'aiDifficulty', label: '  AI DIFFICULTY', type: 'cycle', labels: [...AI_DIFFICULTY_LABELS], parent: 'gameMode' },
  { key: 'powerUps', label: 'POWER-UPS', type: 'toggle', group: 'header' },
  { key: 'shield', label: '  SHIELD', type: 'toggle', parent: 'powerUps' },
  { key: 'speedBoost', label: '  SPEED BOOST', type: 'toggle', parent: 'powerUps' },
  { key: 'freeze', label: '  FREEZE', type: 'toggle', parent: 'powerUps' },
  { key: 'reverse', label: '  REVERSE', type: 'toggle', parent: 'powerUps' },
  { key: 'drill', label: '  DRILL HEAD', type: 'toggle', parent: 'powerUps' },
  { key: 'magnet', label: '  MAGNET', type: 'toggle', parent: 'powerUps' },
  { key: 'ghost', label: '  GHOST', type: 'toggle', parent: 'powerUps' },
  { key: 'bomb', label: '  BOMB', type: 'toggle', parent: 'powerUps' },
  { key: 'split', label: '  SPLIT', type: 'toggle', parent: 'powerUps' },
  { key: 'closingWalls', label: 'CLOSING WALLS', type: 'cycle', labels: [...WALL_MODE_LABELS], group: 'header' },
  { key: 'wrapMode', label: 'WRAP MODE', type: 'toggle', group: 'header' },
  { key: 'startSpeed', label: 'START SPEED', type: 'cycle', labels: [...SPEED_LABELS] },
  { key: 'rounds', label: 'MATCH LENGTH', type: 'cycle', labels: [...ROUND_LABELS] },
];

// ---- Matrix Rain ----
export const MATRIX_CHARS = 'SNAKE01アイウエオカキクケコサシスセソ';
export const MATRIX_FONT_SIZE = 14;
