// NOVA DRIFT — main.js
// Boot and the frame loop: title, play, pause and game-over screens,
// keyboard + mouse input, synthesised sound, and the ?shot= screenshot
// scenes. The game runs from static files only — no network requests.
import { FIELD } from './config.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { createWorld, startGame, updatePlay, updateTitle } from './world.js';
import { render } from './render.js';
import { runShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = FIELD.width;
canvas.height = FIELD.height;

const sound = new SoundBank();
const input = new Input(canvas);
const params = new URLSearchParams(window.location.search);
const shotScene = params.get('shot');
const seed = Number(params.get('seed') || '20261201');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
  canvas.style.width = `${Math.floor(FIELD.width * scale)}px`;
  canvas.style.height = `${Math.floor(FIELD.height * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// --- screenshot scenes ------------------------------------------------------
// ?shot=title|play|wave|over renders one deterministic frame of the real
// game and stops; the screenshot script waits for window.__shotReady.
if (shotScene) {
  runShot(shotScene, seed, (world) => render(ctx, world));
} else {
  const world = createWorld((Date.now() % 2147483647) || 1);
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (input.takeAny()) sound.ensure();
    if (world.screen === 'title') {
      updateTitle(world, dt);
      if (input.takeStart()) {
        startGame(world);
        sound.musicOn = true;
        input.takeRestart(); // drain: Enter also queues a restart; it must not fire on a later game over
      }
    } else if (world.screen === 'play') {
      input.takeStart(); // drain stale click-to-start requests: a click during play is just fire, and it must not resume a later pause by itself
      if (input.takePause()) {
        world.screen = 'pause';
        sound.musicOn = false;
      } else {
        updatePlay(world, dt, input, sound);
        sound.musicTick(dt);
      }
    } else if (world.screen === 'pause') {
      if (input.takePause() || input.takeStart()) {
        world.screen = 'play';
        sound.musicOn = true;
      }
    } else if (world.screen === 'over') {
      if (input.takeRestart()) {
        startGame(world);
        sound.musicOn = true;
      }
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
