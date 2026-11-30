// The match: two fighters, rounds, the timer, hits, projectiles and particles.
// A world advances in fixed 1/60 s steps; the same seed and the same inputs give
// the same match, which is what makes the screenshot scenes repeatable.

import { FIELD, FIGHTERS, ROUND_SECONDS, ROUNDS_TO_WIN, STEP } from './config.js';
import { attackBox, attackPhase, bodyBox, boxesOverlap, createFighter, isAttacking, STATE, takeHit, updateFighter } from './fighter.js';

export const EVENT_HIT = 1;
export const EVENT_BLOCK = 2;
export const EVENT_KO = 4;
export const EVENT_ROUND = 8;
export const EVENT_MATCH = 16;
export const EVENT_SPECIAL = 32;

export const PHASE_INTRO = 'intro';
export const PHASE_FIGHT = 'fight';
export const PHASE_ROUND_END = 'roundEnd';
export const PHASE_MATCH_END = 'matchEnd';

const INTRO_FRAMES = 78;
const ROUND_END_FRAMES = 110;

/** A fresh match, both fighters at their marks, round 1 about to begin. */
export function createWorld(rng) {
  const world = {
    rng,
    p1: createFighter(FIGHTERS.sate, 430, 1),
    p2: createFighter(FIGHTERS.bakso, 850, -1),
    phase: PHASE_INTRO,
    phaseFrames: 0,
    round: 1,
    timerFrames: ROUND_SECONDS * 60,
    hitstop: 0,
    time: 0,
    projectiles: [],
    particles: [],
    roundWinner: null,
    matchWinner: null,
    matchP1Rounds: 0,
    matchP2Rounds: 0,
    banner: '',
    bannerFrames: 0,
    specialSpawned: false,
  };
  world.banner = `ROUND ${world.round}`;
  return world;
}

/** Put both fighters back at their marks with full health for a new round. */
export function resetRound(world) {
  world.p1 = createFighter(FIGHTERS.sate, 430, 1);
  world.p2 = createFighter(FIGHTERS.bakso, 850, -1);
  world.p1.roundsWon = world.matchP1Rounds;
  world.p2.roundsWon = world.matchP2Rounds;
  world.projectiles = [];
  world.particles = [];
  world.timerFrames = ROUND_SECONDS * 60;
  world.phase = PHASE_INTRO;
  world.phaseFrames = 0;
  world.roundWinner = null;
  world.banner = `ROUND ${world.round}`;
  world.bannerFrames = 0;
  world.specialSpawned = false;
}

function spawnParticles(world, x, y, kind, count, color) {
  for (let i = 0; i < count; i += 1) {
    if (world.particles.length > 90) return;
    const angle = world.rng() * Math.PI * 2;
    const speed = 60 + world.rng() * 260;
    world.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      life: 14 + Math.floor(world.rng() * 12),
      maxLife: 26,
      kind, color,
      size: 2 + world.rng() * 4,
    });
  }
}

function spawnDust(world, x, y) {
  for (let i = 0; i < 5; i += 1) {
    if (world.particles.length > 90) return;
    world.particles.push({
      x: x + (world.rng() - 0.5) * 30, y: y - 2,
      vx: (world.rng() - 0.5) * 90, vy: -20 - world.rng() * 50,
      life: 12 + Math.floor(world.rng() * 8), maxLife: 20,
      kind: 'dust', color: '#cbb89a', size: 3 + world.rng() * 4,
    });
  }
}

/** Resolve one attacker's active attack against the defender. */
function resolveAttack(world, attacker, defender) {
  if (attackPhase(attacker) !== 'active' || attacker.attackHit) return 0;
  const box = attackBox(attacker);
  if (!box) return 0;
  const body = bodyBox(defender);
  if (!boxesOverlap(box, body)) return 0;
  attacker.attackHit = true;
  const facingAttacker = defender.facing === (attacker.x > defender.x ? -1 : 1);
  const blocked = defender.state === STATE.BLOCK && facingAttacker;
  const move = attacker.attack;
  const hitX = defender.x - defender.facing * defender.def.width * 0.3;
  const hitY = defender.y - defender.def.height * 0.62;
  if (blocked) {
    takeHit(defender, 0, move.push, true);
    spawnParticles(world, hitX, hitY, 'spark', 8, '#7fb3e8');
    world.hitstop = 2;
    return EVENT_BLOCK;
  }
  takeHit(defender, move.damage, move.push, false);
  spawnParticles(world, hitX, hitY, 'spark', 16, '#ffe95e');
  attacker.meter = Math.min(100, attacker.meter + move.meter);
  world.hitstop = move.damage >= 12 ? 5 : 3;
  if (defender.health <= 0) return EVENT_HIT | EVENT_KO;
  return EVENT_HIT;
}

function updateProjectiles(world) {
  let events = 0;
  for (const pr of world.projectiles) {
    if (!pr.active) continue;
    pr.x += pr.vx * STEP;
    pr.life -= 1;
    if (pr.kind === 'skewer' && world.rng() < 0.6) {
      world.particles.push({
        x: pr.x - Math.sign(pr.vx) * 14, y: pr.y + (world.rng() - 0.5) * 10,
        vx: -Math.sign(pr.vx) * 40, vy: -30 - world.rng() * 40,
        life: 10, maxLife: 10, kind: 'flame', color: '#ff9d2e', size: 3 + world.rng() * 3,
      });
    }
    if (pr.x < 20 || pr.x > FIELD.width - 20 || pr.life <= 0) {
      pr.active = false;
      continue;
    }
    const target = pr.owner === world.p1 ? world.p2 : world.p1;
    const body = bodyBox(target);
    const box = { x: pr.x - 14, y: pr.y - 10, width: 28, height: 20 };
    if (target.state !== STATE.KO && boxesOverlap(box, body)) {
      pr.active = false;
      const facingAttacker = target.facing === (pr.owner.x > target.x ? -1 : 1);
      const blocked = target.state === STATE.BLOCK && facingAttacker;
      if (blocked) {
        takeHit(target, 0, 120, true);
        spawnParticles(world, pr.x, pr.y, 'spark', 8, '#7fb3e8');
        events |= EVENT_BLOCK;
      } else {
        takeHit(target, pr.damage, 160, false);
        spawnParticles(world, pr.x, pr.y, 'spark', 12, '#ffe95e');
        world.hitstop = 4;
        events |= EVENT_HIT;
        if (target.health <= 0) events |= EVENT_KO;
      }
    }
  }
  world.projectiles = world.projectiles.filter((p) => p.active);
  return events;
}

