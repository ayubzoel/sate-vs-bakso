// One fighter: its body, its state machine and its moves. A fighter is a plain object;
// the world owns the match (rounds, hits, projectiles) and calls these helpers.

import { FIELD, GRAVITY, JUMP_VELOCITY, STEP } from './config.js';

export const STATE = {
  IDLE: 'idle',
  WALK: 'walk',
  JUMP: 'jump',
  BLOCK: 'block',
  PUNCH: 'punch',
  KICK: 'kick',
  SPECIAL: 'special',
  HIT: 'hit',
  BLOCKSTUN: 'blockstun',
  KO: 'ko',
  WIN: 'win',
};

/** A fresh fighter at `x`, facing `facing` (1 = right, -1 = left). */
export function createFighter(def, x, facing) {
  return {
    def,
    x,
    y: FIELD.groundY,
    vx: 0,
    vy: 0,
    facing,
    state: STATE.IDLE,
    stateFrames: 0,
    attack: null,
    attackHit: false,
    health: 100,
    meter: 0,
    roundsWon: 0,
    onGround: true,
    walkPhase: 0,
    hitFlash: 0,
    koFrames: 0,
    winFrames: 0,
    rollX: 0,
  };
}

/** True while the fighter is mid-attack (punch, kick or special). */
export function isAttacking(f) {
  return f.state === STATE.PUNCH || f.state === STATE.KICK || f.state === STATE.SPECIAL;
}

/** True while the fighter cannot act (hit, blockstun, ko, win). */
export function isStunned(f) {
  return f.state === STATE.HIT || f.state === STATE.BLOCKSTUN || f.state === STATE.KO || f.state === STATE.WIN;
}

/** Start an attack if the fighter is free to act; returns true when it started. */
export function startAttack(f, kind) {
  if (!f.onGround || isStunned(f) || isAttacking(f)) return false;
  const move = f.def[kind];
  if (!move) return false;
  if (kind === 'special' && f.meter < move.cost) return false;
  if (kind === 'special') f.meter -= move.cost;
  f.state = kind === 'punch' ? STATE.PUNCH : kind === 'kick' ? STATE.KICK : STATE.SPECIAL;
  f.stateFrames = 0;
  f.attack = move;
  f.attackHit = false;
  f.vx = 0;
  return true;
}

/** Put the fighter in hitstun (or blockstun when blocking), with pushback. */
export function takeHit(f, damage, push, blocked) {
  if (f.state === STATE.KO) return;
  if (blocked) {
    f.health = Math.max(0, f.health - 1);
    f.state = STATE.BLOCKSTUN;
    f.stateFrames = 0;
    f.vx = push * 0.4;
    f.meter = Math.min(100, f.meter + 4);
  } else {
    f.health = Math.max(0, f.health - damage);
    f.state = STATE.HIT;
    f.stateFrames = 0;
    f.vx = push;
    f.hitFlash = 4;
    f.meter = Math.min(100, f.meter + 3);
  }
  if (f.health <= 0) {
    f.state = STATE.KO;
    f.stateFrames = 0;
    f.koFrames = 0;
    f.vx = push * 0.5;
  }
}

/** The attack's current phase: 'startup', 'active', 'recovery' or null when not attacking. */
export function attackPhase(f) {
  if (!isAttacking(f) || !f.attack) return null;
  const frame = f.stateFrames;
  if (frame < f.attack.startup) return 'startup';
  if (frame < f.attack.startup + f.attack.active) return 'active';
  return 'recovery';
}

/** The attack's reach box (in world coordinates) while it is active, else null. */
export function attackBox(f) {
  if (attackPhase(f) !== 'active') return null;
  const reach = f.attack.reach;
  const x0 = f.facing === 1 ? f.x + f.def.width / 2 - 6 : f.x - f.def.width / 2 + 6 - reach;
  return { x: x0, y: f.y - f.def.height + 26, width: reach, height: 52 };
}

/** The fighter's body box (for being hit). */
export function bodyBox(f) {
  const crouch = f.state === STATE.BLOCK;
  const height = f.state === STATE.KO ? 34 : crouch ? f.def.height - 22 : f.def.height;
  return { x: f.x - f.def.width / 2, y: f.y - height, width: f.def.width, height };
}

