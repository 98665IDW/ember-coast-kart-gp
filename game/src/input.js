// Keyboard state for one local driver. Mouse clicks start / restart from menus.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.clicked = false;
    addEventListener('keydown', e => {
      if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
      this.keys.add(e.key.toLowerCase());
    });
    addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
    canvas.addEventListener('pointerdown', () => { this.clicked = true; });
  }
  down(...names) { return names.some(n => this.keys.has(n)); }
  get throttle() { return (this.down('w','arrowup') ? 1 : 0) - (this.down('s','arrowdown') ? 0.72 : 0); }
  get steer() { return (this.down('d','arrowright') ? 1 : 0) - (this.down('a','arrowleft') ? 1 : 0); }
  get drift() { return this.down('shift'); }
  get item() { return this.down(' ', 'e'); }
  takeClick() { const c = this.clicked; this.clicked = false; return c; }
}
