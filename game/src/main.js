import { CONFIG } from './config.js';
import { World } from './world.js';
import { InputHandler } from './input.js';
import { render } from './render.js';
import { AudioFX } from './audio.js';
import { setupShotScene } from './shots.js';

window.addEventListener('DOMContentLoaded', () => {
  const canvas = document.getElementById('gameCanvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');

  const input = new InputHandler();
  const world = new World(1);

  const isShotMode = setupShotScene(world);

  let lastTime = performance.now();

  function gameLoop(now) {
    const dt = Math.min(0.1, (now - lastTime) / 1000);
    lastTime = now;

    // Handle audio init on user interaction or shot mode
    if (input.consumeClick() || input.consumeEnter()) {
      AudioFX.init();
    }

    if (input.consumeM()) {
      AudioFX.toggleMute();
    }

    if (!isShotMode && input.consumeP() && world.state === 'PLAYING') {
      world.state = 'PAUSED';
    } else if (!isShotMode && input.consumeP() && world.state === 'PAUSED') {
      world.state = 'PLAYING';
    }

    if (!isShotMode && world.state !== 'PAUSED') {
      world.update(dt, input);
    }

    render(ctx, world);

    if (isShotMode) {
      // Paint twice and mark ready for screenshot capture
      requestAnimationFrame(() => {
        render(ctx, world);
        window.__shotReady = true;
      });
    } else {
      requestAnimationFrame(gameLoop);
    }
  }

  if (isShotMode) {
    // Run once or twice immediately for shot
    render(ctx, world);
    requestAnimationFrame(() => {
      render(ctx, world);
      window.__shotReady = true;
    });
  } else {
    requestAnimationFrame(gameLoop);
  }
});
