// The turkey's body: run cycle, jump with a coyote window and a jump buffer, duck, fast-fall and
// the stumble after a hit. No drawing and no browser here: world.js owns the report of what the
// farmer and hazards are doing, this module only moves the bird.
import { FIELD, PLAYER } from './config.js';

export const TURKEY_EVENT = { JUMP: 1, LAND: 2 };

export function createTurkey() {
  return {
    feet: FIELD.groundY,
    vy: 0,
    onGround: true,
    ducking: false,
    hidden: false,
    phase: 0,
    stun: 0,
    invuln: 0,
    jumpBuffer: 0,
    coyote: 0,
  };
}

export function resetTurkey(turkey) {
  turkey.feet = FIELD.groundY;
  turkey.vy = 0;
  turkey.onGround = true;
  turkey.ducking = false;
  turkey.hidden = false;
  turkey.phase = 0;
  turkey.stun = 0;
  turkey.invuln = 0;
  turkey.jumpBuffer = 0;
  turkey.coyote = 0;
}

/** The turkey's collision box, standing or ducked, at its run position. */
export function turkeyBox(turkey, x) {
  const height = turkey.ducking ? PLAYER.duckHeight : PLAYER.height;
  return { x, y: turkey.feet - height, width: PLAYER.width, height };
}

/**
 * One fixed step of the turkey. `controls` is { jumpPressed, jump, duck }: a one-shot press, the
 * held jump key (for a short hop when released early) and the held duck key. A stumble takes the
 * controls away until it passes.
 */
export function stepTurkey(turkey, dt, controls) {
  let events = 0;
  turkey.stun = Math.max(0, turkey.stun - dt);
  turkey.invuln = Math.max(0, turkey.invuln - dt);
  turkey.jumpBuffer = Math.max(0, turkey.jumpBuffer - dt);
  if (controls.jumpPressed && turkey.stun === 0) turkey.jumpBuffer = PLAYER.buffer;
  turkey.coyote = turkey.onGround ? PLAYER.coyote : Math.max(0, turkey.coyote - dt);
  turkey.ducking = controls.duck && turkey.onGround && turkey.stun === 0;

  if (turkey.jumpBuffer > 0 && turkey.coyote > 0 && turkey.stun === 0) {
    turkey.vy = -PLAYER.jump;
    turkey.onGround = false;
    turkey.coyote = 0;
    turkey.jumpBuffer = 0;
    turkey.ducking = false;
    events |= TURKEY_EVENT.JUMP;
  }

  // Releasing jump early cuts the arc short: a tap hops, a hold clears a hay bale.
  if (!controls.jump && turkey.vy < -PLAYER.minJump) turkey.vy = -PLAYER.minJump;

  if (!turkey.onGround) {
    const gravity = PLAYER.gravity + (controls.duck ? PLAYER.fastFall : 0);
    turkey.feet += turkey.vy * dt;
    turkey.vy += gravity * dt;
    if (turkey.feet >= FIELD.groundY) {
      turkey.feet = FIELD.groundY;
      turkey.vy = 0;
      turkey.onGround = true;
      events |= TURKEY_EVENT.LAND;
    }
  }

  turkey.phase += dt * (turkey.onGround ? 13 : 3);
  return events;
}
