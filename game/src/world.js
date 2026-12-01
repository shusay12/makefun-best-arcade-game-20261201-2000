// NOVA DRIFT — world.js
// The whole game state and its rules: the player ship, bullets, four enemy
// kinds, waves, star shards, scoring, multiplier, graze bonus, lives and
// game over. Every random choice comes from the world's own seeded RNG,
// so a fixed seed replays the same game — the screenshot scenes use that.
import { FIELD, PLAYER, ENEMY_KINDS, WAVE_TABLE, waveEnemyCount, waveSpawnInterval, SCORING, COLORS } from './config.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function waveKinds(wave) {
  let row = WAVE_TABLE[0];
  for (const candidate of WAVE_TABLE) {
    if (candidate.wave <= wave) row = candidate;
  }
  return row.kinds;
}

function pickKind(rng, wave) {
  const kinds = waveKinds(wave);
  let total = 0;
  for (const [, weight] of kinds) total += weight;
  let roll = rng() * total;
  for (const [kind, weight] of kinds) {
    roll -= weight;
    if (roll <= 0) return kind;
  }
  return kinds[0][0];
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 130; i += 1) {
    stars.push({ x: rng() * FIELD.width, y: rng() * FIELD.height, size: 0.5 + rng() * 1.8, twinkle: rng() * Math.PI * 2 });
  }
  const world = {
    rng,
    seed,
    time: 0,
    screen: 'title',
    score: 0,
    best: 0,
    lives: PLAYER.maxLives,
    wave: 0,
    killStreak: 0,
    bestCombo: 0,
    kills: 0,
    shardsCollected: 0,
    multiplier: 1,
    player: freshPlayer(),
    bullets: [],
    enemies: [],
    shards: [],
    particles: [],
    popups: [],
    stars,
    spawnQueue: [],
    spawnTimer: 0,
    bannerText: '',
    bannerSub: '',
    bannerTimer: 0,
    betweenTimer: 0,
    shake: 0,
    flash: 0,
    titleDrift: [],
    overStats: null,
  };
  for (let i = 0; i < 7; i += 1) {
    world.titleDrift.push({
      kind: i % 2 === 0 ? 'mite' : 'dart',
      x: rng() * FIELD.width,
      y: rng() * FIELD.height,
      vx: (rng() - 0.5) * 40,
      vy: (rng() - 0.5) * 40,
      phase: rng() * Math.PI * 2,
    });
  }
  return world;
}

function freshPlayer() {
  return {
    x: FIELD.width / 2,
    y: FIELD.height / 2,
    vx: 0,
    vy: 0,
    radius: PLAYER.radius,
    angle: -Math.PI / 2,
    fireTimer: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashX: 0,
    dashY: 0,
    invulnerable: 0,
    thrust: 0,
  };
}

/** Start a fresh run from the title screen. */
export function startGame(world) {
  world.score = 0;
  world.lives = PLAYER.maxLives;
  world.wave = 0;
  world.killStreak = 0;
  world.bestCombo = 0;
  world.kills = 0;
  world.shardsCollected = 0;
  world.multiplier = 1;
  world.player = freshPlayer();
  world.bullets = [];
  world.enemies = [];
  world.shards = [];
  world.particles = [];
  world.popups = [];
  world.overStats = null;
  world.screen = 'play';
  startWave(world, 1);
}

export function startWave(world, wave) {
  world.wave = wave;
  const count = waveEnemyCount(wave);
  world.spawnQueue = [];
  for (let i = 0; i < count; i += 1) world.spawnQueue.push(pickKind(world.rng, wave));
  // Shuffle the queue so the wave's mix arrives in no fixed order.
  for (let i = world.spawnQueue.length - 1; i > 0; i -= 1) {
    const j = Math.floor(world.rng() * (i + 1));
    [world.spawnQueue[i], world.spawnQueue[j]] = [world.spawnQueue[j], world.spawnQueue[i]];
  }
  world.spawnTimer = 0.4;
  world.bannerText = `WAVE ${wave}`;
  world.bannerSub = wave === 1 ? 'Blast the void mites — grab shards, keep your streak' : `${count} hostiles inbound`;
  world.bannerTimer = 2.0;
}

