// Every pixel of SATE VS BAKSO: the night-market arena, the two fighters, the HUD,
// banners and hit effects. All art is drawn in code — no image assets anywhere.

import { FIELD, PALETTE, FONT } from './config.js';
import { STATE } from './fighter.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_FIGHT = 'fight';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function star(ctx, x, y, spikes, outer, inner) {
  ctx.beginPath();
  for (let i = 0; i < spikes * 2; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / spikes - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function limb(ctx, x0, y0, x1, y1, width, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** The night-market arena behind the fighters. */
function drawArena(ctx, world) {
  const t = world.time;
  const sky = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  sky.addColorStop(0, PALETTE.skyTop);
  sky.addColorStop(0.55, PALETTE.skyMid);
  sky.addColorStop(1, PALETTE.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Moon with a soft glow.
  ctx.fillStyle = PALETTE.moon;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(1060, 74, 52, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(1060, 74, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c97a';
  ctx.beginPath();
  ctx.arc(1048, 66, 7, 0, Math.PI * 2);
  ctx.arc(1072, 84, 5, 0, Math.PI * 2);
  ctx.fill();

  // Far skyline with lit windows.
  ctx.fillStyle = PALETTE.farSkyline;
  const skyline = [0, 90, 210, 330, 470, 620, 780, 900, 1040, 1160];
  const heights = [120, 90, 150, 100, 130, 80, 140, 110, 95, 125];
  for (let i = 0; i < skyline.length; i += 1) {
    ctx.fillRect(skyline[i], 300 - heights[i], 130, heights[i]);
  }
  ctx.fillStyle = '#ffd23e';
  for (let i = 0; i < 46; i += 1) {
    const bx = (i * 173) % 1240 + 12;
    const by = 170 + ((i * 97) % 110);
    if ((i * 7) % 3 !== 0) ctx.fillRect(bx, by, 7, 9);
  }

  // String lights between two poles.
  ctx.strokeStyle = '#241533';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(90, 120);
  ctx.quadraticCurveTo(640, 210, 1190, 120);
  ctx.stroke();
  for (let i = 0; i <= 24; i += 1) {
    const u = i / 24;
    const x = 90 + (1190 - 90) * u;
    const y = 120 + (210 - 120) * 2 * u * (1 - u) * 2 - 30 * u * (1 - u);
    const twinkle = 0.75 + 0.25 * Math.sin(t * 3 + i * 1.7);
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = PALETTE.bulb;
    ctx.beginPath();
    ctx.arc(x, y + 8, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Market stalls at the edges.
  drawStall(ctx, 28, 296, 190, PALETTE.stallRed, 'SATE');
  drawStall(ctx, 1062, 296, 190, PALETTE.stallGreen, 'BAKSO');

  // Hanging lanterns, swaying gently.
  drawLantern(ctx, 250, 128 + Math.sin(t * 1.2) * 4, 1);
  drawLantern(ctx, 1030, 128 + Math.sin(t * 1.2 + 2) * 4, 1);
  drawLantern(ctx, 640, 108 + Math.sin(t * 0.9 + 1) * 3, 1.15);

  // Crowd silhouettes behind the stage.
  ctx.fillStyle = PALETTE.crowd;
  for (let i = 0; i < 26; i += 1) {
    const x = 40 + i * 48;
    const bob = Math.sin(t * 2.2 + i * 0.9) * 3;
    ctx.beginPath();
    ctx.arc(x, 372 + bob, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 16, 380 + bob, 32, 22);
  }

  // Wooden stage floor.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
  ctx.fillStyle = PALETTE.groundTop;
  ctx.fillRect(0, FIELD.groundY, FIELD.width, 8);
  ctx.strokeStyle = PALETTE.plank;
  ctx.lineWidth = 2;
  for (let x = 0; x < FIELD.width; x += 86) {
    ctx.beginPath();
    ctx.moveTo(x, FIELD.groundY + 8);
    ctx.lineTo(x - 14, FIELD.height);
    ctx.stroke();
  }
  // Stage front banner.
  ctx.fillStyle = '#1d1030';
  roundRect(ctx, 470, 436, 340, 30, 6);
  ctx.fill();
  ctx.fillStyle = PALETTE.lanternGlow;
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('★ NIGHT MARKET ★', 640, 452);
}

function drawStall(ctx, x, y, w, color, label) {
  ctx.fillStyle = '#241533';
  ctx.fillRect(x + 8, y + 58, 10, 46);
  ctx.fillRect(x + w - 18, y + 58, 10, 46);
  // Striped awning.
  for (let i = 0; i < 6; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? color : PALETTE.stallCream;
    ctx.fillRect(x + (i * w) / 6, y, w / 6 + 1, 26);
  }
  ctx.fillStyle = '#3a2415';
  ctx.fillRect(x + 4, y + 26, w - 8, 78);
  ctx.fillStyle = PALETTE.stallCream;
  ctx.font = `bold 20px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + w / 2, y + 62);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x + 22, y + 92, 7, 0, Math.PI * 2);
  ctx.arc(x + w - 22, y + 92, 7, 0, Math.PI * 2);
  ctx.fill();
}

function drawLantern(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#241533';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(0, -18);
  ctx.stroke();
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 34);
  glow.addColorStop(0, 'rgba(255,176,58,0.55)');
  glow.addColorStop(1, 'rgba(255,176,58,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = PALETTE.lantern;
  ctx.beginPath();
  ctx.ellipse(0, 0, 15, 19, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(-15, -4, 30, 3);
  ctx.fillRect(-15, 4, 30, 3);
  ctx.fillStyle = '#7a1d12';
  ctx.fillRect(-6, -22, 12, 5);
  ctx.fillRect(-6, 17, 12, 5);
  ctx.restore();
}

/** One fighter, drawn in local space facing right (the caller mirrors for -1). */
function drawFighter(ctx, f, time) {
  const def = f.def;
  const h = def.height;
  const bob = f.state === STATE.IDLE ? Math.sin(time * 3 + (f.def.id === 'sate' ? 0 : 2)) * 2 : 0;
  const flash = f.hitFlash > 0;
  ctx.save();
  ctx.translate(f.x, f.y + bob);
  ctx.scale(f.facing, 1);
  if (f.state === STATE.KO) {
    drawKnockedOut(ctx, f);
    ctx.restore();
    return;
  }
  if (f.state === STATE.SPECIAL && def.id === 'bakso' && f.stateFrames >= def.special.startup && f.stateFrames < def.special.startup + def.special.active) {
    drawRolling(ctx, f, time);
    ctx.restore();
    return;
  }

  const lean = f.state === STATE.HIT ? -0.22 : f.state === STATE.BLOCK ? 0.1 : f.state === STATE.WALK ? 0.08 : 0.03;
  const crouch = f.state === STATE.BLOCK ? 14 : 0;
  const hipY = -h * 0.52 - crouch * 0.4;
  const shoulderY = -h * 0.82 - crouch * 0.5;
  const headY = -h * 0.94 - crouch * 0.5;

  // Legs.
  const walkSwing = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 14 : 0;
  const kickPose = f.state === STATE.KICK;
  const legSpread = kickPose ? 0 : 10;
  if (kickPose) {
    // Front leg extended straight out, back leg planted.
    limb(ctx, -6, hipY, 4, -6, 11, def.clothDark);
    limb(ctx, 0, hipY, def.kick.reach * 0.82, -h * 0.62, 12, def.skin);
    ctx.fillStyle = def.clothDark;
    ctx.beginPath();
    ctx.ellipse(def.kick.reach * 0.82, -h * 0.62, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    limb(ctx, -4, hipY, -12 - walkSwing, -4, 11, def.clothDark);
    limb(ctx, 4, hipY, 12 + walkSwing, -4, 11, def.cloth);
  }

  // Body: a capsule leaning with the pose.
  ctx.save();
  ctx.translate(0, (hipY + shoulderY) / 2);
  ctx.rotate(lean);
  ctx.fillStyle = flash ? '#ffffff' : def.cloth;
  roundRect(ctx, -def.width / 2 + 8, -h * 0.2, def.width - 16, h * 0.42, 12);
  ctx.fill();
  // Belly band / sash.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-def.width / 2 + 8, h * 0.1, def.width - 16, 7);
  ctx.restore();

  // Back arm.
  limb(ctx, -6, shoulderY, -22, shoulderY + 26, 10, def.skin);

  // Head with headband.
  ctx.fillStyle = flash ? '#ffffff' : def.skin;
  ctx.beginPath();
  ctx.arc(6, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.headband;
  ctx.fillRect(-8, headY - 13, 30, 7);
  // Headband tails fluttering behind, drooping down.
  ctx.strokeStyle = def.headband;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-8, headY - 9);
  ctx.quadraticCurveTo(-22, headY - 2 + Math.sin(time * 5) * 3, -30, headY + 6);
  ctx.stroke();
  // Eye: determined, looking forward.
  ctx.fillStyle = '#1d1030';
  ctx.beginPath();
  ctx.arc(12, headY - 2, 2.6, 0, Math.PI * 2);
  ctx.fill();

  // Front arm: the pose that sells the move.
  if (f.state === STATE.PUNCH) {
    limb(ctx, 6, shoulderY, def.punch.reach * 0.85, shoulderY - 2, 11, def.skin);
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(def.punch.reach * 0.85, shoulderY - 2, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === STATE.SPECIAL && def.id === 'sate') {
    limb(ctx, 6, shoulderY, 46, shoulderY - 6, 11, def.skin);
    drawSkewer(ctx, 46, shoulderY - 6);
  } else if (f.state === STATE.BLOCK) {
    limb(ctx, 6, shoulderY, 26, shoulderY + 2, 10, def.skin);
    limb(ctx, -2, shoulderY, 22, shoulderY + 16, 10, def.skin);
    ctx.strokeStyle = 'rgba(127,179,232,0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(30, shoulderY + 6, 20, -1.2, 1.2);
    ctx.stroke();
  } else if (f.state === STATE.WIN) {
    limb(ctx, 6, shoulderY, 22, shoulderY - 44, 11, def.skin);
    ctx.fillStyle = def.skin;
    ctx.beginPath();
    ctx.arc(22, shoulderY - 44, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.state === STATE.HIT) {
    limb(ctx, 6, shoulderY, -14, shoulderY - 30, 10, def.skin);
  } else {
    // Guard: front fist up near the chin, skewer in hand for Sate, angled
    // forward and down so it never crosses the face.
    limb(ctx, 6, shoulderY, 24, shoulderY - 12, 10, def.skin);
    if (def.id === 'sate') drawSkewer(ctx, 24, shoulderY - 4);
  }
  ctx.restore();
}

function drawSkewer(ctx, x, y) {
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x - 6, y + 2);
  ctx.lineTo(x + 32, y + 12);
  ctx.stroke();
  ctx.fillStyle = '#ff9d2e';
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.arc(x + 6 + i * 10, y + 5 + i * 3, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawKnockedOut(ctx, f) {
  const def = f.def;
  const fall = Math.min(1, f.koFrames / 18);
  ctx.save();
  // The body starts upright and tips backward (head away from the opponent,
  // which is local -x) until it lies flat on the stage.
  ctx.rotate(-fall * (Math.PI / 2) * 0.96);
  ctx.translate(0, -8);
  // Body: a vertical capsule, head at the top, drawn in local space.
  ctx.fillStyle = def.cloth;
  roundRect(ctx, -15, -def.height + 6, 30, def.height - 6, 12);
  ctx.fill();
  ctx.fillStyle = def.accent;
  ctx.fillRect(-15, -def.height * 0.32, 30, 7);
  // Head with X eyes.
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(0, -def.height - 2, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = def.headband;
  ctx.fillRect(-14, -def.height - 13, 28, 6);
  ctx.strokeStyle = '#1d1030';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-5, -def.height - 7);
  ctx.lineTo(5, -def.height + 3);
  ctx.moveTo(5, -def.height - 7);
  ctx.lineTo(-5, -def.height + 3);
  ctx.stroke();
  // Dizzy stars circling the head.
  for (let i = 0; i < 3; i += 1) {
    const a = f.koFrames * 0.12 + (i * Math.PI * 2) / 3;
    const sx = Math.cos(a) * 28;
    const sy = -def.height - 2 + Math.sin(a) * 10;
    ctx.fillStyle = '#ffe95e';
    star(ctx, sx, sy, 5, 7, 3);
    ctx.fill();
  }
  ctx.restore();
}

function drawRolling(ctx, f, time) {
  const def = f.def;
  const spin = time * 14;
  ctx.save();
  ctx.translate(0, -34);
  ctx.rotate(spin);
  ctx.fillStyle = def.skin;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = def.cloth;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = def.headband;
  ctx.beginPath();
  ctx.arc(0, -30, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Rolling dust.
  ctx.fillStyle = 'rgba(203,184,154,0.7)';
  ctx.beginPath();
  ctx.arc(-40, -4, 8, 0, Math.PI * 2);
  ctx.arc(-56, -2, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawProjectile(ctx, pr, time) {
  if (pr.kind === 'skewer') {
    const dir = Math.sign(pr.vx);
    ctx.save();
    ctx.translate(pr.x, pr.y);
    ctx.scale(dir, 1);
    // Flame trail.
    ctx.fillStyle = '#ff9d2e';
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.quadraticCurveTo(-40 - Math.sin(time * 20) * 8, -12, -56, 0);
    ctx.quadraticCurveTo(-40 + Math.sin(time * 20) * 8, 12, -18, 0);
    ctx.fill();
    ctx.fillStyle = '#ffe95e';
    ctx.beginPath();
    ctx.moveTo(-16, 0);
    ctx.lineTo(-36, -6);
    ctx.lineTo(-36, 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-20, 3);
    ctx.lineTo(22, -6);
    ctx.stroke();
    ctx.fillStyle = '#ff9d2e';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(-8 + i * 12, 0 - i * 3, 7, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    ctx.fillStyle = '#a9714b';
    ctx.beginPath();
    ctx.arc(pr.x, pr.y, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d8a878';
    ctx.beginPath();
    ctx.arc(pr.x - 4, pr.y - 4, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = Math.max(0, p.life / p.maxLife);
    ctx.globalAlpha = alpha;
    if (p.kind === 'spark' || p.kind === 'star') {
      ctx.fillStyle = p.color;
      star(ctx, p.x, p.y, 4, p.size * 2.2, p.size);
      ctx.fill();
    } else if (p.kind === 'flame') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - p.size);
      ctx.lineTo(p.x + p.size * 0.7, p.y + p.size);
      ctx.lineTo(p.x - p.size * 0.7, p.y + p.size);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

function healthColor(health) {
  if (health > 50) return PALETTE.healthHigh;
  if (health > 25) return PALETTE.healthMid;
  return PALETTE.healthLow;
}

function drawHealthBar(ctx, x, y, width, health, flip) {
  ctx.fillStyle = PALETTE.hudBack;
  roundRect(ctx, x - 3, y - 3, width + 6, 22, 5);
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudFrame;
  ctx.lineWidth = 2;
  roundRect(ctx, x - 3, y - 3, width + 6, 22, 5);
  ctx.stroke();
  const fillW = Math.max(0, (width * health) / 100);
  ctx.fillStyle = healthColor(health);
  if (flip) {
    ctx.fillRect(x + width - fillW, y, fillW, 16);
  } else {
    ctx.fillRect(x, y, fillW, 16);
  }
  // Segment ticks.
  ctx.fillStyle = 'rgba(29,16,48,0.5)';
  for (let i = 1; i < 10; i += 1) ctx.fillRect(x + (width * i) / 10, y, 1, 16);
}

function drawMeter(ctx, x, y, width, meter, flip) {
  ctx.fillStyle = PALETTE.hudBack;
  roundRect(ctx, x - 2, y - 2, width + 4, 12, 4);
  ctx.fill();
  const fillW = Math.max(0, (width * meter) / 100);
  ctx.fillStyle = meter >= 50 ? PALETTE.meterFull : PALETTE.meter;
  if (flip) ctx.fillRect(x + width - fillW, y, fillW, 8);
  else ctx.fillRect(x, y, fillW, 8);
  if (meter >= 50) {
    ctx.fillStyle = '#1d1030';
    ctx.font = `bold 9px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SPECIAL!', x + width / 2, y + 4);
  }
}

/** The HUD: health bars, names, round pips, timer, meters. */
function drawHUD(ctx, world) {
  ctx.textBaseline = 'middle';
  drawHealthBar(ctx, 24, 16, 500, world.p1.health, false);
  drawHealthBar(ctx, 756, 16, 500, world.p2.health, true);
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 17px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(world.p1.def.name, 28, 52);
  ctx.textAlign = 'right';
  ctx.fillText(world.p2.def.name, 1252, 52);
  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < world.p1.roundsWon ? '#ffe95e' : 'rgba(255,246,224,0.3)';
    ctx.beginPath();
    ctx.arc(36 + i * 22, 68, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < world.p2.roundsWon ? '#ffe95e' : 'rgba(255,246,224,0.3)';
    ctx.beginPath();
    ctx.arc(1244 - i * 22, 68, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  drawMeter(ctx, 24, 78, 220, world.p1.meter, false);
  drawMeter(ctx, 1036, 78, 220, world.p2.meter, true);
  // Timer in the middle.
  ctx.fillStyle = PALETTE.hudBack;
  ctx.beginPath();
  ctx.moveTo(640 - 34, 12);
  ctx.lineTo(640 + 34, 12);
  ctx.lineTo(640 + 42, 30);
  ctx.lineTo(640 + 34, 48);
  ctx.lineTo(640 - 34, 48);
  ctx.lineTo(640 - 42, 30);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = PALETTE.hudFrame;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = PALETTE.text;
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(Math.max(0, Math.ceil(world.timerFrames / 60))), 640, 31);
}

function drawBanner(ctx, text, sub, scale) {
  ctx.save();
  ctx.translate(640, 190);
  ctx.scale(scale, scale);
  ctx.font = `bold 84px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 12;
  ctx.strokeStyle = '#1d1030';
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = PALETTE.bannerText;
  ctx.fillText(text, 0, 0);
  if (sub) {
    ctx.font = `bold 22px ${FONT}`;
    ctx.lineWidth = 6;
    ctx.strokeText(sub, 0, 58);
    ctx.fillStyle = '#ffe95e';
    ctx.fillText(sub, 0, 58);
  }
  ctx.restore();
}

/** Paint one frame. `screen` is title | fight | paused | over. */
export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  function draw(world, screen) {
    ctx.clearRect(0, 0, FIELD.width, FIELD.height);
    if (screen === SCREEN_TITLE) {
      // Fighters stand near the edges on the title screen so the centred
      // text never crosses them. The match resets their positions.
      world.p1.x = 280;
      world.p2.x = 1000;
    }
    drawArena(ctx, world);
    for (const pr of world.projectiles) drawProjectile(ctx, pr, world.time);
    drawFighter(ctx, world.p1, world.time);
    drawFighter(ctx, world.p2, world.time);
    drawParticles(ctx, world.particles);

    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(29,16,48,0.55)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawFighter(ctx, world.p1, world.time);
      drawFighter(ctx, world.p2, world.time);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold 64px ${FONT}`;
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#1d1030';
      ctx.strokeText('SATE VS BAKSO', 640, 120);
      ctx.fillStyle = '#ffe95e';
      ctx.fillText('SATE VS BAKSO', 640, 120);
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('— NIGHT MARKET DUEL —', 640, 168);
      ctx.font = `20px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('2-player duel on one keyboard • Best of 3 • 60 seconds per round', 640, 210);
      ctx.font = `bold 18px ${FONT}`;
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('P1  A/D move • W jump • S block • F punch • G kick • H special', 640, 262);
      ctx.fillText('P2  ←/→ move • ↑ jump • ↓ block • K punch • L kick • ; special', 640, 292);
      const pulse = 0.65 + 0.35 * Math.sin(world.time * 4);
      ctx.globalAlpha = pulse;
      ctx.font = `bold 26px ${FONT}`;
      ctx.fillStyle = '#ffe95e';
      ctx.fillText('CLICK OR PRESS ENTER TO START', 640, 350);
      ctx.globalAlpha = 1;
      ctx.font = `15px ${FONT}`;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Sate the Swift vs Bakso the Strong — who rules the night market?', 640, 420);
      return;
    }

    drawHUD(ctx, world);

    if (world.phase === 'intro' && world.banner) {
      const pop = Math.min(1, world.phaseFrames / 10);
      drawBanner(ctx, world.banner, '', 0.7 + 0.3 * pop);
    } else if (world.phase === 'roundEnd' && world.banner) {
      drawBanner(ctx, world.banner, world.roundWinner ? `${world.roundWinner.def.name} LEADS ${world.roundWinner.roundsWon} - ${world.roundWinner === world.p1 ? world.p2.roundsWon : world.p1.roundsWon}` : 'DRAW!', 1);
    } else if (world.phase === 'matchEnd' && world.matchWinner) {
      ctx.fillStyle = 'rgba(29,16,48,0.45)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      drawBanner(ctx, `${world.matchWinner.def.name} WINS!`, 'NIGHT MARKET CHAMPION — press Enter for a rematch', 1);
    }

    if (screen === SCREEN_PAUSED) {
      ctx.fillStyle = 'rgba(29,16,48,0.6)';
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.font = `bold 56px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#1d1030';
      ctx.strokeText('PAUSED', 640, 210);
      ctx.fillStyle = PALETTE.text;
      ctx.fillText('PAUSED', 640, 210);
      ctx.font = `20px ${FONT}`;
      ctx.fillText('Press P or Esc to continue', 640, 268);
    }
  }
  return { draw };
}
