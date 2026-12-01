// Deterministic scene stager for GLOW REEF automated screenshots

window.addEventListener('DOMContentLoaded', () => {
  const params = new URLSearchParams(window.location.search);
  const scene = params.get('scene') || 'start';
  const seed = parseInt(params.get('seed') || '1', 10);

  // Wait for world object to be exposed by main.js
  const checkInterval = setInterval(() => {
    if (window.GLOW_REEF_WORLD && typeof window.GLOW_REEF_STAGE === 'function') {
      clearInterval(checkInterval);
      
      const world = window.GLOW_REEF_WORLD;
      world.seed = seed;

      if (scene === 'start') {
        window.GLOW_REEF_STAGE('title');
        world.bestScore = 75000;
      } else if (scene === 'wave1') {
        window.GLOW_REEF_STAGE('wave1');
        world.score = 4800;
        world.waveNumber = 1;
        world.comboMultiplier = 2;
        world.enemies = [
          { id: 1, type: 'mine-jelly', x: 420, y: 220, vx: 0, vy: 0, width: 42, height: 42, health: 1, maxHealth: 1, speed: 85, patternTimer: 0 },
          { id: 2, type: 'mine-jelly', x: 640, y: 160, vx: 0, vy: 0, width: 42, height: 42, health: 1, maxHealth: 1, speed: 85, patternTimer: 1.2 },
          { id: 3, type: 'mine-jelly', x: 860, y: 260, vx: 0, vy: 0, width: 42, height: 42, health: 1, maxHealth: 1, speed: 85, patternTimer: 2.4 }
        ];
        world.pearls = [
          { x: 530, y: 320, value: 50 },
          { x: 740, y: 380, value: 50 }
        ];
        world.playerBullets = [
          { x: 630, y: 380, vx: 0, vy: -950, width: 6, height: 20 },
          { x: 666, y: 410, vx: 0, vy: -950, width: 6, height: 20 }
        ];
      } else if (scene === 'wave4') {
        window.GLOW_REEF_STAGE('wave4');
        world.score = 34200;
        world.waveNumber = 4;
        world.comboMultiplier = 8;
        world.enemies = [
          { id: 1, type: 'dart-fish', x: 260, y: 170, vx: 280, vy: 0, width: 36, height: 26, health: 1, maxHealth: 1, speed: 280, patternTimer: 0 },
          { id: 2, type: 'dart-fish', x: 420, y: 210, vx: -280, vy: 0, width: 36, height: 26, health: 1, maxHealth: 1, speed: 280, patternTimer: 0.5 },
          { id: 3, type: 'dart-fish', x: 580, y: 150, vx: 280, vy: 0, width: 36, height: 26, health: 1, maxHealth: 1, speed: 280, patternTimer: 1.0 },
          { id: 4, type: 'spinner-crab', x: 700, y: 240, vx: 0, vy: 0, width: 50, height: 38, health: 2, maxHealth: 2, speed: 130, patternTimer: 1.5 },
          { id: 5, type: 'spinner-crab', x: 880, y: 200, vx: 0, vy: 0, width: 50, height: 38, health: 2, maxHealth: 2, speed: 130, patternTimer: 2.0 },
          { id: 6, type: 'mine-jelly', x: 1040, y: 180, vx: 0, vy: 0, width: 42, height: 42, health: 1, maxHealth: 1, speed: 85, patternTimer: 0.7 }
        ];
        world.pearls = [
          { x: 350, y: 320, value: 50 },
          { x: 620, y: 360, value: 50 },
          { x: 810, y: 300, value: 50 }
        ];
        world.playerBullets = [
          { x: 600, y: 270, vx: 0, vy: -950, width: 6, height: 20 },
          { x: 636, y: 310, vx: 0, vy: -950, width: 6, height: 20 },
          { x: 672, y: 290, vx: 0, vy: -950, width: 6, height: 20 }
        ];
        world.enemyBullets = [
          { x: 520, y: 420, vx: 120, vy: 220, width: 8, height: 14 },
          { x: 680, y: 390, vx: -120, vy: 220, width: 8, height: 14 },
          { x: 760, y: 450, vx: 80, vy: 200, width: 8, height: 14 }
        ];
        world.floatingTexts = [
          { x: 620, y: 320, text: 'NEAR MISS +2400', color: '#00f0ff', life: 1.0, maxLife: 1.0, vy: -40 },
          { x: 780, y: 260, text: '+1200', color: '#ffcc00', life: 1.0, maxLife: 1.0, vy: -40 }
        ];
        world.particles = [
          { x: 450, y: 170, vx: 70, vy: -60, color: '#ff007f', size: 4, life: 0.9, maxLife: 1.0 },
          { x: 465, y: 185, vx: -70, vy: 50, color: '#ffcc00', size: 3, life: 0.8, maxLife: 1.0 },
          { x: 720, y: 220, vx: 50, vy: -50, color: '#00ff66', size: 4, life: 0.9, maxLife: 1.0 }
        ];
      } else if (scene === 'end') {
        window.GLOW_REEF_STAGE('gameover');
        world.score = 68400;
        world.waveNumber = 8; // 8 - 1 = 7 waves survived
        world.bestScore = 75000;
        world.lives = 0;
        world.pearlsCollected = 54;
      }

      // Add ambient background bioluminescent particles for visual polish
      for (let i = 0; i < 15; i++) {
        world.particles.push({
          x: (i * 85) % 1280,
          y: (i * 47) % 720,
          vx: 0,
          vy: -10,
          color: i % 2 === 0 ? '#00f0ff' : '#00ff66',
          size: 2,
          life: 2.0,
          maxLife: 2.0
        });
      }

      // Paint twice to ensure render buffer is fully populated
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.__shotReady = true;
          window.__SCREENSHOT_READY = true;
        });
      });
    }
  }, 20);
});
