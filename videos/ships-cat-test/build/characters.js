// 2D stick-figure puppet drawings (flat fills, thick black outlines).
// Each draw function paints one pose onto a canvas; sprites billboard these into the 3D world.

const INK = '#111';
const LW = 9; // outline width in canvas px

function outline(ctx, w = LW) {
  ctx.lineWidth = w;
  ctx.strokeStyle = INK;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();
}

function pill(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w = 11) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineWidth = w;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.stroke();
}

function polar(x, y, len, deg) {
  const a = (deg * Math.PI) / 180;
  return [x + Math.sin(a) * len, y + Math.cos(a) * len];
}

// ---------- faces ----------
function eyes(ctx, cx, cy, kind, look = 0) {
  const ex = 34, ey = cy - 4;
  for (const s of [-1, 1]) {
    const x = cx + s * ex + look * 6;
    ctx.fillStyle = INK;
    if (kind === 'half') {
      // half-lidded: lower half disc + flat lid
      ctx.beginPath();
      ctx.arc(x, ey, 12, 0, Math.PI);
      ctx.fill();
      limb(ctx, x - 17, ey, x + 17, ey, 6);
    } else if (kind === 'wide') {
      ctx.beginPath();
      ctx.arc(x, ey, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#fff';
      ctx.fill();
      outline(ctx, 5);
      ctx.beginPath();
      ctx.arc(x + look * 4, ey, 7, 0, Math.PI * 2);
      ctx.fillStyle = INK;
      ctx.fill();
    } else if (kind === 'closed') {
      ctx.beginPath();
      ctx.arc(x, ey + 6, 13, Math.PI * 1.1, Math.PI * 1.9);
      ctx.lineWidth = 7;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(x, ey, 11, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function mouth(ctx, cx, cy, kind, open = 1) {
  const my = cy + 48;
  ctx.fillStyle = INK;
  if (kind === 'flat') {
    limb(ctx, cx - 22, my, cx + 18, my + 2, 7);
  } else if (kind === 'smirk') {
    ctx.beginPath();
    ctx.moveTo(cx - 24, my + 4);
    ctx.quadraticCurveTo(cx + 2, my + 8, cx + 26, my - 8);
    ctx.lineWidth = 7;
    ctx.strokeStyle = INK;
    ctx.stroke();
  } else if (kind === 'laugh') {
    const h = 18 + 30 * open;
    ctx.beginPath();
    ctx.moveTo(cx - 38, my - 6);
    ctx.lineTo(cx + 38, my - 6);
    ctx.quadraticCurveTo(cx + 36, my - 6 + h, cx, my - 6 + h);
    ctx.quadraticCurveTo(cx - 36, my - 6 + h, cx - 38, my - 6);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = '#e2475b';
    ctx.beginPath();
    ctx.ellipse(cx, my - 6 + h, 24, 16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (kind === 'scream') {
    ctx.beginPath();
    ctx.ellipse(cx, my + 12, 22, 20 + 26 * open, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'grin') {
    pill(ctx, cx - 40, my - 14, 80, 32, 12);
    ctx.fillStyle = '#fff';
    ctx.fill();
    outline(ctx, 6);
    for (let i = 1; i < 5; i++) limb(ctx, cx - 40 + i * 16, my - 14, cx - 40 + i * 16, my + 18, 3);
    limb(ctx, cx - 40, my + 2, cx + 40, my + 2, 3);
  }
}

function sweat(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x, y - 22);
  ctx.quadraticCurveTo(x + 14, y, x, y + 10);
  ctx.quadraticCurveTo(x - 14, y, x, y - 22);
  ctx.fillStyle = '#7fd3ff';
  ctx.fill();
  outline(ctx, 4);
}

// ---------- hats ----------
function bandana(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.arc(cx, cy, r, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(cx, cy - r * 0.15, cx - r * 0.98, cy - r * 0.12);
  ctx.closePath();
  ctx.fillStyle = '#d7263d';
  ctx.fill();
  outline(ctx, 7);
  // white dots
  ctx.fillStyle = '#fff';
  for (const [dx, dy] of [[-40, -55], [5, -72], [45, -48], [-5, -40]]) {
    ctx.beginPath();
    ctx.arc(cx + dx, cy + dy, 6, 0, Math.PI * 2);
    ctx.fill();
  }
  // knot tails
  ctx.beginPath();
  ctx.moveTo(cx + r * 0.9, cy - 25);
  ctx.lineTo(cx + r + 40, cy - 10);
  ctx.lineTo(cx + r + 22, cy + 8);
  ctx.closePath();
  ctx.fillStyle = '#d7263d';
  ctx.fill();
  outline(ctx, 6);
}

function bicorne(ctx, cx, cy, r) {
  ctx.beginPath();
  ctx.moveTo(cx - r - 55, cy - r * 0.45);
  ctx.quadraticCurveTo(cx, cy - r * 2.0, cx + r + 55, cy - r * 0.45);
  ctx.quadraticCurveTo(cx, cy - r * 0.75, cx - r - 55, cy - r * 0.45);
  ctx.closePath();
  ctx.fillStyle = '#1b1f3b';
  ctx.fill();
  outline(ctx, 7);
  ctx.beginPath();
  ctx.moveTo(cx - r - 40, cy - r * 0.55);
  ctx.quadraticCurveTo(cx, cy - r * 0.85, cx + r + 40, cy - r * 0.55);
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#f2c14e';
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - r * 1.05, 16, 0, Math.PI * 2);
  ctx.fillStyle = '#f2c14e';
  ctx.fill();
  outline(ctx, 5);
}

export function topHat(ctx, cx, baseY, s = 1) {
  ctx.save();
  ctx.translate(cx, baseY);
  ctx.scale(s, s);
  pill(ctx, -62, -16, 124, 22, 10); // brim
  ctx.fillStyle = '#151515';
  ctx.fill();
  outline(ctx, 6);
  ctx.beginPath();
  ctx.rect(-44, -130, 88, 118);
  ctx.fillStyle = '#151515';
  ctx.fill();
  outline(ctx, 6);
  ctx.fillStyle = '#b3202c';
  ctx.fillRect(-42, -42, 84, 20);
  ctx.restore();
}

function moustache(ctx, cx, cy) {
  const y = cy + 28;
  ctx.beginPath();
  ctx.moveTo(cx, y);
  ctx.bezierCurveTo(cx - 20, y - 18, cx - 60, y - 6, cx - 72, y + 14);
  ctx.bezierCurveTo(cx - 52, y + 2, cx - 26, y + 16, cx, y + 8);
  ctx.bezierCurveTo(cx + 26, y + 16, cx + 52, y + 2, cx + 72, y + 14);
  ctx.bezierCurveTo(cx + 60, y - 6, cx + 20, y - 18, cx, y);
  ctx.fillStyle = INK;
  ctx.fill();
}

// ---------- cat ----------
// Draws the orange cat centred at (x, y) (body centre), scale s.
export function drawCat(ctx, x, y, s, pose = 'sit', t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const ORANGE = '#f28c28', DARK = '#c4631a', CREAM = '#ffe3c2';
  if (pose === 'pounce' || pose === 'run') {
    const stretch = pose === 'pounce' ? 1.25 : 1.05 + 0.08 * Math.sin(t * 40);
    // tail
    ctx.beginPath();
    ctx.moveTo(-95 * stretch, -10);
    ctx.quadraticCurveTo(-160 * stretch, -70, -130 * stretch, -110);
    ctx.lineWidth = 26;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 14;
    ctx.strokeStyle = ORANGE;
    ctx.stroke();
    // legs
    const k = pose === 'run' ? Math.sin(t * 40) * 25 : 0;
    for (const [lx, a] of [[-70, -60 + k], [-50, -40 - k], [55, 60 - k], [75, 40 + k]]) {
      const [ex, ey] = polar(lx * stretch, 20, 70, a);
      limb(ctx, lx * stretch, 20, ex, ey, 16);
      ctx.beginPath();
      ctx.arc(ex, ey, 12, 0, Math.PI * 2);
      ctx.fillStyle = CREAM;
      ctx.fill();
      outline(ctx, 5);
    }
    ctx.beginPath();
    ctx.ellipse(0, 0, 110 * stretch, 52, 0, 0, Math.PI * 2);
    ctx.fillStyle = ORANGE;
    ctx.fill();
    outline(ctx);
    ctx.strokeStyle = DARK;
    ctx.lineWidth = 10;
    for (const sx of [-50, -15, 20]) {
      ctx.beginPath();
      ctx.moveTo(sx * stretch, -48);
      ctx.lineTo(sx * stretch + 10, -18);
      ctx.stroke();
    }
    drawCatHead(ctx, 120 * stretch, -30, 'fierce');
  } else {
    // sitting / held / licking
    ctx.beginPath();
    ctx.moveTo(70, 70);
    ctx.quadraticCurveTo(150, 60, 140, -20 + 8 * Math.sin(t * 3));
    ctx.lineWidth = 26;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.lineWidth = 14;
    ctx.strokeStyle = ORANGE;
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 30, 82, 72, 0, 0, Math.PI * 2);
    ctx.fillStyle = ORANGE;
    ctx.fill();
    outline(ctx);
    ctx.beginPath();
    ctx.ellipse(0, 45, 40, 45, 0, 0, Math.PI * 2);
    ctx.fillStyle = CREAM;
    ctx.fill();
    // paws
    for (const px of [-35, 35]) {
      ctx.beginPath();
      ctx.ellipse(px, 98, 24, 14, 0, 0, Math.PI * 2);
      ctx.fillStyle = CREAM;
      ctx.fill();
      outline(ctx, 6);
    }
    if (pose === 'lick') {
      ctx.beginPath();
      ctx.ellipse(-60, -60, 22, 16, -0.6, 0, Math.PI * 2);
      ctx.fillStyle = CREAM;
      ctx.fill();
      outline(ctx, 6);
      limb(ctx, -40, 10, -58, -50, 14);
    }
    drawCatHead(ctx, pose === 'lick' ? -20 : 0, -70, pose === 'lick' ? 'lick' : 'smug');
  }
  ctx.restore();
}

function drawCatHead(ctx, x, y, mood) {
  const ORANGE = '#f28c28', CREAM = '#ffe3c2';
  ctx.save();
  ctx.translate(x, y);
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(s * 25, -45);
    ctx.lineTo(s * 62, -95);
    ctx.lineTo(s * 68, -25);
    ctx.closePath();
    ctx.fillStyle = ORANGE;
    ctx.fill();
    outline(ctx, 7);
    ctx.beginPath();
    ctx.moveTo(s * 40, -50);
    ctx.lineTo(s * 58, -78);
    ctx.lineTo(s * 60, -42);
    ctx.closePath();
    ctx.fillStyle = '#ffb3c1';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(0, 0, 78, 64, 0, 0, Math.PI * 2);
  ctx.fillStyle = ORANGE;
  ctx.fill();
  outline(ctx);
  ctx.beginPath();
  ctx.ellipse(0, 26, 36, 24, 0, 0, Math.PI * 2);
  ctx.fillStyle = CREAM;
  ctx.fill();
  ctx.fillStyle = INK;
  for (const s of [-1, 1]) {
    const ex = s * 30;
    if (mood === 'fierce') {
      ctx.beginPath();
      ctx.ellipse(ex, -6, 10, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      limb(ctx, ex - 18 * s, -30, ex + 16 * s, -18, 7);
    } else if (mood === 'lick') {
      ctx.beginPath();
      ctx.arc(ex, -4, 13, Math.PI * 1.1, Math.PI * 1.9);
      ctx.lineWidth = 7;
      ctx.strokeStyle = INK;
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(ex, -4, 11, 0, Math.PI);
      ctx.fill();
      limb(ctx, ex - 15, -4, ex + 15, -4, 6);
    }
  }
  ctx.beginPath();
  ctx.moveTo(-8, 14);
  ctx.lineTo(8, 14);
  ctx.lineTo(0, 24);
  ctx.closePath();
  ctx.fillStyle = '#e2475b';
  ctx.fill();
  if (mood === 'fierce') {
    ctx.beginPath();
    ctx.arc(0, 36, 16, 0, Math.PI);
    ctx.fillStyle = INK;
    ctx.fill();
  } else if (mood === 'lick') {
    ctx.beginPath();
    ctx.ellipse(-30, 40, 10, 14, -0.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ff8fa3';
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-14, 32);
    ctx.quadraticCurveTo(0, 40, 14, 30);
    ctx.lineWidth = 5;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
  for (const s of [-1, 1]) {
    for (const dy of [-4, 8]) limb(ctx, s * 40, 26 + dy, s * 95, 18 + dy * 2, 3);
  }
  ctx.restore();
}

// ---------- rat ----------
export function drawRat(ctx, w, h, st) {
  const t = st.t || 0;
  ctx.save();
  ctx.translate(w / 2, h * 0.62);
  const flip = st.flip ? -1 : 1;
  ctx.scale(flip, 1);
  const GREY = '#8a8f98', PINK = '#ffa3b5';
  const upright = st.pose === 'cheer' || st.pose === 'steer';
  // tail
  ctx.beginPath();
  ctx.moveTo(-50, 30);
  ctx.bezierCurveTo(-110, 40, -100, -20 + 10 * Math.sin(t * 9), -130, -10);
  ctx.lineWidth = 9;
  ctx.strokeStyle = PINK;
  ctx.stroke();
  if (upright) {
    ctx.beginPath();
    ctx.ellipse(0, 10, 45, 62, 0, 0, Math.PI * 2);
    ctx.fillStyle = GREY;
    ctx.fill();
    outline(ctx, 7);
    ctx.beginPath();
    ctx.ellipse(0, 25, 26, 38, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#c9ccd2';
    ctx.fill();
    const wave = st.pose === 'cheer' ? Math.sin(t * 22) * 18 : 0;
    limb(ctx, -30, -10, -62, -60 + wave, 8);
    limb(ctx, 30, -10, 62, -60 - wave, 8);
    drawRatHead(ctx, 0, -70, st);
  } else {
    const bob = st.pose === 'run' ? Math.abs(Math.sin(t * 30)) * -12 : 0;
    ctx.translate(0, bob);
    ctx.beginPath();
    ctx.ellipse(0, 10, 70, 42, 0, 0, Math.PI * 2);
    ctx.fillStyle = GREY;
    ctx.fill();
    outline(ctx, 7);
    const k = st.pose === 'run' ? Math.sin(t * 30) * 14 : 0;
    for (const lx of [-40, 35]) limb(ctx, lx, 40, lx + k, 62, 8);
    drawRatHead(ctx, 62, -10, st);
  }
  ctx.restore();
  if (st.stink) {
    ctx.save();
    ctx.strokeStyle = '#7bd44a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    for (let i = 0; i < 3; i++) {
      const x0 = w * (0.3 + i * 0.2);
      ctx.beginPath();
      for (let k = 0; k <= 12; k++) {
        const yy = h * 0.32 - k * 7;
        const xx = x0 + Math.sin(k * 0.9 + t * 6 + i) * 8;
        k ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy);
      }
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawRatHead(ctx, x, y, st) {
  const t = st.t || 0;
  const GREY = '#8a8f98', PINK = '#ffa3b5';
  ctx.save();
  ctx.translate(x, y + (st.pose === 'chew' ? Math.sin(t * 25) * 4 : 0));
  for (const ex of [-22, 18]) {
    ctx.beginPath();
    ctx.arc(ex, -32, 20, 0, Math.PI * 2);
    ctx.fillStyle = GREY;
    ctx.fill();
    outline(ctx, 6);
    ctx.beginPath();
    ctx.arc(ex, -32, 10, 0, Math.PI * 2);
    ctx.fillStyle = PINK;
    ctx.fill();
  }
  ctx.beginPath();
  ctx.moveTo(-34, -18);
  ctx.quadraticCurveTo(-30, 26, 10, 22);
  ctx.lineTo(58, 6);
  ctx.quadraticCurveTo(24, -40, -34, -18);
  ctx.closePath();
  ctx.fillStyle = GREY;
  ctx.fill();
  outline(ctx, 7);
  ctx.beginPath();
  ctx.arc(58, 6, 8, 0, Math.PI * 2);
  ctx.fillStyle = PINK;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(10, -8, 7, 0, Math.PI * 2);
  ctx.fillStyle = '#d0021b';
  ctx.fill();
  if (st.pose === 'chew' || st.pose === 'cheer' || st.pose === 'steer') {
    ctx.fillStyle = '#fff';
    ctx.fillRect(40, 14, 7, 10);
    ctx.fillRect(48, 12, 7, 10);
  }
  if (st.pose === 'chew' && st.food) {
    ctx.beginPath();
    pill(ctx, 30, 14, 34, 26, 8);
    ctx.fillStyle = '#d9a35b';
    ctx.fill();
    outline(ctx, 4);
  }
  if (st.hat) topHat(ctx, 0, -40, 0.55);
  ctx.restore();
}

// ---------- humans ----------
// st: { kind, eyes, mouth, open, armL, armR, walk, t, holdCat, sweat, hat }
export function drawPerson(ctx, w, h, st) {
  const cx = w / 2;
  const headY = 215, headR = 96;
  const bob = st.bob || 0;
  ctx.save();
  ctx.translate(0, bob);
  const torsoTop = 315, torsoBot = 520;
  const P = PALETTES[st.kind];
  // legs
  const legSwing = st.walk ? Math.sin(st.t * 14) * 22 : 0;
  for (const [s, sw] of [[-1, legSwing], [1, -legSwing]]) {
    const hx = cx + s * 30;
    const [fx, fy] = polar(hx, torsoBot - 10, 215, sw);
    if (P.pants) {
      const [kx, ky] = polar(hx, torsoBot - 10, 110, sw);
      limb(ctx, hx, torsoBot - 10, kx, ky, 34);
      limb(ctx, hx, torsoBot - 10, kx, ky, 18);
      ctx.strokeStyle = P.pants;
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(hx, torsoBot - 10);
      ctx.lineTo(kx, ky);
      ctx.stroke();
    }
    limb(ctx, hx, torsoBot - 10, fx, fy, 12);
    ctx.beginPath();
    ctx.ellipse(fx + s * 12, fy, 26, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  }
  // back arm
  const shoulderY = torsoTop + 40;
  const drawArm = (s, ang) => {
    const sx = cx + s * 62;
    const [ex, ey] = polar(sx, shoulderY, 170, ang);
    limb(ctx, sx, shoulderY, ex, ey, 12);
    ctx.beginPath();
    ctx.arc(ex, ey, 14, 0, Math.PI * 2);
    ctx.fillStyle = '#fff';
    ctx.fill();
    outline(ctx, 6);
  };
  // torso
  pill(ctx, cx - 75, torsoTop, 150, torsoBot - torsoTop, 55);
  ctx.fillStyle = P.shirt;
  ctx.fill();
  if (P.stripes) {
    ctx.save();
    ctx.clip();
    ctx.fillStyle = P.stripes;
    for (let y = torsoTop + 18; y < torsoBot; y += 34) ctx.fillRect(cx - 80, y, 160, 15);
    ctx.restore();
  }
  pill(ctx, cx - 75, torsoTop, 150, torsoBot - torsoTop, 55);
  outline(ctx);
  if (P.coat) {
    ctx.fillStyle = P.coatTrim;
    for (let i = 0; i < 3; i++) {
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(cx + s * 26, torsoTop + 60 + i * 45, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (P.epaulette) {
      for (const s of [-1, 1]) {
        pill(ctx, cx + s * 62 - 30, torsoTop + 2, 60, 22, 10);
        ctx.fillStyle = P.coatTrim;
        ctx.fill();
        outline(ctx, 5);
      }
    }
    if (P.shirtV) {
      ctx.beginPath();
      ctx.moveTo(cx - 32, torsoTop + 4);
      ctx.lineTo(cx, torsoTop + 80);
      ctx.lineTo(cx + 32, torsoTop + 4);
      ctx.closePath();
      ctx.fillStyle = '#fff';
      ctx.fill();
      outline(ctx, 5);
      ctx.beginPath();
      ctx.moveTo(cx, torsoTop + 20);
      ctx.lineTo(cx - 10, torsoTop + 40);
      ctx.lineTo(cx, torsoTop + 75);
      ctx.lineTo(cx + 10, torsoTop + 40);
      ctx.closePath();
      ctx.fillStyle = '#b3202c';
      ctx.fill();
    }
  }
  if (st.holdCat) {
    drawArm(-1, 24);
    drawArm(1, -24);
    drawCat(ctx, cx + 10, torsoTop + 95, 0.62, 'sit', st.t);
  } else {
    drawArm(-1, st.armL ?? 15);
    drawArm(1, st.armR ?? -15);
  }
  // head
  ctx.beginPath();
  ctx.arc(cx, headY, headR, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
  outline(ctx);
  eyes(ctx, cx, headY, st.eyes || 'half', st.look || 0);
  if (P.moustache) moustache(ctx, cx, headY);
  mouth(ctx, cx, headY, st.mouth || 'flat', st.open ?? 1);
  if (P.monocle) {
    ctx.beginPath();
    ctx.arc(cx + 34, headY - 4, 26, 0, Math.PI * 2);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#d4a017';
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 58, headY + 6);
    ctx.quadraticCurveTo(cx + 80, headY + 90, cx + 50, torsoTop + 40);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (st.sweat) {
    sweat(ctx, cx - headR - 6, headY - 40);
    sweat(ctx, cx + headR + 10, headY - 10);
  }
  if (P.hat === 'bandana') bandana(ctx, cx, headY, headR);
  if (P.hat === 'bicorne') bicorne(ctx, cx, headY, headR);
  if (P.hat === 'tophat' && st.hat !== false) topHat(ctx, cx, headY - headR + 22, 1);
  ctx.restore();
}

const PALETTES = {
  deckhand: { hat: 'bandana', shirt: '#ffffff', stripes: '#2f6fd6', pants: '#8b5a2b' },
  captain: { hat: 'bicorne', shirt: '#1f3a93', coat: true, coatTrim: '#f2c14e', epaulette: true, moustache: true, pants: '#f4f1e8' },
  rival: { hat: 'tophat', shirt: '#1a1a1a', coat: true, coatTrim: '#d4a017', shirtV: true, monocle: true, pants: '#1a1a1a' },
};

export function drawGull(ctx, w, h, t) {
  const f = Math.sin(t * 12) * 30;
  ctx.beginPath();
  ctx.moveTo(w * 0.1, h * 0.5 - f);
  ctx.quadraticCurveTo(w * 0.3, h * 0.25, w * 0.5, h * 0.55);
  ctx.quadraticCurveTo(w * 0.7, h * 0.25, w * 0.9, h * 0.5 - f);
  ctx.lineWidth = 14;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.stroke();
}
