// The screenshot scenes behind ?shot=title|run|kitchen|caught. Each one builds a real world state
// (the same fields the game simulates) and leaves it at a chosen moment: the title, a farm run with
// the farmer on your tail, a kitchen duck under a thrown knife, and the caught end screen. Named
// scenes are staged rather than replayed so a capture never depends on an autopilot's luck.
import { FIELD, KNIFE, PX_PER_M, SCREEN, STAGES } from './config.js';

function stageStart(index) {
  let total = 0;
  for (let stage = 0; stage < index; stage += 1) total += STAGES[stage].length * PX_PER_M;
  return total;
}

function setStage(state, index, offsetMeters) {
  state.stageIndex = index;
  state.stageStart = stageStart(index);
  state.distance = state.stageStart + offsetMeters * PX_PER_M;
  state.meters = Math.floor(state.distance / PX_PER_M);
  state.time = 3.2;
  state.flash = 0;
  state.shake = 0;
  state.spotted = 0;
  state.knifeWarn = 0;
  state.banner = 0;
}

export function stageShot(name, world) {
  const state = world.state;
  world.reset();

  if (name === 'run') {
    setStage(state, 0, 170);
    state.gap = 108;
    state.farmer.gap = 108;
    state.farmer.pose = 'lunge';
    state.farmer.anim = 5.4;
    state.spotted = 1.1;
    state.turkey.feet = FIELD.groundY - 126;
    state.turkey.vy = -260;
    state.turkey.onGround = false;
    state.turkey.phase = 2.2;
    world.placeHazard('hay', state.distance + 300);
    world.placeHazard('pumpkin', state.distance + 820);
    world.placeCover(state.distance + 1520);
    state.dodges = 17;
    state.hits = 0;
    world.refreshScore();
    return { screen: SCREEN.PLAY, best: 1620 };
  }

  if (name === 'kitchen') {
    setStage(state, 2, 410);
    state.gap = 150;
    state.farmer.gap = 150;
    state.farmer.pose = 'throw';
    state.farmer.anim = 6.2;
    state.knifeWarn = 0.42;
    state.turkey.ducking = true;
    state.turkey.feet = FIELD.groundY;
    state.turkey.onGround = true;
    world.placeHazard('flame', state.distance + 190);
    world.placeHazard('counter', state.distance + 560);
    world.placeHazard('shelf', state.distance + 1100);
    state.knives.push({
      x: state.distance - 130,
      y: FIELD.groundY - KNIFE.bottom - KNIFE.h,
      w: KNIFE.w,
      h: KNIFE.h,
      passed: false,
      spin: 0,
    });
    state.dodges = 40;
    state.hits = 1;
    world.refreshScore();
    return { screen: SCREEN.PLAY, best: 3180 };
  }

  if (name === 'caught') {
    setStage(state, 1, 310);
    state.distance = state.stageStart + 3100;
    state.meters = Math.floor(state.distance / PX_PER_M);
    state.gap = 40;
    state.caught = true;
    state.won = false;
    state.cause = 'caught';
    state.farmer.gap = 40;
    state.farmer.pose = 'grab';
    state.farmer.anim = 3.4;
    state.turkey.stun = 2;
    state.turkey.ducking = false;
    state.turkey.feet = FIELD.groundY;
    state.dodges = 23;
    state.hits = 2;
    state.time = 5.6;
    world.refreshScore();
    return { screen: SCREEN.END, best: 2480 };
  }

  setStage(state, 0, 0);
  state.time = 1.8;
  state.banner = 0;
  return { screen: SCREEN.TITLE, best: 1840 };
}
