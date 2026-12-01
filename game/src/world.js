import { CONFIG } from './config.js';
import { SeededRandom } from './random.js';
import { AudioFX } from './audio.js';

export class World {
  constructor(seed = 1) {
    this.rng = new SeededRandom(seed);
    this.score = 0;
    this.highScore = 25000;
    this.lives = CONFIG.MAX_LIVES;
    this.wave = 1;
    this.wavesCleared = 0;
    this.state = 'TITLE'; // TITLE, WAVE_INTRO, PLAYING, PAUSED, GAMEOVER
    this.stateTimer = 0;

    this.player = {
      x: CONFIG.WIDTH / 2,
      y: CONFIG.HEIGHT - 80,
      width: 48,
      height: 32,
      speed: CONFIG.PLAYER_SPEED,
      invulnTime: 0,
      shootCooldown: 0,
    };

    this.bullets = [];
    this.enemyBullets = [];
    this.enemies = [];
    this.pearls = [];
    this.particles = [];
    this.popups = [];

    this.combo = 1;
    this.comboTimer = 0;

    this.spawnTimer = 0;
    this.enemiesToSpawn = 0;
    this.bossSpawned = false;
  }

  startWave(waveNum) {
    this.wave = waveNum;
    this.state = 'WAVE_INTRO';
    this.stateTimer = 2.5;
    this.enemies = [];
    this.bullets = [];
    this.enemyBullets = [];
    this.pearls = [];
    this.spawnTimer = 1.0;
    this.bossSpawned = false;

    if (this.wave % 5 === 0) {
      this.enemiesToSpawn = 1; // Boss Tide Lord
    } else {
      this.enemiesToSpawn = 6 + this.wave * 3;
    }
    AudioFX.playWaveHorn();
  }

  restart(seed = 1) {
    this.rng = new SeededRandom(seed);
    this.score = 0;
    this.lives = CONFIG.MAX_LIVES;
    this.wavesCleared = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.player.x = CONFIG.WIDTH / 2;
    this.player.y = CONFIG.HEIGHT - 80;
    this.player.invulnTime = 0;
    this.startWave(1);
  }

  update(dt, input) {
    if (this.player.invulnTime > 0) {
      this.player.invulnTime -= dt;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 1;
      }
    }

