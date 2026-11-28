// The farmer's mind: he chases at a speed the gap tunes, presses harder near the end of a stage,
// loses the turkey when it hides under cover, lunges when he gets close, and in the kitchen
// throws his carving knife. He returns events; world.js applies the gap and spawns the knife.
import { CHASE, COVER, FARMER } from './config.js';

export const FARMER_EVENT = { SPOTTED: 1, KNIFE_WARN: 2, THROW: 4, LUNGE: 8 };

export function createFarmer() {
  return {
    gap: CHASE.start,
    speed: 0,
    state: 'chase',
    pose: 'chase',
    anim: 0,
    timer: 0,
    lungeCooldown: 2.2,
    throwCooldown: 2.6,
    throwWarn: 0,
  };
}

export function resetFarmer(farmer) {
  farmer.gap = CHASE.start;
  farmer.speed = 0;
  farmer.state = 'chase';
  farmer.pose = 'chase';
  farmer.anim = 0;
  farmer.timer = 0;
  farmer.lungeCooldown = 2.2;
  farmer.throwCooldown = 2.6;
  farmer.throwWarn = 0;
}

/**
 * One fixed step of the farmer. `scene` is { stage, hidden, gap, nearEnd }; `random` jitters the
 * knife rhythm so the kitchen never throws to a metronome.
 */
export function stepFarmer(farmer, dt, scene, random) {
  let events = 0;
  const { stage, hidden, gap, nearEnd } = scene;
  farmer.gap = gap;
  farmer.anim += dt * (3 + farmer.speed * 0.014);
  farmer.lungeCooldown = Math.max(0, farmer.lungeCooldown - dt);
  farmer.throwCooldown = Math.max(0, farmer.throwCooldown - dt);
  farmer.timer = Math.max(0, farmer.timer - dt);
  const throwWarnBefore = farmer.throwWarn;
  farmer.throwWarn = Math.max(0, farmer.throwWarn - dt);
  const throwExpired = throwWarnBefore > 0 && farmer.throwWarn === 0;

  // Hidden: he stops and searches the hay, which is exactly the breathing room hiding buys.
  if (hidden) {
    farmer.state = 'search';
    farmer.pose = 'search';
    farmer.throwWarn = 0;
    farmer.speed = stage.speed * COVER.farmerSpeed;
    return events;
  }
  if (farmer.state === 'search') farmer.state = 'chase';

  let speed = stage.speed + (gap - (nearEnd ? 120 : CHASE.target)) * CHASE.pull + (nearEnd ? 26 : 0);

  // Kitchen: wind up, then throw the carving knife forward past the turkey.
  if (stage.throws && farmer.state !== 'lunge' && farmer.state !== 'warn') {
    if (throwExpired) {
      events |= FARMER_EVENT.THROW;
    } else if (farmer.throwWarn > 0) {
      speed *= 0.96;
    } else if (farmer.throwCooldown === 0 && gap > 80 && gap < 430) {
      farmer.throwWarn = FARMER.knifeWarn;
      farmer.throwCooldown = FARMER.throwEvery + random() * 0.9;
      events |= FARMER_EVENT.KNIFE_WARN;
    }
  }

  if (farmer.state === 'warn') {
    if (farmer.timer === 0) {
      farmer.state = 'lunge';
      farmer.timer = FARMER.lungeTime;
      events |= FARMER_EVENT.LUNGE;
    }
  } else if (farmer.state === 'lunge') {
    speed += FARMER.lungeBoost;
    if (farmer.timer === 0) {
      farmer.state = 'chase';
      farmer.lungeCooldown = stage.lungeEvery;
    }
  } else if (farmer.state === 'chase' && gap < CHASE.lungeGap && gap > 80 && farmer.lungeCooldown === 0) {
    farmer.state = 'warn';
    farmer.timer = FARMER.lungeWarn;
    events |= FARMER_EVENT.SPOTTED;
  }

  farmer.speed = Math.max(0, speed);
  farmer.pose = farmer.throwWarn > 0 ? 'throw' : farmer.state === 'lunge' ? 'lunge' : farmer.state === 'warn' ? 'warn' : 'chase';
  return events;
}
