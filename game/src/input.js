export class InputHandler {
  constructor() {
    this.keys = {};
    this.mouse = { x: 640, y: 600, down: false, clicked: false };
    this.enterPressed = false;
    this.pPressed = false;
    this.mPressed = false;

    window.addEventListener('keydown', (e) => {
      this.keys[e.code] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
      if (e.code === 'Enter') this.enterPressed = true;
      if (e.code === 'KeyP') this.pPressed = true;
      if (e.code === 'KeyM') this.mPressed = true;
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    window.addEventListener('mousemove', (e) => {
      const canvas = document.querySelector('canvas');
      if (!canvas) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      this.mouse.x = (e.clientX - rect.left) * scaleX;
      this.mouse.y = (e.clientY - rect.top) * scaleY;
    });

    window.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      this.mouse.clicked = true;
    });

    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  consumeEnter() {
    const val = this.enterPressed;
    this.enterPressed = false;
    return val;
  }

  consumeP() {
    const val = this.pPressed;
    this.pPressed = false;
    return val;
  }

  consumeM() {
    const val = this.mPressed;
    this.mPressed = false;
    return val;
  }

  consumeClick() {
    const val = this.mouse.clicked;
    this.mouse.clicked = false;
    return val;
  }
}