    // Particles & popups update
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.popups.length - 1; i >= 0; i--) {
      const pop = this.popups[i];
      pop.y -= 20 * dt;
      pop.life -= dt;
      if (pop.life <= 0) this.popups.splice(i, 1);
    }

    if (this.state === 'TITLE') {
      if (input.consumeEnter() || input.consumeClick()) {
        this.restart(Math.floor(Math.random() * 100000));
      }
      return;
    }

    if (this.state === 'GAMEOVER') {
      if (input.consumeEnter() || input.consumeClick()) {
        this.restart(Math.floor(Math.random() * 100000));
      }
      return;
    }

    if (this.state === 'WAVE_INTRO') {
      this.stateTimer -= dt;
      if (this.stateTimer <= 0) {
        this.state = 'PLAYING';
      }
      return;
    }

    if (this.state === 'PLAYING') {
      // Player movement
      let dx = 0;
      let dy = 0;
      if (input.keys['KeyA'] || input.keys['ArrowLeft']) dx -= 1;
      if (input.keys['KeyD'] || input.keys['ArrowRight']) dx += 1;
      if (input.keys['KeyW'] || input.keys['ArrowUp']) dy -= 1;
      if (input.keys['KeyS'] || input.keys['ArrowDown']) dy += 1;

      if (dx !== 0 && dy !== 0) {
        dx *= 0.7071;
        dy *= 0.7071;
      }

      this.player.x += dx * this.player.speed;
      this.player.y += dy * this.player.speed;

      // Mouse follow support
      if (input.mouse.down) {
        const mdx = input.mouse.x - this.player.x;
        const mdy = input.mouse.y - this.player.y;
        const dist = Math.hypot(mdx, mdy);
        if (dist > 2) {
          const spd = Math.min(this.player.speed, dist);
          this.player.x += (mdx / dist) * spd;
          this.player.y += (mdy / dist) * spd;
        }
      }

      // Clamp player position
      this.player.x = Math.max(40, Math.min(CONFIG.WIDTH - 40, this.player.x));
      this.player.y = Math.max(100, Math.min(CONFIG.HEIGHT - 40, this.player.y));

      // Shooting
      if (this.player.shootCooldown > 0) {
        this.player.shootCooldown -= dt;
      }

      if ((input.keys['Space'] || input.keys['KeyZ'] || input.mouse.down || input.consumeClick()) && this.player.shootCooldown <= 0) {
        this.bullets.push({
          x: this.player.x,
          y: this.player.y - 16,
          vx: 0,
          vy: -CONFIG.BULLET_SPEED,
          radius: 4
        });
        AudioFX.playShoot();
        this.player.shootCooldown = 0.12;
      }

      // Spawning enemies
      if (this.enemiesToSpawn > 0) {
        this.spawnTimer -= dt;
        if (this.spawnTimer <= 0) {
          this.spawnEnemy();
          this.enemiesToSpawn--;
          this.spawnTimer = Math.max(0.4, 1.5 - this.wave * 0.1);
        }
      } else if (this.enemies.length === 0 && this.state === 'PLAYING') {
        // Wave cleared
        this.wavesCleared++;
        if (this.score > this.highScore) this.highScore = this.score;
        this.startWave(this.wave + 1);
        return;
      }

      // Update bullets
      for (let i = this.bullets.length - 1; i >= 0; i--) {
        const b = this.bullets[i];
        b.x += b.vx;
        b.y += b.vy;
        if (b.y < -20 || b.x < -20 || b.x > CONFIG.WIDTH + 20) {
          this.bullets.splice(i, 1);
        }
      }

      // Update enemy bullets
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const eb = this.enemyBullets[i];
        eb.x += eb.vx * dt * 60;
        eb.y += eb.vy * dt * 60;
        if (eb.y > CONFIG.HEIGHT + 50 || eb.x < -50 || eb.x > CONFIG.WIDTH + 50) {
          this.enemyBullets.splice(i, 1);
          continue;
        }

        // Check player collision
        const dist = Math.hypot(eb.x - this.player.x, eb.y - this.player.y);
        if (dist < CONFIG.NEAR_MISS_DIST && dist > 18) {
          // Near miss
          if (!eb.nearMissed) {
            eb.nearMissed = true;
            const points = CONFIG.NEAR_MISS_SCORE * this.combo;
            this.score += points;
            this.popups.push({ x: this.player.x, y: this.player.y - 30, text: `+${points} NEAR MISS`, life: 1.0 });
            AudioFX.playNearMiss();
          }
        }

        if (dist < 20 && this.player.invulnTime <= 0) {
          this.playerHit();
          this.enemyBullets.splice(i, 1);
        }
      }

      // Update enemies
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        e.update(dt, this);

        // Check near-miss with player bullets or player body
        const pDist = Math.hypot(e.x - this.player.x, e.y - this.player.y);
        if (pDist < CONFIG.NEAR_MISS_DIST && pDist > 25 && !e.nearMissed) {
          e.nearMissed = true;
          const points = CONFIG.NEAR_MISS_SCORE * this.combo;
          this.score += points;
          this.popups.push({ x: this.player.x, y: this.player.y - 30, text: `+${points} NEAR MISS`, life: 1.0 });
          AudioFX.playNearMiss();
        }

        if (pDist < 26 && this.player.invulnTime <= 0) {
          this.playerHit();
        }

        // Check bullet collisions
        for (let j = this.bullets.length - 1; j >= 0; j--) {
          const b = this.bullets[j];
          const hitDist = Math.hypot(e.x - b.x, e.y - b.y);
          if (hitDist < e.radius + b.radius) {
            this.bullets.splice(j, 1);
            e.hp--;
            if (e.hp <= 0) {
              this.destroyEnemy(i);
            }
            break;
          }
        }
      }

      // Update pearls
      for (let i = this.pearls.length - 1; i >= 0; i--) {
        const pr = this.pearls[i];
        const pdist = Math.hypot(pr.x - this.player.x, pr.y - this.player.y);
        // Magnetize towards player if close
        if (pdist < 180) {
          const angle = Math.atan2(this.player.y - pr.y, this.player.x - pr.x);
          pr.x += Math.cos(angle) * 8;
          pr.y += Math.sin(angle) * 8;
        } else {
          pr.y += 1.5;
        }

        if (pdist < 25) {
          // Collected pearl
          this.pearls.splice(i, 1);
          this.combo = Math.min(8, this.combo + 1);
          this.comboTimer = 6.0;
          const pts = 100 * this.combo;
          this.score += pts;
          this.popups.push({ x: pr.x, y: pr.y, text: `x${this.combo} PEARL! +${pts}`, life: 0.8 });
          AudioFX.playPearl();
        } else if (pr.y > CONFIG.HEIGHT + 20) {
          this.pearls.splice(i, 1);
        }
      }
    }
  }

  spawnEnemy() {
    if (this.wave % 5 === 0 && !this.bossSpawned) {
      this.bossSpawned = true;
      this.enemies.push(new TideLord(CONFIG.WIDTH / 2, -60, this.wave));
      return;
    }

    const typeRand = this.rng.next();
    const x = this.rng.range(100, CONFIG.WIDTH - 100);
    const y = -40;

    if (typeRand < 0.5) {
      this.enemies.push(new MineJelly(x, y, this.wave));
    } else if (typeRand < 0.8) {
      this.enemies.push(new DartFish(x, y, this.wave));
    } else {
      this.enemies.push(new SpinnerCrab(x, y, this.wave));
    }
  }

  destroyEnemy(index) {
    const e = this.enemies[index];
    this.enemies.splice(index, 1);
    AudioFX.playExplosion();

    const killPoints = (e.maxHp * 200) * this.combo;
    this.score += killPoints;
    this.popups.push({ x: e.x, y: e.y, text: `+${killPoints}`, life: 0.8 });

    // Drop pearl
    this.pearls.push({ x: e.x, y: e.y });

    // Spawn explosion particles
    for (let k = 0; k < 12; k++) {
      const angle = this.rng.range(0, Math.PI * 2);
      const speed = this.rng.range(2, 6);
      this.particles.push({
        x: e.x,
        y: e.y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.4,
        color: e.color || CONFIG.COLORS.CYAN
      });
    }
  }

  playerHit() {
    this.lives--;
    this.player.invulnTime = CONFIG.INVULN_TIME;
    AudioFX.playExplosion();
    this.combo = 1;
    this.popups.push({ x: this.player.x, y: this.player.y - 40, text: 'HIT! -1 LIFE', life: 1.2 });

    if (this.lives <= 0) {
      this.state = 'GAMEOVER';
      if (this.score > this.highScore) this.highScore = this.score;
      AudioFX.playGameOver();
    }
  }
}

