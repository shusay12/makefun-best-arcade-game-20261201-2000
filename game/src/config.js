// NOVA DRIFT — config.js
// Every tuning number for the game lives here: field size, player handling,
// enemy kinds, wave makeup, scoring. Nothing here is read from the network.
export const FIELD = { width: 960, height: 640 };

export const PLAYER = {
  radius: 14,
  speed: 330,
  accel: 2600,
  drag: 6.5,
  fireInterval: 0.16,
  bulletSpeed: 660,
  bulletRadius: 4,
  dashSpeed: 780,
  dashTime: 0.16,
  dashCooldown: 1.1,
  invulnerableTime: 2.0,
  maxLives: 3,
};

// Enemy kinds: each has its own shape, colour, behaviour and score value.
// Names, shapes and colours are original to NOVA DRIFT.
export const ENEMY_KINDS = {
  mite:   { radius: 14, hp: 1, speed: 95,  score: 100, color: '#ff5d73', shape: 'mite' },
  dart:   { radius: 11, hp: 1, speed: 235, score: 150, color: '#ffb02e', shape: 'dart' },
  shell:  { radius: 23, hp: 3, speed: 48,  score: 300, color: '#b78cff', shape: 'shell' },
  weaver: { radius: 16, hp: 2, speed: 150, score: 250, color: '#37e0c8', shape: 'weaver' },
};

// Which kinds may appear from which wave on, and their spawn weights.
export const WAVE_TABLE = [
  { wave: 1, kinds: [['mite', 10]] },
  { wave: 2, kinds: [['mite', 8], ['dart', 3]] },
  { wave: 3, kinds: [['mite', 6], ['dart', 4], ['weaver', 2]] },
  { wave: 4, kinds: [['mite', 5], ['dart', 5], ['weaver', 3], ['shell', 1]] },
  { wave: 5, kinds: [['mite', 4], ['dart', 5], ['weaver', 4], ['shell', 2]] },
];

// Enemies in a wave: a base count plus a per-wave step, capped so the field stays readable.
export function waveEnemyCount(wave) {
  return Math.min(9 + wave * 3, 42);
}

// Seconds between spawns inside a wave; waves get denser as they go.
export function waveSpawnInterval(wave) {
  return Math.max(0.45, 1.15 - wave * 0.08);
}

export const SCORING = {
  shard: 50,
  graze: 25,
  waveClearBase: 250,
  // Kills in a row without taking a hit raise the multiplier; one hit resets it.
  killsPerMultiplierStep: 6,
  maxMultiplier: 8,
};

export const COLORS = {
  background: '#070a1a',
  star: '#cdd8ff',
  player: '#7df9ff',
  playerCore: '#ffffff',
  bullet: '#ffe66d',
  shard: '#8dff6e',
  text: '#eef2ff',
  dimText: '#9aa7d8',
  danger: '#ff5d73',
  banner: '#ffd166',
};
