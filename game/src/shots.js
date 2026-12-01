export function setupShotScene(world) {
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (!shot) return false;

  if (shot === 'start') {
    world.state = 'TITLE';
    world.score = 12500;
  } else if (shot === 'wave1') {
    world.restart(1);
    world.state = 'PLAYING';
    world.wave = 1;
    world.score = 4800;
    world.combo = 2;
    world.player.x = 640;
    world.player.y = 560;

    // 4 mine-jellies spread across the upper half
    world.enemies = [
      { x: 280, y: 180, vx: 0, radius: 22, hp: 1, maxHp: 1, color: '#00ffff', update() {} },
      { x: 500, y: 220, vx: 0, radius: 22, hp: 1, maxHp: 1, color: '#00ffff', update() {} },
      { x: 780, y: 200, vx: 0, radius: 22, hp: 1, maxHp: 1, color: '#00ffff', update() {} },
      { x: 1000, y: 240, vx: 0, radius: 22, hp: 1, maxHp: 1, color: '#00ffff', update() {} }
    ];

    // 3 pearls
    world.pearls = [
      { x: 400, y: 350 },
      { x: 640, y: 320 },
      { x: 880, y: 360 }
    ];

    // 3 player bullets rising from the skiff
    world.bullets = [
      { x: 620, y: 480, radius: 4 },
      { x: 640, y: 420, radius: 4 },
      { x: 660, y: 500, radius: 4 }
    ];
  } else if (shot === 'wave4') {
    world.restart(1);
    world.state = 'PLAYING';
    world.wave = 4;
    world.score = 34200;
    world.combo = 8;
    world.player.x = 640;
    world.player.y = 580;

    // 5 dart-fish, 3 spinner-crabs, 2 mine-jellies
    world.enemies = [
      { x: 300, y: 160, vx: 2, radius: 16, hp: 1, maxHp: 1, color: '#ff00aa', update() {} },
      { x: 450, y: 200, vx: -2, radius: 16, hp: 1, maxHp: 1, color: '#ff00aa', update() {} },
      { x: 640, y: 180, vx: 2, radius: 16, hp: 1, maxHp: 1, color: '#ff00aa', update() {} },
      { x: 830, y: 210, vx: -2, radius: 16, hp: 1, maxHp: 1, color: '#ff00aa', update() {} },
      { x: 980, y: 170, vx: 2, radius: 16, hp: 1, maxHp: 1, color: '#ff00aa', update() {} },

      { x: 380, y: 280, vx: 0, radius: 26, hp: 2, maxHp: 2, color: '#00ff88', update() {} },
      { x: 640, y: 290, vx: 0, radius: 26, hp: 2, maxHp: 2, color: '#00ff88', update() {} },
      { x: 900, y: 270, vx: 0, radius: 26, hp: 2, maxHp: 2, color: '#00ff88', update() {} },

      { x: 220, y: 220, vx: 0, radius: 22, hp: 1, maxHp: 1, color: '#00ffff', update() {} },
      { x: 1060, y: 230, vx: 0, radius: 22, hp: 1, maxHp: 1, color: '#00ffff', update() {} }
    ];

    // 4 enemy bullets (magenta)
    world.enemyBullets = [
      { x: 420, y: 340, radius: 6 },
      { x: 560, y: 380, radius: 6 },
      { x: 720, y: 350, radius: 6 },
      { x: 860, y: 390, radius: 6 }
    ];

    // 5 player bullets
    world.bullets = [
      { x: 610, y: 460, radius: 4 },
      { x: 630, y: 400, radius: 4 },
      { x: 650, y: 340, radius: 4 },
      { x: 670, y: 440, radius: 4 },
      { x: 690, y: 380, radius: 4 }
    ];

    // 2 pearls
    world.pearls = [
      { x: 500, y: 360 },
      { x: 780, y: 360 }
    ];

    // 10 explosion particles (color #ffd700 or #00ffff, life 0.4)
    world.particles = [
      { x: 350, y: 240, color: '#ffd700', life: 0.4 },
      { x: 360, y: 250, color: '#00ffff', life: 0.4 },
      { x: 500, y: 210, color: '#ffd700', life: 0.4 },
      { x: 510, y: 220, color: '#00ffff', life: 0.4 },
      { x: 680, y: 230, color: '#ffd700', life: 0.4 },
      { x: 690, y: 240, color: '#00ffff', life: 0.4 },
      { x: 820, y: 200, color: '#ffd700', life: 0.4 },
      { x: 830, y: 210, color: '#00ffff', life: 0.4 },
      { x: 950, y: 260, color: '#ffd700', life: 0.4 },
      { x: 960, y: 270, color: '#00ffff', life: 0.4 }
    ];

    // Popups '+250 NEAR MISS' and '+2000'
    world.popups = [
      { x: 480, y: 300, text: '+250 NEAR MISS' },
      { x: 800, y: 320, text: '+2000' }
    ];
  } else if (shot === 'end') {
    world.state = 'GAMEOVER';
    world.score = 68400;
    world.wavesCleared = 7;
    world.highScore = 75000;
  }

  return true;
}
