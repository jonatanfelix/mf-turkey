// Drawing only: the three stage backdrops, the hazards, the turkey and the farmer sprites, the
// knife, particles, and the layering that lets cover hide the bird. hud.js draws the interface on
// top. All art is flat canvas shapes in the game's own autumn palette; nothing here loads a file.
import { FIELD, FONT, PLAYER, SCREEN, STAGES } from './config.js';
import { drawAlerts, drawBanner, drawEnd, drawHud, drawPause, drawTitle } from './hud.js';
import { createRandom } from './rng.js';

const TURKEY = {
  body: '#7e4728',
  bodyDark: '#47230f',
  breast: '#a4663a',
  wing: '#653721',
  head: '#c9d0d3',
  neck: '#b9c1c4',
  wattle: '#d33a2b',
  beak: '#e8a23a',
  leg: '#d08a3a',
  tail: ['#b85727', '#e0913f', '#f2c473', '#8d3a21', '#cf7c31'],
};

const FARMER = {
  shirt: '#c44a35',
  plaid: '#8f2f22',
  overalls: '#3f5b8a',
  overallsDark: '#2f4568',
  skin: '#e8b58a',
  stubble: '#b98a63',
  hat: '#d9b26a',
  hatDark: '#a9834a',
  boots: '#3a2416',
  steel: '#cfd6dd',
  wood: '#8a6a45',
};

const LEAVES = (() => {
  const random = createRandom(11);
  return Array.from({ length: 26 }, () => ({
    x: random(),
    y: random(),
    size: 4 + random() * 5,
    speed: 0.4 + random() * 0.5,
    spin: random() * Math.PI,
    color: ['#e0913f', '#b85727', '#c9a15e', '#8d3a21'][Math.floor(random() * 4)],
  }));
})();

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function ellipse(ctx, x, y, rx, ry, rotation = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
  ctx.fill();
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function cachedGradient(cache, key, ctx, make) {
  let gradient = cache.get(key);
  if (gradient === undefined) {
    gradient = make(ctx);
    cache.set(key, gradient);
  }
  return gradient;
}

/** Draws a feature every `spacing` px along the scroll, at `factor` parallax. */
function repeatX(camera, factor, spacing, offset, count, draw) {
  const shift = camera * factor;
  const first = Math.floor((shift - offset) / spacing) - 1;
  for (let k = first; k <= first + count; k += 1) {
    const x = offset + k * spacing - shift;
    if (x > -spacing && x < FIELD.width + spacing) draw(x, k);
  }
}

// ------------------------------------------------------------------ the farmyard

function drawBarn(ctx, x, base, pal) {
  ctx.fillStyle = '#d9c9a8';
  ctx.strokeStyle = '#a89471';
  ctx.lineWidth = 2;
  ctx.fillRect(x + 320, base - 300, 96, 300);
  ctx.strokeRect(x + 320, base - 300, 96, 300);
  ctx.beginPath();
  ctx.ellipse(x + 368, base - 300, 48, 22, 0, Math.PI, 0);
  ctx.fillStyle = '#b9a685';
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120,100,72,0.4)';
  for (let y = base - 276; y < base - 20; y += 26) {
    ctx.beginPath();
    ctx.moveTo(x + 322, y);
    ctx.lineTo(x + 414, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#a94430';
  ctx.fillRect(x, base - 248, 292, 248);
  ctx.strokeStyle = '#7b2d22';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, base - 248, 292, 248);
  ctx.beginPath();
  ctx.moveTo(x - 26, base - 248);
  ctx.lineTo(x + 146, base - 356);
  ctx.lineTo(x + 318, base - 248);
  ctx.closePath();
  ctx.fillStyle = '#6f2c22';
  ctx.fill();
  ctx.strokeStyle = '#4e1d16';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,210,160,0.22)';
  ctx.lineWidth = 2;
  for (let y = base - 226; y < base - 18; y += 24) {
    ctx.beginPath();
    ctx.moveTo(x + 8, y);
    ctx.lineTo(x + 284, y);
    ctx.stroke();
  }

  ctx.fillStyle = '#5a1f18';
  rr(ctx, x + 106, base - 148, 82, 148, 6);
  ctx.fill();
  ctx.strokeStyle = '#321010';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,214,150,0.5)';
  ctx.fillRect(x + 112, base - 140, 3, 132);
  ctx.fillRect(x + 178, base - 140, 3, 132);

  ctx.fillStyle = '#ffd98c';
  ctx.strokeStyle = '#5e2a1e';
  ctx.lineWidth = 3;
  rr(ctx, x + 214, base - 196, 46, 40, 4);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 237, base - 196);
  ctx.lineTo(x + 237, base - 156);
  ctx.moveTo(x + 214, base - 176);
  ctx.lineTo(x + 260, base - 176);
  ctx.strokeStyle = '#5e2a1e';
  ctx.stroke();

  ctx.strokeStyle = '#5e2a1e';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 236, base - 356);
  ctx.lineTo(x + 244, base - 386);
  ctx.stroke();
  ctx.fillStyle = '#6f2c22';
  ctx.beginPath();
  ctx.moveTo(x + 246, base - 386);
  ctx.lineTo(x + 262, base - 380);
  ctx.lineTo(x + 246, base - 376);
  ctx.closePath();
  ctx.fill();
}

function drawTree(ctx, x, k, pal, time) {
  const base = FIELD.groundY - 2;
  const tall = 150 + (k % 3) * 26;
  ctx.fillStyle = pal.woodDark;
  ctx.fillRect(x + 24, base - tall * 0.58, 15, tall * 0.58);
  const sway = Math.sin(time * 0.6 + k) * 1.5;
  const colors = ['#b4552a', '#d98736', '#a94722'];
  const spots = [
    [x + 31, base - tall * 0.7],
    [x + 6, base - tall * 0.54],
    [x + 56, base - tall * 0.52],
    [x + 30, base - tall * 0.86],
  ];
  for (let index = 0; index < spots.length; index += 1) {
    ctx.fillStyle = colors[index % colors.length];
    ellipse(ctx, spots[index][0] + sway, spots[index][1], 32, 26);
  }
  ctx.fillStyle = 'rgba(40,18,8,0.16)';
  ellipse(ctx, x + 32, base + 2, 40, 7);
}

function drawFence(ctx, x, pal) {
  const base = FIELD.groundY - 2;
  ctx.fillStyle = pal.wood;
  ctx.fillRect(x, base - 64, 12, 64);
  ctx.fillStyle = pal.woodDark;
  ctx.fillRect(x, base - 64, 12, 6);
  ctx.fillStyle = pal.wood;
  ctx.fillRect(x + 4, base - 48, 168, 7);
  ctx.fillRect(x + 4, base - 30, 168, 7);
}

function drawCloud(ctx, x, y, color) {
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = color;
  ellipse(ctx, x, y, 52, 18);
  ellipse(ctx, x + 34, y - 12, 36, 20);
  ellipse(ctx, x - 32, y + 2, 30, 14);
  ctx.restore();
}

