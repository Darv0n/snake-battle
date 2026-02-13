import type { FoodType, GameOptions, OptionRow, PowerUpType } from './types.js';

// ---- Grid ----
export const GRID = 30;
export const CANVAS_SIZE = 600;
export const CELL = CANVAS_SIZE / GRID;

// ---- Timing ----
export const ROUND_END_DELAY = 2.5;
export const POWERUP_SPAWN_INTERVAL = 50;
export const POWERUP_DESPAWN_TIME = 80;
export const OBSTACLE_START_DELAY = 150;
export const OBSTACLE_CLOSE_RATE = 60;

// ---- Speed ----
export const SPEED_LABELS = ['SLOW', 'NORMAL', 'FAST'] as const;
export const SPEED_VALUES = [130, 100, 70] as const;
export const MIN_SPEED = 50;
export const SPEED_BOOST_MULTIPLIER = 0.65;
export const MIN_BOOSTED_SPEED = 40;

// ---- Rounds ----
export const ROUND_LABELS = ['BEST OF 3', 'BEST OF 5', 'BEST OF 7'] as const;
export const ROUND_VALUES = [2, 3, 4] as const;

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
];

// ---- Food Types ----
export const FOOD_TYPES: FoodType[] = [
  { color: '#ff0055', glow: '#ff0055', points: 10, name: '' },
  { color: '#ffcc00', glow: '#ffcc00', points: 25, name: 'GOLD' },
  { color: '#00ffcc', glow: '#00ffcc', points: 50, name: 'DIAMOND' },
];

// Rarity thresholds (cumulative probability)
export const FOOD_DIAMOND_CHANCE = 0.05;
export const FOOD_GOLD_CHANCE = 0.18;

// ---- Default Options ----
export const DEFAULT_OPTIONS: GameOptions = {
  powerUps: true,
  shield: true,
  speedBoost: true,
  freeze: true,
  reverse: true,
  closingWalls: true,
  wrapMode: false,
  startSpeed: 1,
  rounds: 1,
};

// ---- Options Menu Layout ----
export const OPTION_ROWS: OptionRow[] = [
  { key: 'powerUps', label: 'POWER-UPS', type: 'toggle', group: 'header' },
  { key: 'shield', label: '  SHIELD', type: 'toggle', parent: 'powerUps' },
  { key: 'speedBoost', label: '  SPEED BOOST', type: 'toggle', parent: 'powerUps' },
  { key: 'freeze', label: '  FREEZE', type: 'toggle', parent: 'powerUps' },
  { key: 'reverse', label: '  REVERSE', type: 'toggle', parent: 'powerUps' },
  { key: 'closingWalls', label: 'CLOSING WALLS', type: 'toggle', group: 'header' },
  { key: 'wrapMode', label: 'WRAP MODE', type: 'toggle', group: 'header' },
  { key: 'startSpeed', label: 'START SPEED', type: 'cycle', labels: [...SPEED_LABELS] },
  { key: 'rounds', label: 'MATCH LENGTH', type: 'cycle', labels: [...ROUND_LABELS] },
];

// ---- Matrix Rain ----
export const MATRIX_CHARS = 'SNAKE01アイウエオカキクケコサシスセソ';
export const MATRIX_FONT_SIZE = 14;