function endRound(world, winner) {
  world.roundWinner = winner;
  if (winner) winner.roundsWon += 1;
  world.matchP1Rounds = world.p1.roundsWon;
  world.matchP2Rounds = world.p2.roundsWon;
  world.phase = PHASE_ROUND_END;
  world.phaseFrames = 0;
  world.banner = winner ? 'K.O.!' : 'TIME UP';
  world.bannerFrames = 0;
  if (winner) {
    winner.state = STATE.WIN;
    winner.stateFrames = 0;
    winner.winFrames = 0;
    spawnParticles(world, winner.x, winner.y - 120, 'star', 16, '#ffe95e');
  }
  return winner && winner.roundsWon >= ROUNDS_TO_WIN ? EVENT_KO | EVENT_ROUND | EVENT_MATCH : EVENT_KO | EVENT_ROUND;
}

/**
 * Advance the match one fixed step. `in1`/`in2` are the fighters' inputs
 * ({left, right, jump, block, punch, kick, special} with attacks as edges).
 * Returns an event bitmask (EVENT_HIT, EVENT_BLOCK, EVENT_KO, EVENT_ROUND, EVENT_MATCH).
 */
export function stepWorld(world, in1, in2) {
  world.time += STEP;
  if (world.hitstop > 0) {
    world.hitstop -= 1;
    return 0;
  }

  // Particles always drift, even between rounds.
  for (const p of world.particles) {
    p.x += p.vx * STEP;
    p.y += p.vy * STEP;
    p.vy += 500 * STEP;
    p.life -= 1;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  if (world.phase === PHASE_INTRO) {
    world.phaseFrames += 1;
    world.banner = world.phaseFrames < 48 ? `ROUND ${world.round}` : 'FIGHT!';
    if (world.phaseFrames >= INTRO_FRAMES) {
      world.phase = PHASE_FIGHT;
      world.phaseFrames = 0;
      world.banner = '';
    }
    updateFighter(world.p1, { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, world.p2);
    updateFighter(world.p2, { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, world.p1);
    return 0;
  }

  if (world.phase === PHASE_ROUND_END) {
    world.phaseFrames += 1;
    updateFighter(world.p1, { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, world.p2);
    updateFighter(world.p2, { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false }, world.p1);
    if (world.phaseFrames >= ROUND_END_FRAMES) {
      if (world.matchWinner) {
        world.phase = PHASE_MATCH_END;
        world.phaseFrames = 0;
      } else {
        // A drawn round replays; a won round advances.
        if (world.roundWinner) world.round += 1;
        resetRound(world);
      }
    }
    return 0;
  }

  if (world.phase === PHASE_MATCH_END) {
    world.phaseFrames += 1;
    return 0;
  }

  // PHASE_FIGHT
  let events = 0;
  world.timerFrames -= 1;
  updateFighter(world.p1, in1, world.p2);
  updateFighter(world.p2, in2, world.p1);

  // Specials that throw a projectile spawn it on the first active frame.
  for (const [f, other] of [[world.p1, world.p2], [world.p2, world.p1]]) {
    if (f.state === STATE.SPECIAL && f.def.id === 'sate' && f.stateFrames === f.attack.startup && !world.specialSpawned) {
      world.specialSpawned = true;
      world.projectiles.push({
        x: f.x + f.facing * 44, y: f.y - f.def.height * 0.62,
        vx: f.facing * f.attack.speed, owner: f, damage: f.attack.damage,
        kind: 'skewer', active: true, life: 240,
      });
      events |= EVENT_SPECIAL;
    }
    if (f.state === STATE.SPECIAL && f.def.id === 'bakso' && f.stateFrames === f.attack.startup) {
      events |= EVENT_SPECIAL;
      spawnDust(world, f.x, f.y);
    }
  }
  if (world.p1.state !== STATE.SPECIAL && world.p2.state !== STATE.SPECIAL) world.specialSpawned = false;

  events |= resolveAttack(world, world.p1, world.p2);
  events |= resolveAttack(world, world.p2, world.p1);
  events |= updateProjectiles(world);

  if (world.p1.health <= 0 || world.p2.health <= 0) {
    const winner = world.p1.health > 0 ? world.p1 : world.p2.health > 0 ? world.p2 : null;
    const ended = endRound(world, winner);
    if (winner && winner.roundsWon >= ROUNDS_TO_WIN) world.matchWinner = winner;
    return events | ended;
  }
  if (world.timerFrames <= 0) {
    const winner = world.p1.health === world.p2.health ? null : world.p1.health > world.p2.health ? world.p1 : world.p2;
    const ended = endRound(world, winner);
    if (winner && winner.roundsWon >= ROUNDS_TO_WIN) world.matchWinner = winner;
    return events | ended;
  }
  return events;
}

/** Rounds won so far, for the HUD: [p1, p2]. */
export function roundsWon(world) {
  return [world.p1.roundsWon, world.p2.roundsWon];
}
