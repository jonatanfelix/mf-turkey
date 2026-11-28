// HUD and menus: score, stage progress, the chase meter, the alert banners, and the title,
// pause and end screens. It draws only; main.js owns the screens and render.js owns the scene.
// The title and end panels take an `art` object from render.js so the real turkey and farmer
// sprites appear in them instead of a second set of drawings.
import { CHASE, FIELD, FONT, PAL, STAGES } from './config.js';

const format = (n) => Math.max(0, Math.round(n)).toLocaleString('en-US');

function setFont(ctx, size, weight = '800') {
  ctx.font = `${weight} ${size}px ${FONT}`;
}

function write(ctx, value, x, y, size, color, align = 'left', weight = '800') {
  setFont(ctx, size, weight);
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(value, x, y);
}

function spaced(ctx, value, x, y, size, color, gap, align = 'left') {
  ctx.save();
  ctx.letterSpacing = `${gap}px`;
  write(ctx, value, x, y, size, color, align);
  ctx.restore();
}

function card(ctx, x, y, w, h, radius = 16, fill = PAL.panel) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.strokeStyle = PAL.line;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function pill(ctx, x, y, w, h, fill, border) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = fill;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function bar(ctx, x, y, w, h, ratio, color, track = 'rgba(255,244,220,0.14)') {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fillStyle = track;
  ctx.fill();
  const filled = Math.max(0, Math.min(1, ratio)) * w;
  if (filled > 1) {
    ctx.beginPath();
    ctx.roundRect(x, y, filled, h, h / 2);
    ctx.fillStyle = color;
    ctx.fill();
  }
}

/** The score, stage meter and chase meter while running. */
export function drawHud(ctx, state, best) {
  const stage = STAGES[state.stageIndex];
  const stageLength = stage.length * 10;
  const progress = Math.max(0, Math.min(1, (state.distance - state.stageStart) / stageLength));
  const stageMeters = Math.floor((state.distance - state.stageStart) / 10);
  const gapMeters = Math.max(0, Math.round(state.gap / 10));
  const danger = state.gap < 90;

  card(ctx, 24, 20, 300, 92);
  spaced(ctx, 'SCORE', 46, 47, 13, PAL.muted, 3);
  write(ctx, format(state.score), 46, 88, 40, PAL.text);
  ctx.strokeStyle = PAL.line;
  ctx.beginPath();
  ctx.moveTo(214, 38);
  ctx.lineTo(214, 96);
  ctx.stroke();
  spaced(ctx, 'BEST', 300, 47, 12, PAL.muted, 2, 'right');
  write(ctx, format(best), 300, 76, 20, PAL.best, 'right');

  card(ctx, 470, 20, 340, 78);
  write(ctx, `STAGE ${state.stageIndex + 1} · ${stage.short}`, 494, 50, 16, PAL.text);
  write(ctx, `${stageMeters} / ${stage.length} m`, 786, 50, 13, PAL.muted, 'right', '600');
  bar(ctx, 494, 62, 292, 10, progress, PAL.accent);
  const markX = 494 + Math.min(1, progress) * 292;
  ctx.beginPath();
  ctx.arc(markX, 67, 6, 0, Math.PI * 2);
  ctx.fillStyle = '#fff0cf';
  ctx.fill();

  card(ctx, 956, 20, 300, 92);
  spaced(ctx, 'FARMER', 976, 46, 12, PAL.muted, 2);
  const status = state.hidden
    ? 'SEARCHING…'
    : state.spotted > 0
      ? 'LUNGE!'
      : state.knifeWarn > 0
        ? 'THROWING!'
        : danger
          ? 'CLOSING FAST'
          : 'CHASING';
  write(ctx, status, 976, 68, 13, state.hidden ? PAL.good : danger || state.spotted > 0 ? PAL.danger : PAL.accent, 'left', '700');
  write(ctx, `${gapMeters} m`, 1236, 68, 30, danger ? PAL.danger : PAL.text, 'right');
  bar(ctx, 976, 84, 260, 8, 1 - state.gap / CHASE.max, danger ? PAL.danger : PAL.accent);
  const catchX = 976 + (1 - CHASE.caught / CHASE.max) * 260;
  ctx.fillStyle = PAL.danger;
  ctx.fillRect(catchX, 80, 2, 16);

  card(ctx, 24, 628, 300, 70);
  spaced(ctx, 'DODGES', 46, 654, 12, PAL.muted, 2);
  write(ctx, format(state.dodges), 46, 686, 26, PAL.text);
  spaced(ctx, 'HITS', 190, 654, 12, PAL.muted, 2);
  write(ctx, format(state.hits), 190, 686, 26, state.hits > 0 ? PAL.danger : PAL.text);

  write(ctx, `${state.muted ? 'M SOUND OFF' : 'M SOUND ON'} · P PAUSE`, 1256, 700, 12, PAL.dim, 'right', '700');

  if (state.hidden) {
    pill(ctx, 520, 132, 240, 36, 'rgba(20,60,30,0.72)', 'rgba(155,212,124,0.7)');
    write(ctx, 'HIDDEN — HE LOST YOU', 640, 156, 14, PAL.good, 'center');
  }

  if (state.stageIndex === 0 && state.distance < 1700) {
    pill(ctx, 478, 640, 324, 42, 'rgba(26,15,10,0.6)', PAL.line);
    write(ctx, '↑ JUMP   ·   ↓ DUCK & HIDE', 640, 667, 15, PAL.muted, 'center', '700');
  }
}

