import { CONFIG } from './config.js';
import { createWorld, updateWorld, startGame } from './world.js';
import * as audio from './audio.js';

// Setup Canvas & Rendering context
const canvas = document.createElement('canvas');
canvas.width = CONFIG.CANVAS_WIDTH;
canvas.height = CONFIG.CANVAS_HEIGHT;
canvas.style.display = 'block';
canvas.style.margin = '0 auto';
canvas.style.background = CONFIG.COLORS.BG_DEEP;
canvas.style.boxShadow = '0 0 40px rgba(0, 240, 255, 0.2)';
document.body.appendChild(canvas);

const ctx = canvas.getContext('2d');

const world = createWorld(1337);

const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  shoot: false,
  pause: false,
  enter: false,
  mouseX: null,
  mouseY: null,
  muted: false
};

// Keyboard listeners
window.addEventListener('keydown', (e) => {
  if (['KeyW', 'ArrowUp'].includes(e.code)) input.up = true;
  if (['KeyS', 'ArrowDown'].includes(e.code)) input.down = true;
  if (['KeyA', 'ArrowLeft'].includes(e.code)) input.left = true;
  if (['KeyD', 'ArrowRight'].includes(e.code)) input.right = true;
  if (['Space', 'KeyZ'].includes(e.code)) input.shoot = true;
  if (e.code === 'KeyP') input.pause = true;
  if (e.code === 'Enter') input.enter = true;
  if (e.code === 'KeyM') {
    input.muted = !input.muted;
    if (audio && typeof audio.setMuted === 'function') {
      audio.setMuted(input.muted);
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (['KeyW', 'ArrowUp'].includes(e.code)) input.up = false;
  if (['KeyS', 'ArrowDown'].includes(e.code)) input.down = false;
  if (['KeyA', 'ArrowLeft'].includes(e.code)) input.left = false;
  if (['KeyD', 'ArrowRight'].includes(e.code)) input.right = false;
  if (['Space', 'KeyZ'].includes(e.code)) input.shoot = false;
  if (e.code === 'Enter') input.enter = false;
});

// Mouse listeners
canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  input.mouseX = e.clientX - rect.left;
  input.mouseY = e.clientY - rect.top;
});

canvas.addEventListener('mouseleave', () => {
  input.mouseX = null;
  input.mouseY = null;
});

canvas.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    input.shoot = true;
    if (world.phase === 'title' || world.phase === 'game_over') {
      input.enter = true;
    }
  }
});

canvas.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    input.shoot = false;
    input.enter = false;
  }
});

// Staging hook for shots / testing
window.GLOW_REEF_WORLD = world;
window.GLOW_REEF_STAGE = function(scenario) {
  if (scenario === 'title') {
    world.phase = 'title';
  } else if (scenario === 'wave1') {
    startGame(world);
    world.phase = 'playing';
  } else if (scenario === 'wave4') {
    startGame(world);
    world.waveNumber = 4;
    world.phase = 'playing';
  } else if (scenario === 'gameover') {
    world.phase = 'game_over';
    world.score = 14250;
    world.bestScore = 28900;
  }
};

// Main Game Loop
let lastTime = performance.now();

function gameLoop(time) {
  const dt = Math.min(0.1, (time - lastTime) / 1000);
  lastTime = time;

  // Update simulation
  updateWorld(world, dt, input, audio);

  // Render scene
  render(ctx, world);

  requestAnimationFrame(gameLoop);
}

requestAnimationFrame(gameLoop);

