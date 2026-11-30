// The screenshot scenes behind ?shot=faceoff|attack|special|ko. Each one plays the
// real rules forward from a fresh world for a fixed number of steps, steered by a
// scripted pilot, so the frame is what a short game really looks like and the same
// seed always gives the same frame. Also the duel pilot the automated test uses.

import { STEP } from './config.js';
import { STATE } from './fighter.js';
import { PHASE_FIGHT, PHASE_INTRO, PHASE_ROUND_END, createWorld, stepWorld } from './world.js';
import { SCREEN_FIGHT } from './render.js';

const MAX_STEPS = 60 * 90;

function noInput() {
  return { left: false, right: false, jump: false, block: false, punch: false, kick: false, special: false };
}

function toward(me, foe) {
  return foe.x > me.x ? 'right' : 'left';
}

/** Walk toward the foe until in kick range, then kick; the foe stands still. */
function attackPilot(world) {
  const me = world.p1;
  const foe = world.p2;
  const input = noInput();
  if (me.state === STATE.KO || foe.state === STATE.KO) return [input, noInput()];
  if (me.state === STATE.IDLE || me.state === STATE.WALK) {
    const dist = Math.abs(foe.x - me.x);
    if (dist > 118) input[toward(me, foe)] = true;
    else input.kick = true;
  }
  return [input, noInput()];
}

/** Sate throws his flaming skewer while Bakso holds his block. */
function specialPilot(world) {
  const me = world.p1;
  const foe = world.p2;
  const p2 = noInput();
  p2.block = true;
  const p1 = noInput();
  if (me.state === STATE.IDLE || me.state === STATE.WALK) {
    const dist = Math.abs(foe.x - me.x);
    if (dist > 460) p1[toward(me, foe)] = true;
    else p1.special = true;
  }
  return [p1, p2];
}

/**
 * A simple fighting AI: walk into range, mix punches and kicks, block sometimes,
 * and throw a special when the meter is full and the foe is far. Used by the
 * automated test (?test=duel), never by the two-player game itself.
 */
export function duelPilot(world, me, foe) {
  const input = noInput();
  if (me.state === STATE.KO || foe.state === STATE.KO) return input;
  if (me.state !== STATE.IDLE && me.state !== STATE.WALK) return input;
  const dist = Math.abs(foe.x - me.x);
  const rng = world.rng;
  if (me.meter >= 50 && dist > 320 && rng() < 0.08) {
    input.special = true;
    return input;
  }
  if (dist > 116) {
    input[toward(me, foe)] = true;
    return input;
  }
  const roll = rng();
  if (roll < 0.05) input.kick = true;
  else if (roll < 0.09) input.punch = true;
  else if (roll < 0.11) input.block = true;
  return input;
}

/**
 * Set `world` to the named scene (faceoff, attack, special or ko; any other name
 * is faceoff) and return the screen to draw over it.
 */
export function stageShot(name, world) {
  world.p1.meter = 0;
  world.p2.meter = 0;
  if (name === 'special') {
    world.p1.meter = 100;
    world.p2.meter = 100;
  }

  if (name === 'faceoff') {
    for (let step = 0; step < MAX_STEPS; step += 1) {
      stepWorld(world, noInput(), noInput());
      if (world.phase === PHASE_INTRO && world.phaseFrames === 60) break;
    }
    return { screen: SCREEN_FIGHT };
  }

  if (name === 'attack') {
    for (let step = 0; step < MAX_STEPS; step += 1) {
      const [in1, in2] = attackPilot(world);
      stepWorld(world, in1, in2);
      // Catch the hit after the white flash has cleared but the sparks and
      // the extended kick are still showing.
      if (world.phase === PHASE_FIGHT && world.p2.state === STATE.HIT && world.p2.hitFlash === 0 && world.p1.state === STATE.KICK) break;
    }
    return { screen: SCREEN_FIGHT };
  }

  if (name === 'special') {
    for (let step = 0; step < MAX_STEPS; step += 1) {
      const [in1, in2] = specialPilot(world);
      stepWorld(world, in1, in2);
      const pr = world.projectiles[0];
      if (world.phase === PHASE_FIGHT && pr && Math.abs(pr.x - world.p2.x) < 280 && world.p2.state === STATE.BLOCK) break;
    }
    return { screen: SCREEN_FIGHT };
  }

  // ko: Sate beats Bakso down until the round ends on a knockout. Bakso walks
  // in when he is free, so the knockout happens mid-arena, not at the wall.
  for (let step = 0; step < MAX_STEPS; step += 1) {
    const [in1] = attackPilot(world);
    const in2 = noInput();
    if (world.p2.state === STATE.IDLE || world.p2.state === STATE.WALK) in2[toward(world.p2, world.p1)] = true;
    stepWorld(world, in1, in2);
    if (world.phase === PHASE_ROUND_END && world.banner === 'K.O.!') {
      for (let extra = 0; extra < 26; extra += 1) stepWorld(world, noInput(), noInput());
      break;
    }
  }
  return { screen: SCREEN_FIGHT };
}

/** Re-create the world behind a scene, for the test harness. */
export { createWorld, STEP };