function boxesOverlap(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

export { boxesOverlap };

/**
 * Advance one fighter one fixed step. `input` is {left, right, jump, block, punch,
 * kick, special} with punch/kick/special/jump as edge presses. Movement, gravity and
 * state timers live here; hits and rounds live in the world.
 */
export function updateFighter(f, input, opponent) {
  f.stateFrames += 1;
  if (f.hitFlash > 0) f.hitFlash -= 1;

  // Face the opponent whenever free to turn.
  if (!isAttacking(f) && !isStunned(f) && f.onGround) {
    f.facing = opponent.x >= f.x ? 1 : -1;
  }

  switch (f.state) {
    case STATE.KO: {
      f.koFrames += 1;
      f.x += f.vx * STEP;
      f.vx *= 0.86;
      break;
    }
    case STATE.WIN: {
      f.winFrames += 1;
      f.vx = 0;
      break;
    }
    case STATE.HIT:
    case STATE.BLOCKSTUN: {
      const stun = f.state === STATE.HIT ? 14 : 9;
      f.x += f.vx * STEP;
      f.vx *= 0.8;
      if (f.stateFrames >= stun) {
        f.state = STATE.IDLE;
        f.stateFrames = 0;
        f.vx = 0;
      }
      break;
    }
    case STATE.PUNCH:
    case STATE.KICK:
    case STATE.SPECIAL: {
      const total = f.attack.startup + f.attack.active + f.attack.recovery;
      if (f.state === STATE.SPECIAL && f.def.id === 'bakso' && attackPhase(f) === 'active') {
        // Bakso's special is a roll: he barrels forward while it is active.
        f.x += f.facing * 430 * STEP;
      }
      if (f.stateFrames >= total) {
        f.state = STATE.IDLE;
        f.stateFrames = 0;
        f.attack = null;
      }
      break;
    }
    default: {
      // Idle, walk, jump, block: free movement. Airborne fighters keep drifting
      // in their jump; grounded ones walk, block or jump.
      if (!f.onGround) {
        if (input.left) f.vx = -f.def.walkSpeed * 0.8;
        else if (input.right) f.vx = f.def.walkSpeed * 0.8;
      } else if (input.block) {
        f.state = STATE.BLOCK;
        f.vx = 0;
      } else if (input.jump) {
        f.state = STATE.JUMP;
        f.vy = -JUMP_VELOCITY;
        f.onGround = false;
      } else if (input.left || input.right) {
        f.state = STATE.WALK;
        const dir = input.left ? -1 : 1;
        f.vx = dir * f.def.walkSpeed;
        f.walkPhase += STEP * 11;
      } else {
        f.state = STATE.IDLE;
        f.vx = 0;
      }
      if (input.punch) startAttack(f, 'punch');
      else if (input.kick) startAttack(f, 'kick');
      else if (input.special) startAttack(f, 'special');
      break;
    }
  }

  // Gravity and the ground.
  if (!f.onGround) {
    f.vy += GRAVITY * STEP;
    f.y += f.vy * STEP;
    f.x += f.vx * STEP;
    if (f.y >= FIELD.groundY) {
      f.y = FIELD.groundY;
      f.vy = 0;
      f.onGround = true;
      if (f.state === STATE.JUMP) {
        f.state = STATE.IDLE;
        f.stateFrames = 0;
      }
    }
  } else if (f.state === STATE.WALK) {
    f.x += f.vx * STEP;
  }

  // Stay in the arena and out of the opponent's body.
  f.x = Math.max(FIELD.leftBound, Math.min(FIELD.rightBound, f.x));
  const minGap = (f.def.width + opponent.def.width) / 2 - 6;
  const gap = f.x - opponent.x;
  if (Math.abs(gap) < minGap && f.state !== STATE.KO && opponent.state !== STATE.KO) {
    f.x = opponent.x + (gap >= 0 ? minGap : -minGap);
    f.x = Math.max(FIELD.leftBound, Math.min(FIELD.rightBound, f.x));
  }
}