function drawGround(ctx, pal, camera) {
  const base = FIELD.groundY;
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, base, FIELD.width, FIELD.height - base);
  ctx.fillStyle = pal.groundDark;
  ctx.fillRect(0, base, FIELD.width, 10);

  repeatX(camera, 1, 58, 12, 26, (x) => {
    ctx.strokeStyle = pal.soil;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, base + 8);
    ctx.lineTo(x - 5, base + 20);
    ctx.moveTo(x + 6, base + 8);
    ctx.lineTo(x + 3, base + 23);
    ctx.moveTo(x + 13, base + 8);
    ctx.lineTo(x + 19, base + 18);
    ctx.stroke();
  });
  repeatX(camera, 1, 155, 60, 12, (x, k) => {
    ctx.fillStyle = k % 2 === 0 ? pal.groundDark : pal.soil;
    ellipse(ctx, x, base + 46 + (k % 4) * 14, 9 + (k % 3) * 3, 4);
  });
}

/** Drifting autumn leaves in the foreground. */
function drawLeaves(ctx, camera, time) {
  for (let index = 0; index < LEAVES.length; index += 1) {
    const leaf = LEAVES[index];
    const x = ((leaf.x * FIELD.width * 1.4 - camera * leaf.speed * 0.5) % (FIELD.width + 160) + FIELD.width + 160) % (FIELD.width + 160) - 80;
    const y = ((leaf.y * 420 + time * 26 * leaf.speed) % 420) + 210;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(leaf.spin + time * 1.2);
    ctx.fillStyle = leaf.color;
    ctx.globalAlpha = 0.75;
    ellipse(ctx, 0, 0, leaf.size, leaf.size * 0.5);
    ctx.restore();
  }
}

function drawFarm(ctx, pal, camera, time, cache) {
  ctx.fillStyle = cachedGradient(cache, 'farm:sky', ctx, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, pal.skyTop);
    gradient.addColorStop(1, pal.skyLow);
    return gradient;
  });
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = pal.sun;
  circle(ctx, 1050, 138, 132);
  ctx.restore();
  ctx.fillStyle = pal.sun;
  circle(ctx, 1050, 138, 56);

  repeatX(camera, 0.05, 700, 150, 3, (x, k) => drawCloud(ctx, x, 116 + (k % 2) * 52, pal.cloud));

  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(-40, FIELD.groundY);
  for (let x = -40; x <= 1320; x += 40) {
    ctx.lineTo(x, 448 + Math.sin((x + camera * 0.06) * 0.006) * 26 + Math.cos((x + camera * 0.06) * 0.013) * 12);
  }
  ctx.lineTo(1320, FIELD.groundY);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(-40, FIELD.groundY);
  for (let x = -40; x <= 1320; x += 40) {
    ctx.lineTo(x, 496 + Math.sin((x + camera * 0.1) * 0.009 + 2) * 20);
  }
  ctx.lineTo(1320, FIELD.groundY);
  ctx.closePath();
  ctx.fill();

  repeatX(camera, 0.18, 2400, 760, 2, (x) => drawBarn(ctx, x, FIELD.groundY, pal));
  repeatX(camera, 0.42, 470, 120, 4, (x, k) => drawTree(ctx, x, k, pal, time));

  // Wheat between the fence and the road.
  repeatX(camera, 0.88, 26, 8, 54, (x, k) => {
    ctx.strokeStyle = k % 3 === 0 ? '#d99a45' : '#c3832f';
    ctx.lineWidth = 2;
    const height = 30 + (k % 5) * 6;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY - 4);
    ctx.lineTo(x - 3 + (k % 3), FIELD.groundY - 4 - height);
    ctx.stroke();
    ctx.fillStyle = '#e2a950';
    ellipse(ctx, x - 2, FIELD.groundY - 6 - height, 2.5, 7, 0.2);
  });

  repeatX(camera, 0.7, 176, 40, 9, (x) => drawFence(ctx, x, pal));
  drawGround(ctx, pal, camera);
  drawLeaves(ctx, camera, time);
}

// ------------------------------------------------------------------ the barn

function drawRafter(ctx, x) {
  ctx.fillStyle = '#2e1b10';
  ctx.fillRect(x, 0, 26, FIELD.groundY);
  ctx.fillStyle = '#432817';
  ctx.beginPath();
  ctx.moveTo(x + 26, 60);
  ctx.lineTo(x + 180, 0);
  ctx.lineTo(x + 180, 24);
  ctx.lineTo(x + 26, 84);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,200,130,0.06)';
  ctx.fillRect(x + 26, 0, 8, FIELD.groundY);
}

function drawLantern(ctx, x, y, time, k) {
  const glow = 0.8 + Math.sin(time * 2.4 + k) * 0.08;
  const gradient = ctx.createRadialGradient(x, y + 26, 4, x, y + 26, 120);
  gradient.addColorStop(0, `rgba(255,206,130,${0.3 * glow})`);
  gradient.addColorStop(1, 'rgba(255,206,130,0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(x - 120, y - 94, 240, 240);
  ctx.strokeStyle = '#2b1a10';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = '#3a2414';
  rr(ctx, x - 15, y, 30, 42, 5);
  ctx.fill();
  ctx.strokeStyle = '#241408';
  ctx.stroke();
  ctx.fillStyle = `rgba(255,216,150,${glow})`;
  rr(ctx, x - 10, y + 5, 20, 32, 3);
  ctx.fill();
}

function drawHayPile(ctx, x, base, size) {
  ctx.fillStyle = '#b9842f';
  ctx.strokeStyle = '#7d5620';
  ctx.lineWidth = 2;
  for (let index = 0; index < 3; index += 1) {
    rr(ctx, x + index * 16, base - 84 - index * 6, size - index * 28, 60, 14);
    ctx.fill();
    ctx.stroke();
  }
  ctx.strokeStyle = '#d9a34a';
  for (let index = 0; index < 5; index += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 10 + index * 14, base - 78);
    ctx.lineTo(x + 4 + index * 14, base - 30);
    ctx.stroke();
  }
}