class MineJelly {
  constructor(x, y, wave) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 1.5 + wave * 0.1;
    this.radius = 22;
    this.hp = 1;
    this.maxHp = 1;
    this.color = CONFIG.COLORS.CYAN;
    this.nearMissed = false;
  }
  update(dt, world) {
    this.y += this.vy * dt * 60;
    if (this.y > CONFIG.HEIGHT + 50) {
      this.y = -50;
    }
  }
}

class DartFish {
  constructor(x, y, wave) {
    this.x = x;
    this.y = y;
    this.vx = (Math.random() < 0.5 ? 1 : -1) * (2.0 + wave * 0.15);
    this.vy = 3.0 + wave * 0.2;
    this.radius = 16;
    this.hp = 1;
    this.maxHp = 1;
    this.color = CONFIG.COLORS.MAGENTA;
    this.nearMissed = false;
  }
  update(dt, world) {
    this.x += this.vx * dt * 60;
    this.y += this.vy * dt * 60;
    if (this.x < 40 || this.x > CONFIG.WIDTH - 40) this.vx *= -1;
    if (this.y > CONFIG.HEIGHT + 50) this.y = -50;
  }
}

class SpinnerCrab {
  constructor(x, y, wave) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 2.0 + wave * 0.1;
    this.radius = 26;
    this.hp = 2;
    this.maxHp = 2;
    this.color = CONFIG.COLORS.LIME;
    this.angle = 0;
    this.nearMissed = false;
  }
  update(dt, world) {
    this.angle += dt * 4;
    this.x += Math.sin(this.angle) * 3;
    this.y += this.vy * dt * 60;
    if (this.y > CONFIG.HEIGHT + 50) this.y = -50;
  }
}

class TideLord {
  constructor(x, y, wave) {
    this.x = x;
    this.y = y;
    this.targetY = 150;
    this.vx = 2.5;
    this.radius = 48;
    this.hp = 15 + wave * 5;
    this.maxHp = this.hp;
    this.color = CONFIG.COLORS.GOLD;
    this.shootTimer = 0;
    this.nearMissed = false;
  }
  update(dt, world) {
    if (this.y < this.targetY) {
      this.y += 1.5 * dt * 60;
    } else {
      this.x += this.vx * dt * 60;
      if (this.x < 100 || this.x > CONFIG.WIDTH - 100) this.vx *= -1;
    }

    this.shootTimer -= dt;
    if (this.shootTimer <= 0) {
      this.shootTimer = 1.2;
      for (let i = -2; i <= 2; i++) {
        const angle = Math.PI / 2 + i * 0.25;
        world.enemyBullets.push({
          x: this.x,
          y: this.y + 30,
          vx: Math.cos(angle) * 4,
          vy: Math.sin(angle) * 4,
          nearMissed: false
        });
      }
    }
  }
}
