// NOVA DRIFT — input.js
// Keyboard + mouse, in field coordinates. The game reads this object once
// per frame; edge-triggered actions (dash, pause, restart) are consumed
// by the caller so one press never fires twice.
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseSeen = false;
    this.mouseDown = false;
    this.dashQueued = false;
    this.pauseQueued = false;
    this.restartQueued = false;
    this.startQueued = false;
    this.anyQueued = false;
    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
      if (!event.repeat) {
        if (event.key === 'Shift') this.dashQueued = true;
        if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') this.pauseQueued = true;
        if (event.key === 'r' || event.key === 'R' || event.key === 'Enter') this.restartQueued = true;
        if (event.key === ' ' || event.key === 'Enter') this.startQueued = true;
        this.anyQueued = true;
      }
      this.keys.add(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.key.length === 1 ? event.key.toLowerCase() : event.key);
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (event.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (event.clientY - rect.top) * (canvas.height / rect.height);
      this.mouseSeen = true;
    });
    canvas.addEventListener('mousedown', (event) => {
      if (event.button === 0) {
        this.mouseDown = true;
        this.startQueued = true;
        this.anyQueued = true;
      }
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  down(...names) {
    return names.some((name) => this.keys.has(name));
  }

  /** Unit movement vector from WASD / arrow keys. */
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.down('a', 'ArrowLeft')) x -= 1;
    if (this.down('d', 'ArrowRight')) x += 1;
    if (this.down('w', 'ArrowUp')) y -= 1;
    if (this.down('s', 'ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) {
      const len = Math.hypot(x, y);
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  get firing() {
    return this.mouseDown || this.down(' ') || this.down('z') || this.down('Z');
  }

  takeDash() { const v = this.dashQueued; this.dashQueued = false; return v; }
  takePause() { const v = this.pauseQueued; this.pauseQueued = false; return v; }
  takeRestart() { const v = this.restartQueued; this.restartQueued = false; return v; }
  takeStart() { const v = this.startQueued; this.startQueued = false; return v; }
  takeAny() { const v = this.anyQueued; this.anyQueued = false; return v; }
}