function drawBarnStage(ctx, pal, camera, time, cache) {
  ctx.fillStyle = cachedGradient(cache, 'barn:wall', ctx, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, pal.skyTop);
    gradient.addColorStop(1, pal.skyLow);
    return gradient;
  });
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

  // Back wall planks.
  repeatX(camera, 0.22, 54, 0, 25, (x) => {
    ctx.strokeStyle = 'rgba(20,11,6,0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.groundY);
    ctx.stroke();
  });

  // The open barn door, letting the late sun in.
  repeatX(camera, 0.12, 1900, 380, 2, (x) => {
    const top = 168;
    const bottom = FIELD.groundY;
    ctx.fillStyle = '#f2b56b';
    ctx.fillRect(x, top, 240, bottom - top - 26);
    ctx.fillStyle = '#8b5a2c';
    ctx.fillRect(x, top, 22, bottom - top - 26);
    ctx.fillRect(x + 218, top, 22, bottom - top - 26);
    ctx.fillStyle = '#c98a45';
    for (let bar = 0; bar < 4; bar += 1) ctx.fillRect(x + 22, top + 44 + bar * 42, 196, 5);
    ctx.fillStyle = 'rgba(255,226,170,0.28)';
    ctx.beginPath();
    ctx.moveTo(x + 30, top + 8);
    ctx.lineTo(x + 214, top + 8);
    ctx.lineTo(x + 300, bottom);
    ctx.lineTo(x - 60, bottom);
    ctx.closePath();
    ctx.fill();
  });

  repeatX(camera, 0.3, 760, 180, 3, (x) => drawHayPile(ctx, x, FIELD.groundY - 6, 120));
  repeatX(camera, 0.5, 430, 80, 4, (x) => drawRafter(ctx, x));
  repeatX(camera, 0.58, 720, 300, 3, (x, k) => drawLantern(ctx, x, 96, time, k));

  // Floor.
  ctx.fillStyle = pal.groundDark;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = pal.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 18);
  const shift = camera % 132;
  for (let x = -shift - 132; x < FIELD.width + 132; x += 132) {
    ctx.strokeStyle = 'rgba(28,16,8,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY);
    ctx.lineTo(x + 34, FIELD.height);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(28,16,8,0.35)';
  for (let row = 0; row < 3; row += 1) {
    ctx.beginPath();
    ctx.moveTo(0, FIELD.groundY + 24 + row * 34);
    ctx.lineTo(FIELD.width, FIELD.groundY + 24 + row * 34);
    ctx.stroke();
  }

  repeatX(camera, 1, 30, 4, 46, (x, k) => {
    ctx.strokeStyle = k % 2 === 0 ? '#d9b26a' : '#b9873c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 6);
    ctx.lineTo(x + 12, FIELD.groundY + 22);
    ctx.stroke();
  });
}

// ------------------------------------------------------------------ the kitchen

function drawCabinet(ctx, x, cache) {
  ctx.fillStyle = '#b08a5c';
  ctx.strokeStyle = '#6d4c2b';
  ctx.lineWidth = 3;
  rr(ctx, x, 40, 120, 120, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c9a471';
  rr(ctx, x + 8, 48, 48, 104, 4);
  ctx.fill();
  ctx.stroke();
  rr(ctx, x + 64, 48, 48, 104, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5d3d22';
  circle(ctx, x + 28, 104, 4);
  circle(ctx, x + 92, 104, 4);
}

function drawPot(ctx, x) {
  ctx.strokeStyle = '#43403a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x, 0);
  ctx.lineTo(x, 30);
  ctx.stroke();
  ctx.strokeStyle = '#8a8175';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, 34, 14, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = '#7c8794';
  ctx.beginPath();
  ctx.ellipse(x, 72, 26, 30, 0, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#98a3ae';
  ctx.fillRect(x - 26, 64, 52, 8);
  ctx.fillStyle = '#6b7683';
  ctx.fillRect(x - 34, 60, 68, 7);
}

function drawOven(ctx, x, time, cache) {
  const base = FIELD.groundY;
  const glow = 0.82 + Math.sin(time * 9) * 0.12;

  const heat = ctx.createRadialGradient(x + 160, base - 90, 20, x + 160, base - 90, 220);
  heat.addColorStop(0, `rgba(255,150,60,${0.24 * glow})`);
  heat.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = heat;
  ctx.fillRect(x - 80, base - 320, 480, 320);

  ctx.fillStyle = '#3f3a33';
  rr(ctx, x, 250, 320, base - 250, 14);
  ctx.fill();
  ctx.strokeStyle = '#26221d';
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = '#555048';
  rr(ctx, x + 14, 264, 292, 40, 8);
  ctx.fill();
  ctx.fillStyle = '#26221d';
  for (let dial = 0; dial < 4; dial += 1) circle(ctx, x + 60 + dial * 66, 284, 9);

  // Chimney.
  ctx.fillStyle = '#4b463e';
  ctx.fillRect(x + 60, 0, 74, 250);
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.fillRect(x + 60, 0, 16, 250);

  // Mouth.
  ctx.fillStyle = '#2a1b12';
  ctx.beginPath();
  ctx.moveTo(x + 62, base - 26);
  ctx.lineTo(x + 62, base - 132);
  ctx.quadraticCurveTo(x + 160, base - 196, x + 258, base - 132);
  ctx.lineTo(x + 258, base - 26);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#1b120c';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Fire inside.
  for (let flame = 0; flame < 5; flame += 1) {
    const fx = x + 92 + flame * 33;
    const height = 30 + Math.abs(Math.sin(time * 7 + flame * 1.7)) * 40;
    ctx.fillStyle = flame % 2 === 0 ? '#ff8a2e' : '#ffc14d';
    ctx.beginPath();
    ctx.moveTo(fx - 15, base - 34);
    ctx.quadraticCurveTo(fx - 12, base - 34 - height * 0.5, fx, base - 34 - height);
    ctx.quadraticCurveTo(fx + 12, base - 34 - height * 0.5, fx + 15, base - 34);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(255,120,40,0.28)';
  ctx.fillRect(x + 70, base - 40, 180, 14);

  // Door handle and a hook with a mitt.
  ctx.fillStyle = '#d9b26a';
  rr(ctx, x + 244, base - 118, 10, 54, 5);
  ctx.fill();
  ctx.fillStyle = '#b23a2c';
  rr(ctx, x + 286, base - 210, 34, 46, 10);
  ctx.fill();
}

function drawKitchen(ctx, pal, camera, time, cache) {
  ctx.fillStyle = cachedGradient(cache, 'kitchen:wall', ctx, (c) => {
    const gradient = c.createLinearGradient(0, 0, 0, FIELD.groundY);
    gradient.addColorStop(0, '#3b3128');
    gradient.addColorStop(0.5, '#6d5c46');
    gradient.addColorStop(1, '#b49b78');
    return gradient;
  });
  ctx.fillRect(0, 0, FIELD.width, FIELD.groundY);

  // Tiled wall.
  const shift = camera * 0.3;
  ctx.strokeStyle = 'rgba(255,240,214,0.16)';
  ctx.lineWidth = 2;
  for (let x = -((shift % 88) + 88); x < FIELD.width + 88; x += 88) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, FIELD.groundY);
    ctx.stroke();
  }
  for (let y = 0; y < FIELD.groundY; y += 88) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.width, y);
    ctx.stroke();
  }
  repeatX(camera, 0.3, 88, 0, 17, (x, k) => {
    if ((k + 3) % 5 === 0) {
      ctx.fillStyle = 'rgba(120,150,120,0.12)';
      ctx.fillRect(x, 0, 88, FIELD.groundY);
    }
  });

  repeatX(camera, 0.45, 760, 60, 3, (x) => drawCabinet(ctx, x, cache));
  repeatX(camera, 0.5, 1500, 260, 2, (x) => drawOven(ctx, x, time, cache));
  repeatX(camera, 0.62, 300, 40, 7, (x) => drawPot(ctx, x));

  // Hanging rail.
  ctx.fillStyle = '#5d432c';
  ctx.fillRect(0, 42, FIELD.width, 6);

  // Checkered floor.
  const size = 62;
  const offset = ((camera % (size * 2)) + size * 2) % (size * 2);
  for (let row = 0; row < 3; row += 1) {
    for (let col = -2; col < 24; col += 1) {
      const x = col * size - offset;
      const y = FIELD.groundY + row * size;
      ctx.fillStyle = (col + row) % 2 === 0 ? '#d8c9a8' : '#a8845e';
      ctx.fillRect(x, y, size, size);
    }
  }
  ctx.fillStyle = 'rgba(60,40,24,0.25)';
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 6);
}

