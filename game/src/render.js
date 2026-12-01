import { CONFIG } from './config.js';

export function render(ctx, world) {
  // Background gradient / reef
  const grad = ctx.createLinearGradient(0, 0, 0, CONFIG.HEIGHT);
  grad.addColorStop(0, CONFIG.COLORS.BG);
  grad.addColorStop(1, CONFIG.COLORS.REEF);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

  // Background neon glowing reef details & bubbles
  ctx.save();
  ctx.strokeStyle = '#00ffff33';
  ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(200 + i * 240, CONFIG.HEIGHT - 20, 80 + i * 15, Math.PI, 0);
    ctx.stroke();
  }
  ctx.restore();

  // Pearls
  for (const pr of world.pearls) {
    ctx.save();
    ctx.shadowColor = CONFIG.COLORS.CYAN;
    ctx.shadowBlur = 12;
    ctx.fillStyle = CONFIG.COLORS.WHITE;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = CONFIG.COLORS.CYAN;
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Enemy Bullets
  for (const eb of world.enemyBullets) {
    ctx.save();
    ctx.shadowColor = CONFIG.COLORS.MAGENTA;
    ctx.shadowBlur = 10;
    ctx.fillStyle = CONFIG.COLORS.MAGENTA;
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Enemies
  for (const e of world.enemies) {
    ctx.save();
    ctx.shadowColor = e.color;
    ctx.shadowBlur = 15;
    ctx.fillStyle = e.color;
    ctx.strokeStyle = CONFIG.COLORS.WHITE;
    ctx.lineWidth = 2;

    if (e.radius > 35) {
      // Tide Lord Boss
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Boss tentacles / core
      ctx.fillStyle = CONFIG.COLORS.MAGENTA;
      ctx.beginPath();
      ctx.arc(e.x, e.y, 16, 0, Math.PI * 2);
      ctx.fill();
      // Boss HP Bar
      ctx.fillStyle = '#ff0000';
      ctx.fillRect(e.x - 50, e.y - e.radius - 16, 100, 8);
      ctx.fillStyle = '#00ff00';
      ctx.fillRect(e.x - 50, e.y - e.radius - 16, 100 * (e.hp / e.maxHp), 8);
    } else if (e.maxHp === 2) {
      // Spinner Crab
      ctx.beginPath();
      ctx.ellipse(e.x, e.y, e.radius, e.radius * 0.7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (e.vx !== 0) {
      // Dart Fish
      ctx.beginPath();
      ctx.moveTo(e.x, e.y - e.radius);
      ctx.lineTo(e.x + e.radius, e.y + e.radius);
      ctx.lineTo(e.x - e.radius, e.y + e.radius);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // Mine Jelly
      ctx.beginPath();
      ctx.arc(e.x, e.y, e.radius, Math.PI, 0, false);
      ctx.lineTo(e.x + e.radius, e.y + e.radius * 0.5);
      ctx.lineTo(e.x - e.radius, e.y + e.radius * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  // Player Skiff "Lumen"
  if (world.state !== 'TITLE' && (world.player.invulnTime <= 0 || Math.floor(Date.now() / 80) % 2 === 0)) {
    ctx.save();
    ctx.shadowColor = CONFIG.COLORS.CYAN;
    ctx.shadowBlur = 18;
    ctx.fillStyle = CONFIG.COLORS.CYAN;
    ctx.strokeStyle = CONFIG.COLORS.WHITE;
    ctx.lineWidth = 2;

    const px = world.player.x;
    const py = world.player.y;

    ctx.beginPath();
    ctx.moveTo(px, py - 20);
    ctx.lineTo(px + 24, py + 16);
    ctx.lineTo(px, py + 8);
    ctx.lineTo(px - 24, py + 16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Engine glow
    ctx.fillStyle = CONFIG.COLORS.MAGENTA;
    ctx.beginPath();
    ctx.arc(px, py + 12, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Player Bullets
  for (const b of world.bullets) {
    ctx.save();
    ctx.shadowColor = CONFIG.COLORS.CYAN;
    ctx.shadowBlur = 10;
    ctx.fillStyle = CONFIG.COLORS.CYAN;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Particles
  for (const p of world.particles) {
    ctx.save();
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Floating Popups
  for (const pop of world.popups) {
    ctx.save();
    ctx.font = 'bold 18px monospace';
    ctx.fillStyle = CONFIG.COLORS.GOLD;
    ctx.shadowColor = CONFIG.COLORS.GOLD;
    ctx.shadowBlur = 8;
    ctx.textAlign = 'center';
    ctx.fillText(pop.text, pop.x, pop.y);
    ctx.restore();
  }

  // ==================== HUD ====================
  if (world.state !== 'TITLE') {
    // Score Big Top Centre
    ctx.save();
    ctx.font = 'bold 36px monospace';
    ctx.fillStyle = CONFIG.COLORS.WHITE;
    ctx.shadowColor = CONFIG.COLORS.CYAN;
    ctx.shadowBlur = 12;
    ctx.textAlign = 'center';
    ctx.fillText(`SCORE  ${world.score.toString().padStart(6, '0')}`, CONFIG.WIDTH / 2, 45);
    ctx.restore();

    // Lives top-left + CREDIT 01
    ctx.save();
    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = CONFIG.COLORS.LIME;
    ctx.fillText('CREDIT 01', 30, 40);

    for (let i = 0; i < world.lives; i++) {
      ctx.fillStyle = CONFIG.COLORS.CYAN;
      ctx.beginPath();
      ctx.moveTo(35 + i * 28, 65);
      ctx.lineTo(47 + i * 28, 85);
      ctx.lineTo(23 + i * 28, 85);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Wave top-right
    ctx.save();
    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = CONFIG.COLORS.MAGENTA;
    ctx.shadowColor = CONFIG.COLORS.MAGENTA;
    ctx.shadowBlur = 10;
    ctx.textAlign = 'right';
    ctx.fillText(`WAVE ${world.wave.toString().padStart(2, '0')}`, CONFIG.WIDTH - 40, 45);

    if (world.combo > 1) {
      ctx.fillStyle = CONFIG.COLORS.GOLD;
      ctx.fillText(`COMBO x${world.combo}`, CONFIG.WIDTH - 40, 75);
    }
    ctx.restore();
  }

  // ==================== OVERLAYS ====================
  if (world.state === 'TITLE') {
    ctx.save();
    // Semi-transparent dark overlay
    ctx.fillStyle = 'rgba(3, 3, 16, 0.55)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    // Title neon banner
    ctx.font = 'bold 72px monospace';
    ctx.fillStyle = CONFIG.COLORS.CYAN;
    ctx.shadowColor = CONFIG.COLORS.CYAN;
    ctx.shadowBlur = 30;
    ctx.textAlign = 'center';
    ctx.fillText('GLOW REEF', CONFIG.WIDTH / 2, 220);

    ctx.font = 'bold 24px monospace';
    ctx.fillStyle = CONFIG.COLORS.MAGENTA;
    ctx.shadowColor = CONFIG.COLORS.MAGENTA;
    ctx.shadowBlur = 15;
    ctx.fillText('NEON ARCADE WAVE SHOOTER', CONFIG.WIDTH / 2, 275);

    // Prompt
    ctx.font = 'bold 28px monospace';
    ctx.fillStyle = CONFIG.COLORS.WHITE;
    ctx.shadowColor = CONFIG.COLORS.WHITE;
    ctx.shadowBlur = 10;
    ctx.fillText('PRESS ENTER — INSERT COIN', CONFIG.WIDTH / 2, 400);

    // High Score Table
    ctx.fillStyle = CONFIG.COLORS.REEF;
    ctx.strokeStyle = CONFIG.COLORS.CYAN;
    ctx.lineWidth = 2;
    ctx.fillRect(CONFIG.WIDTH / 2 - 250, 460, 500, 160);
    ctx.strokeRect(CONFIG.WIDTH / 2 - 250, 460, 500, 160);

    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = CONFIG.COLORS.GOLD;
    ctx.fillText('HIGH SCORES', CONFIG.WIDTH / 2, 500);
    ctx.fillStyle = CONFIG.COLORS.WHITE;
    ctx.font = '18px monospace';
    ctx.fillText('1. SYBL  --  50,000', CONFIG.WIDTH / 2, 535);
    ctx.fillText('2. LUMEN --  35,000', CONFIG.WIDTH / 2, 565);
    ctx.fillText(`3. YOU   --  ${world.highScore.toString().padStart(6, '0')}`, CONFIG.WIDTH / 2, 595);

    ctx.restore();
  }

  if (world.state === 'WAVE_INTRO') {
    ctx.save();
    ctx.font = 'bold 56px monospace';
    ctx.fillStyle = CONFIG.COLORS.CYAN;
    ctx.shadowColor = CONFIG.COLORS.CYAN;
    ctx.shadowBlur = 25;
    ctx.textAlign = 'center';
    ctx.fillText(`WAVE ${world.wave.toString().padStart(2, '0')}`, CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 - 20);

    ctx.font = 'bold 22px monospace';
    ctx.fillStyle = CONFIG.COLORS.MAGENTA;
    ctx.fillText('PREPARE FOR DIVE', CONFIG.WIDTH / 2, CONFIG.HEIGHT / 2 + 30);
    ctx.restore();
  }

  if (world.state === 'GAMEOVER') {
    ctx.save();
    ctx.fillStyle = 'rgba(3, 3, 16, 0.9)';
    ctx.fillRect(0, 0, CONFIG.WIDTH, CONFIG.HEIGHT);

    ctx.font = 'bold 64px monospace';
    ctx.fillStyle = '#ff3366';
    ctx.shadowColor = '#ff3366';
    ctx.shadowBlur = 30;
    ctx.textAlign = 'center';
    ctx.fillText('GAME OVER', CONFIG.WIDTH / 2, 200);

    ctx.font = 'bold 36px monospace';
    ctx.fillStyle = CONFIG.COLORS.WHITE;
    ctx.shadowColor = CONFIG.COLORS.CYAN;
    ctx.shadowBlur = 15;
    ctx.fillText(`FINAL SCORE: ${world.score}`, CONFIG.WIDTH / 2, 300);

    ctx.font = '24px monospace';
    ctx.fillStyle = CONFIG.COLORS.LIME;
    ctx.fillText(`WAVES CLEARED: ${world.wavesCleared}`, CONFIG.WIDTH / 2, 360);
    ctx.fillText(`BEST SCORE: ${world.highScore}`, CONFIG.WIDTH / 2, 410);

    ctx.font = 'bold 26px monospace';
    ctx.fillStyle = CONFIG.COLORS.GOLD;
    ctx.shadowColor = CONFIG.COLORS.GOLD;
    ctx.shadowBlur = 10;
    ctx.fillText('PRESS ENTER TO RETRY', CONFIG.WIDTH / 2, 520);
    ctx.restore();
  }
}