/** The red SPOTTED / amber KNIFE alert, above the runner. */
export function drawAlerts(ctx, state) {
  if (state.spotted > 0) {
    const alpha = Math.min(1, state.spotted * 2.4);
    const shake = Math.sin(state.time * 46) * 3;
    ctx.save();
    ctx.globalAlpha = alpha;
    setFont(ctx, 52);
    ctx.textAlign = 'center';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(35,10,6,0.8)';
    ctx.strokeText('SPOTTED!', 640 + shake, 258);
    ctx.fillStyle = PAL.danger;
    ctx.fillText('SPOTTED!', 640 + shake, 258);
    write(ctx, 'he is closing in — do not stumble', 640, 290, 17, '#ffd9c8', 'center', '700');
    ctx.restore();
  } else if (state.knifeWarn > 0) {
    const alpha = Math.min(1, state.knifeWarn * 3);
    ctx.save();
    ctx.globalAlpha = alpha;
    write(ctx, 'KNIFE INCOMING', 640, 252, 42, PAL.accent, 'center');
    write(ctx, 'DUCK!', 640, 286, 22, '#ffe6bb', 'center', '700');
    ctx.restore();
  }
}

/** The stage-change band. */
export function drawBanner(ctx, state) {
  if (state.banner <= 0) return;
  const alpha = Math.min(1, state.banner * 1.4);
  ctx.save();
  ctx.globalAlpha = alpha;
  const grad = ctx.createLinearGradient(0, 0, FIELD.width, 0);
  grad.addColorStop(0, 'rgba(16,8,5,0)');
  grad.addColorStop(0.18, 'rgba(16,8,5,0.78)');
  grad.addColorStop(0.82, 'rgba(16,8,5,0.78)');
  grad.addColorStop(1, 'rgba(16,8,5,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 122, FIELD.width, 122);
  write(ctx, state.bannerTitle, 640, 186, 50, PAL.text, 'center');
  write(ctx, state.bannerSub, 640, 222, 19, PAL.accent, 'center', '600');
  ctx.restore();
}

/** Title screen: logo, tagline and the start prompt over the farm scene render drew. */
export function drawTitle(ctx, state, best) {
  const grad = ctx.createLinearGradient(0, 0, 0, 340);
  grad.addColorStop(0, 'rgba(24,11,5,0.6)');
  grad.addColorStop(0.55, 'rgba(24,11,5,0.2)');
  grad.addColorStop(1, 'rgba(24,11,5,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, 340);

  spaced(ctx, 'A THANKSGIVING ESCAPE', 640, 92, 18, PAL.accent, 7, 'center');

  ctx.save();
  setFont(ctx, 116);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 14;
  ctx.strokeStyle = '#4a2210';
  ctx.strokeText('TURKEY RUN', 640, 218);
  ctx.fillStyle = '#ffe8bd';
  ctx.fillText('TURKEY RUN', 640, 218);
  ctx.restore();

  write(ctx, 'OUTRUN THE FARMER. OUTWIT THE OVEN.', 640, 262, 23, '#ffe0b0', 'center', '700');

  pill(ctx, 1072, 26, 184, 46, 'rgba(26,15,10,0.72)', PAL.line);
  spaced(ctx, 'BEST', 1090, 46, 11, PAL.muted, 2);
  write(ctx, format(best), 1238, 60, 22, PAL.best, 'right');

  card(ctx, 274, 606, 732, 102, 20);
  write(ctx, 'SPACE / ENTER — START RUNNING', 640, 646, 25, PAL.accent, 'center');
  write(ctx, '↑ / SPACE jump  ·  ↓ duck & hide  ·  P pause  ·  M sound', 640, 674, 15, PAL.muted, 'center', '600');
  write(ctx, '1 FARMYARD   →   2 BARN   →   3 KITCHEN', 640, 698, 12, PAL.dim, 'center', '700');
}

/** Pause card. */
export function drawPause(ctx, state) {
  ctx.fillStyle = 'rgba(12,6,3,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  card(ctx, 420, 214, 440, 300, 22);
  write(ctx, 'PAUSED', 640, 292, 58, PAL.text, 'center');
  write(ctx, 'The farmer waits. So does the oven.', 640, 332, 17, PAL.muted, 'center', '600');
  ctx.strokeStyle = PAL.line;
  ctx.beginPath();
  ctx.moveTo(470, 362);
  ctx.lineTo(810, 362);
  ctx.stroke();
  write(ctx, '↑ jump   ·   ↓ duck & hide', 640, 396, 16, PAL.muted, 'center', '600');
  write(ctx, 'SPACE / P — RESUME', 640, 448, 24, PAL.accent, 'center');
  write(ctx, 'M — sound on / off', 640, 484, 14, PAL.dim, 'center', '600');
}

/** End screen: caught, or escaped, with the run's numbers and the restart prompt. */
export function drawEnd(ctx, state, best, art) {
  const won = state.won;
  ctx.fillStyle = 'rgba(10,5,2,0.55)';
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  const halo = ctx.createRadialGradient(640, 320, 60, 640, 320, 560);
  halo.addColorStop(0, won ? 'rgba(150,200,110,0.12)' : 'rgba(236,96,54,0.16)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  card(ctx, 228, 92, 824, 528, 26, '#2a1a12');

  const title = won ? 'ESCAPED!' : 'CAUGHT!';
  const titleColor = won ? PAL.good : PAL.danger;
  ctx.save();
  setFont(ctx, 82);
  ctx.textAlign = 'center';
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(24,10,5,0.95)';
  ctx.strokeText(title, 640, 190);
  ctx.fillStyle = titleColor;
  ctx.fillText(title, 640, 190);
  ctx.restore();
  write(ctx, won ? 'The farmer is having tofurkey this year.' : 'Carved, basted, and on the table in twenty minutes.', 640, 228, 19, '#ffe6c4', 'center', '600');

  ctx.strokeStyle = won ? 'rgba(155,212,124,0.5)' : 'rgba(239,75,50,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(430, 248);
  ctx.lineTo(850, 248);
  ctx.stroke();

  // Art panel: the turkey on a platter (caught) or free with its suitcase (escaped).
  cardinal(ctx, 274, 258, 316, 250);
  if (won) {
    ctx.save();
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.arc(520, 320, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    art.turkey(ctx, 420, 492, 1.25, { phase: 1.1, ducking: false, airborne: false }, state.time);
    ctx.fillStyle = '#7a4a26';
    ctx.strokeStyle = '#4a2a14';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(486, 452, 54, 38, 6);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#c9a15e';
    ctx.beginPath();
    ctx.arc(513, 452, 12, Math.PI, 0);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#d9c9a8';
    ctx.strokeStyle = '#8a6a45';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(432, 492, 138, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.translate(432, 492);
    ctx.rotate(-0.12);
    art.turkey(ctx, 0, -8, 1.05, { phase: 0, ducking: true, airborne: false }, state.time);
    ctx.restore();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(352, 470, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a8a3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(352, 458);
    ctx.lineTo(358, 446);
    ctx.stroke();
  }
  write(ctx, won ? 'FREEDOM' : 'THANKSGIVING DINNER', 432, 522, 13, won ? PAL.good : PAL.muted, 'center', '700');

  const rows = [
    ['SCORE', format(state.score)],
    ['DISTANCE', `${format(state.meters)} m`],
    ['DODGES', format(state.dodges)],
    ['HITS', format(state.hits)],
    ['REACHED', STAGES[state.stageIndex].short],
    ['BEST', format(best)],
  ];
  ctx.strokeStyle = PAL.line;
  ctx.beginPath();
  ctx.moveTo(620, 278);
  ctx.lineTo(620, 508);
  ctx.stroke();
  for (let index = 0; index < rows.length; index += 1) {
    const y = 306 + index * 36;
    spaced(ctx, rows[index][0], 650, y, 12, PAL.muted, 2);
    write(ctx, rows[index][1], 1004, y, 22, index === 0 ? PAL.accent : PAL.text, 'right');
  }
  if (state.score >= best && state.score > 0) {
    pill(ctx, 650, 512, 132, 30, 'rgba(255,191,94,0.16)', 'rgba(255,191,94,0.6)');
    write(ctx, 'NEW BEST!', 716, 532, 13, PAL.best, 'center');
  }

  pill(ctx, 412, 566, 456, 50, 'rgba(255,191,94,0.12)', 'rgba(255,191,94,0.55)');
  write(ctx, 'SPACE / ENTER — RUN AGAIN', 640, 597, 21, PAL.accent, 'center');
}

/** A plain inner panel for the end screen art, so it does not double the outer card's border. */
function cardinal(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fillStyle = 'rgba(255,236,200,0.06)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,160,0.24)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}
