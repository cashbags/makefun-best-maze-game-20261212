// BELLHOLLOW input: WASD/arrows to walk, mouse to click-to-path and to
// press every on-screen button, P/Esc pause, R restart, M mute, Enter to
// confirm. Both keyboard and mouse are first-class, as the rules require.

export class Input {
  constructor(canvas, view) {
    this.keys = new Set();
    this.pressed = new Set();
    this.clicks = [];
    this.mouse = { x: -99, y: -99 };
    canvas.addEventListener('keydown', () => {});
    globalThis.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (!e.repeat) this.pressed.add(k);
      this.keys.add(k);
    });
    globalThis.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    const toView = (e) => {
      const rect = canvas.getBoundingClientRect();
      return {
        x: (e.clientX - rect.left) / rect.width * view.w,
        y: (e.clientY - rect.top) / rect.height * view.h,
      };
    };
    canvas.addEventListener('pointermove', (e) => { this.mouse = toView(e); });
    canvas.addEventListener('pointerdown', (e) => { this.mouse = toView(e); this.clicks.push({ ...this.mouse }); });
  }
  get vector() {
    let x = 0, y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    return { x, y };
  }
  wasPressed(...keys) { return keys.some((k) => this.pressed.has(k)); }
  takeClicks() { const c = this.clicks; this.clicks = []; return c; }
  endFrame() { this.pressed.clear(); }
}
