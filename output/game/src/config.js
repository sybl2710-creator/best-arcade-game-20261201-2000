export const CONFIG = {
  CANVAS_WIDTH: 1280,
  CANVAS_HEIGHT: 720,
  PLAYER: {
    WIDTH: 52,
    HEIGHT: 36,
    SPEED: 500,
    FIRE_COOLDOWN: 0.12,
    BULLET_SPEED: 950,
    BULLET_WIDTH: 6,
    BULLET_HEIGHT: 20,
    MAX_LIVES: 3,
    INVULN_DURATION: 2.0
  },
  ENEMIES: {
    MINE_JELLY: {
      TYPE: 'mine-jelly',
      WIDTH: 42,
      HEIGHT: 42,
      SPEED: 85,
      HEALTH: 1,
      SCORE: 100,
      PEARL_CHANCE: 0.75
    },
    DART_FISH: {
      TYPE: 'dart-fish',
      WIDTH: 36,
      HEIGHT: 26,
      SPEED: 280,
      HEALTH: 1,
      SCORE: 150,
      PEARL_CHANCE: 0.85
    },
    SPINNER_CRAB: {
      TYPE: 'spinner-crab',
      WIDTH: 50,
      HEIGHT: 38,
      SPEED: 130,
      HEALTH: 2,
      SCORE: 250,
      PEARL_CHANCE: 1.0
    },
    TIDE_LORD: {
      TYPE: 'tide-lord',
      WIDTH: 150,
      HEIGHT: 110,
      SPEED: 65,
      HEALTH: 20,
      SCORE: 5000,
      PEARL_CHANCE: 5.0
    }
  },
  COMBO: {
    MAX_MULTIPLIER: 8,
    DECAY_RATE: 0.15
  },
  NEAR_MISS: {
    DISTANCE: 50,
    BONUS: 300
  },
  PEARL: {
    RADIUS: 11,
    SPEED: 200,
    VALUE: 50
  },
  COLORS: {
    BG_DEEP: '#03050d',
    BG_MID: '#070f25',
    NEON_CYAN: '#00f0ff',
    NEON_MAGENTA: '#ff007f',
    NEON_GREEN: '#00ff66',
    NEON_GOLD: '#ffcc00',
    NEON_BLUE: '#0088ff',
    TEXT_LIGHT: '#ffffff',
    HUD_BG: 'rgba(5, 8, 20, 0.85)'
  }
};
