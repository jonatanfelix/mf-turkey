// The rules: one scrolling road from farmyard to kitchen, the hazard stream, the chase gap, the
// farmer's knives and the score. step() advances one fixed step and returns what happened as bit
// flags, so main.js can play a sound and the renderer can read state without either one owning the
// rules. Nothing here touches the DOM or draws.
import { CHASE, FIELD, HAZARDS, KNIFE, PLAYER, PX_PER_M, SCORE, STAGES } from './config.js';
import { createTurkey, resetTurkey, stepTurkey, turkeyBox, TURKEY_EVENT } from './player.js';
import { createFarmer, FARMER_EVENT, resetFarmer, stepFarmer } from './farmer.js';

export const EVENT = {
  JUMP: 1,
  LAND: 2,
  HIT: 4,
  DODGE: 8,
  STAGE: 16,
  WIN: 32,
  CAUGHT: 64,
  SPOTTED: 128,
  THROW: 256,
  KNIFE_WARN: 512,
};

function overlaps(a, b) {
  return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
}

function hazardBox(hazard) {
  if (hazard.kind === 'high') {
    return { x: hazard.x, y: FIELD.groundY - hazard.lift - hazard.h, width: hazard.w, height: hazard.h };
  }
  return { x: hazard.x, y: FIELD.groundY - hazard.h, width: hazard.w, height: hazard.h };
}

function pickHazard(list, random) {
  let total = 0;
  for (let index = 0; index < list.length; index += 1) total += list[index][1];
  let roll = random() * total;
  for (let index = 0; index < list.length; index += 1) {
    roll -= list[index][1];
    if (roll <= 0) return list[index][0];
  }
  return list[0][0];
}

