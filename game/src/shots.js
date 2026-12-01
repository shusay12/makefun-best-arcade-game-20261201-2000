// NOVA DRIFT — shots.js
// Screenshot scenes behind ?shot=title|play|wave|over (with ?seed=N).
// Each scene plays the real rules forward from a fresh world for a fixed
// number of steps, steered by a simple autopilot, so the frame is what a
// short game really looks like — and the same seed always gives the same
// frame. When the frame is ready it sets window.__shotReady, which the
// screenshot script waits for. The pilot is part of the game, not a cheat:
// it only presses the same controls a player has.
import { FIELD, PLAYER } from './config.js';
import { createWorld, startGame, updatePlay, updateTitle } from './world.js';

const STEP = 1 / 60;

/** A scripted pilot: the same shape as Input, driven by the world itself. */
function makePilot(world, mode) {
  const pilot = {
    mouseSeen: true,
    mouseX: FIELD.width / 2,
    mouseY: FIELD.height / 2,
    firing: true,
    _dash: false,
    moveVector() {
      const player = world.player;
      if (mode === 'reckless') {
        // Stand still and hold fire: the swarm converges and ends the run.
        // Used only for the game-over screenshot scene.
        return { x: 0, y: 0 };
      }
      // Cautious pilot: keep clear of the nearest creature, chase the nearest
      // shard when it is safe, otherwise hold near the centre.
      let tx = FIELD.width / 2;
      let ty = FIELD.height / 2;
      let nearest = null;
      let nearestDist = Infinity;
      for (const enemy of world.enemies) {
        const d = Math.hypot(enemy.x - player.x, enemy.y - player.y);
        if (d < nearestDist) { nearestDist = d; nearest = enemy; }
      }
      let shard = null;
      let shardDist = Infinity;
      for (const s of world.shards) {
        const d = Math.hypot(s.x - player.x, s.y - player.y);
        if (d < shardDist) { shardDist = d; shard = s; }
      }
      if (nearest && nearestDist < 150) {
        // Flee directly away from the threat, staying inside the field.
        const d = nearestDist || 1;
        tx = Math.max(80, Math.min(FIELD.width - 80, player.x + ((player.x - nearest.x) / d) * 200));
        ty = Math.max(80, Math.min(FIELD.height - 80, player.y + ((player.y - nearest.y) / d) * 200));
      } else if (shard && shardDist < 260) {
        tx = shard.x;
        ty = shard.y;
      }
      const dx = tx - player.x;
      const dy = ty - player.y;
      const len = Math.hypot(dx, dy);
      if (len < 12) return { x: 0, y: 0 };
      return { x: dx / len, y: dy / len };
    },
    takeDash() {
      const v = pilot._dash;
      pilot._dash = false;
      return v;
    },
  };
  return pilot;
}

function aimPilotAtNearest(world, pilot) {
  let nearest = null;
  let nearestDist = Infinity;
  for (const enemy of world.enemies) {
    const d = Math.hypot(enemy.x - world.player.x, enemy.y - world.player.y);
    if (d < nearestDist) { nearestDist = d; nearest = enemy; }
  }
  if (nearest) {
    // Lead the target: aim where it will be when the shot arrives.
    const flightTime = nearestDist / 660;
    pilot.mouseX = nearest.x + nearest.vx * flightTime;
    pilot.mouseY = nearest.y + nearest.vy * flightTime;
  } else {
    pilot.mouseX = world.player.x;
    pilot.mouseY = world.player.y - 120;
  }
}

function stepWorld(world, pilot, seconds) {
  const steps = Math.round(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== 'play') break;
    aimPilotAtNearest(world, pilot);
    updatePlay(world, STEP, pilot, null);
  }
}

/** Step until `ready(world)` is true or `maxSeconds` pass; true when ready. */
function stepUntil(world, pilot, ready, maxSeconds) {
  const steps = Math.round(maxSeconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    if (world.screen !== 'play') return false;
    if (ready(world)) return true;
    aimPilotAtNearest(world, pilot);
    updatePlay(world, STEP, pilot, null);
  }
  return ready(world) && world.screen === 'play';
}

/**
 * Build the world for one screenshot scene and render one frame.
 * Returns the world; the caller renders it and marks the shot ready.
 * For the play scenes, a pilot that dies mid-scene retries on another seed.
 */
export function runShot(scene, seed, render) {
  if (scene === 'title') {
    const world = createWorld(seed);
    updateTitle(world, 1.2);
    render(world);
    window.__shotReady = true;
    return world;
  }
  const seeds = [seed, seed + 100, seed + 200, seed + 300];
  for (const trySeed of seeds) {
    const world = createWorld(trySeed);
    startGame(world);
    if (scene === 'play') {
      // Play until wave 2 is busy: a real score, a streak, and at least six
      // hostiles on screen at once.
      const pilot = makePilot(world, 'cautious');
      stepUntil(world, pilot, (w) => w.wave >= 2 && w.enemies.length >= 6, 40);
      world.bannerTimer = 0;
    } else if (scene === 'wave') {
      // Play until wave 4 is busy: a high score, a big streak, and at least
      // six hostiles on screen at once.
      const pilot = makePilot(world, 'cautious');
      stepUntil(world, pilot, (w) => w.wave >= 4 && w.enemies.length >= 6, 100);
      world.bannerTimer = 0;
    } else if (scene === 'over') {
      // Play well for a while to build a real score, then stop flying and
      // hold fire: the swarm converges and ends the run on a later wave.
      const pilot = makePilot(world, 'cautious');
      stepWorld(world, pilot, 35);
      const doomed = makePilot(world, 'reckless');
      doomed.firing = false;
      let guard = 0;
      while (world.screen === 'play' && guard < 60 * 120) {
        updatePlay(world, STEP, doomed, null);
        guard += 1;
      }
      world.bannerTimer = 0;
    }
    const wanted = scene === 'over' ? 'over' : 'play';
    if (world.screen === wanted) {
      render(world);
      window.__shotReady = true;
      return world;
    }
    // The pilot died (or survived) against the scene's needs: try next seed.
  }
  // Last resort: render whatever the final attempt produced.
  const world = createWorld(seed);
  startGame(world);
  render(world);
  window.__shotReady = true;
  return world;
}

export { PLAYER };