function spawnEnemy(world, kind) {
  const def = ENEMY_KINDS[kind];
  // Warp in somewhere inside the field, always a fair distance from the
  // player, so the action stays visible instead of trickling in from the
  // edges. A flash marks the arrival.
  let x = FIELD.width / 2;
  let y = 60;
  for (let tries = 0; tries < 12; tries += 1) {
    x = 30 + world.rng() * (FIELD.width - 60);
    y = 30 + world.rng() * (FIELD.height - 60);
    const d = Math.hypot(x - world.player.x, y - world.player.y);
    if (d > 220) break;
  }
  const enemy = {
    kind,
    def,
    x,
    y,
    vx: 0,
    vy: 0,
    hp: def.hp,
    maxHp: def.hp,
    radius: def.radius,
    angle: world.rng() * Math.PI * 2,
    phase: world.rng() * Math.PI * 2,
    grazed: false,
    lungeTimer: 1.5 + world.rng() * 1.5,
    lunging: 0,
    orbitAge: 0,
    hitFlash: 0,
  };
  burst(world, x, y, '#ffffff', 8, 140);
  world.enemies.push(enemy);
}

function addPopup(world, x, y, text, color) {
  world.popups.push({ x, y, text, color: color || COLORS.text, life: 0.9, maxLife: 0.9 });
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i += 1) {
    const angle = world.rng() * Math.PI * 2;
    const v = (0.3 + world.rng() * 0.7) * speed;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      life: 0.4 + world.rng() * 0.5,
      maxLife: 0.9,
      size: 1.5 + world.rng() * 2.5,
      color,
    });
  }
}

function awardScore(world, base, x, y, label) {
  const gained = base * world.multiplier;
  world.score += gained;
  if (label) addPopup(world, x, y, `+${gained} ${label}`, COLORS.banner);
  return gained;
}

function killEnemy(world, enemy, index, sound) {
  world.enemies.splice(index, 1);
  world.kills += 1;
  world.killStreak += 1;
  if (world.killStreak > world.bestCombo) world.bestCombo = world.killStreak;
  world.multiplier = Math.min(SCORING.maxMultiplier, 1 + Math.floor(world.killStreak / SCORING.killsPerMultiplierStep));
  burst(world, enemy.x, enemy.y, enemy.def.color, enemy.kind === 'shell' ? 26 : 14, 260);
  awardScore(world, enemy.def.score, enemy.x, enemy.y, '');
  if (sound) sound.explode(enemy.kind === 'shell');
  if (world.rng() < 0.65) {
    world.shards.push({
      x: enemy.x,
      y: enemy.y,
      vx: (world.rng() - 0.5) * 60,
      vy: (world.rng() - 0.5) * 60,
      life: 9,
      phase: world.rng() * Math.PI * 2,
    });
  }
  if (enemy.kind === 'shell') {
    for (let i = 0; i < 2; i += 1) {
      const mite = {
        kind: 'mite',
        def: ENEMY_KINDS.mite,
        x: enemy.x + (i === 0 ? -18 : 18),
        y: enemy.y,
        vx: 0,
        vy: 0,
        hp: 1,
        maxHp: 1,
        radius: ENEMY_KINDS.mite.radius,
        angle: world.rng() * Math.PI * 2,
        phase: world.rng() * Math.PI * 2,
        grazed: false,
        lungeTimer: 2,
        lunging: 0,
        orbitAge: 0,
        hitFlash: 0,
      };
      world.enemies.push(mite);
    }
  }
}