// ------------------------------------------------------------------ hazards

function drawHay(ctx, x, base, w, h) {
  ctx.fillStyle = '#dda94e';
  ctx.strokeStyle = '#8a5a24';
  ctx.lineWidth = 3;
  rr(ctx, x, base - h, w, h, 12);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c08a35';
  ctx.fillRect(x + w * 0.24, base - h + 6, 7, h - 12);
  ctx.fillRect(x + w * 0.68, base - h + 6, 7, h - 12);
  ctx.strokeStyle = '#e8c173';
  ctx.lineWidth = 2;
  for (let line = 0; line < 4; line += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 12 + line * 8, base - h + 14);
    ctx.lineTo(x + 26 + line * 8, base - 16);
    ctx.stroke();
  }
}

function drawPumpkin(ctx, x, base, w, h) {
  const cx = x + w / 2;
  const cy = base - h / 2;
  ctx.fillStyle = '#d97a2b';
  ctx.strokeStyle = '#8f4718';
  ctx.lineWidth = 3;
  ellipse(ctx, cx, cy, w / 2, h / 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#b85f22';
  ctx.lineWidth = 2;
  for (let rib = -1; rib <= 1; rib += 1) {
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.28, h * 0.48, 0, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx, cy, w * 0.28, h * 0.48, 0, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }
  ctx.strokeStyle = '#4d7a2f';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx, cy - h / 2 + 2);
  ctx.lineTo(cx + 6, cy - h / 2 - 10);
  ctx.stroke();
}

function drawCrate(ctx, x, base, w, h) {
  ctx.fillStyle = '#a9793f';
  ctx.strokeStyle = '#5e3c1c';
  ctx.lineWidth = 3;
  ctx.fillRect(x, base - h, w, h);
  ctx.strokeRect(x, base - h, w, h);
  ctx.strokeStyle = '#7d5426';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + 4, base - 6);
  ctx.lineTo(x + w - 4, base - h + 6);
  ctx.moveTo(x + 4, base - h + 6);
  ctx.lineTo(x + w - 4, base - 6);
  ctx.stroke();
  ctx.fillStyle = '#c9a15e';
  ctx.fillRect(x + 2, base - h + 2, w - 4, 6);
}

function drawBeam(ctx, x, base, w, h, lift) {
  const top = base - lift - h;
  ctx.strokeStyle = '#3d2817';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 22, 0);
  ctx.lineTo(x + 22, top + 6);
  ctx.moveTo(x + w - 22, 0);
  ctx.lineTo(x + w - 22, top + 6);
  ctx.stroke();
  ctx.fillStyle = '#6b4326';
  ctx.strokeStyle = '#38220f';
  ctx.lineWidth = 3;
  rr(ctx, x, top, w, h, 5);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,206,140,0.16)';
  ctx.lineWidth = 2;
  for (let line = 0; line < 3; line += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 8, top + 12 + line * 18);
    ctx.lineTo(x + w - 8, top + 12 + line * 18);
    ctx.stroke();
  }
  ctx.fillStyle = '#3a2412';
  for (let nail = 0; nail < 4; nail += 1) circle(ctx, x + 30 + nail * (w - 60) / 3, top + h / 2, 3);
  ctx.fillStyle = '#c9a15e';
  ctx.fillRect(x + w / 2 - 24, top - 4, 48, 8);
}

function drawCounter(ctx, x, base, w, h) {
  ctx.fillStyle = '#b08a5c';
  ctx.strokeStyle = '#6d4c2b';
  ctx.lineWidth = 3;
  rr(ctx, x, base - h, w, h, 6);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d6c6a4';
  ctx.fillRect(x - 6, base - h, w + 12, 12);
  ctx.strokeStyle = '#8a6a45';
  ctx.strokeRect(x - 6, base - h, w + 12, 12);
  ctx.strokeStyle = '#7d5a35';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, base - h / 2);
  ctx.lineTo(x + w, base - h / 2);
  ctx.moveTo(x + w / 2, base - h);
  ctx.lineTo(x + w / 2, base);
  ctx.stroke();
  ctx.fillStyle = '#5d3d22';
  circle(ctx, x + w / 4, base - h / 2 + 12, 4);
  circle(ctx, x + w * 0.75, base - h / 2 + 12, 4);
}

function drawFlame(ctx, x, base, w, h, time, phase) {
  ctx.fillStyle = '#3a3530';
  rr(ctx, x + 8, base - 14, w - 16, 14, 3);
  ctx.fill();
  ctx.strokeStyle = '#1d1a17';
  ctx.lineWidth = 2;
  for (let vent = 0; vent < 4; vent += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 18 + vent * 20, base - 12);
    ctx.lineTo(x + 18 + vent * 20, base - 2);
    ctx.stroke();
  }
  const glow = ctx.createRadialGradient(x + w / 2, base - 40, 8, x + w / 2, base - 40, 150);
  glow.addColorStop(0, 'rgba(255,150,50,0.3)');
  glow.addColorStop(1, 'rgba(255,150,50,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 80, base - 190, w + 160, 190);

  for (let index = 0; index < 5; index += 1) {
    const cx = x + w / 2 + (index - 2) * 19;
    const sway = Math.sin(time * 8 + phase + index) * 7;
    const height = h * (0.55 + Math.abs(Math.sin(time * 6 + index * 1.5)) * 0.24);
    ctx.fillStyle = index % 2 === 0 ? '#ff7a24' : '#ffc04a';
    ctx.beginPath();
    ctx.moveTo(cx - 17, base - 12);
    ctx.quadraticCurveTo(cx - 14 + sway, base - 12 - height * 0.55, cx + sway, base - height);
    ctx.quadraticCurveTo(cx + 14 + sway, base - 12 - height * 0.55, cx + 17, base - 12);
    ctx.closePath();
    ctx.fill();
  }
}

