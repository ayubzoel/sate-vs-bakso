// Boot and the one loop: input is read every frame, the world advances in fixed
// 1/60 s steps (several in a slow frame, none in a fast one), and the renderer
// paints what is there. The game moves between three screens: title, fight and
// paused; the match-end banner is part of the fight screen.
//
// ?shot=faceoff|attack|special|ko (with &seed=N) stages that scene instead of
// running the loop, paints it twice and sets window.__shotReady for a screenshot.
// ?test=duel plays a full AI-vs-AI match headlessly and writes the result into
// the status line and the document title for the automated test.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_BLOCK, EVENT_HIT, EVENT_KO, EVENT_MATCH, EVENT_ROUND, EVENT_SPECIAL, PHASE_MATCH_END, stepWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_FIGHT, SCREEN_OVER, SCREEN_PAUSED, SCREEN_TITLE } from './render.js';
import { createSound } from './sound.js';
import { duelPilot, stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const test = params.get('test');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

/** Headless full-match test: AI vs AI until a winner, reported in the DOM. */
function runTest() {
  const errors = [];
  window.addEventListener('error', (event) => errors.push(String(event.message)));
  const testWorld = createWorld(createRandom(1234));
  let events = 0;
  let steps = 0;
  const maxSteps = 60 * 240;
  let rounds = 0;
  while (testWorld.phase !== PHASE_MATCH_END && steps < maxSteps) {
    const in1 = duelPilot(testWorld, testWorld.p1, testWorld.p2);
    const in2 = duelPilot(testWorld, testWorld.p2, testWorld.p1);
    const ev = stepWorld(testWorld, in1, in2);
    events |= ev;
    if (ev & EVENT_ROUND) rounds += 1;
    steps += 1;
  }
  const result = {
    done: testWorld.phase === PHASE_MATCH_END,
    winner: testWorld.matchWinner ? testWorld.matchWinner.def.id : null,
    rounds,
    steps,
    p1Rounds: testWorld.p1.roundsWon,
    p2Rounds: testWorld.p2.roundsWon,
    p1Health: testWorld.p1.health,
    p2Health: testWorld.p2.health,
    events,
    errors,
  };
  status.textContent = `TEST ${JSON.stringify(result)}`;
  document.title = 'TEST-DONE';
  window.__testDone = true;
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let prevPhase = world.phase;
  let prevP1State = world.p1.state;
  let prevP2State = world.p2.state;

  function startGame() {
    world = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
    prevPhase = world.phase;
    prevP1State = world.p1.state;
    prevP2State = world.p2.state;
    accumulator = 0;
    screen = SCREEN_FIGHT;
    sound.unlock();
    sound.round();
    announce('Round 1. Sate versus Bakso.');
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_CONFIRM) {
      if (screen === SCREEN_TITLE) startGame();
      else if (screen === SCREEN_OVER) startGame();
    } else if (actions & ACTION_PAUSE) {
      if (screen === SCREEN_FIGHT) {
        screen = SCREEN_PAUSED;
        announce('Paused.');
      } else if (screen === SCREEN_PAUSED) {
        screen = SCREEN_FIGHT;
        announce('Playing.');
      }
    }
  }

  function playSounds(events) {
    if (events & EVENT_KO) sound.ko();
    else if (events & EVENT_HIT) sound.punch();
    if (events & EVENT_BLOCK) sound.block();
    if (events & EVENT_SPECIAL) sound.special();
    if (world.p1.state === 'jump' && prevP1State !== 'jump') sound.jump();
    if (world.p2.state === 'jump' && prevP2State !== 'jump') sound.jump();
    if (world.phase === 'intro' && prevPhase !== 'intro') sound.round();
    prevP1State = world.p1.state;
    prevP2State = world.p2.state;
    prevPhase = world.phase;
  }

  function step() {
    const [in1, in2] = input.readPlayers();
    const events = stepWorld(world, in1, in2);
    playSounds(events);
    if (world.phase === PHASE_MATCH_END && screen === SCREEN_FIGHT) {
      screen = SCREEN_OVER;
      announce(`${world.matchWinner ? world.matchWinner.def.name : 'Nobody'} wins the match. Press Enter to play again.`);
    }
    if (events & EVENT_MATCH) {
      // The banner stays up while the world finishes its round-end pause.
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) {
      // The title scene idles: time passes for the lanterns and the fighters'
      // idle sway, but no match runs behind it.
      world.time += STEP;
      accumulator = 0;
    } else if (screen === SCREEN_FIGHT) {
      while (accumulator >= STEP) {
        step();
        accumulator -= STEP;
        if (screen !== SCREEN_FIGHT) break;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_FIGHT) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sate vs Bakso. Press Enter or click to start.');
  requestAnimationFrame(frame);
}

if (test === 'duel') runTest();
else if (shot) runShot(shot);
else runGame();