export function createWorld(random) {
  const state = {
    turkey: createTurkey(),
    farmer: createFarmer(),
    stageIndex: 0,
    stageStart: 0,
    distance: 0,
    meters: 0,
    score: 0,
    gap: CHASE.start,
    speed: STAGES[0].speed,
    dodges: 0,
    hits: 0,
    lastHit: '',
    obstacles: [],
    knives: [],
    particles: [],
    time: 0,
    hidden: false,
    caught: false,
    escaped: false,
    won: false,
    cause: '',
    flash: 0,
    shake: 0,
    spotted: 0,
    knifeWarn: 0,
    banner: 0,
    bannerTitle: '',
    bannerSub: '',
    nextHazardX: 1500,
    nextCoverX: 2400,
  };

  function stage() {
    return STAGES[state.stageIndex];
  }

  function setBanner(title, sub, seconds) {
    state.banner = seconds;
    state.bannerTitle = title;
    state.bannerSub = sub;
  }

  function addHazard(type, x) {
    const def = HAZARDS[type];
    state.obstacles.push({
      type,
      kind: def.kind,
      x,
      w: def.w,
      h: def.h,
      lift: def.lift ?? 0,
      passed: false,
      hit: false,
      phase: random() * Math.PI * 2,
    });
  }

  function addParticle(kind, x, y, vx, vy, life, size) {
    state.particles.push({ kind, x, y, vx, vy, life, max: life, size });
  }

  function puff(x) {
    for (let index = 0; index < 4; index += 1) {
      addParticle('dust', x + (random() - 0.5) * 30, FIELD.groundY - 6, (random() - 0.5) * 90, -30 - random() * 60, 0.4 + random() * 0.25, 5 + random() * 5);
    }
  }

  function feathers(x, y) {
    for (let index = 0; index < 9; index += 1) {
      addParticle('feather', x, y, (random() - 0.4) * 260, -120 - random() * 200, 0.7 + random() * 0.5, 4 + random() * 5);
    }
  }

  function refreshScore() {
    state.meters = Math.floor(state.distance / PX_PER_M);
    state.score = state.meters + state.dodges * SCORE.dodge + state.stageIndex * SCORE.stage + (state.escaped ? SCORE.stage : 0);
  }

  function reset() {
    resetTurkey(state.turkey);
    resetFarmer(state.farmer);
    state.stageIndex = 0;
    state.stageStart = 0;
    state.distance = 0;
    state.meters = 0;
    state.score = 0;
    state.gap = CHASE.start;
    state.speed = STAGES[0].speed;
    state.dodges = 0;
    state.hits = 0;
    state.lastHit = '';
    state.obstacles.length = 0;
    state.knives.length = 0;
    state.particles.length = 0;
    state.time = 0;
    state.hidden = false;
    state.caught = false;
    state.escaped = false;
    state.won = false;
    state.cause = '';
    state.flash = 0;
    state.shake = 0;
    state.spotted = 0;
    state.knifeWarn = 0;
    state.nextHazardX = 1500;
    state.nextCoverX = 2400;
    setBanner('STAGE 1 · FARMYARD', STAGES[0].tagline, 1.9);
  }

  function spawnKnife() {
    state.knives.push({
      x: state.distance - state.gap - 30,
      y: FIELD.groundY - KNIFE.bottom - KNIFE.h,
      w: KNIFE.w,
      h: KNIFE.h,
      passed: false,
      spin: random() * 0.4,
    });
  }

  function spawnAhead() {
    const current = stage();
    while (state.nextHazardX < state.distance + 1800) {
      addHazard(pickHazard(current.hazards, random), state.nextHazardX);
      state.nextHazardX += current.hazardGap[0] + random() * (current.hazardGap[1] - current.hazardGap[0]);
    }
    while (state.nextCoverX < state.distance + 2000) {
      let blocked = false;
      for (let index = 0; index < state.obstacles.length; index += 1) {
        if (Math.abs(state.obstacles[index].x - state.nextCoverX) < 300) blocked = true;
      }
      if (blocked) {
        state.nextCoverX += 260;
        continue;
      }
      addHazard('cover', state.nextCoverX);
      state.nextCoverX += current.coverGap[0] + random() * (current.coverGap[1] - current.coverGap[0]);
    }
  }

  function advanceStage() {
    if (state.stageIndex >= STAGES.length - 1) {
      state.escaped = true;
      state.won = true;
      state.cause = 'escaped';
      refreshScore();
      return EVENT.WIN;
    }
    state.stageIndex += 1;
    state.stageStart = state.distance;
    state.gap = Math.max(state.gap, 250);
    // Clear only what is still off-screen ahead: no hazard ever pops out of sight.
    for (let index = state.obstacles.length - 1; index >= 0; index -= 1) {
      if (state.obstacles[index].x > state.distance + 960) state.obstacles.splice(index, 1);
    }
    state.nextHazardX = state.distance + 1200;
    state.nextCoverX = state.distance + 1500;
    state.knives.length = 0;
    setBanner(`STAGE ${state.stageIndex + 1} · ${stage().short}`, stage().tagline, 2.1);
    return EVENT.STAGE;
  }

  function caught() {
    state.caught = true;
    state.cause = 'caught';
    state.gap = CHASE.caught;
    state.farmer.pose = 'grab';
    state.farmer.state = 'grab';
    state.shake = 22;
    state.flash = 1;
    state.turkey.stun = 2;
    feathers(state.distance + PLAYER.width / 2, FIELD.groundY - 60);
    refreshScore();
    return EVENT.CAUGHT;
  }

  function hit(obstacle) {
    obstacle.hit = true;
    state.turkey.stun = PLAYER.stun;
    state.turkey.invuln = PLAYER.invuln;
    state.turkey.ducking = false;
    state.flash = 0.7;
    state.shake = 16;
    state.hits += 1;
    state.lastHit = obstacle.type;
    state.gap = Math.max(0, state.gap - 30);
    feathers(obstacle.x + 20, FIELD.groundY - 74);
  }

  function updateFX(dt) {
    state.banner = Math.max(0, state.banner - dt);
    state.flash = Math.max(0, state.flash - dt * 1.7);
    state.spotted = Math.max(0, state.spotted - dt);
    state.knifeWarn = Math.max(0, state.knifeWarn - dt);
    state.shake = state.shake > 0.4 ? state.shake * 0.9 : 0;
    for (let index = state.particles.length - 1; index >= 0; index -= 1) {
      const p = state.particles[index];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(index, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.kind === 'feather' ? 210 : 340) * dt;
      p.vx *= 0.99;
    }
  }

  /**
   * One fixed step. `controls` is { jumpPressed, jump, duck }. Returns EVENT_* bits. Once caught or
   * escaped, only the particles and banners keep moving.
   */
  function step(dt, controls) {
    let events = 0;
    state.time += dt;
    updateFX(dt);
    if (state.caught || state.escaped) return 0;

    const current = stage();
    if (state.distance >= state.stageStart + current.length * PX_PER_M) {
      const advanced = advanceStage();
      if (advanced & EVENT.WIN) return advanced;
      events |= advanced;
    }

    const turkey = state.turkey;
    const turkeyEvents = stepTurkey(turkey, dt, controls);
    if (turkeyEvents & TURKEY_EVENT.JUMP) events |= EVENT.JUMP;
    if (turkeyEvents & TURKEY_EVENT.LAND) {
      events |= EVENT.LAND;
      puff(state.distance + PLAYER.width / 2);
    }

    const box = turkeyBox(turkey, state.distance);
    const now = stage();
    const nearEnd = state.distance > state.stageStart + now.length * PX_PER_M * 0.85;

    state.hidden = false;
    if (turkey.ducking) {
      for (let index = 0; index < state.obstacles.length; index += 1) {
        const cover = state.obstacles[index];
        if (cover.kind !== 'cover') continue;
        if (box.x < cover.x + cover.w + 16 && box.x + box.width > cover.x - 16) {
          state.hidden = true;
          break;
        }
      }
    }
    turkey.hidden = state.hidden;

    const speedFactor = turkey.stun > 0 ? PLAYER.stunSpeed : turkey.ducking ? PLAYER.duckSpeed : 1;
    state.speed = now.speed * speedFactor;
    state.distance += state.speed * dt;

    const farmerEvents = stepFarmer(state.farmer, dt, { stage: now, hidden: state.hidden, gap: state.gap, nearEnd }, random);
    if (farmerEvents & FARMER_EVENT.SPOTTED) {
      state.spotted = 1.3;
      events |= EVENT.SPOTTED;
    }
    if (farmerEvents & FARMER_EVENT.KNIFE_WARN) {
      state.knifeWarn = 0.6;
      events |= EVENT.KNIFE_WARN;
    }
    if (farmerEvents & FARMER_EVENT.THROW) {
      spawnKnife();
      events |= EVENT.THROW;
    }

    // The chase meter: clean running pulls the farmer back toward the target gap, hiding buys more
    // room, ducking holds the line, a stumble lets him close, and a lunge eats a slice at once.
    let drift;
    if (state.hidden) drift = 170;
    else if (turkey.stun > 0) drift = -45;
    else if (turkey.ducking) drift = 0;
    else {
      const target = now.chaseTarget ?? CHASE.target;
      drift = state.gap > target ? (target - state.gap) * 0.35 : (target - state.gap) * 0.7;
      if (nearEnd) drift -= 22;
    }
    state.gap = Math.min(CHASE.max, Math.max(0, state.gap + drift * dt));
    if (farmerEvents & FARMER_EVENT.LUNGE) state.gap = Math.max(0, state.gap - 40);
    state.farmer.gap = state.gap;

    if (state.gap <= CHASE.caught) {
      events |= caught();
      return events;
    }

    spawnAhead();

    for (let index = state.obstacles.length - 1; index >= 0; index -= 1) {
      const obstacle = state.obstacles[index];
      if (obstacle.kind === 'cover') {
        if (obstacle.x + obstacle.w < state.distance - 700) state.obstacles.splice(index, 1);
        continue;
      }
      if (!obstacle.hit && turkey.invuln === 0 && overlaps(box, hazardBox(obstacle))) {
        hit(obstacle);
        events |= EVENT.HIT;
      }
      if (!obstacle.passed && obstacle.x + obstacle.w < box.x) {
        obstacle.passed = true;
        state.dodges += 1;
        events |= EVENT.DODGE;
      }
      if (obstacle.x + obstacle.w < state.distance - 760) state.obstacles.splice(index, 1);
    }

    for (let index = state.knives.length - 1; index >= 0; index -= 1) {
      const knife = state.knives[index];
      knife.x += KNIFE.speed * dt;
      const knifeBox = { x: knife.x, y: knife.y, width: knife.w, height: knife.h };
      if (!knife.passed && turkey.invuln === 0 && overlaps(box, knifeBox)) {
        knife.passed = true;
        state.turkey.stun = PLAYER.stun;
        state.turkey.invuln = PLAYER.invuln;
        state.flash = 0.7;
        state.shake = 15;
        state.hits += 1;
        state.lastHit = 'knife';
        state.gap = Math.max(0, state.gap - 30);
        feathers(knife.x + knife.w / 2, knife.y + knife.h / 2);
        events |= EVENT.HIT;
      }
      if (!knife.passed && knife.x > box.x + box.width + 20) {
        knife.passed = true;
        state.dodges += 1;
        events |= EVENT.DODGE;
      }
      if (knife.x > state.distance + 1500 || knife.x < state.distance - 900) state.knives.splice(index, 1);
    }

    refreshScore();
    return events;
  }

  function placeHazard(type, x) {
    addHazard(type, x);
  }

  function placeCover(x) {
    addHazard('cover', x);
  }

  reset();
  return { state, reset, step, placeHazard, placeCover, refreshScore };
}