function damagePlayer(world, sound) {
  const player = world.player;
  if (player.invulnerable > 0 || player.dashTimer > 0) return;
  world.lives -= 1;
  world.killStreak = 0;
  world.multiplier = 1;
  world.shake = 14;
  world.flash = 0.35;
  burst(world, player.x, player.y, COLORS.player, 30, 320);
  if (sound) sound.hit();
  if (world.lives <= 0) {
    world.screen = 'over';
    if (world.score > world.best) world.best = world.score;
    world.overStats = {
      score: world.score,
      wave: world.wave,
      kills: world.kills,
      bestCombo: world.bestCombo,
      shards: world.shardsCollected,
    };
    if (sound) {
      sound.musicOn = false;
      sound.gameOver();
    }
    return;
  }
  player.invulnerable = PLAYER.invulnerableTime;
  player.vx = 0;
  player.vy = 0;
}

/** One fixed step of play. `input` may be a live Input or a scripted pilot. */
export function updatePlay(world, dt, input, sound) {
  const player = world.player;
  world.time += dt;
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.flash > 0) world.flash = Math.max(0, world.flash - dt);

  // --- spawning ------------------------------------------------------------
  // '__pause__' marks the breather between waves: nothing spawns from it,
  // and the wave is not cleared again while it waits.
  if (world.spawnQueue.length > 0) {
    if (world.spawnQueue[0] !== '__pause__') {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        // Later waves arrive in small bursts, so the field stays busy.
        const burst = Math.min(world.spawnQueue.length, 1 + Math.floor(world.wave / 3));
        for (let i = 0; i < burst; i += 1) spawnEnemy(world, world.spawnQueue.shift());
        world.spawnTimer = waveSpawnInterval(world.wave);
      }
    }
  } else if (world.enemies.length === 0) {
    // Wave cleared: bonus, then the next wave.
    const bonus = SCORING.waveClearBase * world.wave;
    world.score += bonus;
    addPopup(world, FIELD.width / 2, FIELD.height / 2 - 40, `WAVE ${world.wave} CLEAR  +${bonus}`, COLORS.banner);
    if (sound) sound.waveClear();
    world.betweenTimer = 2.2;
    world.spawnQueue = ['__pause__'];
  }
  if (world.betweenTimer > 0) {
    world.betweenTimer -= dt;
    if (world.betweenTimer <= 0 && world.spawnQueue[0] === '__pause__') {
      world.spawnQueue = [];
      startWave(world, world.wave + 1);
    }
  }

  // --- player movement ------------------------------------------------------
  const move = input.moveVector();
  if (player.dashCooldown > 0) player.dashCooldown -= dt;
  if (input.takeDash && input.takeDash() && player.dashCooldown <= 0 && (move.x !== 0 || move.y !== 0)) {
    player.dashTimer = PLAYER.dashTime;
    player.dashCooldown = PLAYER.dashCooldown;
    player.dashX = move.x;
    player.dashY = move.y;
    if (sound) sound.dash();
    burst(world, player.x, player.y, COLORS.player, 10, 180);
  }
  if (player.dashTimer > 0) {
    player.dashTimer -= dt;
    player.vx = player.dashX * PLAYER.dashSpeed;
    player.vy = player.dashY * PLAYER.dashSpeed;
  } else {
    player.vx += move.x * PLAYER.accel * dt;
    player.vy += move.y * PLAYER.accel * dt;
    const drag = Math.exp(-PLAYER.drag * dt);
    player.vx *= drag;
    player.vy *= drag;
    const speed = Math.hypot(player.vx, player.vy);
    if (speed > PLAYER.speed) {
      player.vx = (player.vx / speed) * PLAYER.speed;
      player.vy = (player.vy / speed) * PLAYER.speed;
    }
  }
  player.x = Math.max(player.radius, Math.min(FIELD.width - player.radius, player.x + player.vx * dt));
  player.y = Math.max(player.radius, Math.min(FIELD.height - player.radius, player.y + player.vy * dt));
  player.thrust = Math.hypot(move.x, move.y) > 0 ? 1 : 0;
  if (player.invulnerable > 0) player.invulnerable -= dt;

  // Aim: at the mouse when it has moved, else at the nearest enemy.
  let aimX = player.x;
  let aimY = player.y - 100;
  if (input.mouseSeen) {
    aimX = input.mouseX;
    aimY = input.mouseY;
  } else {
    let nearest = null;
    let nearestDist = Infinity;
    for (const enemy of world.enemies) {
      const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
      if (d < nearestDist) { nearestDist = d; nearest = enemy; }
    }
    if (nearest) { aimX = nearest.x; aimY = nearest.y; }
  }
  player.angle = Math.atan2(aimY - player.y, aimX - player.x);

  // --- firing ---------------------------------------------------------------
  player.fireTimer -= dt;
  if (input.firing && player.fireTimer <= 0) {
    player.fireTimer = PLAYER.fireInterval;
    const bx = player.x + Math.cos(player.angle) * (player.radius + 6);
    const by = player.y + Math.sin(player.angle) * (player.radius + 6);
    world.bullets.push({
      x: bx,
      y: by,
      vx: Math.cos(player.angle) * PLAYER.bulletSpeed,
      vy: Math.sin(player.angle) * PLAYER.bulletSpeed,
      life: 1.1,
    });
    if (sound) sound.shoot();
  }

  // --- bullets ---------------------------------------------------------------
  for (let i = world.bullets.length - 1; i >= 0; i -= 1) {
    const bullet = world.bullets[i];
    bullet.x += bullet.vx * dt;
    bullet.y += bullet.vy * dt;
    bullet.life -= dt;
    if (bullet.life <= 0 || bullet.x < -20 || bullet.x > FIELD.width + 20 || bullet.y < -20 || bullet.y > FIELD.height + 20) {
      world.bullets.splice(i, 1);
      continue;
    }
    for (let j = world.enemies.length - 1; j >= 0; j -= 1) {
      const enemy = world.enemies[j];
      const d = Math.hypot(enemy.x - bullet.x, enemy.y - bullet.y);
      if (d < enemy.radius + PLAYER.bulletRadius) {
        world.bullets.splice(i, 1);
        enemy.hp -= 1;
        enemy.hitFlash = 0.12;
        burst(world, bullet.x, bullet.y, '#ffffff', 4, 120);
        if (enemy.hp <= 0) killEnemy(world, enemy, j, sound);
        break;
      }
    }
  }

  // --- enemies ----------------------------------------------------------------
  for (let i = world.enemies.length - 1; i >= 0; i -= 1) {
    const enemy = world.enemies[i];
    if (enemy.hitFlash > 0) enemy.hitFlash -= dt;
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const dist = Math.hypot(dx, dy) || 1;
    const nx = dx / dist;
    const ny = dy / dist;
    if (enemy.kind === 'mite') {
      const wobble = Math.sin(world.time * 3 + enemy.phase) * 0.6;
      const px = -ny * wobble;
      const py = nx * wobble;
      enemy.vx = (nx + px) * enemy.def.speed;
      enemy.vy = (ny + py) * enemy.def.speed;
    } else if (enemy.kind === 'dart') {
      const zig = Math.sin(world.time * 6 + enemy.phase);
      enemy.vx = (nx + -ny * zig * 0.7) * enemy.def.speed;
      enemy.vy = (ny + nx * zig * 0.7) * enemy.def.speed;
    } else if (enemy.kind === 'shell') {
      enemy.vx = nx * enemy.def.speed;
      enemy.vy = ny * enemy.def.speed;
    } else if (enemy.kind === 'weaver') {
      enemy.lungeTimer -= dt;
      if (enemy.lungeTimer <= 0 && enemy.lunging <= 0) {
        enemy.lunging = 0.55;
        enemy.lungeTimer = 2.2 + world.rng() * 1.2;
      }
      if (enemy.lunging > 0) {
        enemy.lunging -= dt;
        enemy.vx = nx * enemy.def.speed * 2.4;
        enemy.vy = ny * enemy.def.speed * 2.4;
      } else {
        // Orbit the player at a distance: a tangential drift plus a gentle
        // pull back to the orbit radius. The orbit slowly shrinks, so a
        // weaver always closes in eventually — no wave can stall.
        enemy.orbitAge += dt;
        const orbit = Math.max(130, 210 - enemy.orbitAge * 8);
        const tangentAngle = Math.atan2(dy, dx) + Math.PI / 2;
        const tangentX = Math.cos(tangentAngle);
        const tangentY = Math.sin(tangentAngle);
        const radial = (dist - orbit) / orbit;
        // Pull toward the player when too far out, push away when too close.
        enemy.vx = (tangentX * 0.9 + nx * radial) * enemy.def.speed;
        enemy.vy = (tangentY * 0.9 + ny * radial) * enemy.def.speed;
      }
    }
    enemy.x += enemy.vx * dt;
    enemy.y += enemy.vy * dt;
    // Never let an enemy leave the arena for good: a stray one is pulled
    // back inside, so no wave can stall out of reach.
    enemy.x = Math.max(-60, Math.min(FIELD.width + 60, enemy.x));
    enemy.y = Math.max(-60, Math.min(FIELD.height + 60, enemy.y));
    enemy.angle = Math.atan2(enemy.vy, enemy.vx);

    // Graze: a close pass that does not touch pays a bonus, once per enemy.
    if (!enemy.grazed && dist < player.radius + enemy.radius + 26 && dist >= player.radius + enemy.radius) {
      enemy.grazed = true;
      awardScore(world, SCORING.graze, enemy.x, enemy.y - 18, 'GRAZE');
      if (sound) sound.graze();
    }
    // Touching the player costs a life.
    if (dist < player.radius + enemy.radius - 2) {
      const before = world.lives;
      damagePlayer(world, sound);
      if (world.lives < before) {
        // The enemy that hit is destroyed too, so one hit cannot chain.
        burst(world, enemy.x, enemy.y, enemy.def.color, 16, 240);
        world.enemies.splice(i, 1);
      }
      if (world.screen === 'over') return;
    }
  }

  // --- shards -------------------------------------------------------------------
  for (let i = world.shards.length - 1; i >= 0; i -= 1) {
    const shard = world.shards[i];
    shard.life -= dt;
    if (shard.life <= 0) {
      world.shards.splice(i, 1);
      continue;
    }
    const dx = player.x - shard.x;
    const dy = player.y - shard.y;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist < 110) {
      shard.vx += (dx / dist) * 900 * dt;
      shard.vy += (dy / dist) * 900 * dt;
    }
    shard.vx *= Math.exp(-2 * dt);
    shard.vy *= Math.exp(-2 * dt);
    shard.x += shard.vx * dt;
    shard.y += shard.vy * dt;
    if (dist < player.radius + 14) {
      world.shards.splice(i, 1);
      world.shardsCollected += 1;
      awardScore(world, SCORING.shard, shard.x, shard.y - 10, 'SHARD');
      if (sound) sound.pickup();
      burst(world, shard.x, shard.y, COLORS.shard, 6, 120);
    }
  }

  // --- particles and popups --------------------------------------------------------
  for (let i = world.particles.length - 1; i >= 0; i -= 1) {
    const p = world.particles[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= Math.exp(-2.5 * dt);
    p.vy *= Math.exp(-2.5 * dt);
    if (p.life <= 0) world.particles.splice(i, 1);
  }
  for (let i = world.popups.length - 1; i >= 0; i -= 1) {
    const popup = world.popups[i];
    popup.life -= dt;
    popup.y -= 34 * dt;
    if (popup.life <= 0) world.popups.splice(i, 1);
  }
}

/** Title-screen ambience: stars twinkle, a few creatures drift by. */
export function updateTitle(world, dt) {
  world.time += dt;
  for (const drifter of world.titleDrift) {
    drifter.x += drifter.vx * dt;
    drifter.y += drifter.vy * dt + Math.sin(world.time + drifter.phase) * 12 * dt;
    if (drifter.x < -30) drifter.x = FIELD.width + 30;
    if (drifter.x > FIELD.width + 30) drifter.x = -30;
    if (drifter.y < -30) drifter.y = FIELD.height + 30;
    if (drifter.y > FIELD.height + 30) drifter.y = -30;
  }
}
