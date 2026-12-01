// NOVA DRIFT — render.js
// Everything the player sees: the neon starfield, the ship and its enemies,
// the HUD (score at the top, lives in the corner, wave number) and the
// title, pause and game-over screens. All art is drawn code, no images.
import { FIELD, PLAYER, COLORS } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSE = 'pause';
export const SCREEN_OVER = 'over';

function drawBackground(ctx, world) {
  ctx.fillStyle = COLORS.background;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  // A faint nebula: three large radial glows, fixed in place.
  const glows = [
    [FIELD.width * 0.22, FIELD.height * 0.25, 260, 'rgba(80, 60, 180, 0.20)'],
    [FIELD.width * 0.82, FIELD.height * 0.7, 300, 'rgba(20, 120, 140, 0.16)'],
    [FIELD.width * 0.6, FIELD.height * 0.12, 200, 'rgba(180, 60, 120, 0.12)'],
  ];
  for (const [x, y, r, color] of glows) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (const star of world.stars) {
    const alpha = 0.35 + 0.65 * Math.abs(Math.sin(world.time * 1.4 + star.twinkle));
    ctx.globalAlpha = alpha;
    ctx.fillStyle = COLORS.star;
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalAlpha = 1;
}

function drawPlayerShip(ctx, world) {
  const player = world.player;
  if (player.invulnerable > 0 && Math.floor(world.time * 12) % 2 === 0) {
    // Blink while invulnerable, but stay clearly visible — never vanish.
    ctx.globalAlpha = 0.55;
  }
  ctx.save();
  ctx.translate(player.x, player.y);
  ctx.rotate(player.angle);
  // Engine glow.
  if (player.thrust > 0 || player.dashTimer > 0) {
    ctx.fillStyle = 'rgba(125, 249, 255, 0.55)';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-22 - Math.random() * 6, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept comet-ship.
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, -11);
  ctx.lineTo(-5, 0);
  ctx.lineTo(-10, 11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = COLORS.playerCore;
  ctx.beginPath();
  ctx.arc(4, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  // Gun barrel.
  ctx.fillStyle = '#bff6ff';
  ctx.fillRect(10, -1.5, 10, 3);
  ctx.restore();
}

function drawEnemy(ctx, enemy) {
  const def = enemy.def;
  ctx.save();
  ctx.translate(enemy.x, enemy.y);
  ctx.rotate(enemy.angle);
  const flash = enemy.hitFlash > 0;
  const body = flash ? '#ffffff' : def.color;
  ctx.fillStyle = body;
  ctx.strokeStyle = body;
  ctx.lineWidth = 2;
  if (def.shape === 'mite') {
    // Spiked orb.
    ctx.beginPath();
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      const r = i % 2 === 0 ? def.radius + 5 : def.radius - 2;
      const px = Math.cos(a) * r;
      const py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1a0b12';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.shape === 'dart') {
    // Narrow arrowhead.
    ctx.beginPath();
    ctx.moveTo(def.radius + 6, 0);
    ctx.lineTo(-def.radius, -def.radius * 0.8);
    ctx.lineTo(-def.radius * 0.4, 0);
    ctx.lineTo(-def.radius, def.radius * 0.8);
    ctx.closePath();
    ctx.fill();
  } else if (def.shape === 'shell') {
    // Hexagonal armoured shell with a core.
    ctx.beginPath();
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * def.radius;
      const py = Math.sin(a) * def.radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#efe6ff';
    ctx.beginPath();
    ctx.arc(0, 0, def.radius * 0.45, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#efe6ff';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Weaver: ring with orbiting dots.
    ctx.beginPath();
    ctx.arc(0, 0, def.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(0, 0, def.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * Math.PI * 2 + 0.6;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * (def.radius + 4), Math.sin(a) * (def.radius + 4), 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  // Shells show their remaining armour as a small bar.
  if (enemy.maxHp > 1) {
    const w = 34;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w, 4);
    ctx.fillStyle = def.color;
    ctx.fillRect(enemy.x - w / 2, enemy.y - enemy.radius - 12, w * (enemy.hp / enemy.maxHp), 4);
  }
}

function drawShard(ctx, shard, time) {
  const bob = Math.sin(time * 4 + shard.phase) * 2;
  ctx.save();
  ctx.translate(shard.x, shard.y + bob);
  ctx.rotate(time * 2 + shard.phase);
  ctx.fillStyle = COLORS.shard;
  ctx.shadowColor = COLORS.shard;
  ctx.shadowBlur = 10;
  ctx.beginPath();
  ctx.moveTo(0, -8);
  ctx.lineTo(6, 0);
  ctx.lineTo(0, 8);
  ctx.lineTo(-6, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawShipIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = COLORS.player;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(-7, -8);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-7, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** The HUD: score at the top, lives in the top-left corner, wave top-right. */
function drawHud(ctx, world) {
  // Score, centred at the top.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('SCORE', FIELD.width / 2, 24);
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(world.score), FIELD.width / 2, 56);
  if (world.multiplier > 1) {
    ctx.fillStyle = COLORS.banner;
    ctx.font = '800 16px system-ui, sans-serif';
    ctx.fillText(`x${world.multiplier} STREAK ${world.killStreak}`, FIELD.width / 2, 78);
  }
  // Lives, top-left corner.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 18, 24);
  for (let i = 0; i < PLAYER.maxLives; i += 1) {
    if (i < world.lives) drawShipIcon(ctx, 30 + i * 30, 44, 1);
    else {
      ctx.save();
      ctx.globalAlpha = 0.25;
      drawShipIcon(ctx, 30 + i * 30, 44, 1);
      ctx.restore();
    }
  }
  // Wave, top-right corner, with the enemies still to clear.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 13px system-ui, sans-serif';
  ctx.fillText('WAVE', FIELD.width - 18, 24);
  ctx.font = '800 30px system-ui, sans-serif';
  ctx.fillText(String(world.wave), FIELD.width - 18, 56);
  const remaining = world.enemies.length + world.spawnQueue.filter((k) => k !== '__pause__').length;
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`${remaining} HOSTILES LEFT`, FIELD.width - 18, 78);
  // Dash readiness, bottom-left.
  ctx.textAlign = 'left';
  const dashReady = world.player.dashCooldown <= 0;
  ctx.fillStyle = dashReady ? COLORS.player : COLORS.dimText;
  ctx.font = '700 12px system-ui, sans-serif';
  ctx.fillText(dashReady ? 'DASH READY  [SHIFT]' : 'DASH …', 18, FIELD.height - 16);
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '600 12px system-ui, sans-serif';
  ctx.fillText('P PAUSE   •   R RESTART', FIELD.width - 18, FIELD.height - 16);
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0) return;
  const alpha = Math.min(1, world.bannerTimer);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.banner;
  ctx.font = '800 44px system-ui, sans-serif';
  ctx.fillText(world.bannerText, FIELD.width / 2, FIELD.height / 2 - 60);
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 17px system-ui, sans-serif';
  ctx.fillText(world.bannerSub, FIELD.width / 2, FIELD.height / 2 - 30);
  ctx.restore();
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  // Decorative drifters behind the title.
  for (const drifter of world.titleDrift) {
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.translate(drifter.x, drifter.y);
    ctx.fillStyle = drifter.kind === 'mite' ? '#ff5d73' : '#ffb02e';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#7df9ff';
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.shadowColor = '#37e0c8';
  ctx.shadowBlur = 28;
  ctx.fillText('NOVA DRIFT', FIELD.width / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.banner;
  ctx.font = '700 20px system-ui, sans-serif';
  ctx.fillText('Salvage the starfall. Survive the swarm.', FIELD.width / 2, 228);
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 17px system-ui, sans-serif';
  const lines = [
    'WASD / ARROWS — fly    •    MOUSE — aim    •    CLICK / SPACE — fire',
    'SHIFT — dash through danger    •    P — pause    •    R — restart',
    'Blast void creatures, grab green star shards, and chain kills to raise',
    'your multiplier. Graze a creature without touching it for a bonus.',
    'One touch costs a life. Three lives — then the drift ends.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, FIELD.width / 2, 292 + i * 26));
  if (world.best > 0) {
    ctx.fillStyle = COLORS.banner;
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.fillText(`BEST SCORE  ${world.best}`, FIELD.width / 2, 448);
  }
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 22px system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS SPACE TO LAUNCH', FIELD.width / 2, 500);
  ctx.restore();
}

function drawPause(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 6, 18, 0.72)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = '800 46px system-ui, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, FIELD.height / 2 - 10);
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillStyle = COLORS.dimText;
  ctx.fillText('Press P to keep flying — your score waits for you.', FIELD.width / 2, FIELD.height / 2 + 28);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  const stats = world.overStats || { score: world.score, wave: world.wave, kills: world.kills, bestCombo: world.bestCombo, shards: world.shardsCollected };
  ctx.save();
  ctx.fillStyle = 'rgba(10, 4, 10, 0.78)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff5d73';
  ctx.font = '800 52px system-ui, sans-serif';
  ctx.shadowColor = '#ff5d73';
  ctx.shadowBlur = 24;
  ctx.fillText('GAME OVER', FIELD.width / 2, 168);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dimText;
  ctx.font = '700 15px system-ui, sans-serif';
  ctx.fillText('THE DRIFT CLAIMS ANOTHER PILOT', FIELD.width / 2, 200);
  ctx.fillStyle = COLORS.text;
  ctx.font = '700 16px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', FIELD.width / 2, 258);
  ctx.fillStyle = COLORS.banner;
  ctx.font = '800 64px system-ui, sans-serif';
  ctx.fillText(String(stats.score), FIELD.width / 2, 322);
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 18px system-ui, sans-serif';
  ctx.fillText(`Wave reached: ${stats.wave}    •    Creatures blasted: ${stats.kills}`, FIELD.width / 2, 368);
  ctx.fillText(`Best kill streak: ${stats.bestCombo}    •    Star shards: ${stats.shards}`, FIELD.width / 2, 396);
  if (world.best > 0) {
    ctx.fillStyle = COLORS.banner;
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillText(`BEST THIS SESSION  ${world.best}`, FIELD.width / 2, 432);
  }
  const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
  ctx.globalAlpha = pulse;
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', FIELD.width / 2, 492);
  ctx.restore();
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  if (world.screen === 'title') {
    drawTitle(ctx, world);
    ctx.restore();
    return;
  }
  for (const shard of world.shards) drawShard(ctx, shard, world.time);
  for (const enemy of world.enemies) drawEnemy(ctx, enemy);
  if (world.screen !== 'over') drawPlayerShip(ctx, world);
  // Bullets.
  ctx.fillStyle = '#ffe66d';
  ctx.shadowColor = '#ffe66d';
  ctx.shadowBlur = 8;
  for (const bullet of world.bullets) {
    ctx.beginPath();
    ctx.arc(bullet.x, bullet.y, PLAYER.bulletRadius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;
  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  ctx.globalAlpha = 1;
  // Floating score popups.
  ctx.textAlign = 'center';
  for (const popup of world.popups) {
    ctx.globalAlpha = Math.max(0, popup.life / popup.maxLife);
    ctx.fillStyle = popup.color;
    ctx.font = '800 15px system-ui, sans-serif';
    ctx.fillText(popup.text, popup.x, popup.y);
  }
  ctx.globalAlpha = 1;
  drawHud(ctx, world);
  drawBanner(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 80, ${world.flash})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (world.screen === 'pause') drawPause(ctx, world);
  if (world.screen === 'over') drawGameOver(ctx, world);
  ctx.restore();
}