function drawShelf(ctx, x, base, w, h, lift) {
  const top = base - lift - h;
  ctx.strokeStyle = '#3d2817';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x + 22, 0);
  ctx.lineTo(x + 22, top);
  ctx.moveTo(x + w - 22, 0);
  ctx.lineTo(x + w - 22, top);
  ctx.stroke();
  ctx.fillStyle = '#9a6a3a';
  ctx.strokeStyle = '#5a3a1c';
  ctx.lineWidth = 3;
  rr(ctx, x, top + h - 20, w, 20, 4);
  ctx.fill();
  ctx.stroke();
  for (let jar = 0; jar < 4; jar += 1) {
    const jx = x + 30 + jar * ((w - 60) / 3);
    ctx.fillStyle = ['#c0453a', '#7d8a4b', '#d9a24a', '#8a5a8a'][jar];
    rr(ctx, jx - 13, top - 4, 26, 34, 6);
    ctx.fill();
    ctx.strokeStyle = '#4a2a14';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(jx - 8, top + 2, 5, 22);
  }
}

function drawCoverBack(ctx, cover, screenX, time) {
  const base = FIELD.groundY;
  if (cover.stage === 'barn') {
    ctx.fillStyle = '#5e3c1c';
    ctx.fillRect(screenX, base - cover.h, cover.w, cover.h);
    ctx.fillStyle = '#2a1809';
    rr(ctx, screenX + 22, base - 92, cover.w - 44, 92, 8);
    ctx.fill();
    for (let index = 0; index < 3; index += 1) {
      ctx.fillStyle = index % 2 === 0 ? '#a9793f' : '#8f6232';
      ctx.strokeStyle = '#4e3017';
      ctx.lineWidth = 2;
      rr(ctx, screenX + 10 + index * 58, base - cover.h + 10 + (index % 2) * 34, 74, 44, 5);
      ctx.fill();
      ctx.stroke();
    }
    return;
  }
  if (cover.stage === 'kitchen') {
    ctx.fillStyle = '#b08a5c';
    ctx.strokeStyle = '#6d4c2b';
    ctx.lineWidth = 3;
    rr(ctx, screenX, base - cover.h, cover.w, cover.h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#33251a';
    rr(ctx, screenX + 20, base - 96, cover.w - 40, 96, 6);
    ctx.fill();
    ctx.fillStyle = '#d6c6a4';
    ctx.fillRect(screenX - 4, base - cover.h, cover.w + 8, 14);
    ctx.strokeStyle = '#8a6a45';
    ctx.strokeRect(screenX - 4, base - cover.h, cover.w + 8, 14);
    ctx.strokeStyle = 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    for (let plate = 0; plate < 2; plate += 1) {
      ctx.beginPath();
      ctx.arc(screenX + 54 + plate * 82, base - 104, 16, 0, Math.PI);
      ctx.stroke();
    }
    return;
  }
  // Farm haystack.
  ctx.fillStyle = '#c9953c';
  ctx.strokeStyle = '#7d5620';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(screenX, base);
  ctx.quadraticCurveTo(screenX + 8, base - cover.h, screenX + cover.w / 2, base - cover.h);
  ctx.quadraticCurveTo(screenX + cover.w - 8, base - cover.h, screenX + cover.w, base);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2f1e10';
  ctx.beginPath();
  ctx.moveTo(screenX + 34, base);
  ctx.lineTo(screenX + 44, base - 92);
  ctx.quadraticCurveTo(screenX + cover.w / 2, base - 118, screenX + cover.w - 44, base - 92);
  ctx.lineTo(screenX + cover.w - 34, base);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#e2b45c';
  ctx.lineWidth = 2;
  for (let strand = 0; strand < 7; strand += 1) {
    ctx.beginPath();
    ctx.moveTo(screenX + 16 + strand * 24, base - 20);
    ctx.lineTo(screenX + 8 + strand * 24, base - cover.h + 18);
    ctx.stroke();
  }
}

function drawCoverFront(ctx, cover, screenX) {
  const base = FIELD.groundY;
  ctx.save();
  if (cover.stage === 'barn') {
    ctx.fillStyle = '#8f6232';
    ctx.strokeStyle = '#4e3017';
    ctx.lineWidth = 3;
    rr(ctx, screenX + 4, base - 70, cover.w - 8, 70, 5);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#6b4622';
    ctx.beginPath();
    ctx.moveTo(screenX + 10, base - 6);
    ctx.lineTo(screenX + cover.w - 10, base - 64);
    ctx.stroke();
  } else if (cover.stage === 'kitchen') {
    ctx.fillStyle = '#b08a5c';
    ctx.strokeStyle = '#6d4c2b';
    ctx.lineWidth = 3;
    rr(ctx, screenX + 8, base - 84, cover.w - 16, 84, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(screenX + 8, base - 84, cover.w - 16, 6);
    ctx.fillStyle = '#d6c6a4';
    ctx.fillRect(screenX - 4, base - 92, cover.w + 8, 10);
  } else {
    ctx.fillStyle = '#d9a94c';
    ctx.strokeStyle = '#7d5620';
    ctx.lineWidth = 3;
    rr(ctx, screenX + 6, base - 74, cover.w - 12, 74, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#c08a35';
    ctx.fillRect(screenX + 34, base - 66, 7, 58);
    ctx.fillRect(screenX + cover.w - 48, base - 66, 7, 58);
  }
  ctx.restore();
}

function drawKnife(ctx, x, y, w, h, time) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.globalAlpha = 0.35;
  ctx.strokeStyle = '#fff0d0';
  ctx.lineWidth = 3;
  for (let streak = 0; streak < 3; streak += 1) {
    ctx.beginPath();
    ctx.moveTo(-w / 2 - 20 - streak * 14, -14 + streak * 12);
    ctx.lineTo(-w / 2 - 52 - streak * 14, -14 + streak * 12);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.rotate(-0.06);
  ctx.fillStyle = '#8f3a23';
  ctx.strokeStyle = '#4c1e12';
  ctx.lineWidth = 2;
  rr(ctx, -w / 2, -8, 22, 16, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d7dde3';
  ctx.strokeStyle = '#6d747c';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 20, -h / 2 + 8);
  ctx.lineTo(w / 2 - 4, 0);
  ctx.lineTo(-w / 2 + 20, h / 2 - 8);
  ctx.lineTo(-w / 2 + 12, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 26, -h / 2 + 12);
  ctx.lineTo(w / 2 - 16, -2);
  ctx.stroke();
  ctx.restore();
}

// ------------------------------------------------------------------ the turkey

function drawTurkeyLeg(ctx, hipX, hipY, swing, airborne, ducking) {
  ctx.strokeStyle = TURKEY.leg;
  ctx.lineWidth = ducking ? 7 : 6;
  ctx.lineCap = 'round';
  const kneeX = hipX + swing * (ducking ? 10 : 17);
  const kneeY = hipY + (ducking ? 6 : 14);
  const footX = hipX + swing * (ducking ? 18 : 28);
  const footY = airborne ? -12 + Math.abs(swing) * 4 : 0;
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(kneeX, kneeY);
  ctx.lineTo(footX, footY);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(footX, footY);
  ctx.lineTo(footX + 14, footY);
  ctx.stroke();
}

function drawTurkey(ctx, cx, feet, scale, pose, time) {
  const ducking = Boolean(pose.ducking);
  const airborne = Boolean(pose.airborne);
  const stunned = (pose.stun ?? 0) > 0;
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';

  ctx.globalAlpha = airborne ? 0.12 : 0.22;
  ctx.fillStyle = '#1a0d05';
  ellipse(ctx, 0, 2, airborne ? 30 : 44, airborne ? 6 : 9);
  ctx.globalAlpha = 1;

  if (stunned) ctx.rotate(Math.sin(time * 45) * 0.05);

  const bodyY = ducking ? -32 : -58;
  const bodyRX = ducking ? 44 : 37;
  const bodyRY = ducking ? 23 : 33;

  // Tail fan.
  for (let index = 0; index < 5; index += 1) {
    const angle = -2.46 + index * 0.26 + (ducking ? 0.1 : 0);
    ctx.save();
    ctx.translate(-20, ducking ? -40 : -60);
    ctx.rotate(angle);
    ctx.fillStyle = TURKEY.tail[index];
    ctx.strokeStyle = TURKEY.bodyDark;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(26, 0, 25, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Legs.
  const swing = airborne ? 0.28 : Math.sin(pose.phase ?? 0) * 0.55;
  drawTurkeyLeg(ctx, -9, bodyY + bodyRY - 4, swing, airborne, ducking);
  drawTurkeyLeg(ctx, 11, bodyY + bodyRY - 4, -swing, airborne, ducking);

  // Body and breast.
  ctx.fillStyle = TURKEY.body;
  ctx.strokeStyle = TURKEY.bodyDark;
  ctx.lineWidth = 3;
  ellipse(ctx, 0, bodyY, bodyRX, bodyRY);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = TURKEY.breast;
  ctx.beginPath();
  ctx.ellipse(ducking ? 14 : 8, bodyY + (ducking ? 4 : 6), bodyRX * 0.55, bodyRY * 0.62, 0.08, 0, Math.PI * 2);
  ctx.fill();

  // Wing.
  ctx.fillStyle = TURKEY.wing;
  ctx.strokeStyle = TURKEY.bodyDark;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(-5, bodyY + 1, ducking ? 24 : 20, ducking ? 14 : 16, -0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = 'rgba(230,178,120,0.35)';
  ctx.lineWidth = 2;
  for (let feather = 0; feather < 3; feather += 1) {
    ctx.beginPath();
    ctx.ellipse(-7 + feather * 3, bodyY + 2, 13, 5, -0.22, Math.PI * 0.2, Math.PI * 1.3);
    ctx.stroke();
  }

  // Neck, head, wattle, beak.
  const headX = ducking ? 58 : 43;
  const headY = ducking ? bodyY - 8 : -96;
  ctx.strokeStyle = TURKEY.neck;
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(ducking ? 26 : 20, bodyY - 8);
  ctx.quadraticCurveTo(ducking ? 48 : 34, ducking ? bodyY - 6 : -84, headX, headY);
  ctx.stroke();

  ctx.fillStyle = TURKEY.head;
  ctx.strokeStyle = TURKEY.bodyDark;
  ctx.lineWidth = 3;
  circle(ctx, headX, headY, 12);
  ctx.stroke();

  ctx.fillStyle = TURKEY.beak;
  ctx.beginPath();
  ctx.moveTo(headX + 9, headY - 4);
  ctx.lineTo(headX + 23, headY + 1);
  ctx.lineTo(headX + 9, headY + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8a4a1a';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.strokeStyle = '#c93a2b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(headX + 11, headY - 5);
  ctx.quadraticCurveTo(headX + 18, headY - 13, headX + 15, headY - 17);
  ctx.stroke();

  ctx.fillStyle = TURKEY.wattle;
  ctx.beginPath();
  ctx.ellipse(headX + 3, headY + 13, 5, 9, 0.1, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#24150a';
  circle(ctx, headX + 4, headY - 3, 2.7);
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  circle(ctx, headX + 5, headY - 4, 0.9);
  ctx.restore();
}

// ------------------------------------------------------------------ the farmer

function farmerLeg(ctx, hipX, hipY, swing) {
  const kneeY = hipY + 34;
  const footX = hipX + swing * 26;
  ctx.strokeStyle = FARMER.overalls;
  ctx.lineWidth = 15;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hipX, hipY);
  ctx.lineTo(hipX + swing * 8, kneeY);
  ctx.lineTo(footX, -10);
  ctx.stroke();
  ctx.fillStyle = FARMER.boots;
  ctx.strokeStyle = '#241608';
  ctx.lineWidth = 2;
  rr(ctx, footX - 10, -14, 30, 14, 5);
  ctx.fill();
  ctx.stroke();
}

function drawPitchfork(ctx, x, y, angle, length) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = FARMER.wood;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(length, 0);
  ctx.stroke();
  ctx.strokeStyle = FARMER.steel;
  ctx.lineWidth = 4;
  for (let tine = -1; tine <= 1; tine += 1) {
    ctx.beginPath();
    ctx.moveTo(length, 0);
    ctx.lineTo(length + 30, tine * 11);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFarmer(ctx, cx, feet, scale, pose, time, name = 'chase') {
  ctx.save();
  ctx.translate(cx, feet);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#140a04';
  ellipse(ctx, 0, 2, 42, 8);
  ctx.globalAlpha = 1;

  const anim = pose.anim ?? 0;
  const lunge = name === 'lunge';
  const warn = name === 'warn';
  const grab = name === 'grab';
  const throwing = name === 'throw';
  const searching = name === 'search';
  const lean = lunge || grab ? -0.07 : warn ? 0.04 : 0;
  ctx.rotate(lean);
  const swing = Math.sin(anim) * 0.42;

  farmerLeg(ctx, -9, -76, swing);
  farmerLeg(ctx, 10, -76, -swing);

  // Torso: red plaid shirt and blue overalls.
  ctx.fillStyle = FARMER.shirt;
  ctx.strokeStyle = '#6d241b';
  ctx.lineWidth = 3;
  rr(ctx, -29, -140, 58, 70, 14);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = FARMER.plaid;
  ctx.lineWidth = 2;
  for (let line = 0; line < 3; line += 1) {
    ctx.beginPath();
    ctx.moveTo(-26, -128 + line * 18);
    ctx.lineTo(26, -128 + line * 18);
    ctx.stroke();
  }
  for (let line = 0; line < 2; line += 1) {
    ctx.beginPath();
    ctx.moveTo(-16 + line * 30, -138);
    ctx.lineTo(-16 + line * 30, -72);
    ctx.stroke();
  }

  ctx.fillStyle = FARMER.overalls;
  ctx.strokeStyle = FARMER.overallsDark;
  ctx.lineWidth = 3;
  rr(ctx, -24, -98, 48, 30, 8);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = FARMER.overalls;
  ctx.fillRect(-22, -142, 9, 48);
  ctx.fillRect(13, -142, 9, 48);
  ctx.fillStyle = '#d9b26a';
  ctx.fillRect(-22, -114, 9, 7);
  ctx.fillRect(13, -114, 9, 7);

  // Arms.
  const armSwing = Math.sin(anim + Math.PI) * 0.3;
  ctx.strokeStyle = FARMER.shirt;
  ctx.lineWidth = 12;
  ctx.lineCap = 'round';
  if (grab) {
    ctx.beginPath();
    ctx.moveTo(-14, -128);
    ctx.lineTo(-46, -112);
    ctx.moveTo(14, -128);
    ctx.lineTo(48, -112);
    ctx.stroke();
    ctx.fillStyle = FARMER.skin;
    circle(ctx, -48, -110, 8);
    circle(ctx, 50, -110, 8);
  } else if (lunge) {
    ctx.beginPath();
    ctx.moveTo(-14, -126);
    ctx.lineTo(-34, -96);
    ctx.moveTo(14, -126);
    ctx.lineTo(48, -104);
    ctx.stroke();
    ctx.fillStyle = FARMER.skin;
    circle(ctx, -36, -94, 8);
    circle(ctx, 50, -102, 8);
  } else if (throwing) {
    ctx.beginPath();
    ctx.moveTo(-14, -126);
    ctx.lineTo(-30, -102 + armSwing * 12);
    ctx.moveTo(14, -126);
    ctx.lineTo(38, -168);
    ctx.stroke();
    ctx.fillStyle = FARMER.skin;
    circle(ctx, -32, -100 + armSwing * 12, 8);
    circle(ctx, 40, -170, 8);
    // Knife in the raised hand.
    ctx.fillStyle = '#8f3a23';
    rr(ctx, 32, -182, 14, 8, 2);
    ctx.fill();
    ctx.fillStyle = '#d7dde3';
    ctx.strokeStyle = '#6d747c';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(46, -184);
    ctx.lineTo(72, -178);
    ctx.lineTo(46, -172);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-14, -126);
    ctx.lineTo(-32, -98 + armSwing * 14);
    ctx.moveTo(14, -126);
    ctx.lineTo(34, -100 - armSwing * 14);
    ctx.stroke();
    ctx.fillStyle = FARMER.skin;
    circle(ctx, -34, -96 + armSwing * 14, 8);
    circle(ctx, 36, -98 - armSwing * 14, 8);
  }

  // Head.
  const headX = searching ? -4 : warn ? 4 : 2;
  ctx.fillStyle = FARMER.skin;
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = 3;
  circle(ctx, headX, -158, 18);
  ctx.stroke();
  ctx.fillStyle = FARMER.stubble;
  ctx.beginPath();
  ctx.ellipse(headX + 2, -150, 13, 10, 0, 0, Math.PI);
  ctx.fill();
  ctx.fillStyle = FARMER.skin;
  ctx.beginPath();
  ctx.ellipse(headX + 16, -157, 7, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes and brows.
  ctx.fillStyle = '#20140c';
  const eyeX = headX + (searching ? 2 : 6);
  circle(ctx, eyeX, -161, 2.6);
  circle(ctx, eyeX + 11, -161, 2.4);
  ctx.strokeStyle = '#4a2a16';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(eyeX - 4, -168);
  ctx.lineTo(eyeX + 3, -166);
  ctx.moveTo(eyeX + 8, -166);
  ctx.lineTo(eyeX + 15, -168);
  ctx.stroke();

  // Nose and mouth.
  ctx.fillStyle = '#d99b6f';
  ctx.beginPath();
  ctx.moveTo(headX + 20, -158);
  ctx.lineTo(headX + 28, -154);
  ctx.lineTo(headX + 18, -151);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#5a2a1a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  if (warn || lunge || throwing || grab) {
    ellipse(ctx, headX + 12, -142, 6, 7);
    ctx.fillStyle = '#5a1a12';
    ctx.fill();
  } else {
    ctx.moveTo(headX + 6, -144);
    ctx.lineTo(headX + 18, -146);
    ctx.stroke();
  }

  // Straw hat.
  ctx.fillStyle = FARMER.hat;
  ctx.strokeStyle = '#6e4c22';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(headX + 2, -172, 32, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(headX - 16, -172);
  ctx.quadraticCurveTo(headX - 14, -198, headX + 2, -198);
  ctx.quadraticCurveTo(headX + 18, -198, headX + 20, -172);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = FARMER.hatDark;
  ctx.fillRect(headX - 15, -181, 36, 7);

  // Pitchfork.
  if (!throwing) {
    const forkAngle = lunge || grab ? -0.34 : -1.35;
    const forkY = lunge || grab ? -104 : -100;
    drawPitchfork(ctx, lunge || grab ? 48 : 38, forkY, forkAngle, lunge || grab ? 78 : 104);
  } else {
    drawPitchfork(ctx, -32, -100, -1.35, 90);
  }

  ctx.restore();
}

function drawSpeech(ctx, x, y, text) {
  ctx.save();
  ctx.font = `800 15px ${FONT}`;
  const width = ctx.measureText(text).width + 26;
  const left = x - width / 2;
  ctx.fillStyle = '#ffeecb';
  ctx.strokeStyle = '#5a2a16';
  ctx.lineWidth = 3;
  rr(ctx, left, y - 34, width, 34, 10);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 7, y);
  ctx.lineTo(x + 7, y);
  ctx.lineTo(x, y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#4a2414';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, x, y - 12);
  ctx.restore();
}

// ------------------------------------------------------------------ scene assembly

function drawStage(ctx, stage, camera, time, cache) {
  if (stage.id === 'barn') drawBarnStage(ctx, stage.palette, camera, time, cache);
  else if (stage.id === 'kitchen') drawKitchen(ctx, stage.palette, camera, time, cache);
  else drawFarm(ctx, stage.palette, camera, time, cache);
}

function drawCoversBack(ctx, state, camera) {
  for (let index = 0; index < state.obstacles.length; index += 1) {
    const cover = state.obstacles[index];
    if (cover.kind !== 'cover') continue;
    const x = cover.x - camera;
    if (x < -300 || x > FIELD.width + 300) continue;
    cover.stage = STAGES[state.stageIndex].id;
    drawCoverBack(ctx, cover, x, state.time);
  }
}

function drawHazards(ctx, state, camera) {
  const base = FIELD.groundY;
  for (let index = 0; index < state.obstacles.length; index += 1) {
    const hazard = state.obstacles[index];
    if (hazard.kind === 'cover') continue;
    const x = hazard.x - camera;
    if (x < -320 || x > FIELD.width + 320) continue;
    if (hazard.type === 'hay') drawHay(ctx, x, base, hazard.w, hazard.h);
    else if (hazard.type === 'pumpkin') drawPumpkin(ctx, x, base, hazard.w, hazard.h);
    else if (hazard.type === 'crate') drawCrate(ctx, x, base, hazard.w, hazard.h);
    else if (hazard.type === 'beam') drawBeam(ctx, x, base, hazard.w, hazard.h, hazard.lift);
    else if (hazard.type === 'counter') drawCounter(ctx, x, base, hazard.w, hazard.h);
    else if (hazard.type === 'flame') drawFlame(ctx, x, base, hazard.w, hazard.h, state.time, hazard.phase);
    else if (hazard.type === 'shelf') drawShelf(ctx, x, base, hazard.w, hazard.h, hazard.lift);
  }
  for (let index = 0; index < state.knives.length; index += 1) {
    const knife = state.knives[index];
    const x = knife.x - camera;
    if (x < -220 || x > FIELD.width + 220) continue;
    drawKnife(ctx, x, knife.y, knife.w, knife.h, state.time);
  }
}

function drawCoverFronts(ctx, state, camera) {
  const left = FIELD.playerX;
  for (let index = 0; index < state.obstacles.length; index += 1) {
    const cover = state.obstacles[index];
    if (cover.kind !== 'cover') continue;
    const x = cover.x - camera;
    if (x > left + PLAYER.width || x + cover.w < left) continue;
    if (state.hidden) {
      drawCoverFront(ctx, cover, x);
    } else {
      ctx.save();
      ctx.globalAlpha = 0.55;
      drawCoverFront(ctx, cover, x);
      ctx.restore();
    }
  }
}

function drawParticles(ctx, state, camera) {
  for (let index = 0; index < state.particles.length; index += 1) {
    const p = state.particles[index];
    const x = p.x - camera;
    const alpha = Math.max(0, p.life / p.max);
    ctx.save();
    ctx.globalAlpha = alpha * 0.75;
    if (p.kind === 'feather') {
      ctx.translate(x, p.y);
      ctx.rotate(p.life * 8);
      ctx.fillStyle = index % 2 === 0 ? '#d9b26a' : '#f0e2c4';
      ellipse(ctx, 0, 0, p.size, p.size * 0.45);
    } else {
      ctx.fillStyle = '#d9b26a';
      circle(ctx, x, p.y, p.size * alpha);
    }
    ctx.restore();
  }
}

function drawCharacters(ctx, state) {
  const turkey = state.turkey;
  const farmerX = FIELD.playerX - state.gap - 52;
  drawFarmer(ctx, farmerX, FIELD.groundY, 1, { anim: state.farmer.anim }, state.time, state.farmer.pose);
  drawTurkey(
    ctx,
    FIELD.playerX + PLAYER.width / 2,
    turkey.feet,
    1,
    { ducking: turkey.ducking, airborne: !turkey.onGround, stun: turkey.stun, phase: turkey.phase },
    state.time,
  );
  if (state.spotted > 0) drawSpeech(ctx, farmerX + 6, FIELD.groundY - 222, 'GIT BACK HERE!');
  else if (state.hidden) drawSpeech(ctx, farmerX + 6, FIELD.groundY - 222, 'WHERE’D HE GO?');
}

function drawTitleScene(ctx, time) {
  const bob = Math.abs(Math.sin(time * 1.7)) * 4;
  drawFarmer(ctx, 650, FIELD.groundY, 1.45, { anim: time * 5 }, time, 'lunge');
  drawTurkey(ctx, 880, FIELD.groundY - bob, 1.9, { ducking: false, airborne: false, phase: time * 6 }, time);
  drawKnife(ctx, 762, 430 + Math.sin(time * 2) * 5, 88, 62, time);
  ctx.save();
  ctx.globalAlpha = 0.9;
  for (let index = 0; index < 5; index += 1) {
    ctx.fillStyle = index % 2 === 0 ? '#f0e2c4' : '#d9b26a';
    ellipse(ctx, 604 + index * 26, 590 - Math.sin(time + index) * 18, 7, 3, index);
  }
  ctx.restore();
}

function drawVignette(ctx, state, screen) {
  const edge = ctx.createRadialGradient(640, 360, 420, 640, 360, 820);
  edge.addColorStop(0, 'rgba(0,0,0,0)');
  edge.addColorStop(1, 'rgba(20,8,2,0.34)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  if (screen === SCREEN.PLAY && state.gap < 100) {
    const alpha = (1 - state.gap / 100) * (0.18 + Math.sin(state.time * 8) * 0.05);
    ctx.fillStyle = `rgba(210,50,28,${Math.max(0, alpha)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (state.flash > 0) {
    ctx.fillStyle = `rgba(226,62,38,${state.flash * 0.28})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const view = { size: 1, x: 0, y: 0 };
  const cache = new Map();
  const art = {
    turkey: (c, cx, feet, scale, pose) => drawTurkey(c, cx, feet, scale, pose, 0),
    farmer: (c, cx, feet, scale, pose) => drawFarmer(c, cx, feet, scale, pose, 0, pose.pose),
  };

  function layout() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    view.size = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.size) / 2;
    view.y = (height - FIELD.height * view.size) / 2;
  }

  function draw(state, screen, best) {
    layout();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#160d08';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(view.size, 0, 0, view.size, view.x, view.y);
    ctx.lineJoin = 'round';

    const stage = STAGES[state.stageIndex];
    const camera = screen === SCREEN.TITLE ? 3600 : state.distance - FIELD.playerX;
    const shaking = state.shake > 0 && screen === SCREEN.PLAY;
    ctx.save();
    if (shaking) {
      ctx.translate(Math.sin(state.time * 91) * state.shake, Math.cos(state.time * 77) * state.shake * 0.6);
    }
    drawStage(ctx, stage, camera, state.time, cache);
    if (screen === SCREEN.TITLE) {
      drawTitleScene(ctx, state.time);
    } else {
      drawCoversBack(ctx, state, camera);
      drawHazards(ctx, state, camera);
      drawCharacters(ctx, state);
      drawParticles(ctx, state, camera);
      drawCoverFronts(ctx, state, camera);
    }
    ctx.restore();

    drawVignette(ctx, state, screen);

    if (screen === SCREEN.TITLE) {
      drawTitle(ctx, state, best);
    } else {
      if (screen !== SCREEN.END) drawHud(ctx, state, best);
      if (screen === SCREEN.PAUSED) drawPause(ctx, state);
      if (screen === SCREEN.END) drawEnd(ctx, state, best, art);
    }
    if (screen === SCREEN.PLAY) {
      drawAlerts(ctx, state);
      drawBanner(ctx, state);
    }
  }

  return { draw, layout };
}
