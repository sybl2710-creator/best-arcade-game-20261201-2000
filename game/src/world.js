import { CONFIG } from './config.js';
import { createRNG, randomInt, randomChoice, randomChance } from './random.js';

export function createWorld(seed = 42) {
  const rng = createRNG(seed);
  return {
    seed,
    rng,
    phase: 'title', // 'title', 'wave_banner', 'playing', 'paused', 'game_over'
    score: 0,
    lives: CONFIG.PLAYER.MAX_LIVES,
    credits: 1,
    waveNumber: 0,
    comboMultiplier: 1,
    pearlsCollected: 0,
    bestScore: 0,
    player: {
      x: CONFIG.CANVAS_WIDTH / 2,
      y: CONFIG.CANVAS_HEIGHT - 100,
      width: CONFIG.PLAYER.WIDTH,
      height: CONFIG.PLAYER.HEIGHT,
      vx: 0,
      vy: 0,
      fireTimer: 0,
      invulnTimer: 0,
      blinkTimer: 0
    },
    enemies: [],
    playerBullets: [],
    enemyBullets: [],
    pearls: [],
    particles: [],
    floatingTexts: [],
    timers: {
      waveBannerTimer: 0,
      spawnTimer: 0,
      waveEnemiesSpawned: 0,
      waveTotalEnemies: 0,
      bossActive: false
    }
  };
}

export function startGame(world) {
  world.score = 0;
  world.lives = CONFIG.PLAYER.MAX_LIVES;
  world.waveNumber = 0;
  world.comboMultiplier = 1;
  world.pearlsCollected = 0;
  world.enemies = [];
  world.playerBullets = [];
  world.enemyBullets = [];
  world.pearls = [];
  world.particles = [];
  world.floatingTexts = [];
  world.player.x = CONFIG.CANVAS_WIDTH / 2;
  world.player.y = CONFIG.CANVAS_HEIGHT - 100;
  world.player.invulnTimer = 0;
  startNextWave(world);
}

export function startNextWave(world) {
  world.waveNumber++;
  world.enemies = [];
  world.enemyBullets = [];
  world.timers.waveEnemiesSpawned = 0;
  world.timers.spawnTimer = 0;
  
  const isBossWave = (world.waveNumber % 5 === 0);
  world.timers.bossActive = isBossWave;
  world.timers.waveTotalEnemies = isBossWave ? 1 : (6 + world.waveNumber * 3);
  
  world.phase = 'wave_banner';
  world.timers.waveBannerTimer = 2.5;
}

export function playerFire(world, audio) {
  if (world.phase !== 'playing') return;
  if (world.player.fireTimer > 0) return;
  
  world.player.fireTimer = CONFIG.PLAYER.FIRE_COOLDOWN;
  
  // Create two twin bullets from Lumen's skiff cannons
  const bxOffset = 18;
  world.playerBullets.push({
    x: world.player.x - bxOffset,
    y: world.player.y - 15,
    vx: 0,
    vy: -CONFIG.PLAYER.BULLET_SPEED,
    width: CONFIG.PLAYER.BULLET_WIDTH,
    height: CONFIG.PLAYER.BULLET_HEIGHT
  });
  world.playerBullets.push({
    x: world.player.x + bxOffset,
    y: world.player.y - 15,
    vx: 0,
    vy: -CONFIG.PLAYER.BULLET_SPEED,
    width: CONFIG.PLAYER.BULLET_WIDTH,
    height: CONFIG.PLAYER.BULLET_HEIGHT
  });
  
  if (audio && typeof audio.playLaser === 'function') {
    audio.playLaser();
  }
}