// Rendering functions
function render(ctx, w) {
  // Background gradient
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS_HEIGHT);
  bgGrad.addColorStop(0, CONFIG.COLORS.BG_DEEP);
  bgGrad.addColorStop(1, CONFIG.COLORS.BG_MID);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

  // Draw glowing reef silhouette at bottom
  renderReefBackground(ctx);

  // Draw particles
  for (const pt of w.particles) {
    ctx.save();
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = pt.life / pt.maxLife;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Draw pearls
  for (const pr of w.pearls) {
    ctx.save();
    ctx.shadowColor = CONFIG.COLORS.NEON_GREEN;
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, CONFIG.PEARL.RADIUS, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = CONFIG.COLORS.NEON_GREEN;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  }

  // Draw player bullets
  for (const b of w.playerBullets) {
    ctx.save();
    ctx.shadowColor = CONFIG.COLORS.NEON_CYAN;
    ctx.shadowBlur = 10;
    ctx.fillStyle = CONFIG.COLORS.NEON_CYAN;
    ctx.fillRect(b.x - b.width / 2, b.y - b.height / 2, b.width, b.height);
    ctx.restore();
  }

  // Draw enemy bullets
  for (const b of w.enemyBullets) {
    ctx.save();
    ctx.shadowColor = CONFIG.COLORS.NEON_MAGENTA;
    ctx.shadowBlur = 10;
    ctx.fillStyle = CONFIG.COLORS.NEON_MAGENTA;
    ctx.fillRect(b.x - b.width / 2, b.y - b.height / 2, b.width, b.height);
    ctx.restore();
  }

  // Draw enemies
  for (const e of w.enemies) {
    renderEnemy(ctx, e);
  }

  // Draw Player Skiff "Lumen"
  if (w.phase !== 'title' && w.phase !== 'game_over') {
    if (w.player.invulnTimer <= 0 || Math.floor(w.player.blinkTimer) % 2 === 0) {
      renderPlayer(ctx, w.player);
    }
  }

  // Draw floating texts
  for (const ft of w.floatingTexts) {
    ctx.save();
    ctx.font = 'bold 16px sans-serif';
    ctx.fillStyle = ft.color;
    ctx.shadowColor = ft.color;
    ctx.shadowBlur = 8;
    ctx.globalAlpha = ft.life / ft.maxLife;
    ctx.textAlign = 'center';
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  // Draw HUD
  renderHUD(ctx, w);

  // Draw Overlays (Title, Wave Banner, Paused, Game Over)
  if (w.phase === 'title') {
    renderTitleScreen(ctx);
  } else if (w.phase === 'wave_banner') {
    renderWaveBanner(ctx, w);
  } else if (w.phase === 'paused') {
    renderPausedScreen(ctx);
  } else if (w.phase === 'game_over') {
    renderGameOverScreen(ctx, w);
  }
}

function renderReefBackground(ctx) {
  ctx.save();
  ctx.fillStyle = '#050a1a';
  ctx.beginPath();
  ctx.moveTo(0, CONFIG.CANVAS_HEIGHT);
  ctx.lineTo(0, CONFIG.CANVAS_HEIGHT - 60);
  ctx.bezierCurveTo(300, CONFIG.CANVAS_HEIGHT - 120, 600, CONFIG.CANVAS_HEIGHT - 40, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT - 80);
  ctx.lineTo(CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);
  ctx.fill();

  // Glowing coral stalks
  ctx.shadowColor = CONFIG.COLORS.NEON_MAGENTA;
  ctx.shadowBlur = 15;
  ctx.strokeStyle = CONFIG.COLORS.NEON_MAGENTA;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(150, CONFIG.CANVAS_HEIGHT);
  ctx.quadraticCurveTo(180, CONFIG.CANVAS_HEIGHT - 90, 220, CONFIG.CANVAS_HEIGHT - 130);
  ctx.stroke();

  ctx.shadowColor = CONFIG.COLORS.NEON_CYAN;
  ctx.strokeStyle = CONFIG.COLORS.NEON_CYAN;
  ctx.beginPath();
  ctx.moveTo(1050, CONFIG.CANVAS_HEIGHT);
  ctx.quadraticCurveTo(1000, CONFIG.CANVAS_HEIGHT - 110, 960, CONFIG.CANVAS_HEIGHT - 160);
  ctx.stroke();
  ctx.restore();
}

function renderPlayer(ctx, p) {
  ctx.save();
  ctx.translate(p.x, p.y);
  
  // Engine glow
  ctx.shadowColor = CONFIG.COLORS.NEON_CYAN;
  ctx.shadowBlur = 15;
  ctx.fillStyle = CONFIG.COLORS.NEON_CYAN;
  ctx.beginPath();
  ctx.ellipse(0, p.height / 2, 10, 16, 0, 0, Math.PI * 2);
  ctx.fill();

  // Skiff Hull
  ctx.strokeStyle = CONFIG.COLORS.NEON_CYAN;
  ctx.lineWidth = 3;
  ctx.fillStyle = '#0a192f';
  ctx.beginPath();
  ctx.moveTo(0, -p.height / 2);
  ctx.lineTo(p.width / 2, p.height / 2);
  ctx.lineTo(0, p.height / 2 - 6);
  ctx.lineTo(-p.width / 2, p.height / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Cockpit canopy
  ctx.fillStyle = CONFIG.COLORS.NEON_MAGENTA;
  ctx.beginPath();
  ctx.ellipse(0, -2, 8, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function renderEnemy(ctx, e) {
  ctx.save();
  ctx.translate(e.x, e.y);

  if (e.type === 'mine-jelly') {
    ctx.shadowColor = CONFIG.COLORS.NEON_MAGENTA;
    ctx.shadowBlur = 12;
    ctx.fillStyle = CONFIG.COLORS.NEON_MAGENTA;
    ctx.beginPath();
    ctx.arc(0, 0, e.width / 2, Math.PI, 0, false);
    ctx.fill();
    // Tentacles
    ctx.strokeStyle = CONFIG.COLORS.NEON_MAGENTA;
    ctx.lineWidth = 2;
    for (let t = -1; t <= 1; t++) {
      ctx.beginPath();
      ctx.moveTo(t * 10, 0);
      ctx.quadraticCurveTo(t * 15 + Math.sin(e.patternTimer * 5 + t) * 8, e.height / 2 + 10, t * 5, e.height / 2 + 18);
      ctx.stroke();
    }
  } else if (e.type === 'dart-fish') {
    ctx.shadowColor = CONFIG.COLORS.NEON_GREEN;
    ctx.shadowBlur = 12;
    ctx.fillStyle = CONFIG.COLORS.NEON_GREEN;
    ctx.beginPath();
    ctx.moveTo(0, -e.height / 2);
    ctx.lineTo(e.width / 2, e.height / 2);
    ctx.lineTo(0, e.height / 2 - 6);
    ctx.lineTo(-e.width / 2, e.height / 2);
    ctx.closePath();
    ctx.fill();
  } else if (e.type === 'spinner-crab') {
    ctx.shadowColor = CONFIG.COLORS.NEON_GOLD;
    ctx.shadowBlur = 12;
    ctx.fillStyle = CONFIG.COLORS.NEON_GOLD;
    ctx.beginPath();
    ctx.ellipse(0, 0, e.width / 2, e.height / 2, Math.sin(e.patternTimer * 8) * 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (e.type === 'tide-lord') {
    ctx.shadowColor = CONFIG.COLORS.NEON_MAGENTA;
    ctx.shadowBlur = 25;
    ctx.fillStyle = '#ff0055';
    ctx.beginPath();
    ctx.ellipse(0, 0, e.width / 2, e.height / 2, 0, 0, Math.PI * 2);
    ctx.fill();
    // Boss Core
    ctx.fillStyle = CONFIG.COLORS.NEON_CYAN;
    ctx.beginPath();
    ctx.arc(0, 0, 20 + Math.sin(e.patternTimer * 10) * 5, 0, Math.PI * 2);
    ctx.fill();

    // Boss health bar
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(-60, -e.height / 2 - 20, 120, 8);
    ctx.fillStyle = CONFIG.COLORS.NEON_MAGENTA;
    ctx.fillRect(-60, -e.height / 2 - 20, 120 * (e.health / e.maxHealth), 8);
  }

  ctx.restore();
}

function renderHUD(ctx, w) {
  ctx.save();
  ctx.fillStyle = CONFIG.COLORS.HUD_BG;
  ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, 60);

  // Top Left: Lives & Credits
  ctx.fillStyle = CONFIG.COLORS.TEXT_LIGHT;
  ctx.font = 'bold 16px sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(`CREDIT 1`, 30, 36);

  for (let i = 0; i < w.lives; i++) {
    ctx.save();
    ctx.translate(130 + i * 28, 30);
    ctx.fillStyle = CONFIG.COLORS.NEON_CYAN;
    ctx.beginPath();
    ctx.moveTo(0, -8);
    ctx.lineTo(8, 8);
    ctx.lineTo(-8, 8);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Top Center: Score
  ctx.textAlign = 'center';
  ctx.fillStyle = CONFIG.COLORS.NEON_GOLD;
  ctx.font = 'bold 28px sans-serif';
  ctx.shadowColor = CONFIG.COLORS.NEON_GOLD;
  ctx.shadowBlur = 10;
  ctx.fillText(`${w.score}`, CONFIG.CANVAS_WIDTH / 2, 38);

  // Top Right: Wave & Combo
  if (w.phase !== 'title') {
    ctx.textAlign = 'right';
    ctx.fillStyle = CONFIG.COLORS.NEON_CYAN;
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`WAVE ${w.waveNumber}`, CONFIG.CANVAS_WIDTH - 30, 26);
    ctx.fillStyle = CONFIG.COLORS.NEON_GREEN;
    ctx.fillText(`COMBO x${w.comboMultiplier}`, CONFIG.CANVAS_WIDTH - 30, 48);
  }

  ctx.restore();
}

function renderTitleScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 5, 13, 0.85)';
  ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

  ctx.textAlign = 'center';
  ctx.shadowColor = CONFIG.COLORS.NEON_CYAN;
  ctx.shadowBlur = 30;
  ctx.fillStyle = CONFIG.COLORS.NEON_CYAN;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('GLOW REEF', CONFIG.CANVAS_WIDTH / 2, 220);

  ctx.shadowColor = CONFIG.COLORS.NEON_MAGENTA;
  ctx.shadowBlur = 20;
  ctx.fillStyle = CONFIG.COLORS.NEON_MAGENTA;
  ctx.font = '24px sans-serif';
  ctx.fillText('Pilot the skiff "Lumen" over the neon abyss', CONFIG.CANVAS_WIDTH / 2, 280);

  ctx.fillStyle = CONFIG.COLORS.TEXT_LIGHT;
  ctx.font = '18px sans-serif';
  ctx.fillText('WASD / Arrows / Mouse to Move  |  Space / Z / Click to Shoot', CONFIG.CANVAS_WIDTH / 2, 380);
  ctx.fillText('P: Pause  |  M: Mute Audio', CONFIG.CANVAS_WIDTH / 2, 420);

  ctx.shadowColor = CONFIG.COLORS.NEON_GREEN;
  ctx.shadowBlur = 15;
  ctx.fillStyle = CONFIG.COLORS.NEON_GREEN;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS ENTER OR CLICK TO START', CONFIG.CANVAS_WIDTH / 2, 520);

  if (world.bestScore > 0) {
    ctx.fillStyle = CONFIG.COLORS.NEON_GOLD;
    ctx.font = '18px sans-serif';
    ctx.fillText(`BEST SCORE: ${world.bestScore}`, CONFIG.CANVAS_WIDTH / 2, 590);
  }

  ctx.restore();
}

function renderWaveBanner(ctx, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 5, 13, 0.6)';
  ctx.fillRect(0, CONFIG.CANVAS_HEIGHT / 2 - 80, CONFIG.CANVAS_WIDTH, 160);

  ctx.textAlign = 'center';
  ctx.shadowColor = CONFIG.COLORS.NEON_CYAN;
  ctx.shadowBlur = 25;
  ctx.fillStyle = CONFIG.COLORS.NEON_CYAN;
  ctx.font = 'bold 48px sans-serif';
  const bossText = (w.waveNumber % 5 === 0) ? ' — TIDE LORD BOSS!' : '';
  ctx.fillText(`WAVE ${w.waveNumber}${bossText}`, CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2 + 15);
  ctx.restore();
}

function renderPausedScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 5, 13, 0.75)';
  ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

  ctx.textAlign = 'center';
  ctx.shadowColor = CONFIG.COLORS.NEON_GOLD;
  ctx.shadowBlur = 20;
  ctx.fillStyle = CONFIG.COLORS.NEON_GOLD;
  ctx.font = 'bold 48px sans-serif';
  ctx.fillText('PAUSED', CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2 - 10);

  ctx.fillStyle = CONFIG.COLORS.TEXT_LIGHT;
  ctx.font = '20px sans-serif';
  ctx.fillText('Press P to Resume', CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT / 2 + 40);
  ctx.restore();
}

