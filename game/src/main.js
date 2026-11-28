// Boot and the one loop: read input once a frame, advance the world in fixed 1/60 s steps, then
// paint. The game has four screens (title, play, paused, end); title → play → end → play again is
// all reachable from the keyboard. `?shot=title|run|kitchen|caught` renders a staged scene for the
// screenshot capture instead of running the loop.
import { FIELD, SCREEN, STAGES } from './config.js';
import { createRandom } from './rng.js';
import { createWorld, EVENT } from './world.js';
import { ACTION, createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const statusLine = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();
const state = world.state;
state.muted = false;

// The high score lives in memory for this visit, as the brief asks.
let best = 0;
let screen = SCREEN.TITLE;
let accumulator = 0;
let last = performance.now();

function announce(message) {
  if (statusLine) statusLine.textContent = message;
}

function startRun() {
  world.reset();
  input.reset();
  accumulator = 0;
  screen = SCREEN.PLAY;
  state.muted = audio.muted();
  audio.start();
  announce(`Stage 1, ${STAGES[0].name}. Jump hay, duck beams, keep away from the farmer.`);
}

function endRun(won) {
  screen = SCREEN.END;
  state.won = won;
  if (state.score > best) best = state.score;
  announce(
    won
      ? `Escaped. Score ${state.score}. Best ${best}. Press Space to run again.`
      : `Caught. Score ${state.score}. Best ${best}. Press Space to try again.`,
  );
}

function handleEvents(events) {
  if (events & EVENT.JUMP) audio.jump();
  if (events & EVENT.LAND) audio.land();
  if (events & EVENT.DODGE) audio.dodge();
  if (events & EVENT.SPOTTED) audio.spotted();
  if (events & EVENT.KNIFE_WARN) audio.knifeWarn();
  if (events & EVENT.THROW) audio.throwKnife();
  if (events & EVENT.HIT) {
    audio.hit();
    announce(`Hit! Gap ${Math.max(0, Math.round(state.gap / 10))} metres.`);
  }
  if (events & EVENT.STAGE) {
    audio.stageClear();
    const stage = STAGES[state.stageIndex];
    announce(`Stage ${state.stageIndex + 1}, ${stage.name}. ${stage.tagline}`);
  }
  if (events & EVENT.WIN) {
    audio.win();
    endRun(true);
  } else if (events & EVENT.CAUGHT) {
    audio.caught();
    endRun(false);
  }
}

function handleActions(actions) {
  if (actions & ACTION.MUTE) {
    state.muted = audio.toggleMute();
    announce(state.muted ? 'Sound off.' : 'Sound on.');
  }
  if (actions & ACTION.PAUSE) {
    if (screen === SCREEN.PLAY) {
      screen = SCREEN.PAUSED;
      announce('Paused.');
    } else if (screen === SCREEN.PAUSED) {
      screen = SCREEN.PLAY;
      input.reset();
      announce('Playing.');
    }
  }
  if (actions & ACTION.CONFIRM) {
    if (screen === SCREEN.TITLE || screen === SCREEN.END) startRun();
    else if (screen === SCREEN.PAUSED) {
      screen = SCREEN.PLAY;
      input.reset();
      announce('Playing.');
    }
  }
}

const input = createInput(canvas);

function runGame() {
  announce('Turkey Run. Press Space or Enter to start.');
  // A jump press is latched until a fixed step can use it: a frame that runs no step must not eat it.
  let jumpQueued = false;

  function frame(now) {
    requestAnimationFrame(frame);
    const delta = Math.min((now - last) / 1000, 0.25);
    last = now;
    const frameInput = input.take();
    handleActions(frameInput.actions);
    if (frameInput.jumpPressed) jumpQueued = true;

    if (screen === SCREEN.TITLE) {
      state.time += delta;
      jumpQueued = false;
    } else if (screen === SCREEN.PLAY) {
      state.muted = audio.muted();
      accumulator += delta;
      let steps = 0;
      while (accumulator >= FIELD.step && screen === SCREEN.PLAY && steps < 8) {
        const events = world.step(FIELD.step, {
          jumpPressed: jumpQueued,
          jump: frameInput.jump,
          duck: frameInput.duck,
        });
        jumpQueued = false;
        steps += 1;
        accumulator -= FIELD.step;
        handleEvents(events);
      }
      if (steps === 8) accumulator = 0;
    } else {
      accumulator = 0;
      jumpQueued = false;
    }

    renderer.draw(state, screen, best);
  }

  // Leaving the tab pauses a running game rather than letting the farmer close in unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN.PLAY) {
      screen = SCREEN.PAUSED;
      announce('Paused.');
    }
  });

  requestAnimationFrame(frame);
}

function runShot(name) {
  const scene = stageShot(name, world);
  state.muted = true;
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

if (shot) runShot(shot);
else runGame();

// The live world for browser-console tuning: `__turkey.world.step(1/60, {jumpPressed:false,jump:false,duck:false})`.
window.__turkey = { world, state, get screen() { return screen; } };