export function updateWorld(world, dt, input, audio) {
  if (world.phase === 'title' || world.phase === 'game_over') {
    if (input.enter) {
      startGame(world);
    }
    return;
  }

  if (world.phase === 'paused') {
    if (input.pause) {
      world.phase = 'playing';
      input.pause = false;
    }
    return;
  }

  if (input.pause) {
    world.phase = 'paused';
    input.pause = false;
    return;
  }

  if (world.phase === 'wave_banner') {
    world.timers.waveBannerTimer -= dt;
    if (world.timers.waveBannerTimer <= 0) {
      world.phase = 'playing';
    }
    return;
  }

  if (world.phase === 'playing') {
    // Player movement
    let moveX = 0;
    let moveY = 0;
    if (input.left) moveX -= 1;
    if (input.right) moveX += 1;
    if (input.up) moveY -= 1;
    if (input.down) moveY += 1;

    // Mouse follow if mouse moved
    if (input.mouseX !== null && input.mouseY !== null) {
      const dx = input.mouseX - world.player.x;
      const dy = input.mouseY - world.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 5) {
        const speed = CONFIG.PLAYER.SPEED;
        world.player.vx = (dx / dist) * Math.min(speed, dist * 10);
        world.player.vy = (dy / dist) * Math.min(speed, dist * 10);
      } else {
        world.player.vx = 0;
        world.player.vy = 0;
      }
    } else {
      if (moveX !== 0 && moveY !== 0) {
        moveX *= 0.7071;
        moveY *= 0.7071;
      }
      world.player.vx = moveX * CONFIG.PLAYER.SPEED;
      world.player.vy = moveY * CONFIG.PLAYER.SPEED;
    }

    world.player.x += world.player.vx * dt;
    world.player.y += world.player.vy * dt;

    // Clamp player within bounds (play area above bottom HUD)
    const margin = 30;
    world.player.x = Math.max(margin, Math.min(CONFIG.CANVAS_WIDTH - margin, world.player.x));
    world.player.y = Math.max(80, Math.min(CONFIG.CANVAS_HEIGHT - 80, world.player.y));

    // Fire timer
    if (world.player.fireTimer > 0) {
      world.player.fireTimer -= dt;
    }

    if (input.shoot) {
      playerFire(world, audio);
    }

    // Invulnerability timer
    if (world.player.invulnTimer > 0) {
      world.player.invulnTimer -= dt;
      world.player.blinkTimer += dt * 20;
    } else {
      world.player.blinkTimer = 0;
    }

    // Spawning enemies
    spawnEnemies(world, dt);

    // Update player bullets
    for (let i = world.playerBullets.length - 1; i >= 0; i--) {
      const b = world.playerBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y < -20) {
        world.playerBullets.splice(i, 1);
      }
    }

    // Update enemy bullets
    for (let i = world.enemyBullets.length - 1; i >= 0; i--) {
      const b = world.enemyBullets[i];
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.y > CONFIG.CANVAS_HEIGHT + 50 || b.x < -50 || b.x > CONFIG.CANVAS_WIDTH + 50) {
        world.enemyBullets.splice(i, 1);
      }
    }

    // Update enemies
    for (let i = world.enemies.length - 1; i >= 0; i--) {
      const e = world.enemies[i];
      e.patternTimer += dt;

      if (e.type === 'mine-jelly') {
        e.y += e.speed * dt;
        e.x += Math.sin(e.patternTimer * 3) * 60 * dt;
      } else if (e.type === 'dart-fish') {
        e.y += e.speed * 0.9 * dt;
        e.x += e.vx * dt;
        if (e.x < 50 || e.x > CONFIG.CANVAS_WIDTH - 50) e.vx *= -1;
      } else if (e.type === 'spinner-crab') {
        e.y += e.speed * 0.6 * dt;
        e.x += Math.cos(e.patternTimer * 6) * 140 * dt;
      } else if (e.type === 'tide-lord') {
        // Boss movement and attack
        if (e.y < 120) {
          e.y += e.speed * dt;
        } else {
          e.x += Math.sin(e.patternTimer * 1.5) * 180 * dt;
        }
        e.shootTimer -= dt;
        if (e.shootTimer <= 0) {
          e.shootTimer = 1.2;
          // Fire spread bullets
          for (let a = -2; a <= 2; a++) {
            const angle = Math.PI / 2 + a * 0.35;
            const bSpeed = 220;
            world.enemyBullets.push({
              x: e.x,
              y: e.y + 40,
              vx: Math.cos(angle) * bSpeed,
              vy: Math.sin(angle) * bSpeed,
              width: 8,
              height: 14
            });
          }
          if (audio && typeof audio.playBossShoot === 'function') {
            audio.playBossShoot();
          }
        }
      }

      // Remove out of bounds enemies (except boss)
      if (e.y > CONFIG.CANVAS_HEIGHT + 60 && e.type !== 'tide-lord') {
        world.enemies.splice(i, 1);
      }
    }

    // Update pearls (drifting down towards player)
    for (let i = world.pearls.length - 1; i >= 0; i--) {
      const p = world.pearls[i];
      p.y += CONFIG.PEARL.SPEED * dt;
      // If pearl hits bottom without being collected, decay combo
      if (p.y > CONFIG.CANVAS_HEIGHT + 20) {
        world.pearls.splice(i, 1);
        if (world.comboMultiplier > 1) {
          world.comboMultiplier--;
          addFloatingText(world, CONFIG.CANVAS_WIDTH / 2, CONFIG.CANVAS_HEIGHT - 120, 'COMBO DOWN', CONFIG.COLORS.NEON_MAGENTA);
        }
      }
    }

    // Update particles
    for (let i = world.particles.length - 1; i >= 0; i--) {
      const pt = world.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        world.particles.splice(i, 1);
      }
    }

    // Update floating texts
    for (let i = world.floatingTexts.length - 1; i >= 0; i--) {
      const ft = world.floatingTexts[i];
      ft.y += ft.vy * dt;
      ft.life -= dt;
      if (ft.life <= 0) {
        world.floatingTexts.splice(i, 1);
      }
    }

    // Check collisions and near-misses
    checkCollisions(world, audio);

    // Check wave completion
    if (world.timers.waveEnemiesSpawned >= world.timers.waveTotalEnemies && world.enemies.length === 0) {
      if (audio && typeof audio.playWaveClear === 'function') {
        audio.playWaveClear();
      }
      startNextWave(world);
    }
  }
}