function renderGameOverScreen(ctx, w) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 5, 13, 0.88)';
  ctx.fillRect(0, 0, CONFIG.CANVAS_WIDTH, CONFIG.CANVAS_HEIGHT);

  ctx.textAlign = 'center';
  ctx.shadowColor = CONFIG.COLORS.NEON_MAGENTA;
  ctx.shadowBlur = 30;
  ctx.fillStyle = CONFIG.COLORS.NEON_MAGENTA;
  ctx.font = 'bold 60px sans-serif';
  ctx.fillText('GAME OVER', CONFIG.CANVAS_WIDTH / 2, 220);

  ctx.fillStyle = CONFIG.COLORS.TEXT_LIGHT;
  ctx.font = '24px sans-serif';
  ctx.fillText(`FINAL SCORE: ${w.score}`, CONFIG.CANVAS_WIDTH / 2, 310);
  ctx.fillText(`PEARLS COLLECTED: ${w.pearlsCollected}`, CONFIG.CANVAS_WIDTH / 2, 360);
  ctx.fillText(`WAVES SURVIVED: ${w.waveNumber - 1}`, CONFIG.CANVAS_WIDTH / 2, 410);

  if (w.score >= w.bestScore && w.score > 0) {
    ctx.shadowColor = CONFIG.COLORS.NEON_GOLD;
    ctx.shadowBlur = 15;
    ctx.fillStyle = CONFIG.COLORS.NEON_GOLD;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('NEW BEST SCORE!', CONFIG.CANVAS_WIDTH / 2, 470);
  }

  ctx.shadowColor = CONFIG.COLORS.NEON_GREEN;
  ctx.shadowBlur = 15;
  ctx.fillStyle = CONFIG.COLORS.NEON_GREEN;
  ctx.font = 'bold 22px sans-serif';
  ctx.fillText('PRESS ENTER TO RESTART', CONFIG.CANVAS_WIDTH / 2, 550);

  ctx.restore();
}