function spawnEnemies(world, dt) {
  if (world.timers.waveEnemiesSpawned >= world.timers.waveTotalEnemies) return;

  world.timers.spawnTimer -= dt;
  if (world.timers.spawnTimer <= 0) {
    world.timers.spawnTimer = Math.max(0.4, 1.4 - world.waveNumber * 0.08);
    world.timers.waveEnemiesSpawned++;

    if (world.timers.bossActive && world.waveNumber % 5 === 0 && world.enemies.filter(e => e.type === 'tide-lord').length === 0) {
      // Spawn Tide Lord boss
      world.enemies.push({
        id: Math.random(),
        type: 'tide-lord',
        x: CONFIG.CANVAS_WIDTH / 2,
        y: -100,
        vx: 0,
        vy: 0,
        width: CONFIG.ENEMIES.TIDE_LORD.WIDTH,
        height: CONFIG.ENEMIES.TIDE_LORD.HEIGHT,
        health: CONFIG.ENEMIES.TIDE_LORD.HEALTH,
        maxHealth: CONFIG.ENEMIES.TIDE_LORD.HEALTH,
        speed: CONFIG.ENEMIES.TIDE_LORD.SPEED,
        shootTimer: 1.0,
        patternTimer: 0
      });
    } else {
      // Pick enemy type based on wave mix
      const types = ['mine-jelly', 'mine-jelly', 'dart-fish'];
      if (world.waveNumber >= 2) types.push('dart-fish', 'spinner-crab');
      if (world.waveNumber >= 3) types.push('spinner-crab', 'spinner-crab');
      
      const typeKey = randomChoice(world.rng, types);
      const cfg = Object.values(CONFIG.ENEMIES).find(e => e.TYPE === typeKey);
      
      const spawnX = randomInt(world.rng, 80, CONFIG.CANVAS_WIDTH - 80);
      world.enemies.push({
        id: Math.random(),
        type: cfg.TYPE,
        x: spawnX,
        y: -50,
        vx: (randomInt(world.rng, 0, 1) === 0 ? 1 : -1) * 120,
        vy: 0,
        width: cfg.WIDTH,
        height: cfg.HEIGHT,
        health: cfg.HEALTH,
        maxHealth: cfg.HEALTH,
        speed: cfg.SPEED + world.waveNumber * 8,
        patternTimer: 0
      });
    }
  }
}

function checkCollisions(world, audio) {
  const p = world.player;

  // 1. Player bullets vs Enemies
  for (let bi = world.playerBullets.length - 1; bi >= 0; bi--) {
    const bul = world.playerBullets[bi];
    let bulletHit = false;

    for (let ei = world.enemies.length - 1; ei >= 0; ei--) {
      const en = world.enemies[ei];
      const hitDist = Math.hypot(bul.x - en.x, bul.y - en.y);
      if (hitDist < (en.width / 2 + 15)) {
        bulletHit = true;
        en.health--;

        // Hit spark particles
        createParticles(world, bul.x, bul.y, CONFIG.COLORS.NEON_CYAN, 5);

        if (en.health <= 0) {
          // Enemy destroyed!
          const cfgScore = Object.values(CONFIG.ENEMIES).find(e => e.TYPE === en.type).SCORE;
          const points = cfgScore * world.comboMultiplier;
          world.score += points;

          addFloatingText(world, en.x, en.y, `+${points}`, CONFIG.COLORS.NEON_GOLD);
          createParticles(world, en.x, en.y, CONFIG.COLORS.NEON_MAGENTA, 20);

          if (audio && typeof audio.playExplosion === 'function') {
            audio.playExplosion();
          }

          // Drop pearl chance
          const pearlChance = Object.values(CONFIG.ENEMIES).find(e => e.TYPE === en.type).PEARL_CHANCE;
          if (randomChance(world.rng, Math.min(1.0, pearlChance))) {
            world.pearls.push({
              x: en.x,
              y: en.y,
              value: CONFIG.PEARL.VALUE
            });
          }

          world.enemies.splice(ei, 1);
        } else {
          if (audio && typeof audio.playHit === 'function') {
            audio.playHit();
          }
        }
        break;
      }
    }

    if (bulletHit) {
      world.playerBullets.splice(bi, 1);
    }
  }

  // 2. Player collection of Pearls
  for (let pi = world.pearls.length - 1; pi >= 0; pi--) {
    const pr = world.pearls[pi];
    const dist = Math.hypot(p.x - pr.x, p.y - pr.y);
    if (dist < p.width / 2 + CONFIG.PEARL.RADIUS + 10) {
      world.pearls.splice(pi, 1);
      world.pearlsCollected++;
      world.score += pr.value * world.comboMultiplier;

      if (world.comboMultiplier < CONFIG.COMBO.MAX_MULTIPLIER) {
        world.comboMultiplier++;
      }

      addFloatingText(world, pr.x, pr.y, `PEARL x${world.comboMultiplier}`, CONFIG.COLORS.NEON_GREEN);
      createParticles(world, pr.x, pr.y, CONFIG.COLORS.NEON_GREEN, 10);

      if (audio && typeof audio.playPearl === 'function') {
        audio.playPearl();
      }
    }
  }

  // 3. Near-miss detection & Player hit by enemies / enemy bullets
  // Near miss check against active enemies and enemy bullets
  if (p.invulnTimer <= 0) {
    // Check enemy body collisions and near miss
    for (const en of world.enemies) {
      const dist = Math.hypot(p.x - en.x, p.y - en.y);
      const collisionDist = (p.width / 2 + en.width / 2) * 0.75;
      const nearDist = collisionDist + CONFIG.NEAR_MISS.DISTANCE;

      if (dist < collisionDist) {
        triggerPlayerHit(world, audio);
        break;
      } else if (dist < nearDist && !en.nearMissed) {
        en.nearMissed = true;
        triggerNearMiss(world, en.x, en.y, audio);
      }
    }

    // Check enemy bullet collisions and near miss
    for (let bi = world.enemyBullets.length - 1; bi >= 0; bi--) {
      const eb = world.enemyBullets[bi];
      const dist = Math.hypot(p.x - eb.x, p.y - eb.y);
      const collisionDist = p.width / 2 + 6;
      const nearDist = collisionDist + CONFIG.NEAR_MISS.DISTANCE;

      if (dist < collisionDist) {
        world.enemyBullets.splice(bi, 1);
        triggerPlayerHit(world, audio);
        break;
      } else if (dist < nearDist && !eb.nearMissed) {
        eb.nearMissed = true;
        world.enemyBullets.splice(bi, 1);
        triggerNearMiss(world, eb.x, eb.y, audio);
      }
    }
  }
}

function triggerNearMiss(world, x, y, audio) {
  const bonus = CONFIG.NEAR_MISS.BONUS * world.comboMultiplier;
  world.score += bonus;
  addFloatingText(world, x, y, `NEAR MISS +${bonus}`, CONFIG.COLORS.NEON_CYAN);
  createParticles(world, x, y, CONFIG.COLORS.NEON_CYAN, 8);
  if (audio && typeof audio.playNearMiss === 'function') {
    audio.playNearMiss();
  }
}

function triggerPlayerHit(world, audio) {
  world.lives--;
  world.player.invulnTimer = CONFIG.PLAYER.INVULN_DURATION;
  createParticles(world, world.player.x, world.player.y, CONFIG.COLORS.NEON_MAGENTA, 30);
  addFloatingText(world, world.player.x, world.player.y, 'HIT!', CONFIG.COLORS.NEON_MAGENTA);

  if (audio && typeof audio.playPlayerHit === 'function') {
    audio.playPlayerHit();
  }

  if (world.lives <= 0) {
    world.phase = 'game_over';
    if (world.score > world.bestScore) {
      world.bestScore = world.score;
    }
    if (audio && typeof audio.playGameOver === 'function') {
      audio.playGameOver();
    }
  }
}

function createParticles(world, x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = randomInt(world.rng, 40, 220);
    world.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      size: randomInt(world.rng, 2, 5),
      life: 0.6 + Math.random() * 0.4,
      maxLife: 1.0
    });
  }
}

function addFloatingText(world, x, y, text, color) {
  world.floatingTexts.push({
    x,
    y,
    text,
    color,
    life: 1.0,
    maxLife: 1.0,
    vy: -40
  });
}
