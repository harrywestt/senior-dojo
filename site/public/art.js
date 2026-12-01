// Senior Dojo art — approved designs only: ninja (style C) + gear, a boss and a minion per world, battle arenas, 3/4 overworld, 3/4 world maps.
// Generated from journal/design/*-sketch.html by scripts/build-art.mjs; edit the sketches, then rebuild.
const Art = (() => {
  const timers = new Set();
  const every = (ms, fn) => { const id = setInterval(fn, ms); timers.add(id); return id; };
  const stop = id => { clearInterval(id); timers.delete(id); };
  function stopAll() { timers.forEach(clearInterval); timers.clear(); }

  // ======================= characters (rigged, pixelised) =======================
  const C = (() => {
  // ---------------- pixel pipeline ----------------
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const OUT = hex('#07060d');
  // style C finish: everything goes to a near-black ramp by brightness, except glows/eyes/gold, then a warm rim light on top-left edges
  const SHADOW = { ramp: ['#07070d', '#0f0f1a', '#191928', '#262638'], rim: '#ff9a5a', keep: ['#e0a030', '#ffe08a', '#9a5a10', '#c46a10', '#ffb347', '#fff0b0', '#c79f4a', '#f0d27a', '#7a5a1a', '#8fe3df', '#2c8a7e', '#ffffff', '#b9fff8', '#d9516a', '#f28aa0', '#8e2a45', '#c2463f', '#e6f4ff'] };
  function pixelize(w, h, draw, palette, thick = true, shade = null) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d');
    draw(ctx);
    const img = ctx.getImageData(0, 0, w, h), d = img.data, P = palette.map(hex);
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) {
      const a = d[i * 4 + 3];
      if (a < 120) { d[i * 4 + 3] = 0; continue; }
      let best = 0, bd = 1e9; for (let k = 0; k < P.length; k++) { const dr = d[i * 4] - P[k][0], dg = d[i * 4 + 1] - P[k][1], db = d[i * 4 + 2] - P[k][2]; const dist = dr * dr * .3 + dg * dg * .59 + db * db * .11; if (dist < bd) { bd = dist; best = k; } }
      d[i * 4] = P[best][0]; d[i * 4 + 1] = P[best][1]; d[i * 4 + 2] = P[best][2]; d[i * 4 + 3] = 255; solid[i] = 1;
    }
    if (shade) {
      const keep = new Set(shade.keep), R = shade.ramp.map(hex), RIM = hex(shade.rim);
      const key = i => '#' + [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
      const kept = new Uint8Array(w * h);
      for (let i = 0; i < w * h; i++) { if (!solid[i]) continue; if (keep.has(key(i))) { kept[i] = 1; continue; } const lum = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; const c = R[lum > 170 ? 3 : lum > 110 ? 2 : lum > 60 ? 1 : 0]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; }
      for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) { const i = y * w + x; if (solid[i] && !kept[i] && (!solid[i - 1] || !solid[i - w])) { d[i * 4] = RIM[0]; d[i * 4 + 1] = RIM[1]; d[i * 4 + 2] = RIM[2]; } }
    }
    // outline around the silhouette: 1px, plus a second pixel on the right and below for the chunky 80s-fighter look
    const mark = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i]) continue; if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) mark[i] = 1; }
    if (thick) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i] || mark[i]) continue; if ((x > 0 && mark[i - 1] === 1) || (y < h - 1 && mark[i + w] === 1)) mark[i] = 2; }
    for (let i = 0; i < w * h; i++) if (mark[i]) { d[i * 4] = OUT[0]; d[i * 4 + 1] = OUT[1]; d[i * 4 + 2] = OUT[2]; d[i * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0);
    return c.toDataURL();
  }
  // shaded primitives: draw the shadow tone, then the base tone shifted up-left, then a highlight sliver
  function shapeShaded(ctx, path, [shade, base, light], hl = true) {
    ctx.fillStyle = shade; ctx.fill(path);
    ctx.save(); ctx.clip(path); ctx.translate(-1.1, -1.1); ctx.fillStyle = base; ctx.fill(path);
    if (hl && light) { ctx.translate(-1.4, -1.4); ctx.globalCompositeOperation = 'source-atop'; ctx.fillStyle = light; ctx.globalAlpha = 1; ctx.save(); ctx.clip(path); ctx.restore(); }
    ctx.restore();
    if (hl && light) { ctx.save(); ctx.clip(path); ctx.strokeStyle = light; ctx.lineWidth = 1; ctx.translate(.6, .6); ctx.stroke(path); ctx.restore(); }
  }
  const ellipse = (cx, cy, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); return p; };
  function limb(ctx, pts, w, [shade, base, light]) {
    const line = (col, width, ox = 0, oy = 0) => { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy)); ctx.stroke(); };
    line(shade, w); line(base, w - 1.3, -.55, -.55); if (light) line(light, 1, -1.1, -1.2);
  }
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

  // ---------------- the ninja ----------------
  const RAMPS = {
    midnight: { cloth: ['#161926', '#262b40', '#3d4566'], band: ['#5a1a22', '#a12e3c', '#d14a57'] },
    crimson: { cloth: ['#3a0f17', '#6e1f2a', '#9a3442'], band: ['#7a5a14', '#c99a2e', '#f0cc66'] },
    ivory: { cloth: ['#8f95ab', '#cfd3e0', '#f4f6fb'], band: ['#1d3c7a', '#3a6fd8', '#77a4f0'] },
    jade: { cloth: ['#183a2e', '#2f6a52', '#4f9a7a'], band: ['#6e6a52', '#d8d2b4', '#f4efd8'] },
    gold: { cloth: ['#5e440f', '#a87d22', '#e0b24a'], band: ['#0f1220', '#262b40', '#3d4566'] },
    void: { cloth: ['#100b1c', '#2a1d48', '#4a2f7a'], band: ['#8a3a14', '#e07a3a', '#ffb07a'] },
  };
  const SKIN = ['#9a6a4c', '#d9a983', '#efc7a4'], STEEL = ['#5d6378', '#aeb6c9', '#eef2fa'], GOLD = ['#7a5a1a', '#c79f4a', '#f0d27a'], BOOT = ['#0d0f17', '#1b1f2e', '#2c3247'], EYE = '#9ff6f0', SHEATH = ['#140e0b', '#2a1d15', '#4a3424'];
  const ninjaPalette = r => [...r.cloth, ...r.band, ...SKIN, ...STEEL, ...GOLD, ...BOOT, ...SHEATH, EYE, '#e8fffd'];

  function drawNinja(ctx, { mode, f, robe = 'midnight', chibi = false }) {
    const R = RAMPS[robe], p = f * Math.PI * 2, K = chibi ? 1 : 0; // chibi: map-scale proportions (big head, chunky limbs)
    const run = mode === 'run', slash = mode === 'slash';
    const bob = run ? -Math.abs(Math.sin(p)) * 1.6 + .8 : Math.sin(p) * .45;
    const lean = run ? .2 : slash ? .12 : .04;
    const hip = [23, 31 + bob], sh = [24 + lean * 9, 20.5 + bob], head = [25.5 + lean * 11, 12.6 + bob];
    // legs: [thigh angle, knee bend]; angle 0 = straight down, + = forward
    const legF = run ? [Math.sin(p) * .95, Math.max(0, Math.cos(p)) * 1.2 + .15] : slash ? [.55, .35] : [.28, .12];
    const legB = run ? [-Math.sin(p) * .95, Math.max(0, -Math.cos(p)) * 1.2 + .15] : slash ? [-.45, .2] : [-.22, .1];
    const armF = run ? [-Math.sin(p) * 1.0, -1.25] : slash ? [-2.4 + f * 4.2, -.4] : [.15, -.55];
    const armB = run ? [Math.sin(p) * 1.0, -1.25] : slash ? [.8, -1.2] : [-.2, -.65];
    const leg = (a, bend) => { const knee = add(hip, rot(0, 7.2, -a)); const foot = add(knee, rot(0, 7.4, -a + bend)); return [hip, knee, foot]; };
    const arm = (a, bend) => { const elbow = add(sh, rot(0, 5.4, -a)); const hand = add(elbow, rot(0, 5.4, -a - bend)); return [sh, elbow, hand]; };
    const dark = c => c.map(x => x); // back limbs use the shade side
    const backCloth = [R.cloth[0], R.cloth[0], R.cloth[1]];

    // scarf tails (behind everything)
    const knot = [head[0] - 5.6, head[1] - 2.6];
    for (let k = 0; k < 2; k++) {
      const pts = []; for (let i = 0; i <= 9; i++) { const w = p * (run ? 2 : 1) + i * .7 + k * 1.3; pts.push([knot[0] - i * (run ? 1.9 : 1.3), knot[1] + i * (run ? .2 : .75) + Math.sin(w) * i * (run ? .32 : .18) + k * 1.4]); }
      for (let i = 0; i < pts.length - 1; i++) { ctx.strokeStyle = i % 3 === 2 ? R.band[0] : R.band[1]; ctx.lineWidth = 2.4 + K * 1.6 - i * .16; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); ctx.stroke(); }
    }
    // sheathed katana across the back
    if (!slash) { limb(ctx, [[sh[0] - 6, hip[1] + 1], [sh[0] + 4, sh[1] - 9]], 2.6, SHEATH); limb(ctx, [[sh[0] + 4, sh[1] - 9], [sh[0] + 6.5, sh[1] - 12.5]], 2.4, ['#3a0f17', '#8e2a35', '#c23a48']); ctx.fillStyle = GOLD[1]; ctx.fillRect(sh[0] + 3, sh[1] - 9.5, 2.4, 1.6); }
    else limb(ctx, [[sh[0] - 6, hip[1] + 1], [sh[0] + 4, sh[1] - 9]], 2.6, SHEATH);
    // back arm + back leg
    limb(ctx, arm(...armB), 3.2 + K * 1.8, backCloth);
    const lb = leg(...legB); limb(ctx, lb.slice(0, 2), 4.2 + K * 1.8, backCloth); limb(ctx, lb.slice(1), 3.6 + K * 1.8, backCloth);
    ctx.fillStyle = BOOT[1]; ctx.fill(ellipse(lb[2][0] + 1.4, lb[2][1] + .6, 2.6, 1.4));
    // torso (gi) with crossover fold and obi belt
    const t = new Path2D(); t.moveTo(sh[0] - 5.2, sh[1] - .6); t.quadraticCurveTo(sh[0], sh[1] - 2.4, sh[0] + 4.6, sh[1] - .2); t.lineTo(hip[0] + 5, hip[1] + .4); t.quadraticCurveTo(hip[0], hip[1] + 2.2, hip[0] - 5.4, hip[1] + .2); t.closePath();
    shapeShaded(ctx, t, R.cloth);
    ctx.strokeStyle = R.cloth[2]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sh[0] - 2.6, sh[1] - .4); ctx.lineTo(sh[0] + 2.2, sh[1] + 6.5); ctx.stroke();
    ctx.strokeStyle = R.cloth[0]; ctx.beginPath(); ctx.moveTo(sh[0] + 2.6, sh[1] + .2); ctx.lineTo(sh[0] - .2, sh[1] + 4.2); ctx.stroke();
    const belt = new Path2D(); belt.rect(hip[0] - 5.2, hip[1] - 3.4, 10.4, 2.6); shapeShaded(ctx, belt, R.band, false);
    ctx.fillStyle = R.band[2]; ctx.fillRect(hip[0] - 3.2, hip[1] - 3.2, 2, 2); // knot
    // front leg
    const lf = leg(...legF); limb(ctx, lf.slice(0, 2), 4.4 + K * 1.8, R.cloth); limb(ctx, lf.slice(1), 3.8 + K * 1.8, R.cloth);
    ctx.fillStyle = BOOT[1]; ctx.fill(ellipse(lf[2][0] + 1.6, lf[2][1] + .6, 2.8, 1.5)); ctx.fillStyle = BOOT[2]; ctx.fillRect(lf[2][0] - .4, lf[2][1] - .8, 2.4, .9);
    // hood / head
    shapeShaded(ctx, ellipse(head[0], head[1] - K * 1.5, 6.3 + K * 2.6, 6.6 + K * 2.4), R.cloth);
    // face opening + glowing eyes
    const face = new Path2D(); face.roundRect(head[0] + .4, head[1] - 1.8 - K, 5.6 + K * 3, 3.3 + K * 1.8, 1.4); ctx.fillStyle = SKIN[1]; ctx.fill(face); ctx.fillStyle = SKIN[0]; ctx.fillRect(head[0] + .4, head[1] + .7, 5.6, .8);
    const blink = !run && !slash && f > .9;
    ctx.fillStyle = blink ? SKIN[0] : EYE; if (K) { ctx.fillRect(head[0] + 2.2, head[1] - 1.6, 2.4, blink ? .8 : 2.4); ctx.fillRect(head[0] + 6, head[1] - 1.6, 2.4, blink ? .8 : 2.4); } else { ctx.fillRect(head[0] + 2.4, head[1] - .9, 1.3, blink ? .5 : 1.2); ctx.fillRect(head[0] + 4.6, head[1] - .9, 1.3, blink ? .5 : 1.2); }
    // headband + knot
    limb(ctx, [[head[0] - 6 - K * 2.4, head[1] - 3.2 - K * 3], [head[0] + 6.2 + K * 2.6, head[1] - 3.6 - K * 3]], 2.4 + K * 1.8, R.band);
    ctx.fillStyle = R.band[2]; ctx.fill(ellipse(knot[0], knot[1], 1.5, 1.3));
    // front arm, with a drawn katana when slashing
    const af = arm(...armF);
    if (slash) {
      const hand = af[2], ang = Math.atan2(af[2][1] - af[1][1], af[2][0] - af[1][0]);
      const tip = add(hand, [Math.cos(ang) * 15, Math.sin(ang) * 15]);
      ctx.strokeStyle = STEEL[0]; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...hand); ctx.lineTo(...tip); ctx.stroke();
      ctx.strokeStyle = STEEL[2]; ctx.lineWidth = .9; ctx.beginPath(); ctx.moveTo(hand[0] - .5, hand[1] - .5); ctx.lineTo(tip[0] - .5, tip[1] - .5); ctx.stroke();
      if (f > .35 && f < .8) { ctx.strokeStyle = 'rgba(232,255,253,.95)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.arc(sh[0], sh[1], 17, -1.6, -1.6 + (f - .3) * 4.5); ctx.stroke(); }
    }
    limb(ctx, af, 3.4 + K * 1.8, R.cloth);
    ctx.fillStyle = SKIN[1]; ctx.fill(ellipse(af[2][0], af[2][1], 1.6, 1.6));
  }
  const ninjaFrames = (mode, n, robe = 'midnight') => Array.from({ length: n }, (_, i) => pixelize(48, 48, ctx => drawNinja(ctx, { mode, f: i / n, robe }), ninjaPalette(RAMPS[robe])));
  // map-scale ninja: same rig, chibi proportions, rendered at half resolution so its pixels match the map's
  const ninjaMapFrames = (mode, n, robe = 'midnight') => Array.from({ length: n }, (_, i) => pixelize(24, 24, ctx => { ctx.scale(.5, .5); drawNinja(ctx, { mode, f: i / n, robe, chibi: true }); }, ninjaPalette(RAMPS[robe])));

  // ---------------- the Bog King (frog boss) ----------------
  const FROG = { skin: ['#244a22', '#4f8a3a', '#7cb85a'], belly: ['#a89a58', '#d8d08a', '#f2ecc0'], cape: ['#1e1230', '#432a6a', '#6a4a9c'], gold: GOLD, eye: ['#c46a10', '#ffb347', '#fff0b0'], mouth: '#3a0f17', tongue: ['#8e2a45', '#d9516a', '#f28aa0'] };
  const frogPalette = [...FROG.skin, ...FROG.belly, ...FROG.cape, ...GOLD, ...FROG.eye, FROG.mouth, ...FROG.tongue, '#0d0f17', '#ffffff', '#8fe3df', '#2c8a7e'];
  function drawFrog(ctx, { f, attack }) {
    const p = f * Math.PI * 2, breath = (Math.sin(p) + 1) / 2;
    const cx = 40, by = 64;
    // royal cape
    const cape = new Path2D(); cape.moveTo(22, 30); cape.quadraticCurveTo(40, 22, 58, 30); cape.lineTo(66, by - 2); cape.quadraticCurveTo(40, by + 2, 14, by - 2); cape.closePath(); shapeShaded(ctx, cape, FROG.cape);
    ctx.fillStyle = GOLD[1]; ctx.fillRect(15, by - 4, 50, 1.4);
    // haunches
    shapeShaded(ctx, ellipse(cx - 18, by - 10, 11, 9), FROG.skin); shapeShaded(ctx, ellipse(cx + 18, by - 10, 11, 9), FROG.skin);
    // body
    shapeShaded(ctx, ellipse(cx, by - 22, 23, 19 - breath * .6), FROG.skin);
    shapeShaded(ctx, ellipse(cx, by - 16, 15, 11), FROG.belly);
    // throat sac inflates
    shapeShaded(ctx, ellipse(cx, by - 27, 9 + breath * 2.5, 4.5 + breath * 2.2), FROG.belly);
    // head
    shapeShaded(ctx, ellipse(cx, by - 35, 21, 11), FROG.skin);
    // warts
    [[-12, -40], [9, -42], [15, -30], [-17, -26], [3, -46], [-6, -22]].forEach(([dx, dy]) => { ctx.fillStyle = FROG.skin[0]; ctx.fill(ellipse(cx + dx, by + dy, 1.2, .9)); ctx.fillStyle = FROG.skin[2]; ctx.fillRect(cx + dx - .8, by + dy - 1, .8, .6); });
    // eyes with heavy angry lids
    const blink = f > .86 && f < .96;
    for (const s of [-1, 1]) {
      const ex = cx + s * 12, ey = by - 45;
      shapeShaded(ctx, ellipse(ex, ey, 6.4, 6), FROG.skin);
      ctx.fillStyle = FROG.eye[1]; ctx.fill(ellipse(ex, ey + .6, 4.4, 4.2));
      ctx.fillStyle = FROG.eye[0]; ctx.fill(ellipse(ex + .8, ey + 1.6, 3.2, 3));
      ctx.fillStyle = '#0d0f17'; ctx.fillRect(ex - .6, ey - 2.6, 1.4, 6.2);
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ex - 2.4, ey - 1.8, 1.2, 1.2);
      // lid: slanted inward for a scowl; closes on blink
      const lid = new Path2D(); lid.moveTo(ex - 6.6, ey - (s < 0 ? 5 : 1.5)); lid.lineTo(ex + 6.6, ey - (s < 0 ? 1.5 : 5)); lid.lineTo(ex + 6.6, ey - 7); lid.lineTo(ex - 6.6, ey - 7); lid.closePath();
      ctx.save(); ctx.clip(ellipse(ex, ey, 6.4, 6)); ctx.fillStyle = FROG.skin[1]; ctx.fill(lid); if (blink) { ctx.fillStyle = FROG.skin[1]; ctx.fill(ellipse(ex, ey, 6.4, 6)); } ctx.restore();
      ctx.strokeStyle = FROG.skin[0]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ex - 6, ey - (s < 0 ? 4.6 : 1.3)); ctx.lineTo(ex + 6, ey - (s < 0 ? 1.3 : 4.6)); ctx.stroke();
    }
    // crown
    const crown = new Path2D(); crown.moveTo(cx - 7, by - 49); crown.lineTo(cx - 7, by - 55); crown.lineTo(cx - 4, by - 52); crown.lineTo(cx, by - 58); crown.lineTo(cx + 4, by - 52); crown.lineTo(cx + 7, by - 55); crown.lineTo(cx + 7, by - 49); crown.closePath();
    shapeShaded(ctx, crown, GOLD); ctx.fillStyle = '#c2463f'; ctx.fillRect(cx - .8, by - 53, 1.8, 1.8); ctx.fillStyle = '#8fe3df'; ctx.fillRect(cx - 5, by - 51.5, 1.4, 1.4); ctx.fillRect(cx + 3.8, by - 51.5, 1.4, 1.4);
    // mouth: a wide grumpy line, opening for the tongue
    ctx.strokeStyle = FROG.mouth; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 19, by - 31); ctx.quadraticCurveTo(cx, by - 28 + (attack ? 3 : 0), cx + 19, by - 31); ctx.stroke();
    ctx.fillStyle = FROG.skin[0]; ctx.fillRect(cx - 3, by - 38, 1.2, 1); ctx.fillRect(cx + 2, by - 38, 1.2, 1);
    if (attack) { const len = Math.sin(f * Math.PI) * 34; limb(ctx, [[cx - 4, by - 29], [cx - 4 - len, by - 27 - Math.sin(f * 9) * 2]], 3.2, FROG.tongue); ctx.fillStyle = FROG.tongue[2]; ctx.fill(ellipse(cx - 6 - len, by - 27, 2.6, 2.2)); }
    // sceptre with a glowing orb
    limb(ctx, [[cx + 24, by - 4], [cx + 28, by - 40]], 2, GOLD);
    ctx.fillStyle = '#2c8a7e'; ctx.fill(ellipse(cx + 28.4, by - 43, 3.4, 3.4)); ctx.fillStyle = '#8fe3df'; ctx.fill(ellipse(cx + 27.4, by - 44, 1.6, 1.6));
    // front hands on the belly / gripping the sceptre
    shapeShaded(ctx, ellipse(cx - 14, by - 8, 4.4, 2.8), FROG.skin); shapeShaded(ctx, ellipse(cx + 24, by - 20, 3.6, 3), FROG.skin);
  }
  const frogFrames = (n, attack) => Array.from({ length: n }, (_, i) => pixelize(80, 68, ctx => drawFrog(ctx, { f: i / n, attack }), frogPalette, false, SHADOW));

  // ---------------- the Frost Wyrm ----------------
  let ICE = ['#16263f', '#2f5680', '#5f97c8', '#a8d6f2'], HORN = ['#7a7262', '#cfc6b0', '#f2ecdc'], MEM = ['#122036', '#22406a', '#3d6a9c'];
  let wyrmPalette = [...ICE, ...HORN, ...MEM, '#b9fff8', '#ffffff', '#0b1020', '#e6f4ff'];
  function drawWyrm(ctx, { f, breath }) {
    const p = f * Math.PI * 2, flap = Math.sin(p);
    const body = [60, 58 + flap * 1.2];
    // wings (far wing first, darker), membrane between finger bones
    const wing = (side, depth) => {
      const shoulder = [body[0] + side * 6, body[1] - 12];
      const a = -.35 - flap * .55;
      const elbow = add(shoulder, rot(side * 22, -8, side * a));
      const tips = [[side * 26, -16], [side * 30, -2], [side * 24, 10], [side * 14, 16]].map(v => add(elbow, rot(...v, side * a * .7)));
      const mem = new Path2D(); mem.moveTo(...shoulder); mem.lineTo(...elbow); tips.forEach((t, i) => { const mid = i ? [(tips[i - 1][0] + t[0]) / 2 + side * 2, (tips[i - 1][1] + t[1]) / 2 + 3] : t; i ? mem.quadraticCurveTo(...mid, ...t) : mem.lineTo(...t); }); mem.lineTo(body[0] + side * 4, body[1] + 2); mem.closePath();
      shapeShaded(ctx, mem, depth ? [MEM[0], MEM[0], MEM[1]] : MEM);
      limb(ctx, [shoulder, elbow], 3, depth ? [ICE[0], ICE[0], ICE[1]] : ICE);
      tips.forEach(t => limb(ctx, [elbow, t], 1.4, depth ? [ICE[0], ICE[1], null] : [ICE[0], ICE[2], null]));
    };
    wing(1, true);
    // tail curling behind
    const tail = []; for (let i = 0; i <= 12; i++) tail.push([body[0] + 10 + i * 2.6, body[1] + 8 - Math.sin(i / 3 + p) * 4 - i * .3]);
    for (let i = 0; i < tail.length - 1; i++) limb(ctx, [tail[i], tail[i + 1]], 7 - i * .5, ICE);
    // hind legs
    limb(ctx, [[body[0] + 6, body[1] + 6], [body[0] + 10, body[1] + 14], [body[0] + 6, body[1] + 18]], 5, ICE);
    // body + belly plates
    shapeShaded(ctx, ellipse(body[0], body[1], 15, 12), ICE);
    for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? ICE[3] : '#e6f4ff'; ctx.fill(ellipse(body[0] - 6 + k * 1.2, body[1] - 4 + k * 3.4, 6 - k * .5, 1.5)); }
    limb(ctx, [[body[0] - 6, body[1] + 6], [body[0] - 9, body[1] + 14], [body[0] - 13, body[1] + 17]], 5, ICE);
    // neck S-curve to the head, swaying
    const sway = Math.sin(p + .8) * 1.6;
    const neck = [[body[0] - 8, body[1] - 6], [body[0] - 14, body[1] - 16], [body[0] - 12 + sway, body[1] - 26], [body[0] - 20 + sway, body[1] - 33]];
    limb(ctx, neck, 8, ICE);
    for (let k = 0; k < 4; k++) { const [x, y] = neck[Math.min(3, k)]; const sp = new Path2D(); sp.moveTo(x + 3, y - 1); sp.lineTo(x + 7, y - 4); sp.lineTo(x + 4, y + 2); sp.closePath(); ctx.fillStyle = ICE[3]; ctx.fill(sp); }
    // head: skull + snout + jaw (opens when breathing frost)
    const hd = [body[0] - 24 + sway, body[1] - 36];
    const open = breath ? Math.sin(f * Math.PI) * 4 : .6;
    const jaw = new Path2D(); jaw.moveTo(hd[0] + 4, hd[1] + 2); jaw.lineTo(hd[0] - 12, hd[1] + 3 + open); jaw.lineTo(hd[0] - 11, hd[1] + 5 + open); jaw.lineTo(hd[0] + 5, hd[1] + 6); jaw.closePath(); shapeShaded(ctx, jaw, ICE);
    const skull = new Path2D(); skull.moveTo(hd[0] + 7, hd[1] - 4); skull.quadraticCurveTo(hd[0], hd[1] - 7.5, hd[0] - 8, hd[1] - 3); skull.lineTo(hd[0] - 14, hd[1] + 1); skull.lineTo(hd[0] - 12, hd[1] + 3); skull.lineTo(hd[0] + 6, hd[1] + 3); skull.closePath(); shapeShaded(ctx, skull, ICE);
    ctx.fillStyle = '#e6f4ff'; for (let k = 0; k < 4; k++) ctx.fillRect(hd[0] - 10 + k * 3, hd[1] + 2.4, .9, 1.3);
    // horns swept back
    limb(ctx, [[hd[0] + 3, hd[1] - 5], [hd[0] + 10, hd[1] - 10], [hd[0] + 15, hd[1] - 9]], 2.2, HORN);
    limb(ctx, [[hd[0] + 5, hd[1] - 3], [hd[0] + 12, hd[1] - 5], [hd[0] + 16, hd[1] - 3]], 1.8, HORN);
    // glowing eye
    ctx.fillStyle = '#b9fff8'; ctx.fillRect(hd[0] - 3, hd[1] - 3.2, 3, 1.3); ctx.fillStyle = '#ffffff'; ctx.fillRect(hd[0] - 2.4, hd[1] - 3, 1, 1);
    wing(-1, false);
    // frost breath
    if (breath && f > .3) for (let k = 0; k < 26; k++) { const d = (f - .3) * 60 * (k / 26 + .3); const a = 2.9 + (Math.sin(k * 7.3) * .25); ctx.fillStyle = k % 3 ? '#a8d6f2' : '#ffffff'; ctx.fillRect(hd[0] - 13 + Math.cos(a) * d, hd[1] + 4 + Math.sin(a) * d + Math.sin(k) * 2, 1.6, 1.6); }
  }
  const wyrmFrames = (n, breath) => Array.from({ length: n }, (_, i) => pixelize(110, 84, ctx => drawWyrm(ctx, { f: i / n, breath }), wyrmPalette));


    const WYRM_VARIANTS = {
      ice: [['#16263f', '#2f5680', '#5f97c8', '#a8d6f2'], ['#7a7262', '#cfc6b0', '#f2ecdc'], ['#122036', '#22406a', '#3d6a9c']],
      void: [['#0e0a1c', '#2a1d48', '#4a2f7a', '#8a5ac8'], ['#8a3a14', '#e07a3a', '#ffb07a'], ['#0a0612', '#1a1030', '#2e1c52']],
    };
    const wyrmVariantFrames = (n, breath, v) => { [ICE, HORN, MEM] = WYRM_VARIANTS[v]; wyrmPalette = [...ICE, ...HORN, ...MEM, '#b9fff8', '#ffffff', '#0b1020', '#e6f4ff']; return Array.from({ length: n }, (_, i) => pixelize(110, 84, ctx => drawWyrm(ctx, { f: i / n, breath }), wyrmPalette, false, SHADOW)); };
    return { ninjaFrames, ninjaMapFrames, frogFrames, wyrmVariantFrames, RAMPS };
  })();
  // the game's ninja: style C (shadow silhouette), chosen from journal/design/ninja-styles-sketch.html
  const N = (() => {
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  function pixelize(w, h, draw, palette, { outline = '#07060d', thick = false, rim = null } = {}) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); draw(ctx);
    const img = ctx.getImageData(0, 0, w, h), d = img.data, P = palette.map(hex), O = hex(outline);
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { if (d[i * 4 + 3] < 120) { d[i * 4 + 3] = 0; continue; } let best = 0, bd = 1e9; for (let k = 0; k < P.length; k++) { const dr = d[i * 4] - P[k][0], dg = d[i * 4 + 1] - P[k][1], db = d[i * 4 + 2] - P[k][2]; const dist = dr * dr * .3 + dg * dg * .59 + db * db * .11; if (dist < bd) { bd = dist; best = k; } } d[i * 4] = P[best][0]; d[i * 4 + 1] = P[best][1]; d[i * 4 + 2] = P[best][2]; d[i * 4 + 3] = 255; solid[i] = 1; }
    // rim light: solid pixels whose upper-left neighbour is empty catch the light
    if (rim) { const R = hex(rim); for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) { const i = y * w + x; if (solid[i] && (!solid[i - 1] || !solid[i - w]) && !(d[i * 4] > 200 && d[i * 4 + 1] < 120)) { d[i * 4] = R[0]; d[i * 4 + 1] = R[1]; d[i * 4 + 2] = R[2]; } } }
    const mark = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i]) continue; if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) mark[i] = 1; }
    if (thick) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i] || mark[i]) continue; if ((x > 0 && mark[i - 1] === 1) || (y < h - 1 && mark[i + w] === 1)) mark[i] = 2; }
    for (let i = 0; i < w * h; i++) if (mark[i]) { d[i * 4] = O[0]; d[i * 4 + 1] = O[1]; d[i * 4 + 2] = O[2]; d[i * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0); return c.toDataURL();
  }
  const ellipse = (cx, cy, rx, ry) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); return p; };
  function shaded(ctx, path, [shade, base, light]) { ctx.fillStyle = shade; ctx.fill(path); ctx.save(); ctx.clip(path); ctx.translate(-1.1, -1.1); ctx.fillStyle = base; ctx.fill(path); ctx.restore(); if (light) { ctx.save(); ctx.clip(path); ctx.strokeStyle = light; ctx.lineWidth = 1; ctx.translate(.6, .6); ctx.stroke(path); ctx.restore(); } }
  function limb(ctx, pts, w, [shade, base, light]) { const line = (col, width, ox = 0, oy = 0) => { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy)); ctx.stroke(); }; line(shade, w); line(base, w - 1.3, -.55, -.55); if (light) line(light, 1, -1.1, -1.2); }
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

  // One parameterised rig; each style is just proportions + palette + finishing.
  function drawNinja(ctx, mode, f, S) {
    const p = f * Math.PI * 2, run = mode === 'run', slash = mode === 'slash';
    const bob = run ? -Math.abs(Math.sin(p)) * 1.6 + .8 : slash ? 0 : Math.sin(p) * .45, lean = run ? .2 : slash ? .14 : .04;
    const hip = [S.cx, S.hipY + bob], sh = [S.cx + 1 + lean * 9, S.shY + bob], head = [S.cx + 2.5 + lean * 11, S.headY + bob];
    const spread = S.stance;
    const legF = run ? [Math.sin(p) * .95, Math.max(0, Math.cos(p)) * 1.2 + .15] : slash ? [.6, .4] : [.28 * spread, .12];
    const legB = run ? [-Math.sin(p) * .95, Math.max(0, -Math.cos(p)) * 1.2 + .15] : slash ? [-.5, .2] : [-.22 * spread, .1];
    const armF = run ? [-Math.sin(p) * 1.0, -1.25] : slash ? [-2.4 + f * 4.2, -.4] : S.guard ? [.95 + Math.sin(p) * .05, -1.55] : [.15 + S.armOut, -.55];
    const armB = run ? [Math.sin(p) * 1.0, -1.25] : slash ? [.8, -1.2] : S.guard ? [.55, -1.8] : [-.2 - S.armOut, -.65];
    const leg = (a, bend) => { const knee = add(hip, rot(0, S.thigh, -a)); return [hip, knee, add(knee, rot(0, S.shin, -a + bend))]; };
    const arm = (a, bend, side) => { const s0 = add(sh, [side * S.shoulder * .25, 1]); const elbow = add(s0, rot(0, S.upper, -a)); return [s0, elbow, add(elbow, rot(0, S.upper, -a - bend))]; };
    const C = S.cloth, back = [C[0], C[0], C[1]], W = S.w;
    // scarf
    const knot = [head[0] - S.headR * .9, head[1] - S.headR * .4];
    for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= S.scarfLen; i++) { const wv = p * (run ? 2 : 1) + i * .7 + k * 1.3; pts.push([knot[0] - i * (run ? 1.9 : 1.3), knot[1] + i * (run ? .2 : .7) + Math.sin(wv) * i * (run ? .32 : .18) + k * 1.4]); }
      for (let i = 0; i < pts.length - 1; i++) { ctx.strokeStyle = i % 3 === 2 ? S.band[0] : S.band[1]; ctx.lineWidth = Math.max(1, S.scarfW - i * .14); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); ctx.stroke(); } }
    // sheathed katana
    limb(ctx, [[sh[0] - 6, hip[1] + 1], [sh[0] + 4, sh[1] - 9]], 2.6 + W * .4, S.sheath); ctx.fillStyle = '#c79f4a'; ctx.fillRect(sh[0] + 3, sh[1] - 9.5, 2.4, 1.6);
    if (!slash) limb(ctx, [[sh[0] + 4, sh[1] - 9], [sh[0] + 6.5, sh[1] - 12.5]], 2.4 + W * .4, S.wrap);
    const ab = arm(...armB, -1); limb(ctx, ab, 3.2 + W, back); ctx.fillStyle = S.hand; ctx.fill(ellipse(ab[2][0], ab[2][1], 1.9 + W * .3, 1.9 + W * .3));
    const lb = leg(...legB); limb(ctx, lb.slice(0, 2), 4.2 + W, back); limb(ctx, lb.slice(1), 3.6 + W, back);
    ctx.fillStyle = S.boot; ctx.fill(ellipse(lb[2][0] + 1.4, lb[2][1] + .6, 2.6 + W * .3, 1.4 + W * .2));
    // torso
    // sculpted 3/4 torso: trapezius → chest → taper to the waist → curved back (no slab)
    const mid = (sh[1] + hip[1]) / 2, t = new Path2D();
    t.moveTo(sh[0] - S.shoulder, sh[1] + .5);
    t.quadraticCurveTo(sh[0] - S.shoulder * .2, sh[1] - 2.6, sh[0] + S.shoulder * .75, sh[1] - .8);
    t.quadraticCurveTo(sh[0] + S.shoulder * 1.08, sh[1] + 3, sh[0] + S.shoulder * .72, sh[1] + 6);
    t.quadraticCurveTo(hip[0] + S.waist * .9, mid + 3, hip[0] + S.waist, hip[1] + .4);
    t.quadraticCurveTo(hip[0], hip[1] + 2, hip[0] - S.waist - .4, hip[1] + .2);
    t.quadraticCurveTo(hip[0] - S.waist - 1.4, mid, sh[0] - S.shoulder, sh[1] + .5);
    t.closePath(); shaded(ctx, t, C);
    ctx.strokeStyle = C[2]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sh[0] - 2.6, sh[1] - .4); ctx.lineTo(sh[0] + 2.2, sh[1] + 6.5); ctx.stroke();
    const belt = new Path2D(); belt.rect(hip[0] - S.waist - .2, hip[1] - 3.4, (S.waist + .2) * 2, 2.6); shaded(ctx, belt, S.band);
    const lf = leg(...legF); limb(ctx, lf.slice(0, 2), 4.4 + W, C); limb(ctx, lf.slice(1), 3.8 + W, C);
    ctx.fillStyle = S.boot; ctx.fill(ellipse(lf[2][0] + 1.6, lf[2][1] + .6, 2.8 + W * .3, 1.5 + W * .2));
    // head
    shaded(ctx, ellipse(head[0], head[1], S.headR, S.headR * 1.04), C);
    const face = new Path2D(); face.roundRect(head[0] + .4, head[1] - S.headR * .3, S.headR * .9, S.headR * .52, 1.4);
    ctx.fillStyle = S.skin; ctx.fill(face);
    const e = S.eye; ctx.fillStyle = S.eyeCol;
    ctx.fillRect(head[0] + S.headR * .36, head[1] - S.headR * .16, e, e * (S.eyeTall || .9)); ctx.fillRect(head[0] + S.headR * .72, head[1] - S.headR * .16, e, e * (S.eyeTall || .9));
    limb(ctx, [[head[0] - S.headR * .96, head[1] - S.headR * .5], [head[0] + S.headR, head[1] - S.headR * .56]], 2.4 + W * .9, S.band);
    ctx.fillStyle = S.band[2]; ctx.fill(ellipse(knot[0], knot[1], 1.5 + W * .4, 1.3 + W * .4));
    const af = arm(...armF, 1);
    if (slash) { // drawn katana + slash arc
      const hand = af[2], ang = Math.atan2(af[2][1] - af[1][1], af[2][0] - af[1][0]), tip = add(hand, [Math.cos(ang) * (S.thigh + S.shin), Math.sin(ang) * (S.thigh + S.shin)]);
      ctx.strokeStyle = '#5d6378'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...hand); ctx.lineTo(...tip); ctx.stroke();
      ctx.strokeStyle = '#eef2fa'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hand[0] - .5, hand[1] - .5); ctx.lineTo(tip[0] - .5, tip[1] - .5); ctx.stroke();
      if (f > .35 && f < .8) { ctx.strokeStyle = 'rgba(232,255,253,.95)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(sh[0], sh[1], S.thigh + S.shin + 4, -1.6, -1.6 + (f - .3) * 4.5); ctx.stroke(); }
    }
    limb(ctx, af, 3.4 + W, C);
    ctx.fillStyle = S.hand; ctx.fill(ellipse(af[2][0], af[2][1], 2.1 + W * .3, 2.1 + W * .3)); ctx.fillStyle = S.band[1]; ctx.fillRect(af[2][0] - 2, af[2][1] + 1.2, 4, 1);
  }

  const STYLES = {
    A: { size: [48, 48], scale: 4, cx: 23, hipY: 33, shY: 24, headY: 13, headR: 9.2, thigh: 5.4, shin: 5.4, upper: 4.4, shoulder: 5, waist: 4.6, stance: 1, armOut: .1, w: 1.6, scarfLen: 7, scarfW: 3.4, eye: 2.6, eyeTall: 1, cloth: ['#1b2034', '#2c3352', '#46507a'], band: ['#6e1e2a', '#c23a48', '#ee6a72'], sheath: ['#140e0b', '#2a1d15', '#4a3424'], wrap: ['#3a0f17', '#8e2a35', '#c23a48'], boot: '#161a28', skin: '#e8b892', hand: '#e8b892', eyeCol: '#9ff6f0', finish: { thick: false } },
    B: { size: [48, 64], scale: 3.4, cx: 23, hipY: 38, shY: 20, headY: 11.6, headR: 5.4, thigh: 9.4, shin: 9.6, upper: 6.4, shoulder: 5.8, waist: 4, guard: true, stance: 1.5, armOut: .35, w: 1.1, scarfLen: 9, scarfW: 2.8, eye: 1.4, eyeTall: .8, cloth: ['#10131f', '#232a45', '#4a5a8e'], band: ['#7a1420', '#e0263c', '#ff7a6a'], sheath: ['#0b0806', '#2a1d15', '#5a4030'], wrap: ['#3a0f17', '#b0283a', '#ff5a5a'], boot: '#0c0e16', skin: '#e2a47a', hand: '#e2a47a', eyeCol: '#ffffff', finish: { thick: true } },
    C: { size: [48, 52], scale: 3.8, cx: 23, hipY: 33, shY: 21.5, headY: 13, headR: 7.2, thigh: 7.6, shin: 7.8, upper: 5.6, shoulder: 5.2, waist: 3.8, guard: true, stance: 1.25, armOut: .15, w: 1.5, scarfLen: 13, scarfW: 3, eye: 1.6, eyeTall: .7, cloth: ['#07070d', '#0f0f1a', '#191928'], band: ['#b4381a', '#ff6a2a', '#ffb07a'], sheath: ['#050508', '#0c0c14', '#16161f'], wrap: ['#050508', '#0c0c14', '#16161f'], boot: '#050508', skin: '#0f0f1a', hand: '#0f0f1a', eyeCol: '#ffd27a', finish: { rim: '#ff9a5a' } },
  };
  const palette = S => [...S.cloth, ...S.band, ...S.sheath, ...S.wrap, S.boot, S.skin, S.hand, S.eyeCol, '#c79f4a', S.finish.rim || '#000000', '#5d6378', '#aeb6c9', '#eef2fa', '#e8fffd'];
  const frames = (S, mode, n, sz = S.size, k = 1) => Array.from({ length: n }, (_, i) => pixelize(sz[0], sz[1], ctx => { ctx.scale(k, k); drawNinja(ctx, mode, i / n, S); }, palette(S), S.finish));


    return { frames, STYLES };
  })();
  // ======================= gear (journal/design/gear-sketch.html) =======================
  const GEAR = (() => {

  /* ================= helpers ================= */
  const TAU = Math.PI * 2;
  const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
  const lerp = (a, b, t) => a + (b - a) * t;
  const ez = t => t * t * (3 - 2 * t);
  const seg = (t, a, b) => clamp01((t - a) / (b - a));
  const rnd = i => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  const lv2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

  /* ---- crisp pixel primitives (integer pixels, no antialiasing) ---- */
  function rc(c, x, y, w, h, col, a = 1) { c.globalAlpha = a; c.fillStyle = col; c.fillRect(Math.round(x), Math.round(y), w, h); c.globalAlpha = 1; }
  function px(c, x, y, col, a = 1) { rc(c, x, y, 1, 1, col, a); }
  function disc(c, x, y, r, col, a = 1) {
    c.globalAlpha = a; c.fillStyle = col; const X = Math.round(x), Y = Math.round(y), R = Math.ceil(r);
    for (let dy = -R; dy <= R; dy++) { const q = r * r + .5 - dy * dy; if (q < 0) continue; const w = Math.floor(Math.sqrt(q)); c.fillRect(X - w, Y + dy, 2 * w + 1, 1); }
    c.globalAlpha = 1;
  }
  function ring(c, x, y, r, col, a = 1, th = 1) {
    c.globalAlpha = a; c.fillStyle = col; const X = Math.round(x), Y = Math.round(y), R = Math.ceil(r + th);
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { if (Math.abs(Math.hypot(dx, dy) - r) <= th / 2 + .2) c.fillRect(X + dx, Y + dy, 1, 1); }
    c.globalAlpha = 1;
  }
  function ellRing(c, x, y, rx, ry, col, a = 1) {
    c.globalAlpha = a; c.fillStyle = col; const steps = Math.max(16, Math.ceil(rx * 5));
    for (let i = 0; i < steps; i++) { const t = i / steps * TAU; c.fillRect(Math.round(x + Math.cos(t) * rx), Math.round(y + Math.sin(t) * ry), 1, 1); }
    c.globalAlpha = 1;
  }
  function line(c, x0, y0, x1, y1, col, a = 1, w = 1) {
    c.globalAlpha = a; c.fillStyle = col; x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let e = dx + dy, n = 0; const o = w >> 1;
    for (;;) { c.fillRect(x0 - o, y0 - o, w, w); if ((x0 === x1 && y0 === y1) || n++ > 600) break; const e2 = 2 * e; if (e2 >= dy) { e += dy; x0 += sx; } if (e2 <= dx) { e += dx; y0 += sy; } }
    c.globalAlpha = 1;
  }
  function polyline(c, pts, col, a = 1, w = 1) { for (let i = 0; i < pts.length - 1; i++) line(c, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], col, a, w); }
  function poly(c, pts, col, a = 1) {
    c.globalAlpha = a; c.fillStyle = col; let y0 = 1e9, y1 = -1e9; pts.forEach(p => { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (let y = Math.floor(y0); y <= Math.ceil(y1); y++) {
      const yy = y + .5, xs = [];
      for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; if ((p[1] <= yy && q[1] > yy) || (q[1] <= yy && p[1] > yy)) xs.push(p[0] + (yy - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) { const xa = Math.round(xs[k]), xb = Math.round(xs[k + 1]); if (xb > xa) c.fillRect(xa, y, xb - xa, 1); }
    }
    c.globalAlpha = 1;
  }
  // banded glow: stepped discs read as pixel art, not a smooth gradient
  function glow(c, x, y, r, col, a = 1) { disc(c, x, y, r, col, a * .16); disc(c, x, y, r * .72, col, a * .2); disc(c, x, y, r * .46, col, a * .28); }
  function flare(c, x, y, r, col = '#ffffff', core = '#ffffff') { line(c, x - r * 1.8, y, x + r * 1.8, y, col); line(c, x, y - r * 1.8, x, y + r * 1.8, col); disc(c, x, y, r, col); disc(c, x, y, r * .55, core); }
  function burst(c, x, y, u, n, len, cols, seed = 0) {
    if (u <= 0 || u >= 1) return; const e = 1 - (1 - u) * (1 - u);
    for (let i = 0; i < n; i++) { const ang = i / n * TAU + rnd(seed + i) * .7, L = len * (.6 + .6 * rnd(seed + i + 50)); const d0 = L * e * .5, d1 = L * e; line(c, x + Math.cos(ang) * d0, y + Math.sin(ang) * d0 * .85, x + Math.cos(ang) * d1, y + Math.sin(ang) * d1 * .85, cols[i % cols.length], 1 - u * u); }
  }
  // chunky comic-style hit star: spiky polygon in three tones plus thick shards
  function hitSpark(c, x, y, u, s, cols = ['#ffffff', '#ffcf9e', '#ff9a5a'], seed = 0) {
    if (u <= 0 || u >= 1) return;
    const star = R => { const P = []; for (let i = 0; i < 16; i++) { const a = i * TAU / 16 + .2, r = i % 2 ? R * .4 : R * (i % 4 === 0 ? 1.18 : .82); P.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return P; };
    if (u < .5) { const R = s * (.55 + .45 * Math.min(1, u * 5)) * (1 - u * .5), al = 1 - u * .6; poly(c, star(R), cols[2], al); poly(c, star(R * .66), cols[1], al); poly(c, star(R * .34), cols[0], 1); }
    const e = 1 - (1 - u) * (1 - u);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + rnd(seed + i) * .5, d0 = s * (.6 + .9 * e), d1 = d0 + s * .5 * (1 - u); line(c, x + Math.cos(a) * d0, y + Math.sin(a) * d0 * .85, x + Math.cos(a) * d1, y + Math.sin(a) * d1 * .85, cols[i % 3], (1 - u) , 2); }
    ring(c, x, y, s * (.5 + 1.4 * e), cols[1], (1 - u) * .8, 1);
  }
  function bolt(a, b, seed, jit = 7, n = 9) {
    const pts = [a], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    for (let i = 1; i < n; i++) { const u = i / n, o = (rnd(seed * 31 + i * 7.7) - .5) * 2 * jit * Math.sin(u * Math.PI); pts.push([a[0] + dx * u + nx * o, a[1] + dy * u + ny * o]); }
    pts.push(b); return pts;
  }
  function drawBolt(c, pts, k = 1, a = 1) {
    polyline(c, pts, '#6ab4ff', a * .28, Math.max(1, Math.round(6 * k)));
    polyline(c, pts, '#6ab4ff', a * .95, Math.max(1, Math.round(3 * k)));
    polyline(c, pts, '#cfe8ff', a, Math.max(1, Math.round(2 * k)));
    polyline(c, pts, '#ffffff', a, 1);
  }
  function drawStar(c, x, y, rot, r, base = '#aeb6c9', lite = '#eef2fa') {
    const mk = s => { const P = []; for (let k = 0; k < 4; k++) { const a0 = rot + k * TAU / 4; P.push([x + Math.cos(a0) * r * s, y + Math.sin(a0) * r * s]); const a1 = a0 + TAU / 8; P.push([x + Math.cos(a1) * r * s * .36, y + Math.sin(a1) * r * s * .36]); } return P; };
    poly(c, mk(1.18), '#07060d'); poly(c, mk(1), base); poly(c, mk(.62), lite); px(c, x, y, '#3a3f55');
  }
  function crescent(c, x, y, ang, a, b, off, cols, alpha = 1) {
    const ca = Math.cos(ang), sa = Math.sin(ang), R = Math.ceil(Math.max(a, b)) + 2, X = Math.round(x), Y = Math.round(y);
    c.globalAlpha = alpha;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
      const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca, m = lx * lx / (a * a) + ly * ly / (b * b); if (m > 1) continue;
      const s = (lx + off) * (lx + off) / (a * a) + ly * ly / (b * b); if (s <= 1) continue;
      c.fillStyle = (m < .5 && s > 1.35) ? cols[2] : (m < .8 && s > 1.12) ? cols[1] : cols[0]; c.fillRect(X + dx, Y + dy, 1, 1);
    }
    c.globalAlpha = 1;
  }
  function smoke(c, x, y, u, seed, k = 1) {
    if (u <= 0) return; const e = 1 - (1 - u) * (1 - u), fade = 1 - seg(u, .55, 1);
    for (let i = 0; i < 13; i++) {
      const ang = rnd(seed + i) * TAU, rr = (4 + rnd(seed + i + 9) * 14) * k * e, r = (4 + rnd(seed + i + 3) * 4) * k * (.45 + .55 * e);
      const cx = x + Math.cos(ang) * rr * 1.2, cy = y + Math.sin(ang) * rr * .55 - u * 9 * k;
      disc(c, cx, cy, r, '#3a3d52', fade); disc(c, cx - 1, cy - 1, r - 1.4, '#6a6f8a', fade); disc(c, cx - 1.6, cy - 1.8, Math.max(1, r - 3.2), '#aab0c8', fade * .95);
    }
  }
  const wid = w => typeof w === 'string' ? w : w.id;

  /* ================= robes ================= */
  // band ramps are [shade, base, light]. The body of style C stays shadow-black, so these are the
  // characters-v2 RAMPS hues pushed brighter so they read on a black figure.
  const ROBES = [
    { id: 'midnight', name: 'Midnight', how: 'Starting robe', band: ['#b4381a', '#ff6a2a', '#ffb07a'], cloth: ['#161926', '#262b40', '#3d4566'] },
    { id: 'crimson', name: 'Crimson', how: 'Beat 3 bosses', band: ['#6e1220', '#d0283c', '#ff7a80'], cloth: ['#3a0f17', '#6e1f2a', '#9a3442'] },
    { id: 'ivory', name: 'Ivory', how: '7-day streak', band: ['#8f95ab', '#e6e9f2', '#ffffff'], cloth: ['#8f95ab', '#cfd3e0', '#f4f6fb'] },
    { id: 'jade', name: 'Jade', how: '5 flawless stages', band: ['#1f6a4e', '#3fc08a', '#a6f0cc'], cloth: ['#183a2e', '#2f6a52', '#4f9a7a'] },
    { id: 'gold', name: 'Gold', how: 'Senior Certified', band: ['#8a6414', '#f0b630', '#fff0a0'], cloth: ['#5e440f', '#a87d22', '#e0b24a'] },
    { id: 'void', name: 'Void', how: 'Staff Certified', band: ['#3a1a78', '#8a4cff', '#d6b4ff'], cloth: ['#100b1c', '#2a1d48', '#4a2f7a'] },
  ];

  /* ================= ninja rig (style C, copied) ================= */
  function pixelize(w, h, draw, palette, { outline = '#07060d', thick = false, rim = null } = {}, fx = null) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; const ctx = c.getContext('2d'); draw(ctx);
    const img = ctx.getImageData(0, 0, w, h), d = img.data, P = palette.map(hex), O = hex(outline);
    const solid = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { if (d[i * 4 + 3] < 120) { d[i * 4 + 3] = 0; continue; } let best = 0, bd = 1e9; for (let k = 0; k < P.length; k++) { const dr = d[i * 4] - P[k][0], dg = d[i * 4 + 1] - P[k][1], db = d[i * 4 + 2] - P[k][2]; const dist = dr * dr * .3 + dg * dg * .59 + db * db * .11; if (dist < bd) { bd = dist; best = k; } } d[i * 4] = P[best][0]; d[i * 4 + 1] = P[best][1]; d[i * 4 + 2] = P[best][2]; d[i * 4 + 3] = 255; solid[i] = 1; }
    if (rim) { const R = hex(rim); for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) { const i = y * w + x; if (solid[i] && (!solid[i - 1] || !solid[i - w]) && !(d[i * 4] > 200 && d[i * 4 + 1] < 120)) { d[i * 4] = R[0]; d[i * 4 + 1] = R[1]; d[i * 4 + 2] = R[2]; } } }
    const mark = new Uint8Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i]) continue; if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) mark[i] = 1; }
    if (thick) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i] || mark[i]) continue; if ((x > 0 && mark[i - 1] === 1) || (y < h - 1 && mark[i + w] === 1)) mark[i] = 2; }
    for (let i = 0; i < w * h; i++) if (mark[i]) { d[i * 4] = O[0]; d[i * 4 + 1] = O[1]; d[i * 4 + 2] = O[2]; d[i * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0);
    if (fx) fx(ctx); // unoutlined crisp effect layer (glows, sparks, arcs) on top of the quantised body
    return c.toDataURL();
  }
  const ellipse = (cx, cy, rx, ry) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); return p; };
  function shaded(ctx, path, [shade, base, light]) { ctx.fillStyle = shade; ctx.fill(path); ctx.save(); ctx.clip(path); ctx.translate(-1.1, -1.1); ctx.fillStyle = base; ctx.fill(path); ctx.restore(); if (light) { ctx.save(); ctx.clip(path); ctx.strokeStyle = light; ctx.lineWidth = 1; ctx.translate(.6, .6); ctx.stroke(path); ctx.restore(); } }
  function limb(ctx, pts, w, [shade, base, light]) { const ln = (col, width, ox = 0, oy = 0) => { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy)); ctx.stroke(); }; ln(shade, w); ln(base, w - 1.3, -.55, -.55); if (light) ln(light, 1, -1.1, -1.2); }
  const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

  /* ---- attack poses ----
     pose vector: [armF angle, armF bend, armB angle, armB bend, lean, legF angle, legF bend, legB angle, legB bend, bob]
     angles: 0 = hanging down, +PI/2 = forward, PI = straight up, negative = behind */
  const GUARD = [.95, -1.55, .55, -1.8, .1, .35, .12, -.28, .1, 0];
  const mixP = (A, B, t) => A.map((v, i) => lerp(v, B[i], t));
  function keyed(f, wnd, str, wEnd = .36, rEnd = .52, back = .76) {
    if (f < wEnd) return mixP(GUARD, wnd, ez(f / wEnd));
    if (f < rEnd) return mixP(wnd, str, ez((f - wEnd) / (rEnd - wEnd)));
    if (f < back) return str.slice();
    return mixP(str, GUARD, ez((f - back) / (1 - back)));
  }
  const pulse = (f, a, b) => (f < a || f > b) ? 0 : Math.sin((f - a) / (b - a) * Math.PI);
  const ATK = {
    fists: f => { const p1 = pulse(f, .04, .3), p2 = pulse(f, .32, .58), p3 = pulse(f, .62, .94), m = Math.max(p1, p2, p3);
      const aF = lerp(lerp(GUARD[0], 1.5, p1), 2.05, p3), bF = lerp(lerp(GUARD[1], -.02, p1), -.4, p3);
      return [aF, bF, lerp(GUARD[2], 1.45, p2), lerp(GUARD[3], -.02, p2), .1 + .34 * m, .35 + .55 * m, .12 + .2 * m, -.28 - .4 * m, .1, 0, p1 + p3, p2]; },
    nunchaku: f => { const s = f * Math.PI * 4, spin = [1.0 + .5 * Math.sin(s), -.5 - .45 * Math.cos(s), .6, -1.5, .08, .38, .12, -.3, .1, 0], str = [1.5, -.12, .5, -1.2, .3, .85, .3, -.7, .15, 0];
      const k = ez(seg(f, .52, .66)), back = ez(seg(f, .8, 1)); return mixP(mixP(mixP(spin, str, k), GUARD, back), GUARD, 0); },
    shuriken: f => keyed(f, [-2.7, .45, 1.1, -.8, -.12, .5, .1, -.4, .1, 0], [1.55, -.15, -1, .5, .3, .85, .3, -.7, .15, 0]),
    katana: f => keyed(f, [2.9, -.55, .9, -.9, -.1, .5, .1, -.4, .1, 0], [1.3, .05, .3, -1.2, .32, .9, .35, -.75, .15, 0], .34, .5, .78),
    kunai: f => keyed(f, [-2.3, .35, 1.0, -.9, -.1, .45, .1, -.4, .1, 0], [1.5, -.1, -.7, .4, .28, .8, .3, -.65, .15, 0]),
    fireball: f => keyed(f, [-2.0, .25, 1.3, -.5, -.1, .45, .1, -.4, .1, 0], [1.55, 0, 1.0, -.2, .28, .85, .3, -.7, .15, 0]),
    lightning: f => keyed(f, [2.9, -.3, 3.3, .2, -.1, .4, .15, -.35, .1, -1], [1.5, -.05, 2.7, -.2, .2, .7, .2, -.55, .15, -.5]),
    spirit: f => keyed(f, [2.5, -.6, 2.5, -.6, -.06, .4, .15, -.35, .1, -.6], [1.45, 0, 1.3, .1, .25, .75, .25, -.6, .15, -.2]),
    eclipse: f => keyed(f, [3.0, -.2, 3.3, .2, -.04, .3, .55, -.3, .5, -3.2], [1.5, -.05, 1.4, .05, .2, .6, .45, -.5, .45, -2.6]),
  };

  function drawHeld(ctx, wp, f, af, ang, S) {
    const hand = af[2], d = [Math.cos(ang), Math.sin(ang)], at = k => [hand[0] + d[0] * k, hand[1] + d[1] * k];
    const stroke = (a, b, col, w) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); };
    if (wp === 'katana') {
      const tip = at(11.5); stroke(at(-3.5), at(1), '#3a2414', 2.4); ctx.fillStyle = '#c79f4a'; ctx.fill(ellipse(...at(1.6), 1.7, 1.7));
      stroke(at(2.4), tip, '#5d6378', 2.2); stroke([at(2.4)[0] - .5, at(2.4)[1] - .5], [tip[0] - .5, tip[1] - .5], '#eef2fa', 1);
    }
    if (wp === 'nunchaku') {
      const spin = TAU * 2 * ez(seg(f, 0, .6)), pv = at(7.5), phi = ang + spin, e2 = [pv[0] + Math.cos(phi) * 7.5, pv[1] + Math.sin(phi) * 7.5], s2 = [pv[0] + Math.cos(phi) * 2.2, pv[1] + Math.sin(phi) * 2.2];
      stroke(at(0), pv, '#6a4426', 2.4); stroke([hand[0] - .4, hand[1] - .5], [pv[0] - .4, pv[1] - .5], '#a8703c', 1);
      stroke(s2, e2, '#6a4426', 2.4); stroke([s2[0] - .4, s2[1] - .5], [e2[0] - .4, e2[1] - .5], '#a8703c', 1);
      ctx.fillStyle = '#aeb6c9'; ctx.fillRect(pv[0] - .7, pv[1] - .7, 1.6, 1.6); ctx.fillRect(s2[0] - .7, s2[1] - .7, 1.4, 1.4);
      ctx.fillStyle = '#3a2414'; ctx.fillRect(at(0)[0] - 1, at(0)[1] - 1, 2, 2);
    }
    if (wp === 'kunai' && f < .44) {
      const tip = at(6.5); stroke(at(-1), at(1.5), '#3a2414', 1.8); stroke(at(1.5), tip, '#5d6378', 2); stroke([at(1.5)[0] - .4, at(1.5)[1] - .4], [tip[0] - .4, tip[1] - .4], '#eef2fa', .9);
      ctx.strokeStyle = '#c79f4a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(...at(-2.6), 1.6, 0, TAU); ctx.stroke();
    }
  }

  function drawNinja(ctx, mode, f, S, opts = {}) {
    const wp = opts.weapon, atk = mode === 'attack' ? ATK[wp](f) : null;
    const p = f * Math.PI * 2, run = mode === 'run', slash = mode === 'slash', katana = atk && wp === 'katana';
    let bob = run ? -Math.abs(Math.sin(p)) * 1.6 + .8 : slash ? 0 : Math.sin(p) * .45, lean = run ? .2 : slash ? .14 : .04;
    let legF = run ? [Math.sin(p) * .95, Math.max(0, Math.cos(p)) * 1.2 + .15] : slash ? [.6, .4] : [.28 * S.stance, .12];
    let legB = run ? [-Math.sin(p) * .95, Math.max(0, -Math.cos(p)) * 1.2 + .15] : slash ? [-.5, .2] : [-.22 * S.stance, .1];
    let armF = run ? [-Math.sin(p) * 1.0, -1.25] : slash ? [-2.4 + f * 4.2, -.4] : S.guard ? [.95 + Math.sin(p) * .05, -1.55] : [.15 + S.armOut, -.55];
    let armB = run ? [Math.sin(p) * 1.0, -1.25] : slash ? [.8, -1.2] : S.guard ? [.55, -1.8] : [-.2 - S.armOut, -.65];
    if (atk) { armF = [atk[0], atk[1]]; armB = [atk[2], atk[3]]; lean = atk[4]; legF = [atk[5], atk[6]]; legB = [atk[7], atk[8]]; bob = atk[9] + (wp === 'eclipse' ? Math.sin(p * 2) * .5 : 0); }
    const hip = [S.cx, S.hipY + bob], sh = [S.cx + 1 + lean * 9, S.shY + bob], head = [S.cx + 2.5 + lean * 11, S.headY + bob];
    const leg = (a, bend) => { const knee = add(hip, rot(0, S.thigh, -a)); return [hip, knee, add(knee, rot(0, S.shin, -a + bend))]; };
    const arm = (a, bend, side) => { const s0 = add(sh, [side * S.shoulder * .25, 1]); const elbow = add(s0, rot(0, S.upper, -a)); return [s0, elbow, add(elbow, rot(0, S.upper, -a - bend))]; };
    const C = S.cloth, back = [C[0], C[0], C[1]], W = S.w;
    const knot = [head[0] - S.headR * .9, head[1] - S.headR * .4];
    for (let k = 0; k < 2; k++) { const pts = []; const fast = run || (atk && wp !== 'eclipse'); for (let i = 0; i <= S.scarfLen; i++) { const wv = p * (fast ? 2 : 1) + i * .7 + k * 1.3; pts.push([knot[0] - i * (fast ? 1.9 : 1.3), knot[1] + i * (fast ? .2 : .7) + Math.sin(wv) * i * (fast ? .32 : .18) + k * 1.4]); }
      for (let i = 0; i < pts.length - 1; i++) { ctx.strokeStyle = i % 3 === 2 ? S.band[0] : S.band[1]; ctx.lineWidth = Math.max(1, S.scarfW - i * .14); ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...pts[i]); ctx.lineTo(...pts[i + 1]); ctx.stroke(); } }
    limb(ctx, [[sh[0] - 6, hip[1] + 1], [sh[0] + 4, sh[1] - 9]], 2.6 + W * .4, S.sheath); ctx.fillStyle = '#c79f4a'; ctx.fillRect(sh[0] + 3, sh[1] - 9.5, 2.4, 1.6);
    if (!slash && !katana) limb(ctx, [[sh[0] + 4, sh[1] - 9], [sh[0] + 6.5, sh[1] - 12.5]], 2.4 + W * .4, S.wrap);
    const fistB = atk && wp === 'fists' ? 1 : 0;
    const ab = arm(...armB, -1); limb(ctx, ab, 3.2 + W, back); ctx.fillStyle = S.hand; ctx.fill(ellipse(ab[2][0], ab[2][1], 1.9 + W * .3 + fistB * .9, 1.9 + W * .3 + fistB * .9));
    if (fistB) { ctx.fillStyle = S.band[1]; ctx.fillRect(ab[2][0] - 3.2, ab[2][1] - 1.2, 2, 2.4); }
    const lb = leg(...legB); limb(ctx, lb.slice(0, 2), 4.2 + W, back); limb(ctx, lb.slice(1), 3.6 + W, back);
    ctx.fillStyle = S.boot; ctx.fill(ellipse(lb[2][0] + 1.4, lb[2][1] + .6, 2.6 + W * .3, 1.4 + W * .2));
    const mid = (sh[1] + hip[1]) / 2, t = new Path2D();
    t.moveTo(sh[0] - S.shoulder, sh[1] + .5);
    t.quadraticCurveTo(sh[0] - S.shoulder * .2, sh[1] - 2.6, sh[0] + S.shoulder * .75, sh[1] - .8);
    t.quadraticCurveTo(sh[0] + S.shoulder * 1.08, sh[1] + 3, sh[0] + S.shoulder * .72, sh[1] + 6);
    t.quadraticCurveTo(hip[0] + S.waist * .9, mid + 3, hip[0] + S.waist, hip[1] + .4);
    t.quadraticCurveTo(hip[0], hip[1] + 2, hip[0] - S.waist - .4, hip[1] + .2);
    t.quadraticCurveTo(hip[0] - S.waist - 1.4, mid, sh[0] - S.shoulder, sh[1] + .5);
    t.closePath(); shaded(ctx, t, C);
    ctx.strokeStyle = C[2]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(sh[0] - 2.6, sh[1] - .4); ctx.lineTo(sh[0] + 2.2, sh[1] + 6.5); ctx.stroke();
    const belt = new Path2D(); belt.rect(hip[0] - S.waist - .2, hip[1] - 3.4, (S.waist + .2) * 2, 2.6); shaded(ctx, belt, S.band);
    const lf = leg(...legF); limb(ctx, lf.slice(0, 2), 4.4 + W, C); limb(ctx, lf.slice(1), 3.8 + W, C);
    ctx.fillStyle = S.boot; ctx.fill(ellipse(lf[2][0] + 1.6, lf[2][1] + .6, 2.8 + W * .3, 1.5 + W * .2));
    shaded(ctx, ellipse(head[0], head[1], S.headR, S.headR * 1.04), C);
    const face = new Path2D(); face.roundRect(head[0] + .4, head[1] - S.headR * .3, S.headR * .9, S.headR * .52, 1.4);
    ctx.fillStyle = S.skin; ctx.fill(face);
    const e = S.eye; ctx.fillStyle = S.eyeCol;
    ctx.fillRect(head[0] + S.headR * .36, head[1] - S.headR * .16, e, e * (S.eyeTall || .9)); ctx.fillRect(head[0] + S.headR * .72, head[1] - S.headR * .16, e, e * (S.eyeTall || .9));
    limb(ctx, [[head[0] - S.headR * .96, head[1] - S.headR * .5], [head[0] + S.headR, head[1] - S.headR * .56]], 2.4 + W * .9, S.band);
    ctx.fillStyle = S.band[2]; ctx.fill(ellipse(knot[0], knot[1], 1.5 + W * .4, 1.3 + W * .4));
    const af = arm(...armF, 1), ang = Math.atan2(af[2][1] - af[1][1], af[2][0] - af[1][0]);
    if (slash) {
      const hand = af[2], tip = add(hand, [Math.cos(ang) * (S.thigh + S.shin), Math.sin(ang) * (S.thigh + S.shin)]);
      ctx.strokeStyle = '#5d6378'; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(...hand); ctx.lineTo(...tip); ctx.stroke();
      ctx.strokeStyle = '#eef2fa'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hand[0] - .5, hand[1] - .5); ctx.lineTo(tip[0] - .5, tip[1] - .5); ctx.stroke();
      if (f > .35 && f < .8) { ctx.strokeStyle = 'rgba(232,255,253,.95)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(sh[0], sh[1], S.thigh + S.shin + 4, -1.6, -1.6 + (f - .3) * 4.5); ctx.stroke(); }
    }
    if (atk) drawHeld(ctx, wp, f, af, ang, S);
    limb(ctx, af, 3.4 + W, C);
    const fistF = atk && wp === 'fists' ? 1 : 0;
    ctx.fillStyle = S.hand; ctx.fill(ellipse(af[2][0], af[2][1], 2.1 + W * .3 + fistF * .9, 2.1 + W * .3 + fistF * .9)); ctx.fillStyle = S.band[1]; ctx.fillRect(af[2][0] - 2, af[2][1] + 1.2, 4, 1);
    return { sh, head, hip, af, ab, ang, P: atk };
  }

  const STYLE_C = { size: [48, 52], scale: 3.8, cx: 23, hipY: 33, shY: 21.5, headY: 13, headR: 7.2, thigh: 7.6, shin: 7.8, upper: 5.6, shoulder: 5.2, waist: 3.8, guard: true, stance: 1.25, armOut: .15, w: 1.5, scarfLen: 13, scarfW: 3, eye: 1.6, eyeTall: .7, cloth: ['#07070d', '#0f0f1a', '#191928'], band: ['#b4381a', '#ff6a2a', '#ffb07a'], sheath: ['#050508', '#0c0c14', '#16161f'], wrap: ['#050508', '#0c0c14', '#16161f'], boot: '#050508', skin: '#0f0f1a', hand: '#0f0f1a', eyeCol: '#ffd27a', finish: { rim: '#ff9a5a' } };
  const STYLES = { C: STYLE_C };
  const styleFor = robe => { const r = ROBES.find(x => x.id === robe) || ROBES[0]; return Object.assign({}, STYLE_C, { band: r.band }); };
  const palette = S => [...S.cloth, ...S.band, ...S.sheath, ...S.wrap, S.boot, S.skin, S.hand, S.eyeCol, '#c79f4a', S.finish.rim || '#000000', '#5d6378', '#aeb6c9', '#eef2fa', '#e8fffd', '#3a2414', '#6a4426', '#a8703c'];
  const frames = (S, mode, n, sz = S.size, k = 1) => Array.from({ length: n }, (_, i) => pixelize(sz[0], sz[1], ctx => { ctx.scale(k, k); drawNinja(ctx, mode, i / n, S); }, palette(S), S.finish));

  /* ---- fx painted straight onto the sprite (hands, arcs, auras) ---- */
  function flameOrb(c, x, y, r, ph, lean = 0) {
    glow(c, x, y, r * 2.1, '#ff7a1a', .9);
    for (let k = -1; k <= 1; k++) { const hh = r * (.9 + .6 * rnd(Math.floor(ph) + k * 3)) + 1; poly(c, [[x + k * r * .55 - 2.2, y - r * .3], [x + k * r * .55 + 2.2, y - r * .3], [x + k * r * .55 - lean * (hh + r), y - r - hh * (1 - lean * .5)]], k === 0 ? '#ffc23a' : '#ff7a1a'); }
    disc(c, x, y, r, '#d9421a'); disc(c, x - .3, y - .3, r * .78, '#ff7a1a'); disc(c, x - .6, y - .6, r * .5, '#ffc23a'); disc(c, x - .8, y - .8, Math.max(.6, r * .24), '#fff1b0');
  }
  function spriteFx(c, wp, f, I) {
    const af = I.af[2], ab = I.ab[2], k = Math.floor(f * 14);
    if (wp === 'fists') {
      const p1 = I.P[10], p2 = I.P[11];
      [[I.af, p1], [I.ab, p2]].forEach(([arm, pp], j) => { if (pp > .12) {
        const a = clamp01((pp - .12) * 2.4), h = arm[2], e = arm[1], s0 = arm[0], o = j ? -1.4 : -2;
        // lit sleeve so the arm separates from the black torso
        line(c, s0[0] + 1, s0[1], e[0], e[1], '#3d4566', a, 3); line(c, e[0], e[1], h[0], h[1], '#3d4566', a, 3); line(c, s0[0] + 2, s0[1] + .5, e[0], e[1] + .5, '#262b40', a, 1); line(c, e[0], e[1] + .5, h[0] - 1, h[1] + .5, '#262b40', a, 1);
        // orange rim light running along the whole extended arm (top edge bright, underside warm)
        line(c, s0[0] + 1, s0[1] + o, e[0], e[1] + o, '#ff9a5a', a, 1); line(c, e[0], e[1] + o, h[0], h[1] + o, '#ff9a5a', a, 1);
        line(c, e[0] + 1, e[1] + o - 1, h[0] - 1, h[1] + o - 1, '#ffcf9e', a * .9, 1);
        line(c, s0[0] + 1, s0[1] - o + .5, e[0], e[1] - o + .5, '#b4381a', a, 1); line(c, e[0], e[1] - o + .5, h[0], h[1] - o + .5, '#ff6a2a', a, 1);
        // glowing wrist cuff and speed streaks
        rc(c, h[0] - 4, h[1] - 2.5, 2, 5, '#ff6a2a', a); rc(c, h[0] - 4, h[1] - 2.5, 1, 5, '#ffcf9e', a);
        glow(c, h[0] + 1, h[1], 6.5, '#ff9a5a', a);
        // white-hot knuckle
        disc(c, h[0] + 2, h[1], 2.6, '#ff9a5a', a); disc(c, h[0] + 2.5, h[1], 1.8, '#ffcf9e', a); disc(c, h[0] + 3, h[1], 1, '#ffffff', a);
        if (pp > .75) { flare(c, h[0] + 3, h[1], 2.2, '#ffcf9e', '#ffffff'); ring(c, h[0] + 3, h[1], 4 + (pp - .75) * 6, '#ffffff', .8, 1); }
      } });
    }
    if (wp === 'nunchaku') {
      const pv = [af[0] + Math.cos(I.ang) * 7.5, af[1] + Math.sin(I.ang) * 7.5], spin = TAU * 2 * ez(seg(f, 0, .6)), a1 = I.ang + spin, vis = f < .62 ? 1 : 1 - seg(f, .62, .8);
      if (vis > 0 && f > .04) for (let s = 0; s < 14; s++) { const aa = a1 - s * .13 * (1 + f * 1.2), r = 7.8 + 2.4; px(c, pv[0] + Math.cos(aa) * r, pv[1] + Math.sin(aa) * r, s < 4 ? '#ffffff' : s < 9 ? '#b9fff8' : '#8fe3df', vis * (1 - s / 15)); }
      if (f > .55 && f < .75) flare(c, af[0] + Math.cos(I.ang) * 17, af[1] + Math.sin(I.ang) * 17, 1.5 + (.75 - f) * 6, '#ffcf9e');
    }
    if (wp === 'shuriken' && f < .44) drawStar(c, af[0] + 1, af[1] - 3.5, f * 30, 4.6);
    if (wp === 'kunai' && f > .44 && f < .6) { const v = seg(f, .44, .6); flare(c, af[0] + 3, af[1], (1 - v) * 2.5, '#eef2fa'); }
    if (wp === 'katana') {
      const phi = Math.atan2(af[1] - I.sh[1], af[0] - I.sh[0]), phi0 = Math.PI / 2 - 2.95, vis = f < .6 ? 1 : 1 - seg(f, .6, .82);
      if (f > .34 && vis > 0 && phi > phi0) { const R = Math.hypot(af[0] - I.sh[0], af[1] - I.sh[1]) + 7, from0 = Math.max(phi0, phi - 1.25); const n = 40; for (let s = 0; s <= n; s++) { const u = s / n, aa = lerp(from0, phi, u), th = u > .55 ? 2 : 1, col = u > .8 ? '#ffffff' : u > .45 ? '#b9fff8' : '#8fe3df'; rc(c, I.sh[0] + Math.cos(aa) * R, I.sh[1] + Math.sin(aa) * R, th, th, col, vis * (.35 + .65 * u)); rc(c, I.sh[0] + Math.cos(aa) * (R - 2.2), I.sh[1] + Math.sin(aa) * (R - 2.2), 1, 1, '#8fe3df', vis * u * .6); } }
      if (f > .46 && f < .66) { const v = seg(f, .46, .66), tp = [af[0] + Math.cos(I.ang) * 12, af[1] + Math.sin(I.ang) * 12]; flare(c, tp[0], tp[1], (1 - v) * 2.2, '#b9fff8'); }
    }
    if (wp === 'fireball') {
      if (f < .44) flameOrb(c, af[0] + 2.5, af[1] - 2.5, 1.7 + 3.4 * seg(f, 0, .4), f * 22);
      else { const v = seg(f, .44, .85); if (v < 1) { glow(c, af[0] + 4, af[1], 7 * (1 - v) + 2, '#ff7a1a', 1 - v); disc(c, af[0] + 4, af[1], 3.2 * (1 - v), '#ffc23a', 1 - v); for (let i = 0; i < 4; i++) px(c, af[0] + 5 + i * 2 * v + rnd(i) * 3, af[1] - 2 * i * v - 1, i % 2 ? '#ffc23a' : '#ff7a1a', 1 - v); } }
    }
    if (wp === 'lightning') {
      if (f < .46) { drawBolt(c, bolt(ab, af, k, 4.5, 6), .7); drawBolt(c, bolt([ab[0], ab[1] - 2], [af[0], af[1] - 2], k + 5, 6, 5), .4, .6); for (const h of [af, ab]) { glow(c, h[0], h[1], 6, '#6ab4ff', .9); flare(c, h[0], h[1], 1.4, '#cfe8ff'); } for (let i = 0; i < 5; i++) px(c, ab[0] + (af[0] - ab[0]) * rnd(k + i) + (rnd(k * 3 + i) - .5) * 9, ab[1] + (af[1] - ab[1]) * rnd(k + i) + (rnd(k * 5 + i) - .5) * 9, '#ffffff'); }
      else { const v = seg(f, .46, .92); if (v < 1) { glow(c, af[0] + 2, af[1], 8 * (1 - v) + 3, '#6ab4ff', 1 - v); drawBolt(c, bolt([af[0] + 2, af[1]], [af[0] + 9, af[1] + (rnd(k) - .5) * 9], k, 3, 4), .6, 1 - v); flare(c, af[0] + 2, af[1], (1 - v) * 2.8, '#cfe8ff'); } }
    }
    if (wp === 'spirit') {
      const v = f < .46 ? 1 : 1 - seg(f, .46, .9);
      [af, ab].forEach((h, j) => { glow(c, h[0], h[1], 6 + (f > .4 ? 2 : 0), '#8fe3df', v); disc(c, h[0], h[1], 2, '#b9fff8', v); for (let i = 0; i < 6; i++) { const a = f * TAU * 2 * (j ? -1 : 1) + i * TAU / 6, r = 5 + 1.6 * Math.sin(f * TAU * 3 + i); px(c, h[0] + Math.cos(a) * r, h[1] + Math.sin(a) * r * .8, i % 2 ? '#b9fff8' : '#8fe3df', v); rc(c, h[0] + Math.cos(a - .5) * r, h[1] + Math.sin(a - .5) * r * .8, 1, 1, '#2c8a7e', v * .8); } });
      if (f < .46) { const m = lv2(af, ab, .5); for (let i = 0; i < 6; i++) px(c, m[0] + (rnd(k * 2 + i) - .5) * 8, m[1] + (rnd(k * 4 + i) - .5) * 8 - i, '#b9fff8', .9); }
    }
    if (wp === 'eclipse') {
      const hc = [I.hip[0] + 1, I.hip[1] - 4], v = f < .5 ? 1 : 1 - seg(f, .5, 1);
      for (let r = 0; r < 3; r++) { const u = (f * 1.6 + r / 3) % 1; ellRing(c, I.hip[0] + 1, I.hip[1] + 18, 4 + u * 15, 1.5 + u * 4, r % 2 ? '#fff1b0' : '#f0d27a', (1 - u) * (.4 + .6 * v)); }
      glow(c, hc[0], hc[1], 21, '#e0a030', v * .9);
      for (let i = 0; i < 10; i++) { const u = (f * 1.3 + rnd(i) ) % 1, a = rnd(i + 7) * TAU; px(c, hc[0] + Math.cos(a) * (18 - 14 * (1 - u)) * (1 - u * .0), hc[1] + Math.sin(a) * 18 * .9 - u * 6, i % 3 ? '#f0d27a' : '#ffffff', v * (1 - u * .3)); }
      for (const h of [af, ab]) { glow(c, h[0], h[1], 7, '#f0d27a', 1); disc(c, h[0], h[1], 2.2, '#fff1b0'); px(c, h[0], h[1], '#ffffff'); }
      if (f > .44 && f < .62) { const u = seg(f, .44, .62); flare(c, af[0] + 3, af[1], 5 * (1 - u), '#fff1b0'); }
    }
  }

  const WEAPONS = [
    { id: 'fists', name: 'Iron Fists', level: 1, desc: 'Three-hit combo with energy knuckles. Where every ninja starts.', release: 0, hit: [.28, .55, .85], fxMs: 900 },
    { id: 'nunchaku', name: 'Nunchaku', level: 2, desc: 'A spinning chain-stick that flies out, cracks the target and snaps back.', release: .6, hit: [.5], fxMs: 900 },
    { id: 'shuriken', name: 'Shuriken', level: 3, desc: 'A triple volley of steel stars that stick where they land.', release: .42, hit: [.4, .5, .6], fxMs: 800 },
    { id: 'katana', name: 'Katana', level: 4, desc: 'An overhead cut that sends a crescent blade wave across the arena.', release: .5, hit: [.6], fxMs: 900 },
    { id: 'kunai', name: 'Kunai & Smoke Bomb', level: 5, desc: 'Three kunai, then a smoke bomb that blooms over the target.', release: .44, hit: [.36, .55], fxMs: 1200 },
    { id: 'fireball', name: 'Fireball', level: 6, desc: 'A roaring fireball with an ember trail and a blast on impact.', release: .44, hit: [.55], fxMs: 1100 },
    { id: 'lightning', name: 'Lightning', level: 7, desc: 'Chain lightning from your hands, then a sky strike that fries the target.', release: .46, hit: [.32], fxMs: 1000 },
    { id: 'spirit', name: 'Dragon Spirit', level: 8, desc: 'A spirit dragon coils out of a glyph and charges clean through.', release: .46, hit: [.62], fxMs: 1500 },
    { id: 'eclipse', name: 'Eclipse Blade', level: 9, desc: 'Principal ultimate: a golden blade wave, then an eclipse and a pillar of light.', release: .5, hit: [.62], fxMs: 1600 },
  ];
  function ninjaAttackFrames(weapon, n = 12, robe = 'midnight') {
    const id = wid(weapon), S = styleFor(robe), pal = palette(S);
    return Array.from({ length: n }, (_, i) => { const f = i / n, info = {}; return pixelize(S.size[0], S.size[1], ctx => { Object.assign(info, drawNinja(ctx, 'attack', f, S, { weapon: id })); }, pal, S.finish, ctx => spriteFx(ctx, id, f, info)); });
  }

  /* ================= overlay effects ================= */
  const arcPos = (a, b, u, h = 0) => { const p = lv2(a, b, u); p[1] -= Math.sin(u * Math.PI) * h; return p; };
  function drawFist(c, x, y, big) {
    const s = big ? 1 : 0;
    glow(c, x, y, 9 + s * 4, '#ff9a5a', 1);
    rc(c, x - 4, y - 3 - s, 8 + s, 6 + s * 2, '#d9421a'); rc(c, x - 4, y - 3 - s, 7 + s, 5 + s * 2, '#ff9a5a'); rc(c, x - 4, y - 3 - s, 7 + s, 1, '#ffcf9e');
    for (let k = 0; k < 3; k++) rc(c, x + 3 + s, y - 3 - s + k * (2 + s), 2, 2, '#ffcf9e');
    glow(c, x + 6 + s, y, 6 + s * 3, '#ffffff', .7); disc(c, x + 6 + s, y, 2.4 + s, '#ffcf9e'); disc(c, x + 6 + s, y, 1.4 + s * .6, '#ffffff'); flare(c, x + 7 + s, y, 1.6 + s, '#ffcf9e', '#ffffff');
    rc(c, x - 2, y - 5 - s, 5, 2, '#ffcf9e'); rc(c, x - 1, y - 1, 1, 3, '#d9421a'); rc(c, x + 1, y - 1, 1, 3, '#d9421a');
  }
  const fxFists = (c, t, from, to) => {
    [.28, .55, .85].forEach((h, i) => {
      const big = i === 2, tgt = [to[0] - 8 + i * 2, to[1] - 2 + (big ? -7 : (i - 1) * 5)], u = seg(t, h - .14, h);
      if (u > 0 && u < 1) { const p = lv2(from, tgt, u); for (const o of [-4, -1, 3]) line(c, p[0] - 6, p[1] + o, p[0] - 6 - (o === -1 ? 20 : 12), p[1] + o, '#ffcf9e', .75); drawFist(c, p[0], p[1], big); }
      const v = seg(t, h, h + .22);
      if (v > 0 && v < 1) { if (v < .35) { const fl = 1 - v / .35; glow(c, tgt[0], tgt[1], (big ? 20 : 14) * (.6 + .4 * fl), '#ffffff', fl); flare(c, tgt[0], tgt[1], (big ? 8 : 5.5) * fl + 1, '#ffffff', '#ffffff'); for (const o of [-1, 1]) line(c, tgt[0] - (big ? 20 : 13) * fl, tgt[1] + o * 3, tgt[0] + (big ? 20 : 13) * fl, tgt[1] + o * 3, '#ffcf9e', fl, 1); } hitSpark(c, tgt[0], tgt[1], v, big ? 15 : 10, undefined, i * 13); if (big) ring(c, tgt[0], tgt[1] + 6, 4 + v * 26, '#ff9a5a', (1 - v) * .8, 2); }
    });
  };
  function drawNunchakuSprite(c, x, y, a, ghost) {
    const d = [Math.cos(a), Math.sin(a)], P = k => [x + d[0] * k, y + d[1] * k], w = ghost ? 1 : 2;
    const stk = (k0, k1) => { const A = P(k0), B = P(k1); line(c, A[0], A[1], B[0], B[1], ghost ? '#ffffff' : '#07060d', ghost ? .3 : 1, w + 2); line(c, A[0], A[1], B[0], B[1], ghost ? '#b9fff8' : '#6a4426', ghost ? .4 : 1, w); if (!ghost) line(c, A[0] - .5, A[1] - 1, B[0] - .5, B[1] - 1, '#a8703c', 1, 1); };
    stk(2.5, 9.5); stk(-9.5, -2.5); if (!ghost) { px(c, x, y, '#eef2fa'); px(c, P(1.4)[0], P(1.4)[1], '#aeb6c9'); px(c, P(-1.4)[0], P(-1.4)[1], '#aeb6c9'); }
  }
  const fxNunchaku = (c, t, from, to) => {
    const out = seg(t, 0, .5), rt = seg(t, .6, 1), tgt = [to[0] - 10, to[1] - 4];
    const pos = u => t < .56 ? arcPos(from, tgt, u, 16) : arcPos(tgt, from, rt, -14);
    const uu = t < .56 ? out : rt;
    if (t < .5 || t > .56) { const ph = t * 26; for (let g = 6; g >= 1; g--) { const pu = clamp01(uu - g * .04); if (t < .56 && pu <= 0) continue; const pp = pos(pu); disc(c, pp[0], pp[1], 3.2 - g * .4, '#8fe3df', .35 - g * .04); }
      const p = pos(uu); for (let h = 0; h < 2; h++) for (let s = 0; s < 16; s++) { const aa = ph + h * Math.PI - s * .11, r = 10; px(c, p[0] + Math.cos(aa) * r, p[1] + Math.sin(aa) * r, s < 4 ? '#ffffff' : s < 10 ? '#b9fff8' : '#8fe3df', (1 - s / 17) * .9); if (s < 10) px(c, p[0] + Math.cos(aa) * (r - 1), p[1] + Math.sin(aa) * (r - 1), '#8fe3df', (1 - s / 11) * .5); } glow(c, p[0], p[1], 9, '#8fe3df', .5); drawNunchakuSprite(c, p[0], p[1], ph, false); }
    const v = seg(t, .5, .74); if (v > 0 && v < 1) hitSpark(c, tgt[0] + 4, tgt[1], v, 12, undefined, 4);
  };
  const fxShuriken = (c, t, from, to) => {
    for (let i = 0; i < 3; i++) {
      const d0 = i * .1, u = seg(t, d0, d0 + .4), tgt = [to[0] - 7 + i * 2, to[1] - 3 + (i - 1) * 9], start = [from[0], from[1] + (i - 1) * 3];
      if (u > 0 && u < 1) {
        const ap = uu => arcPos(start, tgt, uu, 8 + i * 3);
        let prv = null; for (let g = 0; g < 16; g++) { const pu = u - g * .022; if (pu <= 0) break; const p = ap(pu), k = 1 - g / 16;
          if (prv) { line(c, prv[0], prv[1], p[0], p[1], '#2c8a7e', k * .5, 7); line(c, prv[0], prv[1], p[0], p[1], '#8fe3df', k * .75, g < 8 ? 5 : 3); line(c, prv[0], prv[1], p[0], p[1], '#b9fff8', k, g < 5 ? 3 : 1); if (g < 6) line(c, prv[0], prv[1], p[0], p[1], '#ffffff', 1, 1); } prv = p; }
        for (let g = 3; g >= 1; g--) { const pu = u - g * .06; if (pu <= 0) continue; const p = ap(pu); drawStar(c, p[0], p[1], pu * 40 + g, 5.4 - g * .7, '#8fe3df', '#b9fff8'); }
        const p = ap(u); glow(c, p[0], p[1], 9, '#8fe3df', .7); drawStar(c, p[0], p[1], u * 40, 7);
        const rt = u * 40 + 0.4; for (let b = 0; b < 4; b++) { const aa = rt + b * TAU / 4, on = ((Math.floor(u * 18) + b) % 4) === 0; if (on) { const tx = p[0] + Math.cos(aa) * 7.5, ty = p[1] + Math.sin(aa) * 7.5; flare(c, tx, ty, 1.3, '#ffffff', '#ffffff'); } }
      }
      const v = seg(t, d0 + .4, d0 + .6);
      if (u >= 1) { if (v < 1) hitSpark(c, tgt[0], tgt[1], v, 7, ['#ffffff', '#eef2fa', '#8fe3df'], i * 9); drawStar(c, tgt[0], tgt[1], .5 + i, 5.6); const tw = (t * 6 + i * .3) % 1; if (tw < .22) flare(c, tgt[0] + 3, tgt[1] - 3, 1.2, '#ffffff'); }
    }
  };
  const fxKatana = (c, t, from, to) => {
    const u = seg(t, .02, .6), tgt = [to[0] - 4, to[1] - 6], st = [from[0] + 6, from[1] - 6];
    if (u > 0 && u < 1) {
      for (let g = 6; g >= 1; g--) { const pu = u - g * .045; if (pu <= 0) continue; const p = lv2(st, tgt, pu); crescent(c, p[0], p[1], .25, 7, 15, 4.6, ['#8fe3df', '#8fe3df', '#8fe3df'], .38 - g * .045); }
      const p = lv2(st, tgt, u); for (const o of [-9, -3, 4, 10]) line(c, p[0] - 6, p[1] + o, p[0] - 14 - Math.abs(o), p[1] + o + 1, '#b9fff8', .55);
      glow(c, p[0] + 2, p[1], 16, '#8fe3df', .55); crescent(c, p[0], p[1], .25, 8, 16, 5, ['#8fe3df', '#b9fff8', '#ffffff']);
    }
    const v = seg(t, .6, .9);
    if (v > 0 && v < 1) { const L = 16 * Math.min(1, v * 4), a = 1 - seg(v, .5, 1), x = to[0], y = to[1] - 2; for (const o of [-1, 0, 1]) { line(c, x - L, y - L + o, x + L, y + L + o, o ? '#8fe3df' : '#ffffff', a); } line(c, x + L, y - L * .5, x - L, y + L * .5, '#b9fff8', a * .9); if (v < .3) flare(c, x, y, (1 - v / .3) * 7, '#e8fffd'); burst(c, x, y, v, 12, 20, ['#8fe3df', '#b9fff8', '#ffffff'], 21); ring(c, x, y, 4 + v * 16, '#b9fff8', (1 - v) * .8); }
  };
  function drawKunai(c, p, a, s = 1) {
    const dx = Math.cos(a), dy = Math.sin(a), P = (k, o = 0) => [p[0] + dx * k * s - dy * o * s, p[1] + dy * k * s + dx * o * s];
    poly(c, [P(11.5), P(1, 3.4), P(-4.5), P(1, -3.4)].map(q => q), '#07060d'); // dark rim keeps it readable on the frog
    poly(c, [P(11), P(1.2, 2.8), P(-3.8), P(1.2, -2.8)], '#aeb6c9'); poly(c, [P(11), P(1.2, -2.8), P(-3.8), P(-.4, 0)], '#eef2fa');
    line(c, ...P(-3.5), ...P(-9.5), '#07060d', 1, 4); line(c, ...P(-3.5), ...P(-9.5), '#6a4426', 1, 2); line(c, ...P(-3.5, -.8), ...P(-9.5, -.8), '#a8703c', 1, 1);
    ring(c, ...P(-12), 3, '#07060d', 1, 2); ring(c, ...P(-12), 2.5, '#f0d27a', 1, 1);
  }
  const fxKunai = (c, t, from, to) => {
    for (let i = 0; i < 3; i++) {
      const d0 = i * .07, u = seg(t, d0, d0 + .2), tgt = [to[0] - 6 + i * 2, to[1] - 4 + (i - 1) * 8], st = [from[0], from[1] + (i - 1) * 3], a = Math.atan2(tgt[1] - st[1], tgt[0] - st[0]);
      if (u > 0 && u < 1) {
        const p = lv2(st, tgt, u), q = lv2(st, tgt, Math.max(0, u - .3)), dx = Math.cos(a), dy = Math.sin(a);
        line(c, q[0], q[1], p[0] - dx * 12, p[1] - dy * 12, '#b9fff8', .3, 4); line(c, q[0], q[1], p[0] - dx * 12, p[1] - dy * 12, '#eef2fa', .7, 2);
        drawKunai(c, p, a);
      }
      if (u >= 1) { const v = seg(t, d0 + .2, d0 + .38); hitSpark(c, tgt[0], tgt[1], v, 7, ['#ffffff', '#eef2fa', '#b9fff8'], i * 5); drawKunai(c, [tgt[0] - Math.cos(a) * 7, tgt[1] - Math.sin(a) * 7], a, 1); }
    }
    // smoke bomb: arcs in, pops into a cloud
    const bu = seg(t, .28, .55), tgtB = [to[0], to[1] + 2];
    if (bu > 0 && bu < 1) { const p = arcPos(from, tgtB, bu, 26); disc(c, p[0], p[1], 5, '#07060d'); disc(c, p[0], p[1], 4, '#3a3d52'); disc(c, p[0] - 1, p[1] - 1, 2.6, '#6a6f8a'); px(c, p[0] - 2, p[1] - 2, '#d0d4e4'); rc(c, p[0] - 1, p[1] - 6, 3, 2, '#6a4426'); const fy = p[1] - 8 - Math.sin(t * 90); px(c, p[0] + 1, fy, '#ffcf9e'); px(c, p[0], fy - 1, '#ff9a5a'); px(c, p[0] + 2, fy - 2, '#ffffff', .8); }
    const su = seg(t, .55, 1);
    if (su > 0) { if (su < .2) { flare(c, tgtB[0], tgtB[1], (1 - su / .2) * 10, '#ffffff'); ring(c, tgtB[0], tgtB[1], su * 90, '#d0d4e4', 1 - su / .2 * .8, 2); } glow(c, tgtB[0], tgtB[1], 30 * Math.min(1, su * 3), '#aab0c8', (1 - su) * .7); smoke(c, tgtB[0], tgtB[1], su, 7, 1.5); }
  };
  const fxFireball = (c, t, from, to) => {
    const u = seg(t, 0, .55), tgt = [to[0] - 8, to[1] - 2];
    if (u > 0 && u < 1) {
      for (let i = 24; i >= 1; i--) { const age = i * .016, pu = u - age; if (pu <= 0) continue; const p = arcPos(from, tgt, pu, 10), rr = 5.4 * (1 - i / 28) + .6, col = i < 5 ? '#ffc23a' : i < 11 ? '#ff7a1a' : i < 17 ? '#d9421a' : '#3a3d52'; const jx = (rnd(i * 3.3) - .5) * 3, jy = -i * .5 + (rnd(i * 1.7) - .5) * 3; disc(c, p[0] + jx, p[1] + jy, rr, col, (1 - i / 26) * .95); if (i < 14) px(c, p[0] + jx + 2, p[1] + jy - rr - 1, '#fff1b0', .8); }
      const p = arcPos(from, tgt, u, 10); flameOrb(c, p[0], p[1], 6.4, t * 40, .9); glow(c, p[0], p[1], 16, '#ff9a5a', .6);
    }
    const v = seg(t, .55, 1);
    if (v > 0) {
      const e = 1 - (1 - Math.min(1, v * 1.6)) * (1 - Math.min(1, v * 1.6)), x = tgt[0] + 6, y = tgt[1] + 2, fade = 1 - seg(v, .45, 1);
      if (v < .8) { glow(c, x, y, 36 * e + 8, '#ff7a1a', .9 * (1 - v)); }
      if (v < .55) { const r = 6 + 17 * e; disc(c, x, y, r, '#9a2a14', 1 - v * .5); disc(c, x - 1, y - 1.5, r * .82, '#d9421a'); disc(c, x - 2, y - 2.5, r * .6, '#ff7a1a'); disc(c, x - 2, y - 3, r * .38, '#ffc23a'); disc(c, x - 2, y - 3, r * .16, '#fff1b0'); ring(c, x, y, r + 5 + v * 20, '#ffcf9e', (1 - v / .55), 2); }
      for (let i = 0; i < 16; i++) { const ang = -Math.PI * (.1 + .8 * rnd(i)), sp = 14 + 26 * rnd(i + 20), tt = v * 1.3; px(c, x + Math.cos(ang) * sp * tt, y + Math.sin(ang) * sp * tt + 28 * tt * tt, i % 3 ? '#ffc23a' : '#fff1b0', fade); if (i % 2) px(c, x + Math.cos(ang) * sp * tt * .9, y + Math.sin(ang) * sp * tt * .9 + 28 * tt * tt * .8, '#ff7a1a', fade * .7); }
      for (let i = 0; i < 7; i++) { const sy = y - 6 - v * 28 * (.5 + rnd(i)), sx = x + (rnd(i + 4) - .5) * 18 + Math.sin(v * 6 + i) * 3, r = 3 + v * 4 * rnd(i + 8); disc(c, sx, sy, r, '#3a3d52', fade * .85 * seg(v, .12, .3)); disc(c, sx - 1, sy - 1, Math.max(1, r - 1.5), '#6a6f8a', fade * .8 * seg(v, .12, .3)); }
    }
  };
  const fxLightning = (c, t, from, to) => {
    const cv = c.canvas, k = Math.floor(t * 22), tgt = [to[0] - 4, to[1] - 4];
    const a1 = seg(t, 0, .06) * (1 - seg(t, .34, .42));
    if (a1 > 0) { for (let b = 0; b < 2; b++) drawBolt(c, bolt(from, tgt, k + b * 17, 10 - b * 3, 11), b ? .55 : 1, a1 * (.7 + .3 * rnd(k))); glow(c, from[0], from[1], 10, '#6ab4ff', a1); }
    const s = seg(t, .3, .78);
    if (s > 0 && s < 1) {
      const sky = [tgt[0] + 6, -4], fl = s < .4 ? 1 : 1 - seg(s, .4, .8), sw = s < .12 ? .8 : 1.5;
      if (s < .22) { c.globalAlpha = .34 * (1 - s / .22); c.fillStyle = '#cfe8ff'; c.fillRect(0, 0, cv.width, cv.height); c.globalAlpha = 1; }
      if (fl > 0) { const pts = bolt(sky, tgt, k + 3, 12, 14); drawBolt(c, pts, sw, fl); for (let b = 0; b < 3; b++) { const o = pts[4 + b * 3]; drawBolt(c, bolt(o, [o[0] + (b % 2 ? 22 : -22), o[1] + 16], k + b * 9, 6, 6), .55, fl * .8); } glow(c, tgt[0], tgt[1] + 3, 22, '#6ab4ff', fl); flare(c, tgt[0], tgt[1], 5 * fl, '#cfe8ff'); }
      for (let i = 0; i < 6; i++) { const a = rnd(k + i) * TAU, r = 6 + rnd(k * 2 + i) * 14, o = [tgt[0] + Math.cos(a) * 3, tgt[1] + 3 + Math.sin(a) * 3]; drawBolt(c, bolt(o, [tgt[0] + Math.cos(a) * r, tgt[1] + 3 + Math.sin(a) * r * .6], k + i, 3, 4), .5, fl * (i < 4 ? 1 : .5)); }
      ellRing(c, tgt[0], tgt[1] + 14, 4 + s * 26, 2 + s * 6, '#cfe8ff', (1 - s)); ellRing(c, tgt[0], tgt[1] + 14, 2 + s * 20, 1 + s * 4, '#6ab4ff', (1 - s));
    }
  };
  const fxSpirit = (c, t, from, to) => {
    const end = [to[0] + 56, to[1] - 2], N = 19, gl = seg(t, 0, .1) * (1 - seg(t, .55, .8)), gc = [from[0] + 2, from[1] - 2];
    if (gl > 0) { ring(c, gc[0], gc[1], 10 + 2 * Math.sin(t * 30), '#8fe3df', gl, 2); ring(c, gc[0], gc[1], 6, '#2c8a7e', gl); for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + t * 6, rr = 10 + Math.sin(t * 30) * 2; px(c, gc[0] + Math.cos(a) * rr, gc[1] + Math.sin(a) * rr, '#ffffff', gl); px(c, gc[0] + Math.cos(a) * 6, gc[1] + Math.sin(a) * 6, '#b9fff8', gl); } glow(c, gc[0], gc[1], 14, '#8fe3df', gl * .8); }
    const u = seg(t, .1, .84), dis = seg(t, .84, 1);
    const P = (uu) => { const b = lv2(from, end, uu), amp = 13 * Math.min(1, uu * 3.5) * (1 - uu * .3); return [b[0], b[1] + Math.sin(uu * 10.5 - t * 11) * amp - 4 * Math.sin(uu * Math.PI)]; };
    if (u > 0 && dis < 1) {
      const al = 1 - dis, cols = ['#1b4f58', '#2c8a7e', '#8fe3df', '#b9fff8'], segs = [];
      for (let i = 0; i < N; i++) { const uu = u - i * .03; if (uu <= 0) continue; segs.push([P(uu), i, uu]); }
      const hd = segs[0];
      if (hd) glow(c, hd[0][0] + 4, hd[0][1], 26, '#8fe3df', al * .5);
      for (let k = segs.length - 1; k >= 1; k--) {
        const [p, i] = segs[k], tail = Math.pow(i / N, 3), r = (3.4 + 3.6 * Math.pow(1 - i / N, .7)) * (1 - tail * .55), a2 = al * (1 - tail * .55);
        disc(c, p[0], p[1], r + 1, cols[0], a2); disc(c, p[0], p[1], r, cols[1], a2); disc(c, p[0] - .5, p[1] - 1, Math.max(1, r - 1.6), cols[2], a2);
        if (r > 2.4) { px(c, p[0] - 1, p[1] - r + 1.4, cols[3], a2); px(c, p[0] - 2, p[1] - r + 2.4, cols[3], a2); }
        disc(c, p[0] + .5, p[1] + r * .6, Math.max(.8, r * .42), '#f0d27a', a2 * .85); // golden belly plates
        if (i % 2 === 0 && i > 0) { const sp = 3 + r * .7; poly(c, [[p[0] - 2.4, p[1] - r + .5], [p[0] + 1.6, p[1] - r + .5], [p[0] - 1.2, p[1] - r - sp]], '#07060d', a2); poly(c, [[p[0] - 1.6, p[1] - r + .5], [p[0] + .8, p[1] - r + .5], [p[0] - 1, p[1] - r - sp + 1]], i % 4 === 0 ? '#f0d27a' : '#b9fff8', a2); }
      }
      if (hd) {
        const [p] = hd, q = segs[1] ? segs[1][0] : [p[0] - 3, p[1]], a = Math.atan2(p[1] - q[1], p[0] - q[0]), dx = Math.cos(a), dy = Math.sin(a);
        const L = (k, o) => [p[0] + dx * k - dy * o, p[1] + dy * k + dx * o], D = (k, o, r, col, aa = al) => { const m = L(k, o); disc(c, m[0], m[1], r, col, aa); };
        const open = 2.6 + 1.6 * Math.sin(t * 22), ph = Math.floor(t * 20);
        // mane first so the head sits over it
        for (let j = 0; j < 5; j++) { const wp = []; for (let s = 0; s < 8; s++) wp.push(L(-1 - s * 2.1, -4.5 + j * 1.6 + Math.sin(t * 16 - s * .8 + j) * 1.8 - s * .35)); polyline(c, wp, j % 2 ? '#8fe3df' : '#b9fff8', al * .9, 1); px(c, ...wp[7], '#f0d27a', al); }
        // whiskers
        for (const sg of [0, 1]) { const wp = []; for (let s = 0; s < 10; s++) wp.push(L(9 - s * 2.4, 4.5 + sg * 2 + s * .5 + Math.sin(t * 15 - s * .7 + sg * 2) * 1.8)); polyline(c, wp, '#e8fffd', al * .9, 1); px(c, ...wp[9], '#f0d27a', al); }
        // lower jaw, then skull + snout over it
        D(7, 3 + open, 3.2, cols[0]); D(7, 3 + open, 2.4, cols[1]); D(11, 2.6 + open * 1.1, 2.6, cols[0]); D(11, 2.6 + open * 1.1, 1.8, cols[1]);
        D(2, -.5, 8.2, cols[0]); D(8.5, -1.4, 5, cols[0]); D(12, -.6, 3.8, cols[0]);
        D(2, -.5, 7.2, cols[1]); D(8.5, -1.4, 4, cols[1]); D(12, -.6, 2.8, cols[1]);
        D(1.4, -1.8, 5.2, cols[2]); D(8, -2.6, 2.6, cols[2]); px(c, ...L(5, -6.4), cols[3], al); px(c, ...L(8, -4.6), cols[3], al); px(c, ...L(11, -2.8), cols[3], al);
        D(8.6, 1.3 + open * .2, 1.7, '#3a0f17'); // mouth
        for (const [k, o] of [[11.2, 1.6], [9, 1.4], [7, 1.2]]) px(c, ...L(k, o + open * .4), '#ffffff', al), px(c, ...L(k, 3.4 + open * .9), '#ffffff', al);
        px(c, ...L(13.6, -1.6), '#07060d', al); px(c, ...L(13.6, -.4), '#07060d', al); // nostrils
        // horns, near and far
        polyline(c, [L(-1, -6.5), L(-5, -10), L(-10, -11.5)], '#07060d', al, 3); polyline(c, [L(-1, -6.5), L(-5, -10), L(-10, -11.5)], '#f0d27a', al, 2); polyline(c, [L(-4, -9.2), L(-3, -13.5)], '#07060d', al, 3); polyline(c, [L(-4, -9.2), L(-3, -13.5)], '#fff1b0', al, 1);
        px(c, ...L(-10, -11.5), '#fff1b0', al); polyline(c, [L(0, -6), L(-3, -8.2), L(-6, -8.6)], '#c79f4a', al * .8, 1);
        // eye
        const e = L(4.6, -3); rc(c, e[0] - 1, e[1] - 1, 3, 3, '#07060d', al); rc(c, e[0], e[1], 2, 2, '#ff9a5a', al); px(c, e[0], e[1], '#ffffff', al); px(c, e[0] - 2, e[1] - 2, '#b9fff8', al); px(c, e[0] + 1, e[1] - 2, '#07060d', al);
        for (let i = 0; i < 5; i++) px(c, p[0] - 4 - rnd(i + ph) * 18, p[1] + (rnd(i * 3 + ph) - .5) * 22, i % 2 ? '#b9fff8' : '#ffffff', al * .8);
      }
    }
    const hu = seg(t, .6, .92), tgt = [to[0] - 2, to[1] - 2];
    if (hu > 0 && hu < 1) { if (hu < .3) flare(c, tgt[0], tgt[1], (1 - hu / .3) * 9, '#e8fffd'); ring(c, tgt[0], tgt[1], 5 + hu * 24, '#b9fff8', 1 - hu, 2); ring(c, tgt[0], tgt[1], 3 + hu * 15, '#8fe3df', 1 - hu); burst(c, tgt[0], tgt[1], hu, 14, 24, ['#8fe3df', '#b9fff8', '#ffffff'], 33); for (let i = 0; i < 9; i++) { const a = rnd(i) * TAU, sp = 10 + 18 * rnd(i + 4); disc(c, tgt[0] + Math.cos(a) * sp * hu, tgt[1] + Math.sin(a) * sp * hu - hu * 10, 1.4 * (1 - hu) + .6, i % 2 ? '#8fe3df' : '#ffffff', 1 - hu); } }
    if (dis > 0 && dis < 1) for (let i = 0; i < 20; i++) { const b = lv2(from, end, .3 + .7 * rnd(i)), p = [b[0] + Math.sin(i) * 6, b[1] + Math.sin((.3 + .7 * rnd(i)) * 12 - t * 15) * 8 - dis * 18 * (.4 + rnd(i + 3))]; px(c, p[0], p[1], i % 3 ? '#8fe3df' : '#ffffff', 1 - dis); }
  };
  const fxEclipse = (c, t, from, to) => {
    const cv = c.canvas, tgt = [to[0] - 2, to[1]], ec = [tgt[0], tgt[1] - 30];
    const dim = seg(t, .5, .66) * (1 - seg(t, .84, 1));
    if (dim > 0) { c.globalAlpha = .34 * dim; c.fillStyle = '#05040c'; c.fillRect(0, 0, cv.width, cv.height); c.globalAlpha = 1; }
    const ch = seg(t, 0, .24) * (1 - seg(t, .24, .34));
    if (ch > 0) { for (let r = 0; r < 3; r++) { const u = (t * 5 + r / 3) % 1; ring(c, from[0] + 2, from[1], 22 * (1 - u) + 3, r % 2 ? '#fff1b0' : '#f0d27a', ch * u, 1); } glow(c, from[0] + 2, from[1], 10, '#f0d27a', ch); for (let i = 0; i < 14; i++) { const a = rnd(i) * TAU, u = (t * 4 + rnd(i + 5)) % 1; px(c, from[0] + 2 + Math.cos(a) * 28 * (1 - u), from[1] + Math.sin(a) * 22 * (1 - u), i % 3 ? '#f0d27a' : '#ffffff', ch); } }
    const u = seg(t, .2, .62);
    if (u > 0 && u < 1) {
      const st = [from[0] + 6, from[1] - 2], tg = [tgt[0] - 4, tgt[1] - 4];
      for (let g = 8; g >= 1; g--) { const pu = u - g * .035; if (pu <= 0) continue; const p = lv2(st, tg, pu); crescent(c, p[0], p[1], .12, 9, 22, 6.5, ['#e0a030', '#e0a030', '#e0a030'], .42 - g * .045); }
      const p = lv2(st, tg, u); for (const o of [-18, -10, -3, 5, 12, 19]) line(c, p[0] - 8, p[1] + o, p[0] - 18 - Math.abs(o) * .8, p[1] + o, '#fff1b0', .55);
      glow(c, p[0] + 3, p[1], 26, '#f0d27a', .6); crescent(c, p[0], p[1], .12, 10, 23, 7, ['#e0a030', '#fff1b0', '#ffffff']);
    }
    const e = seg(t, .58, .76), fade = 1 - seg(t, .86, 1);
    if (e > 0 && fade > 0) {
      const r = 11 * ez(e), pil = seg(t, .6, .72) * fade;
      if (pil > 0) { const w = 7 * (.9 + .1 * Math.sin(t * 60)); rc(c, ec[0] - w / 2 - 3, ec[1], w + 6, tgt[1] - ec[1] + 8, '#e0a030', pil * .28); rc(c, ec[0] - w / 2, ec[1], w, tgt[1] - ec[1] + 8, '#f0d27a', pil * .55); rc(c, ec[0] - 2, ec[1], 4, tgt[1] - ec[1] + 8, '#fff1b0', pil); rc(c, ec[0] - 1, ec[1], 2, tgt[1] - ec[1] + 8, '#ffffff', pil); }
      glow(c, ec[0], ec[1], r * 3.4, '#f0d27a', fade);
      for (let i = 0; i < 18; i++) { const a = i * TAU / 18 + t * 2, L = (i % 2 ? 11 : 19) * ez(e) * (.85 + .15 * Math.sin(t * 40 + i)); line(c, ec[0] + Math.cos(a) * (r + 1), ec[1] + Math.sin(a) * (r + 1), ec[0] + Math.cos(a) * (r + L), ec[1] + Math.sin(a) * (r + L), i % 2 ? '#f0d27a' : '#fff1b0', fade * (i % 2 ? .8 : 1)); }
      ring(c, ec[0], ec[1], r + 1.2, '#fff1b0', fade, 2); ring(c, ec[0], ec[1], r + 3, '#e0a030', fade * .7, 1);
      disc(c, ec[0], ec[1], r, '#07060d', fade); disc(c, ec[0] - r * .5, ec[1] - r * .55, r * .32, '#2a1d48', fade * .8);
      const hh = seg(t, .6, .92);
      if (hh > 0 && hh < 1) { if (hh < .3) flare(c, tgt[0], tgt[1], (1 - hh / .3) * 11, '#fff1b0'); for (let k = 0; k < 3; k++) { const rr = 4 + (hh * 38 - k * 8); if (rr > 3) ellRing(c, tgt[0], tgt[1] + 12, rr, rr * .28, k % 2 ? '#fff1b0' : '#f0d27a', (1 - hh)); } burst(c, tgt[0], tgt[1], hh, 16, 28, ['#f0d27a', '#fff1b0', '#ffffff'], 55); for (let i = 0; i < 12; i++) { const ux = tgt[0] + (rnd(i) - .5) * 40, uy = tgt[1] + 14 - hh * 46 * (.4 + rnd(i + 3)); px(c, ux, uy, i % 3 ? '#f0d27a' : '#ffffff', 1 - hh); } }
    }
  };
  const FX = { fists: fxFists, nunchaku: fxNunchaku, shuriken: fxShuriken, katana: fxKatana, kunai: fxKunai, fireball: fxFireball, lightning: fxLightning, spirit: fxSpirit, eclipse: fxEclipse };
  function drawAttackFx(ctx, weapon, t, from, to) {
    if (t < 0 || t > 1) return; ctx.save(); ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 1; FX[wid(weapon)](ctx, t, from, to); ctx.restore();
  }

  /* ================= icons (16x16) ================= */
  const ICONS = {
    fists: c => { rc(c, 0, 8, 4, 6, '#b4381a'); rc(c, 0, 8, 4, 6, '#ff6a2a'); rc(c, 0, 8, 4, 1, '#ffb07a'); rc(c, 0, 12, 4, 2, '#b4381a');
      rc(c, 4, 3, 9, 9, '#9a6a4c'); rc(c, 4, 3, 8, 8, '#d9a983'); rc(c, 4, 3, 8, 1, '#efc7a4'); for (const x of [6, 8, 10]) rc(c, x + 1, 3, 1, 4, '#9a6a4c'); rc(c, 5, 8, 6, 1, '#9a6a4c'); rc(c, 4, 9, 4, 3, '#efc7a4'); rc(c, 4, 11, 8, 1, '#9a6a4c'); },
    nunchaku: c => { for (const x of [0, 10]) { rc(c, x + 1, 0, 3, 9, '#6a4426'); rc(c, x + 1, 0, 1, 9, '#a8703c'); rc(c, x + 3, 1, 1, 8, '#3a2414'); rc(c, x + 1, 0, 3, 1, '#c79f4a'); rc(c, x + 1, 8, 3, 1, '#c79f4a'); rc(c, x + 1, 4, 3, 1, '#3a2414'); }
      for (const [x, y, k] of [[1, 9, 0], [2, 10, 1], [4, 11, 0], [6, 11, 1], [8, 11, 0], [10, 10, 1], [11, 9, 0]]) { rc(c, x, y, 2, 2, '#8f95ab'); px(c, x, y, k ? '#aeb6c9' : '#eef2fa'); } },
    shuriken: c => { drawStar(c, 7, 7, TAU / 8, 7.4, '#aeb6c9', '#eef2fa'); px(c, 7, 7, '#07060d'); px(c, 6, 6, '#8fe3df'); },
    katana: c => { line(c, 12, 1, 5, 8, '#07060d', 1, 4); line(c, 12, 1, 5, 8, '#5d6378', 1, 2); line(c, 12, 0, 5, 7, '#eef2fa', 1, 1); line(c, 4, 7, 7, 10, '#c79f4a', 1, 2); px(c, 4, 7, '#f0d27a'); line(c, 4, 9, 1, 12, '#3a2414', 1, 2); px(c, 3, 10, '#ff6a2a'); px(c, 2, 11, '#ff6a2a'); px(c, 0, 13, '#c79f4a'); },
    kunai: c => { poly(c, [[3, 0], [5.4, 3.5], [3, 9], [.6, 3.5]], '#aeb6c9'); poly(c, [[3, 0], [3, 9], [.6, 3.5]], '#eef2fa'); rc(c, 3, 3, 1, 5, '#8f95ab');
      rc(c, 2, 9, 2, 1, '#c79f4a'); rc(c, 2, 10, 2, 1, '#3a2414'); rc(c, 2, 11, 2, 1, '#a8703c'); for (const [x, y] of [[2, 12], [3, 12], [1, 13], [4, 13], [2, 14], [3, 14]]) px(c, x, y, '#f0d27a'); px(c, 2, 12, '#fff1b0');
      disc(c, 10, 9, 4.4, '#3a3d52'); disc(c, 9.4, 8.4, 3.4, '#6a6f8a'); disc(c, 8.8, 7.8, 1.8, '#aab0c8'); px(c, 8, 7, '#e8ecf8');
      rc(c, 9, 3, 3, 2, '#6a4426'); line(c, 11, 3, 12, 1, '#c79f4a'); px(c, 13, 0, '#fff1b0'); px(c, 12, 0, '#ff9a5a'); px(c, 13, 1, '#ff6a2a'); },
    fireball: c => { poly(c, [[0, 1], [6, 4], [6, 9]], '#d9421a'); poly(c, [[1, 6], [6, 6], [5, 10]], '#d9421a'); poly(c, [[1, 3], [6, 5], [5, 8]], '#ff7a1a'); disc(c, 9, 9, 5, '#9a2a14'); disc(c, 8.5, 8.5, 4.4, '#d9421a'); disc(c, 8, 8, 3.4, '#ff7a1a'); disc(c, 7.5, 7.5, 2.3, '#ffc23a'); disc(c, 7, 7, 1, '#fff1b0'); poly(c, [[7, 3], [9, 4], [11, 0]], '#ff7a1a'); poly(c, [[10, 4], [12, 5], [14, 2]], '#ffc23a'); },
    lightning: c => { const P = [[9, 0], [2, 8], [6, 8], [4, 14], [12, 5], [8, 5], [11, 0]]; poly(c, P, '#6ab4ff'); poly(c, [[9, 2], [4, 7], [8, 7], [5, 12], [10, 6], [7, 6], [10, 2]].map(([x, y]) => [x, y]), '#cfe8ff'); px(c, 8, 3, '#ffffff'); px(c, 7, 6, '#ffffff'); px(c, 6, 9, '#ffffff'); },
    spirit: c => { const pts = []; for (let i = 0; i < 11; i++) pts.push([.5 + i * 1.25, 8 + Math.sin(i * .85 + .4) * 3.8]); pts.forEach(([x, y], i) => { const r = i === 10 ? 2.7 : 1.2 + (i / 10) * 1.5; disc(c, x, y, r, '#1b4f58'); }); pts.forEach(([x, y], i) => { const r = i === 10 ? 2.7 : 1.2 + (i / 10) * 1.5; disc(c, x - .3, y - .5, Math.max(.7, r - 1), i % 2 ? '#8fe3df' : '#b9fff8'); });
      const h = pts[10]; px(c, h[0] + 1, h[1] - 1, '#ff9a5a'); line(c, h[0] - 1, h[1] - 3, h[0] - 4, h[1] - 6, '#f0d27a'); line(c, h[0], h[1] - 3, h[0] - 1, h[1] - 6, '#f0d27a'); px(c, pts[4][0], pts[4][1] - 3, '#b9fff8'); px(c, pts[7][0], pts[7][1] - 3, '#b9fff8'); line(c, h[0] + 2, h[1] + 1, h[0] + 3, h[1] + 3, '#b9fff8'); },
    eclipse: c => { for (let i = 0; i < 12; i++) { const a = i * TAU / 12, L = i % 2 ? 6.4 : 7.4; line(c, 7 + Math.cos(a) * 4.8, 7 + Math.sin(a) * 4.8, 7 + Math.cos(a) * L, 7 + Math.sin(a) * L, i % 2 ? '#f0d27a' : '#fff1b0'); } disc(c, 7, 7, 5, '#f0d27a'); disc(c, 7, 7, 4, '#fff1b0'); disc(c, 7.4, 7.4, 3.4, '#2a1d48'); disc(c, 7.4, 7.4, 2.6, '#12091f'); px(c, 5, 5, '#6a4aa0'); },
  };
  const iconCache = {};
  function weaponIconDataURL(weapon) {
    const id = wid(weapon); if (iconCache[id]) return iconCache[id];
    const cv = document.createElement('canvas'); cv.width = cv.height = 16; const x = cv.getContext('2d'); x.translate(1, 1); ICONS[id](x); x.setTransform(1, 0, 0, 1, 0, 0);
    const im = x.getImageData(0, 0, 16, 16), d = im.data, solid = new Uint8Array(256); for (let i = 0; i < 256; i++) { if (d[i * 4 + 3] < 140) d[i * 4 + 3] = 0; else { d[i * 4 + 3] = 255; solid[i] = 1; } }
    for (let y = 0; y < 16; y++) for (let xx = 0; xx < 16; xx++) { const i = y * 16 + xx; if (solid[i]) continue; if ((xx > 0 && solid[i - 1]) || (xx < 15 && solid[i + 1]) || (y > 0 && solid[i - 16]) || (y < 15 && solid[i + 16])) { d[i * 4] = 7; d[i * 4 + 1] = 6; d[i * 4 + 2] = 13; d[i * 4 + 3] = 255; } }
    x.putImageData(im, 0, 0); return iconCache[id] = cv.toDataURL();
  }
  function lockURL() { const cv = document.createElement('canvas'); cv.width = 8; cv.height = 9; const c = cv.getContext('2d'); rc(c, 1, 0, 6, 1, '#07060d'); rc(c, 1, 0, 1, 4, '#07060d'); rc(c, 6, 0, 1, 4, '#07060d'); rc(c, 2, 1, 4, 1, '#9aa3bd'); rc(c, 2, 2, 1, 2, '#9aa3bd'); rc(c, 5, 2, 1, 2, '#9aa3bd'); rc(c, 0, 4, 8, 5, '#07060d'); rc(c, 1, 4, 6, 4, '#f0d27a'); rc(c, 1, 4, 6, 1, '#fff1b0'); rc(c, 3, 5, 2, 2, '#07060d'); return cv.toDataURL(); }

  /* ================= dummy target ================= */
  function dummyFrog(hurt) {
    const sk = ['#244a22', '#4f8a3a', '#7cb85a'], bel = ['#a89a58', '#d8d08a', '#f2ecc0'], GO = ['#7a5a1a', '#c79f4a', '#f0d27a'];
    const pal = [...sk, ...bel, ...GO, '#3a0f17', '#c46a10', '#ffb347', '#fff0b0', '#ffffff', '#d9516a', '#07060d', '#8fe3df', '#2c8a7e'];
    return pixelize(48, 48, ctx => {
      const sq = hurt ? 2 : 0;
      shaded(ctx, ellipse(11, 42, 7.5, 5), sk); shaded(ctx, ellipse(37, 42, 7.5, 5), sk);
      shaded(ctx, ellipse(24, 34 + sq, 16, 12 - sq * .6), sk); shaded(ctx, ellipse(24, 38 + sq, 9, 7 - sq * .4), bel);
      shaded(ctx, ellipse(24, 24 + sq, 16, 9), sk);
      [[-9, 21], [8, 19], [12, 27], [-13, 29]].forEach(([dx, dy]) => { ctx.fillStyle = sk[0]; ctx.fill(ellipse(24 + dx, dy + sq, 1.1, .8)); });
      for (const s of [-1, 1]) {
        const ex = 24 + s * 9.5, ey = 15 + sq; shaded(ctx, ellipse(ex, ey, 5.4, 5), sk);
        if (hurt) { ctx.strokeStyle = '#07060d'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(ex - 2.6, ey - 2.2); ctx.lineTo(ex + 2.6, ey + 2.2); ctx.moveTo(ex + 2.6, ey - 2.2); ctx.lineTo(ex - 2.6, ey + 2.2); ctx.stroke(); }
        else { ctx.fillStyle = '#ffb347'; ctx.fill(ellipse(ex - .6, ey + .4, 3.7, 3.5)); ctx.fillStyle = '#c46a10'; ctx.fill(ellipse(ex - 1.4, ey + 1.1, 2.5, 2.4)); ctx.fillStyle = '#07060d'; ctx.fillRect(ex - 2.1, ey - 2, 1.2, 5); ctx.fillStyle = '#fff'; ctx.fillRect(ex - 2.6, ey - 1.6, 1, 1);
          const lid = new Path2D(); lid.moveTo(ex - 5.6, ey - (s < 0 ? 4 : 1)); lid.lineTo(ex + 5.6, ey - (s < 0 ? 1 : 4)); lid.lineTo(ex + 5.6, ey - 6); lid.lineTo(ex - 5.6, ey - 6); lid.closePath(); ctx.save(); ctx.clip(ellipse(ex, ey, 5.4, 5)); ctx.fillStyle = sk[1]; ctx.fill(lid); ctx.restore(); }
      }
      const crown = new Path2D(); crown.moveTo(18, 10 + sq); crown.lineTo(18, 5 + sq); crown.lineTo(21, 8 + sq); crown.lineTo(24, 3 + sq); crown.lineTo(27, 8 + sq); crown.lineTo(30, 5 + sq); crown.lineTo(30, 10 + sq); crown.closePath(); shaded(ctx, crown, GO);
      ctx.fillStyle = '#8fe3df'; ctx.fillRect(23, 7 + sq, 2, 2);
      if (hurt) { ctx.fillStyle = '#3a0f17'; ctx.fill(ellipse(24, 28 + sq, 6, 3.2)); ctx.fillStyle = '#d9516a'; ctx.fill(ellipse(24, 29.5 + sq, 3.4, 1.4)); }
      else { ctx.strokeStyle = '#3a0f17'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(10, 28); ctx.quadraticCurveTo(24, 31, 38, 28); ctx.stroke(); }
    }, pal, { thick: true });
  }


return { WEAPONS, ROBES, ninjaAttackFrames, drawAttackFx, weaponIconDataURL, styleFor, frames };
})();
  // ======================= bosses + minions (journal/design/bosses-sketch.html) =======================
  const BOSSES = (() => {

// ---------------- pixel pipeline (from characters-v2-sketch.html) ----------------
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const OUT = hex('#07060d');
const SHADOW = { ramp: ['#07070d', '#0f0f1a', '#191928', '#262638'], rim: '#ff9a5a', keep: ['#e0a030', '#ffe08a', '#9a5a10', '#c46a10', '#ffb347', '#fff0b0', '#c79f4a', '#f0d27a', '#7a5a1a', '#8fe3df', '#2c8a7e', '#ffffff', '#b9fff8', '#d9516a', '#f28aa0', '#8e2a45', '#c2463f', '#e6f4ff'] };
function pixelize(w, h, draw, palette, thick = true, shade = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx);
  const img = ctx.getImageData(0, 0, w, h), d = img.data, P = palette.map(hex);
  const solid = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const a = d[i * 4 + 3];
    if (a < 120) { d[i * 4 + 3] = 0; continue; }
    let best = 0, bd = 1e9; for (let k = 0; k < P.length; k++) { const dr = d[i * 4] - P[k][0], dg = d[i * 4 + 1] - P[k][1], db = d[i * 4 + 2] - P[k][2]; const dist = dr * dr * .3 + dg * dg * .59 + db * db * .11; if (dist < bd) { bd = dist; best = k; } }
    d[i * 4] = P[best][0]; d[i * 4 + 1] = P[best][1]; d[i * 4 + 2] = P[best][2]; d[i * 4 + 3] = 255; solid[i] = 1;
  }
  if (shade) {
    const keep = new Set(shade.keep), R = shade.ramp.map(hex), RIM = hex(shade.rim);
    const key = i => '#' + [d[i * 4], d[i * 4 + 1], d[i * 4 + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
    const kept = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) { if (!solid[i]) continue; if (keep.has(key(i))) { kept[i] = 1; continue; } const lum = d[i * 4] * .3 + d[i * 4 + 1] * .59 + d[i * 4 + 2] * .11; const c = R[lum > 170 ? 3 : lum > 110 ? 2 : lum > 60 ? 1 : 0]; d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; }
    for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) { const i = y * w + x; if (solid[i] && !kept[i] && (!solid[i - 1] || !solid[i - w])) { d[i * 4] = RIM[0]; d[i * 4 + 1] = RIM[1]; d[i * 4 + 2] = RIM[2]; } }
  }
  const mark = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i]) continue; if ((x > 0 && solid[i - 1]) || (x < w - 1 && solid[i + 1]) || (y > 0 && solid[i - w]) || (y < h - 1 && solid[i + w])) mark[i] = 1; }
  if (thick) for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (solid[i] || mark[i]) continue; if ((x > 0 && mark[i - 1] === 1) || (y < h - 1 && mark[i + w] === 1)) mark[i] = 2; }
  for (let i = 0; i < w * h; i++) if (mark[i]) { d[i * 4] = OUT[0]; d[i * 4 + 1] = OUT[1]; d[i * 4 + 2] = OUT[2]; d[i * 4 + 3] = 255; }
  ctx.putImageData(img, 0, 0);
  return c.toDataURL();
}
function shapeShaded(ctx, path, [shade, base, light], hl = true) {
  ctx.fillStyle = shade; ctx.fill(path);
  ctx.save(); ctx.clip(path); ctx.translate(-1.1, -1.1); ctx.fillStyle = base; ctx.fill(path); ctx.restore();
  if (hl && light) { ctx.save(); ctx.clip(path); ctx.strokeStyle = light; ctx.lineWidth = 1; ctx.translate(.6, .6); ctx.stroke(path); ctx.restore(); }
}
const ellipse = (cx, cy, rx, ry, rot = 0) => { const p = new Path2D(); p.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2); return p; };
function limb(ctx, pts, w, [shade, base, light]) {
  const line = (col, width, ox = 0, oy = 0) => { ctx.strokeStyle = col; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x + ox, y + oy) : ctx.moveTo(x + ox, y + oy)); ctx.stroke(); };
  line(shade, w); line(base, w - 1.3, -.55, -.55); if (light) line(light, 1, -1.1, -1.2);
}
const rot = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

// ---------------- shared helpers for this sketch ----------------
const TAU = Math.PI * 2;
const DK = ['#101018', '#1e1e2e', '#4a4a62'], MD = ['#1e1e2e', '#4a4a62', '#80809c'], LT = ['#4a4a62', '#80809c', '#bcbcd4'];
const BASEP = [...DK, ...MD, ...LT, '#0b0b12', '#2e2e44', '#bcbcd4', '#e0e0f0'];
const FIRE = ['#c46a10', '#ff7a1a', '#ffd23a', '#fff0b0'], GREEN = ['#2f7a2a', '#7bd24a', '#c8ff8a'], TEAL = ['#2c8a7e', '#8fe3df', '#b9fff8'], PURP = ['#5a2aaa', '#9a5aff', '#d9b0ff'], RED = ['#c2463f', '#ff5a3a', '#ffd0b0'], AMB = ['#c46a10', '#ffb347', '#fff0b0'], YEL = ['#c79a1a', '#ffe45a', '#ffffff'], ICEK = ['#a8d6f2', '#e6f4ff', '#b9fff8'], SANDK = ['#c79f4a', '#e8c36a', '#fff0b0'];
const lerp = (a, b, t) => a + (b - a) * t, lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const ease = t => t * t * (3 - 2 * t);
const poly = pts => { const p = new Path2D(); pts.forEach(([x, y], i) => i ? p.lineTo(x, y) : p.moveTo(x, y)); p.closePath(); return p; };
const sh = (ctx, pts, r, hl = true) => shapeShaded(ctx, poly(pts), r, hl);
const el = (ctx, x, y, rx, ry, r, a = 0, hl = true) => shapeShaded(ctx, ellipse(x, y, rx, ry, a), r, hl);
const bez = (a, b, c, d, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; });
function taper(ctx, pts, w0, w1, [s, b, l]) {
  const n = pts.length - 1, W = i => Math.max(1, w0 + (w1 - w0) * i / Math.max(1, n - 1));
  const pass = (col, dw, ox, oy, fixed) => { ctx.strokeStyle = col; ctx.lineCap = 'round'; for (let i = 0; i < n; i++) { ctx.lineWidth = fixed || Math.max(.9, W(i) + dw); ctx.beginPath(); ctx.moveTo(pts[i][0] + ox, pts[i][1] + oy); ctx.lineTo(pts[i + 1][0] + ox, pts[i + 1][1] + oy); ctx.stroke(); } };
  pass(s, 0, 0, 0); pass(b, -1.3, -.5, -.5); if (l && w0 > 3) pass(l, 0, -1, -1.1, 1);
}
const eyeG = (ctx, x, y, w, h, [c, e, core], slant = 0) => { ctx.fillStyle = c; ctx.fillRect(x - .6, y - .6, w + 1.2, h + 1.2); ctx.fillStyle = e; ctx.fillRect(x, y, w, h); ctx.fillStyle = core; ctx.fillRect(x + w * .25, y + h * .2, Math.max(1, w * .5), Math.max(1, h * .5)); };
const orb = (ctx, x, y, r, [c, e, core]) => { ctx.fillStyle = c; ctx.fill(ellipse(x, y, r + 1, r + 1)); ctx.fillStyle = e; ctx.fill(ellipse(x, y, r, r)); ctx.fillStyle = core; ctx.fill(ellipse(x - r * .2, y - r * .2, r * .5, r * .5)); };
const spike = (ctx, x, y, dx, dy, w, r) => { const nx = -dy, ny = dx, l = Math.hypot(nx, ny) || 1; sh(ctx, [[x + nx / l * w, y + ny / l * w], [x + dx, y + dy], [x - nx / l * w, y - ny / l * w]], r, false); };
function batWing(ctx, S, wrist, tips, mem, bone, sag = 3) {
  const m = new Path2D(); m.moveTo(...S); m.lineTo(...wrist); tips.forEach((t, i) => { const pr = i ? tips[i - 1] : wrist; m.quadraticCurveTo((pr[0] + t[0]) / 2 + (S[0] - t[0]) * .12, (pr[1] + t[1]) / 2 + sag, t[0], t[1]); }); m.lineTo(S[0] + (tips[tips.length - 1][0] - S[0]) * .25, S[1] + 8); m.closePath();
  shapeShaded(ctx, m, mem, false);
  tips.forEach(t => taper(ctx, [wrist, t], 2.4, 1.2, bone)); taper(ctx, [S, wrist], 4.4, 3, bone);
}
function head3(ctx, x, y, a, s, open, R, V = {}) { // dragon-like head facing left in local space
  ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.scale(s, s);
  if (V.frill) for (let k = 0; k < 4; k++) spike(ctx, 5, -3 + k * 2.4, 11 + k * 1, -7 + k * 4.5, 1.6, V.frillR || LT);
  sh(ctx, [[5, 3], [-13, 3 + open], [-12, 5.5 + open], [5, 7.5]], R);
  sh(ctx, [[7, -5], [0, -8], [-9, -4], [-16, -.5], [-15, 2.5], [-3, 3.2], [7, 4]], R);
  ctx.fillStyle = '#e0e0f0'; for (let k = 0; k < 4; k++) ctx.fillRect(-13 + k * 3.2, 2.6, .9, 1.6 + open * .2);
  if (V.horn) { taper(ctx, [[3, -6], [9, -12], [15, -13]], 3.2, 1.2, LT); }
  eyeG(ctx, -5.5, -3.8, 3.4, 1.6, V.eye || RED);
  ctx.restore();
}

// ---------------- the Bog King (frog) — copied verbatim from the approved sketch ----------------
const GOLD = ['#7a5a1a', '#c79f4a', '#f0d27a'];
const FROG = { skin: ['#244a22', '#4f8a3a', '#7cb85a'], belly: ['#a89a58', '#d8d08a', '#f2ecc0'], cape: ['#1e1230', '#432a6a', '#6a4a9c'], gold: GOLD, eye: ['#c46a10', '#ffb347', '#fff0b0'], mouth: '#3a0f17', tongue: ['#8e2a45', '#d9516a', '#f28aa0'] };
const frogPalette = [...FROG.skin, ...FROG.belly, ...FROG.cape, ...GOLD, ...FROG.eye, FROG.mouth, ...FROG.tongue, '#0d0f17', '#ffffff', '#8fe3df', '#2c8a7e'];
function drawFrog(ctx, { f, attack }) {
  const p = f * Math.PI * 2, breath = (Math.sin(p) + 1) / 2;
  const cx = 40, by = 64;
  const cape = new Path2D(); cape.moveTo(22, 30); cape.quadraticCurveTo(40, 22, 58, 30); cape.lineTo(66, by - 2); cape.quadraticCurveTo(40, by + 2, 14, by - 2); cape.closePath(); shapeShaded(ctx, cape, FROG.cape);
  ctx.fillStyle = GOLD[1]; ctx.fillRect(15, by - 4, 50, 1.4);
  shapeShaded(ctx, ellipse(cx - 18, by - 10, 11, 9), FROG.skin); shapeShaded(ctx, ellipse(cx + 18, by - 10, 11, 9), FROG.skin);
  shapeShaded(ctx, ellipse(cx, by - 22, 23, 19 - breath * .6), FROG.skin);
  shapeShaded(ctx, ellipse(cx, by - 16, 15, 11), FROG.belly);
  shapeShaded(ctx, ellipse(cx, by - 27, 9 + breath * 2.5, 4.5 + breath * 2.2), FROG.belly);
  shapeShaded(ctx, ellipse(cx, by - 35, 21, 11), FROG.skin);
  [[-12, -40], [9, -42], [15, -30], [-17, -26], [3, -46], [-6, -22]].forEach(([dx, dy]) => { ctx.fillStyle = FROG.skin[0]; ctx.fill(ellipse(cx + dx, by + dy, 1.2, .9)); ctx.fillStyle = FROG.skin[2]; ctx.fillRect(cx + dx - .8, by + dy - 1, .8, .6); });
  const blink = f > .86 && f < .96;
  for (const s of [-1, 1]) {
    const ex = cx + s * 12, ey = by - 45;
    shapeShaded(ctx, ellipse(ex, ey, 6.4, 6), FROG.skin);
    ctx.fillStyle = FROG.eye[1]; ctx.fill(ellipse(ex, ey + .6, 4.4, 4.2));
    ctx.fillStyle = FROG.eye[0]; ctx.fill(ellipse(ex + .8, ey + 1.6, 3.2, 3));
    ctx.fillStyle = '#0d0f17'; ctx.fillRect(ex - .6, ey - 2.6, 1.4, 6.2);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(ex - 2.4, ey - 1.8, 1.2, 1.2);
    const lid = new Path2D(); lid.moveTo(ex - 6.6, ey - (s < 0 ? 5 : 1.5)); lid.lineTo(ex + 6.6, ey - (s < 0 ? 1.5 : 5)); lid.lineTo(ex + 6.6, ey - 7); lid.lineTo(ex - 6.6, ey - 7); lid.closePath();
    ctx.save(); ctx.clip(ellipse(ex, ey, 6.4, 6)); ctx.fillStyle = FROG.skin[1]; ctx.fill(lid); if (blink) { ctx.fillStyle = FROG.skin[1]; ctx.fill(ellipse(ex, ey, 6.4, 6)); } ctx.restore();
    ctx.strokeStyle = FROG.skin[0]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(ex - 6, ey - (s < 0 ? 4.6 : 1.3)); ctx.lineTo(ex + 6, ey - (s < 0 ? 1.3 : 4.6)); ctx.stroke();
  }
  const crown = new Path2D(); crown.moveTo(cx - 7, by - 49); crown.lineTo(cx - 7, by - 55); crown.lineTo(cx - 4, by - 52); crown.lineTo(cx, by - 58); crown.lineTo(cx + 4, by - 52); crown.lineTo(cx + 7, by - 55); crown.lineTo(cx + 7, by - 49); crown.closePath();
  shapeShaded(ctx, crown, GOLD); ctx.fillStyle = '#c2463f'; ctx.fillRect(cx - .8, by - 53, 1.8, 1.8); ctx.fillStyle = '#8fe3df'; ctx.fillRect(cx - 5, by - 51.5, 1.4, 1.4); ctx.fillRect(cx + 3.8, by - 51.5, 1.4, 1.4);
  ctx.strokeStyle = FROG.mouth; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx - 19, by - 31); ctx.quadraticCurveTo(cx, by - 28 + (attack ? 3 : 0), cx + 19, by - 31); ctx.stroke();
  ctx.fillStyle = FROG.skin[0]; ctx.fillRect(cx - 3, by - 38, 1.2, 1); ctx.fillRect(cx + 2, by - 38, 1.2, 1);
  if (attack) { const len = Math.sin(f * Math.PI) * 34; limb(ctx, [[cx - 4, by - 29], [cx - 4 - len, by - 27 - Math.sin(f * 9) * 2]], 3.2, FROG.tongue); ctx.fillStyle = FROG.tongue[2]; ctx.fill(ellipse(cx - 6 - len, by - 27, 2.6, 2.2)); }
  limb(ctx, [[cx + 24, by - 4], [cx + 28, by - 40]], 2, GOLD);
  ctx.fillStyle = '#2c8a7e'; ctx.fill(ellipse(cx + 28.4, by - 43, 3.4, 3.4)); ctx.fillStyle = '#8fe3df'; ctx.fill(ellipse(cx + 27.4, by - 44, 1.6, 1.6));
  shapeShaded(ctx, ellipse(cx - 14, by - 8, 4.4, 2.8), FROG.skin); shapeShaded(ctx, ellipse(cx + 24, by - 20, 3.6, 3), FROG.skin);
}

// ---------------- W2 Root Treant ----------------
function drawTreant(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p);
  const H0 = [14 + sw * 1.2, 74 + sw], H1 = [26, 14], H2 = [6, 84];
  let H = H0; if (attack) H = f < .4 ? lerp2(H0, H1, ease(f / .4)) : f < .52 ? lerp2(H1, H2, (f - .4) / .12) : lerp2(H2, H0, ease((f - .52) / .48));
  const S = [46, 58], E = [(S[0] + H[0]) / 2 - 8, (S[1] + H[1]) / 2 + 4];
  // back arm: heavy branch raised on the right, twig fingers
  taper(ctx, bez([66, 52], [78, 48], [86, 36], [84 + sw, 20]), 10, 3.4, DK);
  for (const [dx, dy] of [[-6, -9], [0, -11], [6, -8]]) taper(ctx, [[84 + sw, 22], [84 + sw + dx, 22 + dy]], 2.6, 1.2, DK);
  // roots
  [[-28, -42], [-12, -22], [14, 24], [28, 44]].forEach(([a, b], i) => taper(ctx, bez([50 + a * .5, 78], [50 + a, 89], [50 + b * .8, 93 - (i % 2) * 2], [50 + b, 89 + (i % 2)]), 9 - (i % 2) * 2, 2, MD));
  // trunk
  sh(ctx, [[36, 88], [31, 66], [35, 48], [44, 34], [60, 28], [72, 38], [74, 62], [68, 88]], MD);
  ctx.strokeStyle = DK[0]; ctx.lineWidth = 1; [[50, 40, 50, 62], [58, 40, 60, 70], [66, 44, 68, 74], [38, 66, 40, 84], [50, 72, 52, 86]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.quadraticCurveTo(a + 2, (b + d) / 2, c, d); ctx.stroke(); });
  ctx.strokeStyle = LT[1]; [[55, 50, 56, 58], [64, 52, 65, 62]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); });
  // canopy: high and to the right, so the face stays separate from it
  const leaf = (x, y, rx, ry) => { el(ctx, x + sw * 1.1, y, rx, ry, MD, 0, false); ctx.fillStyle = LT[0]; for (let k = 0; k < 4; k++) ctx.fillRect(x + sw * 1.1 - rx * .6 + k * rx * .4, y - ry * .5 + (k % 2) * ry * .6, 2, 1.4); };
  leaf(62, 18, 14, 9); leaf(78, 24, 10, 8); leaf(50, 12, 9, 7); leaf(68, 8, 9, 6); leaf(82, 12, 7, 5); leaf(56, 28, 8, 5);
  for (let k = 0; k < 7; k++) { const x = 46 + k * 6 + sw * 1.1, y = 8 + (k % 3) * 3 + (k > 4 ? 8 : 0); spike(ctx, x, y, (k - 3) * 1.4, -6 - (k % 3) * 2, 2, MD); }
  // head: its own mass jutting out of the trunk, with brow, hooked nose, antlers
  taper(ctx, bez([26, 34], [18, 26], [14, 16], [18, 6]), 5.4, 1.4, MD); taper(ctx, [[16, 20], [9, 17]], 2.6, 1.2, MD);
  taper(ctx, bez([38, 32], [42, 24], [40, 14], [44, 8]), 4.6, 1.4, MD); taper(ctx, [[41, 18], [47, 15]], 2.4, 1.2, MD);
  el(ctx, 30, 44, 14, 13, MD); sh(ctx, [[17, 40], [30, 31], [44, 36], [42, 52], [24, 56], [16, 48]], MD, false);
  taper(ctx, [[15, 38], [29, 38], [43, 34]], 5.4, 4.4, DK);
  taper(ctx, bez([22, 46], [14, 50], [11, 56], [16, 60]), 4.4, 1.6, MD);
  sh(ctx, [[22, 54], [36, 51], [38, 58], [26, 61]], DK, false); ctx.fillStyle = LT[2]; for (let k = 0; k < 3; k++) ctx.fillRect(25 + k * 4, 52.6 + k * -.4, 1.2, 3);
  eyeG(ctx, 19, 41, 5.4, 3, GREEN); eyeG(ctx, 30, 40, 5, 3, GREEN);
  // front arm: thick, with a big gnarled hand
  taper(ctx, [S, E, H], 13, 9, MD);
  for (const [dx, dy] of [[-7, 3], [-4, 7], [1, 8], [6, 4]]) taper(ctx, [H, [H[0] + dx, H[1] + dy + 3]], 4, 1.6, MD);
  el(ctx, H[0], H[1], 6.4, 5.6, MD);
  for (let k = 0; k < 5; k++) { const t = (f * 2 + k * .21) % 1; ctx.fillStyle = GREEN[1]; ctx.fillRect(30 + k * 11 + Math.sin(k * 3 + p) * 3, 78 - t * 64, 1.4, 1.4); }
  if (attack && f > .5 && f < .95) { const t = (f - .5) / .45; for (let k = 0; k < 7; k++) { const bx = 2 + k * 3.4, h = Math.max(0, Math.sin(Math.min(1, t * 1.6 - k * .09) * Math.PI)) * (24 - k * 1.8); if (h < 1) continue; sh(ctx, [[bx - 2, 91], [bx + .5, 91 - h], [bx + 2, 91]], [GREEN[0], GREEN[1], GREEN[2]], false); } }
}

// ---------------- W3 Cave Beetle ----------------
function drawBeetle(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), ox = 16, gy = 62;
  ctx.save(); ctx.translate(ox, 0);
  const bob = sw * .5;
  // legs
  [[50, 0], [62, 1.6], [74, 3.2]].forEach(([x, ph], i) => { const w = Math.sin(p * 1 + ph) * 1.6; taper(ctx, [[x, 46 + bob], [x - 9 + w, 38 + bob], [x - 14 + w * 2, gy]], 4.2, 2, DK); taper(ctx, [[x + 3, 46], [x - 3, 42 + bob], [x - 7 + w, gy - 1]], 4, 2, i % 2 ? DK : MD); });
  taper(ctx, [[40, 46 + bob], [31, 36 + bob + sw], [20, 46]], 4.4, 2, MD); taper(ctx, [[20, 46], [14, 52], [16, 56]], 2.4, 1.2, LT);
  // abdomen + elytra
  el(ctx, 66, 36 + bob, 27, 23, MD);
  sh(ctx, [[40, 50], [44, 38], [58, 30], [78, 32], [90, 44], [88, 54], [52, 56]], MD, false);
  sh(ctx, [[32, 44], [38, 20], [56, 6], [80, 10], [94, 30], [90, 50], [52, 52]], MD);
  ctx.strokeStyle = DK[0]; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(60, 8); ctx.quadraticCurveTo(74, 30, 66, 52); ctx.stroke();
  ctx.strokeStyle = LT[1]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(44, 20); ctx.quadraticCurveTo(54, 12, 62, 11); ctx.stroke(); ctx.beginPath(); ctx.moveTo(74, 12); ctx.quadraticCurveTo(86, 18, 89, 32); ctx.stroke();
  // spiked ridges
  for (let k = 0; k < 4; k++) spike(ctx, 46 + k * 9, 14 - Math.sin(k * .9) * 3 + 2 - k * .2, 1, -9, 2.4, LT);
  // pronotum shield, head
  sh(ctx, [[22, 42], [24, 22], [38, 16], [48, 30], [44, 48]], MD);
  sh(ctx, [[12, 48], [10, 40], [22, 36], [28, 42], [26, 50], [18, 52]], MD);
  // horn
  taper(ctx, bez([14, 38], [8, 28], [2, 16], [10, 2]), 8.6, 1.8, LT); taper(ctx, bez([8, 20], [10, 14], [16, 12], [20, 14]), 3, 1.2, LT); taper(ctx, bez([18, 36], [14, 30], [14, 24], [19, 18]), 3.2, 1.2, LT);
  // mandibles
  const open = attack ? Math.sin(Math.min(1, f * 1.4) * Math.PI) * 5 : 0;
  taper(ctx, bez([12, 49], [5, 50 + open], [0, 54 + open], [4, 59 + open * 1.6]), 5.4, 1.5, LT); taper(ctx, bez([15, 52], [9, 54], [6, 58], [9, 61]), 3.4, 1.4, DK);
  eyeG(ctx, 14, 42, 4, 2.6, AMB);
  taper(ctx, bez([20, 38], [20, 28], [14, 26], [8 - sw, 24]), 1.8, 1, DK);
  ctx.restore();
  // acid spit
  if (attack && f > .25) { const t = (f - .25) / .75; for (let k = 0; k < 6; k++) { const x = 20 - t * 22 - k * 2.2, y = 56 + t * 8 + Math.sin(k * 2) * 1.5 + k * .5 * t; if (x < 0) continue; orb(ctx, x, y, 2.4 - k * .25, GREEN); } }
}

// ---------------- W4 Stone Golem ----------------
function drawGolem(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), glow = (sw + 1) / 2;
  const H0 = [13, 72 + sw * .6], H1 = [18, 14], H2 = [8, 84];
  let H = H0; if (attack) H = f < .42 ? lerp2(H0, H1, ease(f / .42)) : f < .54 ? lerp2(H1, H2, (f - .42) / .12) : lerp2(H2, H0, ease((f - .54) / .46));
  // far arm (right)
  taper(ctx, [[72, 38], [82, 56], [84, 74]], 12, 9, DK); sh(ctx, [[78, 72], [90, 72], [92, 86], [79, 86]], DK);
  // legs
  sh(ctx, [[30, 62], [46, 62], [48, 86], [28, 88]], MD); sh(ctx, [[52, 62], [68, 62], [70, 88], [50, 86]], DK);
  // torso slabs
  sh(ctx, [[26, 32], [70, 30], [80, 50], [68, 68], [32, 68], [20, 50]], MD);
  sh(ctx, [[34, 44], [60, 42], [64, 56], [52, 66], [38, 62]], MD);
  ctx.strokeStyle = DK[0]; ctx.lineWidth = 1.2; [[34, 44, 40, 62], [60, 42, 52, 66], [26, 36, 34, 44], [70, 34, 60, 42]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); });
  // glowing core + cracks
  ctx.strokeStyle = FIRE[1]; ctx.lineWidth = 1; [[47, 52, 41, 46], [47, 52, 55, 47], [47, 52, 44, 62], [47, 52, 56, 60], [41, 46, 36, 44]].forEach(([a, b, c, d]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.stroke(); });
  orb(ctx, 47, 52, 3 + glow * 1.4, FIRE);
  // head
  sh(ctx, [[38, 12], [54, 11], [58, 22], [54, 31], [40, 31], [35, 22]], MD); sh(ctx, [[34, 16], [42, 14], [41, 20], [33, 22]], LT, false);
  ctx.fillStyle = DK[0]; ctx.fillRect(34, 20, 14, 2);
  eyeG(ctx, 36, 21, 4, 2.4, AMB); eyeG(ctx, 44, 21, 4, 2.4, AMB);
  // shoulders: boulders
  sh(ctx, [[14, 36], [24, 26], [36, 30], [34, 46], [20, 48]], MD); sh(ctx, [[62, 30], [74, 26], [84, 36], [80, 48], [64, 44]], MD);
  for (const [x, y] of [[22, 30], [76, 32]]) { ctx.fillStyle = DK[0]; ctx.fillRect(x - 2, y, 5, 1.3); ctx.fillStyle = FIRE[1]; ctx.fillRect(x - 2, y + 1.3, 3, 1); }
  // near arm
  const S = [22, 40], E = [(S[0] + H[0]) / 2 - 8, (S[1] + H[1]) / 2];
  taper(ctx, [S, E, H], 12, 9, MD); sh(ctx, [[H[0] - 8, H[1] - 6], [H[0] + 8, H[1] - 6], [H[0] + 10, H[1] + 8], [H[0] - 9, H[1] + 9]], MD);
  ctx.fillStyle = FIRE[1]; ctx.fillRect(H[0] - 5, H[1] - 2, 9, 1);
  // slam: shock crack + debris
  if (attack && f > .5 && f < .95) { const t = (f - .5) / .45; ctx.strokeStyle = FIRE[2]; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(8, 89); let x = 8; for (let k = 0; k < 6; k++) { x -= 1; ctx.lineTo(Math.max(0, 8 - t * 8 - k * 0), 89); break; } ctx.stroke(); ctx.strokeStyle = FIRE[1]; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(14, 89); ctx.lineTo(14 + t * 24, 89 - Math.sin(t * 6) * 1); ctx.stroke(); for (let k = 0; k < 9; k++) { const a = -Math.PI / 2 + (k - 4) * .35; ctx.fillStyle = k % 2 ? FIRE[2] : FIRE[1]; ctx.fillRect(10 + Math.cos(a) * t * 22, 84 + Math.sin(a) * t * 30 + t * t * 20, 2, 2); } }
}

// ---------------- W5 Gargoyle ----------------
// wing built from separate membrane panels between ribs, so air shows between them
function ribWing(ctx, S, W, tips, mem, bone) {
  const shrink = (pts, k) => { const c = pts.reduce((q, p) => [q[0] + p[0] / pts.length, q[1] + p[1] / pts.length], [0, 0]); return pts.map(p => [c[0] + (p[0] - c[0]) * k, c[1] + (p[1] - c[1]) * k]); };
  const rs = [...tips];
  for (let i = 0; i < rs.length - 1; i++) { const m = lerp2(rs[i], rs[i + 1], .5), sc = lerp2(m, W, .22); sh(ctx, shrink([W, rs[i], sc, rs[i + 1]], .8), mem, false); }
  const last = rs[rs.length - 1]; sh(ctx, shrink([W, last, lerp2(last, S, .5), S], .8), mem, false);
  rs.forEach(t => taper(ctx, [W, t], 2.6, 1.2, bone)); taper(ctx, [S, W], 5, 3.2, bone);
}
function drawGargoyle(ctx, { f, attack }) {
  const p = f * TAU, b = Math.sin(p), at = attack ? Math.sin(Math.min(1, f * 1.25) * Math.PI) : 0, bob = b * .6;
  // plinth: wide slab, top edge exposed so the rim lights it
  sh(ctx, [[2, 79], [94, 79], [95, 91], [1, 91]], MD); ctx.fillStyle = DK[0]; ctx.fillRect(2, 83, 92, 1);
  ctx.strokeStyle = DK[0]; ctx.lineWidth = 1; [14, 34, 60, 80].forEach(x => { ctx.beginPath(); ctx.moveTo(x, 84); ctx.lineTo(x - 1, 90); ctx.stroke(); });
  ctx.fillStyle = AMB[0]; [[20, 86], [47, 87], [74, 86]].forEach(([x, y]) => { ctx.fillRect(x, y, 3, 1); ctx.fillRect(x + 1, y - 1, 1, 3); });
  // tail
  taper(ctx, bez([60, 76], [76, 80], [88, 74], [86 + b, 62]), 5, 1.6, DK); spike(ctx, 86 + b, 62, -2, -7, 3, MD);
  // wings, half-open on both sides, with panels and ribs separated
  const flare = at * 7, fl = Math.sin(p) * 1.6;
  for (const sd of [-1, 1]) {
    const X = dx => 50 + sd * dx;
    ribWing(ctx, [X(11), 42 + bob], [X(33 + flare * .6), 13 + fl], [[X(44 + flare), 6 + fl], [X(46 + flare), 22 + fl * .6], [X(43 + flare * .8), 38], [X(36 + flare * .5), 50]], sd < 0 ? MD : [DK[0], DK[0], DK[1]], DK);
  }
  // legs: knees up and out, feet on the ledge
  for (const sd of [-1, 1]) {
    const X = dx => 50 + sd * dx;
    taper(ctx, [[X(10), 68], [X(27), 56], [X(24), 77]], 10, 6.4, sd < 0 ? MD : DK);
    sh(ctx, [[X(30), 78.4], [X(18), 78.4], [X(16), 80], [X(32), 80]], sd < 0 ? MD : DK, false);
    [0, 1, 2].forEach(k => spike(ctx, X(30 - k * 5), 79, sd * -1, 4, 1, LT));
    ctx.strokeStyle = AMB[1]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(X(24), 55); ctx.lineTo(X(27), 60); ctx.lineTo(X(24), 63); ctx.stroke();
  }
  // torso
  sh(ctx, [[39, 40 + bob], [61, 40 + bob], [65, 54], [61, 70], [39, 70], [35, 54]], MD);
  ctx.strokeStyle = DK[0]; ctx.lineWidth = 1; for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(42, 49 + k * 5); ctx.lineTo(58, 49 + k * 5); ctx.stroke(); }
  ctx.strokeStyle = LT[1]; ctx.beginPath(); ctx.moveTo(50, 42); ctx.lineTo(50, 66); ctx.stroke();
  const rg = (Math.sin(p * 2) + 1) / 2; ctx.fillStyle = AMB[0]; ctx.fillRect(47, 50, 6, 6); ctx.fillStyle = AMB[1]; ctx.fillRect(48, 51, 4, 4); ctx.fillStyle = rg > .5 ? AMB[2] : AMB[1]; ctx.fillRect(49, 52, 2, 2);
  ctx.strokeStyle = AMB[1]; ctx.beginPath(); ctx.moveTo(52, 56); ctx.lineTo(56, 61); ctx.lineTo(54, 66); ctx.stroke();
  // arms: elbows out, claws gripping the front of the ledge
  for (const sd of [-1, 1]) {
    const X = dx => 50 + sd * dx;
    taper(ctx, [[X(11), 44 + bob], [X(17), 60], [X(14), 77]], 8, 6, sd < 0 ? MD : DK);
    sh(ctx, [[X(19), 77.4], [X(8), 77.4], [X(8), 79.4], [X(19), 79.4]], sd < 0 ? MD : DK, false);
    [0, 1, 2, 3].forEach(k => spike(ctx, X(18 - k * 3.4), 78.6, sd * -.6, 5, 1, LT));
  }
  // head: jutting jaw, big pointed ears, curled horns
  const hx = 48 - at * 4, hy = 29 + bob + at * 3, op = 1 + at * 6;
  for (const sd of [-1, 1]) { const X = dx => hx + 2 + sd * dx; taper(ctx, bez([X(4), hy - 7], [X(6), hy - 26], [X(24), hy - 26], [X(24), hy - 14]), 5.4, 1.2, LT); sh(ctx, [[X(6), hy - 1], [X(31), hy - 21], [X(29), hy - 6], [X(8), hy + 4]], sd < 0 ? MD : DK); }
  sh(ctx, [[hx - 10, hy - 2], [hx - 4, hy - 10], [hx + 8, hy - 10], [hx + 14, hy - 2], [hx + 12, hy + 7], [hx - 8, hy + 7]], MD);
  taper(ctx, [[hx - 10, hy - 3], [hx, hy - 5], [hx + 13, hy - 3]], 3.6, 3.2, DK);
  sh(ctx, [[hx - 12, hy + 5], [hx - 3, hy + 4 + op], [hx + 12, hy + 4 + op], [hx + 10, hy + 9 + op], [hx - 14, hy + 9 + op]], DK);
  ctx.fillStyle = LT[2]; [-9, -5, 3, 7].forEach((x, k) => ctx.fillRect(hx + x, hy + 4 + op - 1 + 0, 1, 2.6 + (k % 2)));
  [-9, 8].forEach(x => spike(ctx, hx + x, hy + 5, 0, -3, .9, LT));
  eyeG(ctx, hx - 7, hy - 1.2, 4.6, 2.4, rg > .4 ? RED : [RED[0], RED[0], RED[1]]); eyeG(ctx, hx + 3, hy - 1.2, 4.6, 2.4, RED);
  if (attack && f > .25 && f < .85) { const t = (f - .25) / .6; for (let k = 0; k < 3; k++) { const r = 6 + t * 24 + k * 7; if (r > 36) continue; ctx.strokeStyle = k % 2 ? RED[0] : RED[1]; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(hx - 14, hy + 7, r, Math.PI - .8, Math.PI + .8); ctx.stroke(); } }
}

// ---------------- W6 Black Knight ----------------
function drawKnight(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), fl = Math.sin(p * 2);
  ctx.save(); ctx.translate(0, 4);
  const S = [47, 30];
  // sword path
  let a = -.45 + sw * .03, hand = [34, 48];
  if (attack) { if (f < .35) { const t = ease(f / .35); a = lerp(-.45, 1.0, t); hand = lerp2([34, 48], [50, 38], t); } else if (f < .55) { const t = (f - .35) / .2; a = lerp(1.0, -2.1, t * t); hand = lerp2([50, 38], [28, 54], t); } else { const t = ease((f - .55) / .45); a = lerp(-2.1, -.45, t); hand = lerp2([28, 54], [34, 48], t); } }
  // cape
  sh(ctx, [[50, 28], [64, 30], [88 + fl * 2, 84], [76, 90], [62 + fl, 86], [48, 80]], DK);
  taper(ctx, [[60, 34], [72 + fl, 62], [80 + fl * 2, 84]], 2, 1, MD);
  // legs
  taper(ctx, [[52, 58], [57, 72], [60, 86]], 8, 6, DK); sh(ctx, [[54, 84], [68, 84], [68, 90], [52, 90]], DK);
  taper(ctx, [[44, 58], [38, 72], [34, 86]], 8.5, 6.5, MD); sh(ctx, [[28, 84], [42, 84], [43, 90], [24, 90]], MD);
  el(ctx, 40, 72, 4, 3.4, LT, 0, false);
  // torso + tassets
  sh(ctx, [[36, 56], [58, 56], [63, 72], [32, 72]], MD);
  sh(ctx, [[36, 28], [58, 28], [62, 44], [57, 60], [40, 60], [34, 44]], MD);
  ctx.strokeStyle = LT[1]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(48, 31); ctx.lineTo(47, 58); ctx.stroke(); ctx.strokeStyle = DK[0]; ctx.beginPath(); ctx.moveTo(38, 52); ctx.lineTo(58, 52); ctx.stroke();
  ctx.fillStyle = RED[0]; ctx.fillRect(46, 46, 3, 3); ctx.fillStyle = RED[1]; ctx.fillRect(46.5, 46.5, 1.6, 1.6);
  // head
  sh(ctx, [[39, 8], [53, 8], [56, 22], [52, 30], [40, 30], [37, 20]], MD);
  ctx.fillStyle = DK[0]; ctx.fillRect(37, 16, 13, 4); eyeG(ctx, 37.5, 16.6, 8, 2, RED);
  ctx.fillStyle = LT[1]; ctx.fillRect(38, 21, 12, 1); for (let k = 0; k < 4; k++) ctx.fillRect(39 + k * 3, 23, 1, 4);
  taper(ctx, bez([41, 10], [32, 10], [28, 4], [30, -2]), 4, 1.4, LT); taper(ctx, bez([52, 9], [60, 8], [64, 2], [62, -4]), 4, 1.4, LT);
  taper(ctx, bez([54, 12], [66, 12], [76, 18 + fl * 2], [84, 12 + fl * 3]), 4, 1.4, RED.map(c => c));
  // pauldrons
  sh(ctx, [[28, 30], [40, 24], [48, 32], [44, 42], [30, 42]], MD); spike(ctx, 31, 29, -4, -9, 3, LT); spike(ctx, 38, 26, -1, -10, 2.4, LT);
  sh(ctx, [[54, 28], [66, 26], [70, 38], [58, 42]], DK); spike(ctx, 66, 28, 6, -8, 2.6, MD);
  // arms
  taper(ctx, [[42, 36], [38, 46], hand], 7, 5.4, MD); taper(ctx, [[58, 36], [52, 46], hand], 6, 5, DK);
  // sword
  const d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]], L = 52, tip = [hand[0] + d[0] * L, hand[1] + d[1] * L];
  taper(ctx, [[hand[0] - d[0] * 7, hand[1] - d[1] * 7], hand], 3, 3, DK);
  sh(ctx, [[hand[0] + d[0] * 3 + n[0] * 3, hand[1] + d[1] * 3 + n[1] * 3], [tip[0], tip[1]], [hand[0] + d[0] * 3 - n[0] * 3, hand[1] + d[1] * 3 - n[1] * 3]], LT, false);
  ctx.strokeStyle = LT[2]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hand[0] + d[0] * 5, hand[1] + d[1] * 5); ctx.lineTo(hand[0] + d[0] * (L - 3) + n[0] * -.5, hand[1] + d[1] * (L - 3)); ctx.stroke();
  taper(ctx, [[hand[0] + d[0] * 3 + n[0] * 8, hand[1] + d[1] * 3 + n[1] * 8], [hand[0] + d[0] * 3 - n[0] * 8, hand[1] + d[1] * 3 - n[1] * 8]], 3, 3, GOLD);
  el(ctx, hand[0], hand[1], 3.2, 3, MD);
  if (attack && f > .38 && f < .72) { const t = (f - .38) / .34; ctx.save(); ctx.lineCap = 'round'; for (const [col, wd, off] of [[RED[1], 4.4, 0], ['#ffffff', 1.6, 1.4]]) { ctx.strokeStyle = col; ctx.lineWidth = wd; ctx.beginPath(); ctx.arc(S[0] + 4, S[1] + 6, L - 4 - off, -Math.PI / 2 - 1.1 + 1.0, -Math.PI / 2 - 1.1 + 1.0 + t * 3.2 - 1.0 * 0); ctx.stroke(); } ctx.restore(); }
  ctx.restore();
}

// ---------------- W7 Storm Harpy (storm hawk) ----------------
function hawkWing(ctx, S, ang, sc, memR, boneR) {
  ctx.save(); ctx.translate(...S); ctx.rotate(ang); ctx.scale(sc, sc);
  const E = [7, -14], W = [16, -30];
  const feather = (from, th, L, w) => { const tip = [from[0] + Math.cos(th) * L, from[1] + Math.sin(th) * L]; taper(ctx, [from, lerp2(from, tip, .5), tip], w, 1.2, memR); taper(ctx, [from, tip], 1.2, .9, boneR); };
  // secondaries along the forearm, trailing back
  for (let k = 0; k < 5; k++) { const from = lerp2(S && [0, 0], E, k / 4); feather([from[0] + 2, from[1] + 2], .75 - k * .08, 17 - k * 1.2, 5); }
  // primaries fanned from the wrist, with air between them
  const th = [-1.55, -1.27, -.99, -.71, -.43, -.15, .13];
  th.forEach((t, k) => feather([W[0] - 1 + k * .4, W[1] + 1 + k * .6], t, 33 - Math.abs(k - 2) * 2.4, 5.2));
  // coverts + arm
  [[3, -5], [6, -10], [10, -17], [13, -24]].forEach(([x, y], k) => el(ctx, x + 1.5, y + 2, 5.2 - k * .4, 3.4, memR, .8, false));
  taper(ctx, [[0, 0], E, W], 5.4, 3.6, boneR);
  ctx.restore();
}
function drawHarpy(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), fl = Math.sin(p * (attack ? 1.5 : 1));
  ctx.save(); ctx.translate(0, 22);
  const by = 50 + sw * 1.5;
  // far wing
  hawkWing(ctx, [58, by - 8], -.1 - fl * .5, .78, [DK[0], DK[1], DK[2]], DK);
  // tail feathers
  [-.15, 0, .15, .3].forEach((a, k) => taper(ctx, [[68, by + 6], add([68, by + 6], rot(22 - k, 0, a + .35 + sw * .04))], 5 - k * .4, 3, k % 2 ? DK : MD));
  // legs + talons (dangle)
  taper(ctx, [[54, by + 12], [48, by + 22], [40, by + 28 + sw]], 4.5, 3, DK); [[-5, 4], [-2, 6], [2, 5]].forEach(([dx, dy]) => taper(ctx, [[40, by + 28 + sw], [40 + dx - 2, by + 28 + sw + dy]], 2.4, 1, LT));
  taper(ctx, [[60, by + 12], [56, by + 24], [50, by + 30 + sw]], 4.5, 3, MD); [[-5, 4], [-2, 6], [2, 5]].forEach(([dx, dy]) => taper(ctx, [[50, by + 30 + sw], [50 + dx - 2, by + 30 + sw + dy]], 2.4, 1, LT));
  // body, chest ruff
  el(ctx, 58, by, 16, 12, MD, .5);
  for (let k = 0; k < 5; k++) spike(ctx, 46 + k * 1.6, by + 2 + k * 3, -6, 2, 1.8, LT);
  // neck + head
  taper(ctx, [[48, by - 4], [42, by - 12], [38, by - 18]], 10, 7, MD);
  const hx = 32, hy = by - 22;
  sh(ctx, [[hx + 8, hy - 6], [hx, hy - 8], [hx - 6, hy - 4], [hx - 7, hy + 4], [hx + 4, hy + 8], [hx + 10, hy + 3]], MD);
  const open = attack ? Math.sin(f * Math.PI) * 3 : 0;
  sh(ctx, [[hx - 5, hy - 3], [hx - 17, hy + 1 + open * .3], [hx - 18, hy + 5 + open], [hx - 14, hy + 3 + open], [hx - 5, hy + 3]], LT, false);
  sh(ctx, [[hx - 12, hy + 3 + open], [hx - 5, hy + 3], [hx - 4, hy + 6 + open], [hx - 11, hy + 6 + open]], DK, false);
  [0, 1, 2, 3].forEach(k => spike(ctx, hx + 5 + k * 3, hy - 6, 6 + k, -6 - k * 1.5, 1.6, LT));
  eyeG(ctx, hx - 5, hy - 4, 4, 2, YEL);
  taper(ctx, [[hx - 5, hy - 5], [hx - 1, hy - 7], [hx + 6, hy - 4]], 2, 2, DK);
  // near wing
  hawkWing(ctx, [60, by - 6], -.35 + fl * .6, .92, MD, MD);
  // crackle
  const arcs = (x, y, n, sp) => { ctx.strokeStyle = YEL[1]; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(x, y); let cx = x, cy = y; for (let k = 0; k < n; k++) { cx += sp[0] + Math.sin(k * 5.1 + f * 40) * 3; cy += sp[1] + Math.cos(k * 3.7 + f * 40) * 3; ctx.lineTo(cx, cy); } ctx.stroke(); };
  if (!attack && (f * 10 | 0) % 3 === 0) { arcs(78, by - 30, 3, [3, -2]); arcs(76, by - 8, 2, [4, 1]); }
  if (attack && f > .25 && f < .8) { const t = (f - .25) / .55, L = Math.floor(t * 12 + 2); ctx.lineCap = 'round'; for (let k = 0; k < 2; k++) { ctx.strokeStyle = k ? '#ffffff' : YEL[1]; ctx.lineWidth = k ? 1 : 2.4; ctx.beginPath(); let cx = hx - 17, cy = hy + 3; ctx.moveTo(cx, cy); for (let j = 0; j < L; j++) { cx -= 3; cy += (Math.sin(j * 3.1 + Math.floor(f * 14) * 2.3) * 4) + 1; ctx.lineTo(Math.max(0, cx), cy); } ctx.stroke(); } }
  ctx.restore();
}

// small elliptical pool + ripple ring under a water creature (transparent around it)
function pool(ctx, cx, cy, rx, ry, p, crest) {
  ctx.save(); ctx.strokeStyle = crest[0]; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
  for (let k = 0; k < 2; k++) { const q = ((p / TAU) + k * .5) % 1; ctx.globalAlpha = 1; ctx.beginPath(); ctx.ellipse(cx, cy + 1, rx + 1 + q * 5, ry + .5 + q * 2, 0, 0, TAU); ctx.stroke(); }
  ctx.setLineDash([]); ctx.restore();
  shapeShaded(ctx, ellipse(cx, cy, rx, ry), DK, false);
  ctx.strokeStyle = crest[0]; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, cy, rx - 2, ry - 1.4, 0, Math.PI * .1, Math.PI * .9); ctx.stroke();
  ctx.fillStyle = crest[1]; for (let k = 0; k < 6; k++) { const a = (k / 6 + p / TAU * .6) % 1 * TAU, x = cx + Math.cos(a) * (rx - 3), y = cy + Math.sin(a) * (ry - 1.6); if (Math.sin(a) > -.2) ctx.fillRect(x, y, 2, 1); }
  ctx.fillStyle = crest[0]; ctx.fillRect(cx - rx * .3, cy + 1, 4, 1); ctx.fillRect(cx + rx * .25, cy - 1, 3, 1);
}

// ---------------- hydras (W8 water, W16 arcane) ----------------
function drawHydra(ctx, { f, attack }, V) {
  const p = f * TAU, wl = 72, n = V.n;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 110, wl + 4); ctx.clip();
  // tail behind
  taper(ctx, bez([76, 64], [92, 66], [100, 56], [98 + Math.sin(p) * 2, 42]), 12, 3, DK); spike(ctx, 98 + Math.sin(p) * 2, 42, 1, -9, 3, MD);
  el(ctx, 56, 70, 28, 14, MD);
  const order = [...Array(n).keys()].reverse();
  order.forEach(i => {
    const t = n === 1 ? .5 : i / (n - 1), mid = (n - 1) / 2, spit = attack && i === Math.round(mid);
    const sx = 44 + t * 30, sy = wl - 4, ps = i * 1.7;
    let hx = (n === 3 ? 16 : 8) + t * (n === 3 ? 64 : 84) + Math.sin(p + ps) * 3, hy = 22 + Math.abs(t - .5) * 26 + Math.cos(p + ps * .8) * 2 + (n >= 4 && i % 2 ? -10 : 4);
    if (spit) { const k = Math.sin(Math.min(1, f * 1.2) * Math.PI); hx -= k * 7; hy += k * 4; }
    const nk = V.mech ? bez([sx, sy], [sx + (hx - sx) * .25, sy - 34], [hx + 12, hy + 24], [hx + 5, hy + 3], 16) : bez([sx, sy], [sx - 16, sy - 30], [hx + 14 + (i - mid) * 3, hy + 26], [hx + 5, hy + 3], 16);
    taper(ctx, nk, V.n >= 4 ? 8 : 9.5, V.n >= 4 ? 5 : 6, i % 2 ? MD : MD);
    nk.forEach((q, k) => { if (V.mech && k % 5 === 2 && k < 14) { ctx.fillStyle = LT[1]; ctx.fillRect(q[0] - 3, q[1] - .5, 6, 1.2); ctx.fillStyle = V.glow[1]; ctx.fillRect(q[0] - .8, q[1] - .5, 1.6, 1.2); } if (!V.mech && k % 4 === 2) spike(ctx, q[0] + 4, q[1], 4, -2, 1.5, LT); });
    const op = spit ? Math.sin(Math.min(1, f * 1.3) * Math.PI) * 5 : (Math.sin(p + ps) + 1) * .7;
    head3(ctx, hx, hy, .2 + Math.sin(p + ps) * .05 + (spit ? .15 : 0), n >= 4 ? 1 : 1.15, op, V.mech ? LT : MD, { frill: !V.mech, frillR: MD, eye: V.glow, horn: V.mech });
    if (V.mech) { ctx.fillStyle = V.glow[1]; ctx.fillRect(hx + 1, hy - 6, 1.6, 1.6); }
    if (spit) V.fx(ctx, f, hx - 17, hy + 3);
  });
  ctx.restore();
  pool(ctx, 56, 77, 50, 8, p, V.crest);

}
const HYDRA_WATER = { n: 3, glow: AMB, mech: false, crest: [TEAL[0], TEAL[1]], fx: (ctx, f, x, y) => { const t = Math.max(0, (f - .2) / .8); for (let k = 0; k < 24; k++) { const tt = t * 1.4 - k * .035; if (tt < 0 || tt > 1.2) continue; const px = x - tt * 52, py = y + tt * 8 + tt * tt * 26 + Math.sin(k) * 1.4; ctx.fillStyle = k % 3 ? TEAL[1] : TEAL[2]; ctx.fillRect(px, py, 2.2, 2.2); if (k % 4 === 0) { ctx.fillStyle = TEAL[0]; ctx.fillRect(px + 2, py + 2, 1.4, 1.4); } } } };
const HYDRA_ARCANE = { n: 4, glow: PURP, mech: true, crest: [PURP[0], PURP[1]], fx: (ctx, f, x, y) => { const t = Math.max(0, (f - .2) / .5); const L = Math.min(1, t) * x; if (L < 2) return; ctx.fillStyle = PURP[0]; ctx.fillRect(x - L, y - 2.4, L, 5); ctx.fillStyle = PURP[1]; ctx.fillRect(x - L, y - 1.4, L, 3); ctx.fillStyle = PURP[2]; ctx.fillRect(x - L, y - .5, L, 1.2); orb(ctx, x, y, 3.4, PURP); } };

// ---------------- wyrms (W9 sand, W12 frost, W13 magma, W18 void) ----------------
const WY = {
  frost: { ICE: ['#16263f', '#2f5680', '#5f97c8', '#a8d6f2'], HORN: ['#7a7262', '#cfc6b0', '#f2ecdc'], MEM: ['#122036', '#22406a', '#3d6a9c'], eye: [TEAL[0], '#b9fff8', '#ffffff'], plate: '#e6f4ff', br: ['#e6f4ff', '#b9fff8', '#ffffff'], wing: 1 },
  sand: { ICE: ['#2a2218', '#6a5a3a', '#a8946a', '#d8c496'], HORN: ['#4a4030', '#8a7a58', '#c8b88a'], MEM: ['#201a12', '#463a28', '#6a5a3a'], eye: AMB, plate: '#e8c36a', br: ['#e8c36a', '#c79f4a', '#fff0b0'], wing: .7, spines: true, frill: true },
  magma: { ICE: ['#1a1210', '#4a3028', '#7a5a4a', '#b09080'], HORN: ['#2a2220', '#6a5a52', '#a08a80'], MEM: ['#140c0a', '#30201a', '#503a30'], eye: FIRE, plate: '#ff7a1a', br: ['#ff7a1a', '#ffd23a', '#fff0b0'], wing: 1, cracks: true, spines: true },
  void: { ICE: ['#100b1c', '#2a1d48', '#4a2f7a', '#8a6ac0'], HORN: ['#1c1230', '#4a3a70', '#8a7ac0'], MEM: ['#0c0814', '#1c1230', '#2e2050'], eye: ['#5a2aaa', '#d9b0ff', '#ffffff'], plate: '#9a5aff', br: ['#9a5aff', '#d9b0ff', '#ffffff'], wing: 1.2, spines: true, frill: true, big: true, cracks: true },
};
function drawWyrm(ctx, { f, attack }, V) {
  const { ICE, HORN, MEM } = V, p = f * TAU, flap = Math.sin(p), breath = attack, ws = V.wing;
  ctx.save(); if (V.big) { ctx.translate(-2, 14); ctx.scale(1.1, 1.1); } else ctx.translate(0, 8);
  const body = [60, 58 + flap * 1.2];
  const wing = (side, depth) => {
    const shoulder = [body[0] + side * 6, body[1] - 12];
    const a = -.35 - flap * .55;
    const elbow = add(shoulder, rot(side * 22 * ws, -8 * ws, side * a));
    const tips = [[side * 26, -16], [side * 30, -2], [side * 24, 10], [side * 14, 16]].map(v => add(elbow, rot(v[0] * ws, v[1] * ws, side * a * .7)));
    const mem = new Path2D(); mem.moveTo(...shoulder); mem.lineTo(...elbow); tips.forEach((t, i) => { const mid = i ? [(tips[i - 1][0] + t[0]) / 2 + side * 2, (tips[i - 1][1] + t[1]) / 2 + 3] : t; i ? mem.quadraticCurveTo(...mid, ...t) : mem.lineTo(...t); }); mem.lineTo(body[0] + side * 4, body[1] + 2); mem.closePath();
    shapeShaded(ctx, mem, depth ? [MEM[0], MEM[0], MEM[1]] : MEM);
    limb(ctx, [shoulder, elbow], 3.4, depth ? [ICE[0], ICE[0], ICE[1]] : ICE);
    tips.forEach(t => limb(ctx, [elbow, t], 1.6, depth ? [ICE[0], ICE[1], null] : [ICE[0], ICE[2], null]));
    if (V.cracks) tips.forEach(t => { ctx.strokeStyle = V.br[0]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...lerp2(elbow, t, .25)); ctx.lineTo(...lerp2(elbow, t, depth ? .6 : .95)); ctx.stroke(); });
  };
  wing(1, true);
  const tail = []; for (let i = 0; i <= 12; i++) tail.push([body[0] + 10 + i * 2.6, body[1] + 8 - Math.sin(i / 3 + p) * 4 - i * .3]);
  for (let i = 0; i < tail.length - 1; i++) limb(ctx, [tail[i], tail[i + 1]], 7 - i * .5, ICE);
  if (V.spines) tail.forEach((t, i) => { if (i % 2 === 0 && i < 11) spike(ctx, t[0], t[1] - 3 + i * .1, 1, -(6 - i * .35), 1.7, ICE); });
  limb(ctx, [[body[0] + 6, body[1] + 6], [body[0] + 10, body[1] + 14], [body[0] + 6, body[1] + 18]], 5, ICE);
  const bw = V.big ? 17 : 15, bh = V.big ? 14 : 12;
  shapeShaded(ctx, ellipse(body[0], body[1], bw, bh), ICE);
  for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? ICE[3] : V.plate; ctx.fill(ellipse(body[0] - 6 + k * 1.2, body[1] - 4 + k * 3.4, 6 - k * .5, 1.5)); }
  if (V.cracks) { ctx.strokeStyle = V.br[0]; ctx.lineWidth = 1; [[8, -6, 2, 0, 6, 6], [-4, 4, 2, 9, -2, 12]].forEach(([a, b, c, d, e, g]) => { ctx.beginPath(); ctx.moveTo(body[0] + a, body[1] + b); ctx.lineTo(body[0] + c, body[1] + d); ctx.lineTo(body[0] + e, body[1] + g); ctx.stroke(); }); }
  limb(ctx, [[body[0] - 6, body[1] + 6], [body[0] - 9, body[1] + 14], [body[0] - 13, body[1] + 17]], 5, ICE);
  const sway = Math.sin(p + .8) * 1.6;
  const neck = [[body[0] - 8, body[1] - 6], [body[0] - 14, body[1] - 16], [body[0] - 12 + sway, body[1] - 26], [body[0] - 20 + sway, body[1] - 33]];
  limb(ctx, neck, V.big ? 9 : 8, ICE);
  if (V.spines) neck.forEach(([x, y], i) => { spike(ctx, x + 3, y - 2, 5, -6, 1.8, ICE); });
  else for (let k = 0; k < 4; k++) { const [x, y] = neck[k]; const sp = new Path2D(); sp.moveTo(x + 3, y - 1); sp.lineTo(x + 7, y - 4); sp.lineTo(x + 4, y + 2); sp.closePath(); ctx.fillStyle = ICE[3]; ctx.fill(sp); }
  const hd = [body[0] - 24 + sway, body[1] - 36];
  const open = breath ? Math.sin(f * Math.PI) * 4 : .6;
  if (V.frill) { [0, 1, 2, 3].forEach(k => spike(ctx, hd[0] + 6, hd[1] - 3 + k * 2, 9 + k, -8 + k * 5, 1.8, ICE)); }
  const jaw = new Path2D(); jaw.moveTo(hd[0] + 4, hd[1] + 2); jaw.lineTo(hd[0] - 12, hd[1] + 3 + open); jaw.lineTo(hd[0] - 11, hd[1] + 5 + open); jaw.lineTo(hd[0] + 5, hd[1] + 6); jaw.closePath(); shapeShaded(ctx, jaw, ICE);
  const skull = new Path2D(); skull.moveTo(hd[0] + 7, hd[1] - 4); skull.quadraticCurveTo(hd[0], hd[1] - 7.5, hd[0] - 8, hd[1] - 3); skull.lineTo(hd[0] - 14, hd[1] + 1); skull.lineTo(hd[0] - 12, hd[1] + 3); skull.lineTo(hd[0] + 6, hd[1] + 3); skull.closePath(); shapeShaded(ctx, skull, ICE);
  ctx.fillStyle = '#e0e0f0'; for (let k = 0; k < 4; k++) ctx.fillRect(hd[0] - 10 + k * 3, hd[1] + 2.4, .9, 1.3);
  limb(ctx, [[hd[0] + 3, hd[1] - 5], [hd[0] + 10, hd[1] - 10], [hd[0] + 15, hd[1] - 9]], 2.4, HORN);
  limb(ctx, [[hd[0] + 5, hd[1] - 3], [hd[0] + 12, hd[1] - 5], [hd[0] + 16, hd[1] - 3]], 1.9, HORN);
  if (V.big) { limb(ctx, [[hd[0] + 1, hd[1] - 6], [hd[0] + 2, hd[1] - 13], [hd[0] + 8, hd[1] - 18]], 2.2, HORN); limb(ctx, [[hd[0] - 4, hd[1] - 5], [hd[0] - 6, hd[1] - 11], [hd[0] - 3, hd[1] - 16]], 1.8, HORN); }
  ctx.fillStyle = V.eye[1]; ctx.fillRect(hd[0] - 3.4, hd[1] - 3.4, 3.6, 1.7); ctx.fillStyle = V.eye[2]; ctx.fillRect(hd[0] - 2.4, hd[1] - 3.1, 1.2, 1.1); ctx.fillStyle = V.eye[0]; ctx.fillRect(hd[0] - 3.4, hd[1] - 1.7, 3.6, .8);
  if (V.big) { ctx.fillStyle = V.eye[1]; ctx.fillRect(hd[0] + 1.6, hd[1] - 2.8, 1.6, 1.2); ctx.fillRect(hd[0] + 4, hd[1] - 2, 1.4, 1); }
  wing(-1, false);
  if (breath && f > .3) {
    const mx = hd[0] - 13, my = hd[1] + 4;
    if (V.big) { const r = Math.min(1, (f - .3) * 3) * 4.5; orb(ctx, mx - 3, my + 1, r, V.br.length ? [V.br[0], V.br[1], V.br[2]] : PURP); }
    for (let k = 0; k < 26; k++) { const d = (f - .3) * 60 * (k / 26 + .3); const a = 2.9 + (Math.sin(k * 7.3) * .25); ctx.fillStyle = V.br[k % 3]; const sz = V.cracks ? 2 : 1.6; ctx.fillRect(mx + Math.cos(a) * d, my + Math.sin(a) * d + Math.sin(k) * 2, sz, sz); }
  }
  ctx.restore();
}

// ---------------- W10 Forge Ogre ----------------
const sg0 = k => (k % 2 ? 1 : -1);
function drawOgre(ctx, { f, attack }) {
  ctx.save(); ctx.translate(-8, 0);
  const p = f * TAU, sw = Math.sin(p);
  let a = .45 + sw * .03;
  if (attack) { if (f < .4) a = lerp(.45, .8, ease(f / .4)); else if (f < .52) a = lerp(.8, -2.1, ((f - .4) / .12)); else a = lerp(-2.1, .45, ease((f - .52) / .48)); }
  const d = [Math.sin(a), -Math.cos(a)], n = [-d[1], d[0]];
  const slamming = attack && f > .4 && f < .56;
  const hand = [slamming ? 52 : 66 + d[0] * 3, slamming ? 46 : 36 + d[1] * 2 + 8];
  // hammer (behind the body, held by the far arm)
  const L = 38, tip = [hand[0] + d[0] * L, hand[1] + d[1] * L];
  taper(ctx, [[hand[0] - d[0] * 8, hand[1] - d[1] * 8], tip], 4, 4, DK);
  const HW = 14, HD = 10, P = (u, v) => [tip[0] + n[0] * u + d[0] * v, tip[1] + n[1] * u + d[1] * v];
  sh(ctx, [P(HW, -HD), P(HW, HD), P(-HW, HD), P(-HW, -HD)], LT);
  sh(ctx, [P(HW - 3, -HD + 2), P(HW - 3, HD - 2), P(-HW + 3, HD - 2), P(-HW + 3, -HD + 2)], MD, false);
  // hot, glowing end faces of the hammer head
  for (const sg of [1, -1]) { const a1 = P(sg * HW, -HD + 1), a2 = P(sg * HW, HD - 1); ctx.strokeStyle = FIRE[0]; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(...a1); ctx.lineTo(...a2); ctx.stroke(); ctx.strokeStyle = FIRE[1]; ctx.lineWidth = 2.4; ctx.stroke(); ctx.strokeStyle = FIRE[2]; ctx.lineWidth = 1; ctx.stroke(); }
  ctx.fillStyle = FIRE[1]; for (let k = 0; k < 3; k++) { const q = P(sg0(k) * (HW + 2 + k), 0); ctx.fillRect(q[0], q[1] - Math.sin(p * 2 + k) * 2, 1.4, 1.4); }
  // far arm
  taper(ctx, [[60, 42], [70, 50], hand], 10, 7, DK);
  // legs
  taper(ctx, [[58, 64], [62, 78], [60, 88]], 14, 10, DK); sh(ctx, [[52, 86], [70, 86], [72, 91], [50, 91]], DK);
  taper(ctx, [[42, 64], [38, 78], [36, 88]], 15, 11, MD); sh(ctx, [[26, 85], [44, 85], [46, 91], [22, 91]], MD);
  // hunched torso with a furnace belly
  sh(ctx, [[30, 34], [48, 28], [66, 34], [72, 52], [64, 70], [38, 72], [30, 56]], MD);
  el(ctx, 52, 56, 18, 17, MD, 0, false);
  sh(ctx, [[38, 58], [66, 58], [66, 64], [38, 64]], DK, false);
  sh(ctx, [[42, 62], [58, 62], [58, 74], [42, 74]], DK, false);
  const gl = (Math.sin(p * 2) + 1) / 2; ctx.fillStyle = FIRE[0]; ctx.fillRect(44, 64, 12, 8); ctx.fillStyle = FIRE[1]; ctx.fillRect(44, 66 - gl, 12, 6); ctx.fillStyle = FIRE[2]; ctx.fillRect(47, 67, 6, 3 + gl); ctx.fillStyle = DK[0]; [47.5, 51.5].forEach(x => ctx.fillRect(x, 64, 1, 9));
  ctx.fillStyle = LT[1]; [40, 46, 52, 58, 64].forEach(x => ctx.fillRect(x, 59, 2, 1.6));
  // shoulder hump (back) + spikes
  el(ctx, 58, 34, 14, 10, MD); spike(ctx, 54, 26, 0, -9, 2.4, LT); spike(ctx, 62, 27, 3, -9, 2.4, LT); spike(ctx, 68, 32, 6, -7, 2.2, LT);
  // head: heavy brow, jutting jaw, tusks, horns
  el(ctx, 32, 30, 12, 10, MD); sh(ctx, [[18, 26], [30, 20], [42, 26], [40, 36], [22, 38]], MD);
  sh(ctx, [[17, 34], [30, 35], [30, 42], [20, 42]], MD);
  taper(ctx, [[18, 27], [30, 29], [42, 25]], 4, 3.4, DK);
  spike(ctx, 19, 38, -1, -9, 2.4, LT); spike(ctx, 27, 39, 1, -8, 2.2, LT);
  taper(ctx, bez([30, 20], [24, 12], [18, 8], [20, 0]), 5.4, 1.4, LT); taper(ctx, bez([40, 22], [48, 14], [52, 8], [48, 0]), 5.4, 1.4, LT);
  eyeG(ctx, 21, 30, 4, 2.4, AMB); eyeG(ctx, 29, 29, 4, 2.4, AMB);
  // near arm: hangs down, great fist forward
  const fist = [18 + sw, 78 + (slamming ? 0 : 0)];
  taper(ctx, [[34, 44], [22, 58], fist], 13, 10, MD); el(ctx, fist[0], fist[1] + 1, 8, 7, MD);
  [0, 1, 2].forEach(k => { ctx.fillStyle = DK[0]; ctx.fillRect(fist[0] - 6 + k * 4, fist[1] - 3, 1, 4); });
  for (let k = 0; k < 5; k++) { const t = (f * 2 + k * .2) % 1; ctx.fillStyle = k % 2 ? FIRE[1] : FIRE[2]; ctx.fillRect(48 + Math.sin(k * 2 + p) * 8, 58 - t * 40, 1.4, 1.4); }
  if (attack && f > .5 && f < .95) { const t = (f - .5) / .45; for (let k = 0; k < 14; k++) { const ang = Math.PI + (k / 13) * Math.PI * .9 - .1; const r = t * (12 + (k % 4) * 6); ctx.fillStyle = [FIRE[1], FIRE[2], FIRE[3]][k % 3]; ctx.fillRect(14 + Math.cos(ang) * r - t * 4, 88 + Math.sin(ang) * r * 1.3 + t * t * 8, 2.4, 2.4); } ctx.fillStyle = FIRE[1]; ctx.fillRect(Math.max(0, 14 - t * 14), 89, t * 22, 2); ctx.fillStyle = FIRE[2]; ctx.fillRect(Math.max(0, 14 - t * 14), 89, t * 22, 1); }
  ctx.restore();
}

// ---------------- W11 Shadow Demon ----------------
function drawShadowDemon(ctx, { f, attack }) {
  ctx.save(); ctx.translate(0, 6);
  const p = f * TAU, sw = Math.sin(p), bob = sw * 2, fl = Math.sin(p * 2);
  // tattered wings
  batWing(ctx, [60, 40 + bob], [78, 6 + bob], [[96, 10 + bob], [98, 30 + bob], [92 + fl * 2, 52 + bob], [78, 62 + bob]], [DK[0], DK[0], DK[1]], DK, 6);
  batWing(ctx, [56, 42 + bob], [44, 4 + bob + fl], [[56, 0 + bob], [66, 14 + bob], [66, 34 + bob]], [DK[0], DK[0], DK[1]], DK, 5);
  // smoke tail wisps
  for (let k = 0; k < 6; k++) { const ph = p + k * 1.1, bx = 40 + k * 4; taper(ctx, bez([bx, 64 + bob], [bx - 6 + Math.sin(ph) * 6, 74], [bx + 6 + Math.cos(ph) * 7, 82], [bx + 2 + Math.sin(ph + 1) * 9, 90]), 11 - k * .8, 1.2, k % 2 ? DK : MD); }
  // torso
  sh(ctx, [[34, 38 + bob], [56, 38 + bob], [60, 52 + bob], [52, 68 + bob], [42, 68 + bob], [34, 54 + bob]], MD);
  ctx.strokeStyle = DK[0]; ctx.lineWidth = 1; for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.moveTo(42, 46 + k * 4.4 + bob); ctx.lineTo(54, 46 + k * 4.4 + bob); ctx.stroke(); }
  ctx.fillStyle = PURP[1]; ctx.fillRect(47, 44 + bob, 1.6, 14); ctx.fillStyle = PURP[2]; ctx.fillRect(47.3, 48 + bob, .9, 6);
  // far arm
  taper(ctx, [[54, 42 + bob], [64, 54 + bob], [60, 66 + bob]], 7, 4, DK);
  // head
  const hx = 40, hy = 26 + bob;
  sh(ctx, [[hx + 9, hy - 8], [hx, hy - 12], [hx - 9, hy - 6], [hx - 12, hy + 2], [hx - 6, hy + 10], [hx + 6, hy + 11], [hx + 10, hy + 2]], MD);
  sh(ctx, [[hx - 12, hy + 2], [hx - 6, hy + 1], [hx - 3, hy + 6], [hx - 6, hy + 10]], DK, false);
  for (let k = 0; k < 3; k++) { ctx.fillStyle = LT[2]; ctx.fillRect(hx - 9 + k * 3, hy + 6 + (k % 2), .9, 2.4); }
  taper(ctx, bez([hx + 4, hy - 10], [hx + 8, hy - 24], [hx + 22, hy - 26], [hx + 28, hy - 14]), 5, 1.2, LT); taper(ctx, bez([hx - 4, hy - 10], [hx - 8, hy - 24], [hx - 20, hy - 22], [hx - 22, hy - 10]), 5, 1.2, LT);
  taper(ctx, bez([hx + 8, hy - 4], [hx + 18, hy - 8], [hx + 22, hy - 4], [hx + 20, hy + 6]), 3.4, 1.2, DK);
  eyeG(ctx, hx - 9, hy - 2.4, 4.6, 2.6, PURP); eyeG(ctx, hx - 2.5, hy - 3.6, 4, 2.4, PURP);
  // near arm and claws
  const reach = attack ? Math.sin(Math.min(1, f * 1.5) * Math.PI) : 0;
  const hand = [14 - reach * 12 + sw * 1.2, 62 - reach * 14 + bob];
  taper(ctx, bez([38, 44 + bob], [28, 46 + bob], [22 - reach * 6, 60 - reach * 8], hand), 8, 4, MD);
  [[-9, -5], [-10, 0], [-8, 5], [-4, 8]].forEach(([dx, dy], k) => taper(ctx, [hand, [hand[0] + dx * .6, hand[1] + dy * .6], [hand[0] + dx * 1.2, hand[1] + dy * 1.4]], 3, 1, LT));
  if (attack && f > .3 && f < .9) { const t = (f - .3) / .6; for (let k = 0; k < 3; k++) { const x = hand[0] - 8 - t * 36 + k * 2 - k * 3, y = hand[1] + Math.sin(t * 8 + k) * 3 + k * 2; if (x < 1) continue; orb(ctx, x, y, 3.6 - k * .7, PURP); } }
  else if (!attack && (f * 10 | 0) % 4 === 0) orb(ctx, hand[0] - 7, hand[1], 1.6, PURP);
  ctx.restore();
}

// ---------------- W14 Lich ----------------
function drawLich(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), bob = sw * 1.8, fl = Math.sin(p * 2);
  const hx = 44, hy = 24 + bob;
  // cape
  sh(ctx, [[54, 30 + bob], [68, 40 + bob], [76 + fl * 2, 88], [58, 92], [46, 84]], DK);
  // robe
  const hem = []; for (let k = 0; k <= 8; k++) hem.push([16 + k * 8.5, 86 + (k % 2 ? 6 : 0) + Math.sin(p + k) * 1.4]);
  sh(ctx, [[34, 34 + bob], [56, 34 + bob], [64, 58], ...hem.slice().reverse().filter(h => h[0] < 80), [26, 58]], MD);
  sh(ctx, [[40, 40 + bob], [54, 40 + bob], [58, 60], [38, 60]], DK, false);
  // ribcage
  for (let k = 0; k < 4; k++) { ctx.strokeStyle = LT[2]; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(48, 40 + k * 4.2 + bob); ctx.quadraticCurveTo(53, 41 + k * 4.2 + bob, 55, 43 + k * 4.2 + bob); ctx.stroke(); ctx.beginPath(); ctx.moveTo(48, 40 + k * 4.2 + bob); ctx.quadraticCurveTo(43, 41 + k * 4.2 + bob, 41, 43 + k * 4.2 + bob); ctx.stroke(); }
  ctx.fillStyle = LT[1]; ctx.fillRect(47.4, 39 + bob, 1.4, 17);
  ctx.fillStyle = GREEN[1]; ctx.fillRect(46.6, 52 + bob, 3, 3); ctx.fillStyle = GREEN[2]; ctx.fillRect(47.4, 52.8 + bob, 1.4, 1.4);
  // belt skulls
  ctx.fillStyle = GOLD[1]; ctx.fillRect(34, 60, 26, 2);
  // pauldrons with spikes
  sh(ctx, [[28, 40 + bob], [34, 30 + bob], [44, 34 + bob], [42, 44 + bob]], MD); spike(ctx, 31, 32 + bob, -4, -9, 2.6, LT); spike(ctx, 36, 29 + bob, -1, -10, 2.2, LT);
  sh(ctx, [[54, 32 + bob], [66, 32 + bob], [68, 44 + bob], [56, 44 + bob]], DK); spike(ctx, 65, 33 + bob, 5, -8, 2.2, MD);
  // head: skull, jaw, crown
  el(ctx, hx, hy, 10, 11, LT, 0, true);
  sh(ctx, [[hx - 8, hy + 5], [hx + 5, hy + 5], [hx + 4, hy + 12], [hx - 6, hy + 12]], LT, false);
  ctx.fillStyle = DK[0]; ctx.fillRect(hx - 8, hy + 8, 11, 1); [-6, -3, 0, 3].forEach(x => ctx.fillRect(hx + x, hy + 8, .8, 3));
  sh(ctx, [[hx - 9, hy + 1], [hx - 2, hy + 2], [hx - 3, hy + 6], [hx - 9, hy + 5]], DK, false);
  ctx.fillStyle = DK[0]; ctx.fillRect(hx - 2, hy + 5, 2, 3);
  eyeG(ctx, hx - 8, hy - 3.4, 4.6, 3, GREEN); eyeG(ctx, hx - 2, hy - 3.8, 4, 3, GREEN);
  for (let k = 0; k < 5; k++) { const h = [5, 9, 6, 10, 5][k]; sh(ctx, [[hx - 9 + k * 4.4, hy - 9], [hx - 7 + k * 4.4, hy - 9 - h], [hx - 5 + k * 4.4, hy - 9]], [GOLD[0], GOLD[1], GOLD[2]], false); }
  ctx.fillStyle = GOLD[1]; ctx.fillRect(hx - 10, hy - 10, 20, 2.4); ctx.fillStyle = RED[1]; ctx.fillRect(hx - 1, hy - 10, 2, 2);
  // staff
  const charge = attack ? Math.min(1, f * 2.2) : 0;
  const sxp = 19, hand = [sxp + 4, 50 + bob];
  taper(ctx, [[sxp, 18], [sxp, 94]], 3, 3, DK); taper(ctx, [[sxp + 1, 20], [sxp + 1, 90]], 2, 2, MD);
  [[-4, 12], [4, 12], [-3, 17], [3, 17]].forEach(([dx, dy], k) => taper(ctx, [[sxp, 18], [sxp + dx * 1.2, 18 - dy * .5 - 4]], 2, 1, LT));
  el(ctx, sxp, 16, 4, 4.4, LT); ctx.fillStyle = DK[0]; ctx.fillRect(sxp - 2.4, 15, 1.6, 1.8); ctx.fillRect(sxp + .6, 15, 1.6, 1.8);
  const oy = 7 - Math.sin(p) * .6; orb(ctx, sxp, oy, 3.4 + charge * 2.4 + (Math.sin(p) + 1) * .4, GREEN);
  // arms
  taper(ctx, [[36, 38 + bob], [28, 48 + bob], hand], 6, 4, MD); [[1, -3], [1, 3]].forEach(([dx, dy]) => taper(ctx, [hand, [hand[0] - 2, hand[1] + dy]], 2.4, 1, LT));
  taper(ctx, [[60, 40 + bob], [66, 52 + bob], [62, 62 + bob + charge * -4]], 6, 4, DK); if (!attack) orb(ctx, 62, 58 + bob, 1.6 + (Math.sin(p + 1) + 1) * .4, GREEN);
  if (attack && f > .4 && f < .9) { const t = (f - .4) / .5; for (let k = 0; k < 3; k++) { const tt = t - k * .12; if (tt < 0) continue; const x = sxp - 4 - tt * 24, y = oy + 4 + tt * 18 * (k % 2 ? .4 : 1) + k * 3; if (x < 1) continue; orb(ctx, x, y, 3.2, GREEN); ctx.fillStyle = DK[0]; ctx.fillRect(x - 1.4, y - .6, 1, 1); ctx.fillRect(x + .4, y - .6, 1, 1); } }
}

// ---------------- W15 River Serpent ----------------
function drawRiver(ctx, { f, attack }) {
  const p = f * TAU, wl = 70, sw = Math.sin(p);
  const lunge = attack ? Math.sin(Math.min(1, f * 1.3) * Math.PI) : 0;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 110, wl + 3); ctx.clip();
  // body arches
  const pts = []; for (let i = 0; i <= 44; i++) { const x = 104 - i * 1.55; pts.push([x, wl + 4 - Math.max(0, Math.sin(i * .36 - p * 1.0)) * (i < 6 ? 6 : 18 - i * .1)]); }
  const wy = x => wl + Math.sin(x * .22 + p * 2) * 1.4 + Math.sin(x * .1 - p) * 1.2;
  taper(ctx, pts, 4, 12, MD);
  pts.forEach((q, i) => { if (i % 3 === 0 && i > 3 && q[1] < wl - 2) spike(ctx, q[0] + 1, q[1] - 4, 1, -6, 2, LT); });
  // belly stripe highlight
  // neck
  const hx = 26 - lunge * 12, hy = 24 + lunge * 8 + sw;
  const nk = bez([52, wl + 2], [58, wl - 34], [hx + 22, hy + 26], [hx + 4, hy + 4], 18);
  taper(ctx, nk, 12, 8, MD);
  nk.forEach((q, i) => { if (i % 3 === 1 && i < 15) spike(ctx, q[0] + 5, q[1] - 1, 6, -3, 2, LT); });
  head3(ctx, hx, hy, .15 + lunge * .2, 1.5, 1.2 + lunge * 9, MD, { frill: true, frillR: LT, eye: TEAL, horn: true });
  ctx.restore();
  pool(ctx, 62, 71, 46, 8, p, [TEAL[0], TEAL[1]]);
  if (attack && f > .15 && f < .85) { const t = (f - .15) / .7; for (let k = 0; k < 26; k++) { const tt = t * 1.3 - k * .03; if (tt < 0 || tt > 1.1) continue; const mx = hx - 22 - tt * 30, my = hy + 6 - Math.sin(tt * 3) * 6 + tt * tt * 30; if (mx < 0) continue; ctx.fillStyle = k % 3 ? TEAL[1] : TEAL[2]; ctx.fillRect(mx, my, 2.2, 2.2); } }
  // spray at base
  if (attack) for (let k = 0; k < 6; k++) { const t = (f * 3 + k * .17) % 1; ctx.fillStyle = TEAL[2]; ctx.fillRect(hx + 14 + k * 5 - 5, wl - t * 10, 1.4, 1.4); }
}

// ---------------- W17 Archdemon ----------------
function drawArchdemon(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), fl = Math.sin(p * 1.3);
  ctx.save(); ctx.translate(0, 2);
  // wings (huge)
  const wg = sw * 3;
  batWing(ctx, [66, 38], [84, 10 + wg], [[98, 14 + wg], [106, 30 + wg], [102, 48], [88, 60], [76, 62]], [DK[0], DK[0], DK[1]], DK, 6);
  batWing(ctx, [60, 38], [52, 6 + wg * .6], [[62, 4 + wg], [76, 12 + wg], [78, 26 + wg], [72, 42]], [DK[0], DK[0], DK[1]], DK, 5);
  // tail
  taper(ctx, bez([66, 66], [86, 72], [100, 84], [106, 70 + sw * 2]), 8, 2, DK); spike(ctx, 106, 70 + sw * 2, 5, -8, 3.4, MD);
  // legs
  taper(ctx, [[60, 62], [70, 76], [64, 88]], 12, 8, DK); sh(ctx, [[56, 86], [70, 86], [74, 91], [54, 91]], DK);
  taper(ctx, [[48, 62], [40, 76], [40, 88]], 13, 8, MD); sh(ctx, [[32, 86], [46, 86], [48, 91], [28, 91]], MD); [0, 1, 2].forEach(k => spike(ctx, 30 + k * 4, 90, -3, 2, 1, LT));
  // torso: broad chest
  sh(ctx, [[34, 34], [66, 32], [72, 46], [62, 66], [46, 68], [36, 54]], MD);
  [0, 1, 2].forEach(k => { ctx.strokeStyle = DK[0]; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(40, 42 + k * 6); ctx.quadraticCurveTo(52, 46 + k * 6, 64, 42 + k * 6); ctx.stroke(); });
  ctx.strokeStyle = FIRE[1]; ctx.lineWidth = 1; [[50, 36, 52, 48, 48, 60], [58, 40, 56, 50, 60, 58]].forEach(([a, b, c, d, e, g]) => { ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(c, d); ctx.lineTo(e, g); ctx.stroke(); });
  // head with ram horns
  const hx = 44, hy = 22;
  taper(ctx, bez([hx + 4, hy - 4], [hx + 18, hy - 14], [hx + 24, hy + 4], [hx + 12, hy + 8]), 6, 2, LT); taper(ctx, bez([hx - 2, hy - 6], [hx - 6, hy - 22], [hx - 22, hy - 18], [hx - 24, hy - 6]), 5.4, 1.6, LT);
  taper(ctx, bez([hx - 4, hy - 8], [hx - 2, hy - 28], [hx + 6, hy - 32], [hx + 12, hy - 26]), 3.6, 1.2, LT);
  sh(ctx, [[hx + 10, hy - 8], [hx, hy - 12], [hx - 10, hy - 6], [hx - 14, hy + 2], [hx - 8, hy + 12], [hx + 6, hy + 12], [hx + 11, hy + 2]], MD);
  const op = attack ? 3 : 0.5; sh(ctx, [[hx - 14, hy + 2], [hx - 7, hy + 1], [hx - 5, hy + 7 + op], [hx - 8, hy + 12 + op]], DK, false); ctx.fillStyle = LT[2]; [0, 1, 2].forEach(k => ctx.fillRect(hx - 12 + k * 2.6, hy + 4 + op * .4, .9, 2.4));
  eyeG(ctx, hx - 10, hy - 3, 5, 2.6, FIRE); eyeG(ctx, hx - 3, hy - 4, 4.4, 2.4, FIRE);
  // pauldrons
  sh(ctx, [[26, 38], [34, 26], [46, 32], [44, 46], [30, 48]], MD); spike(ctx, 29, 30, -5, -9, 3, LT); spike(ctx, 36, 26, -2, -11, 2.6, LT);
  sh(ctx, [[62, 30], [74, 30], [78, 42], [66, 46]], DK); spike(ctx, 73, 30, 5, -9, 2.8, MD);
  // arms
  const up = attack ? ease(Math.min(1, f / .35)) * (f < .75 ? 1 : 1 - (f - .75) * 4) : 0;
  const hand = [lerp(18, 26, up) + sw, lerp(66, 18, up) + sw];
  taper(ctx, bez([34, 42], [24, 50], [lerp(18, 20, up), lerp(54, 36, up)], hand), 10, 6, MD);
  [[-6, -4], [-8, 1], [-6, 6], [-2, 8]].forEach(([dx, dy]) => taper(ctx, [hand, [hand[0] + dx * .5, hand[1] + dy * .5], [hand[0] + dx, hand[1] + dy]], 3.2, 1, LT));
  taper(ctx, [[66, 40], [74, 54], [70, 66]], 9, 6, DK);
  // flames in the hand
  const flame = (x, y, s) => { for (let k = 0; k < 3; k++) { const h = (7 + k * 2.4 + Math.sin(p * 3 + k) * 1.6) * s; const ox = (k - 1) * 3 * s; sh(ctx, [[x + ox - 2 * s, y], [x + ox, y - h], [x + ox + 2 * s, y]], [FIRE[0], FIRE[1], FIRE[2]], false); } ctx.fillStyle = FIRE[3]; ctx.fillRect(x - s, y - 2 * s, 2 * s, 2 * s); };
  flame(hand[0] - 5, hand[1] - 2, up > .3 ? 1.5 : 1);
  if (attack && f > .4 && f < .9) { const t = (f - .4) / .5; for (let k = 0; k < 6; k++) { const x = 8 + k * 7, h = Math.max(0, Math.sin(Math.min(1, t * 1.8 - k * .1) * Math.PI)) * 34; if (h < 2) continue; sh(ctx, [[x - 4, 92], [x - 1, 92 - h], [x + 1, 92 - h * .7], [x + 4, 92]], [FIRE[0], FIRE[1], FIRE[2]], false); ctx.fillStyle = FIRE[3]; ctx.fillRect(x - 1, 90 - h * .4, 2, h * .4); } }
  ctx.restore();
}

// ---------------- BOSS_RIGS ----------------
const mk = (w, h, draw, extraKeep, extraPal = [], thick = false) => ({ w, h, draw, palette: [...BASEP, ...extraKeep, ...extraPal], keep: extraKeep, thick });
const wyrmRig = (key, w, h) => { const V = WY[key]; return { w, h, thick: false, draw: (ctx, o) => drawWyrm(ctx, o, V), palette: [...BASEP, ...V.ICE, ...V.HORN, ...V.MEM, V.plate, ...V.br, ...V.eye], keep: [...V.br, ...V.eye, V.plate].filter(c => !V.ICE.includes(c)) }; };
const BOSS_RIGS = {
  frog: { w: 80, h: 68, draw: drawFrog, palette: frogPalette, keep: SHADOW.keep, thick: false },
  treant: mk(96, 92, drawTreant, [...GREEN]),
  beetle: mk(112, 66, drawBeetle, [...AMB, ...GREEN]),
  golem: mk(96, 92, drawGolem, [...FIRE, ...AMB]),
  gargoyle: mk(96, 92, drawGargoyle, [...RED]),
  knight: mk(96, 96, drawKnight, [...RED, ...GOLD]),
  harpy: mk(104, 108, drawHarpy, [...YEL]),
  hydra: mk(110, 90, (c, o) => drawHydra(c, o, HYDRA_WATER), [...AMB, ...TEAL]),
  sandwyrm: wyrmRig('sand', 110, 92),
  ogre: mk(100, 92, drawOgre, [...FIRE, ...AMB]),
  shadowdemon: mk(100, 98, drawShadowDemon, [...PURP]),
  frostwyrm: wyrmRig('frost', 110, 92),
  magmadrake: wyrmRig('magma', 110, 92),
  lich: mk(96, 96, drawLich, [...GREEN, ...GOLD, ...RED]),
  river: mk(110, 84, drawRiver, [...TEAL]),
  arcanehydra: mk(110, 90, (c, o) => drawHydra(c, o, HYDRA_ARCANE), [...PURP]),
  archdemon: mk(110, 94, drawArchdemon, [...FIRE]),
  voiddragon: wyrmRig('void', 128, 104),
};
// bottom-align: sprites sit on the arena ground line, so every rig's lowest pixel is within 1px of the canvas bottom
const lift = (R, k, dy) => { const d = R[k].draw; R[k].draw = (ctx, o) => { ctx.save(); ctx.translate(0, dy); d(ctx, o); ctx.restore(); }; };
[['frog', 2], ['beetle', 1], ['golem', 2], ['sandwyrm', 3], ['frostwyrm', 3], ['magmadrake', 3]].forEach(([k, dy]) => lift(BOSS_RIGS, k, dy));
const WORLD_BOSSES = { 1: 'frog', 2: 'treant', 3: 'beetle', 4: 'golem', 5: 'gargoyle', 6: 'knight', 7: 'harpy', 8: 'hydra', 9: 'sandwyrm', 10: 'ogre', 11: 'shadowdemon', 12: 'frostwyrm', 13: 'magmadrake', 14: 'lich', 15: 'river', 16: 'arcanehydra', 17: 'archdemon', 18: 'voiddragon' };
const BOSS_NAMES = { frog: 'Bog King', treant: 'Root Treant', beetle: 'Cave Beetle', golem: 'Stone Golem', gargoyle: 'Gargoyle', knight: 'Black Knight', harpy: 'Storm Harpy', hydra: 'Migration Hydra', sandwyrm: 'Sand Wyrm', ogre: 'Forge Ogre', shadowdemon: 'Shadow Demon', frostwyrm: 'Frost Wyrm', magmadrake: 'Magma Drake', lich: 'Lich', river: 'River Serpent', arcanehydra: 'Agent Hydra', archdemon: 'Archdemon', voiddragon: 'Void Dragon' };
const ATTACK_NAMES = { frog: 'tongue lash', treant: 'root slam + thorns', beetle: 'acid spit', golem: 'fist slam', gargoyle: 'shriek', knight: 'sword sweep', harpy: 'lightning', hydra: 'water jet', sandwyrm: 'sand blast', ogre: 'hammer slam', shadowdemon: 'shadow bolts', frostwyrm: 'frost breath', magmadrake: 'fire breath', lich: 'soul bolts', river: 'lunge + spray', arcanehydra: 'arcane beam', archdemon: 'hellfire pillars', voiddragon: 'void breath' };

// ---------------- MINIONS (40x40) ----------------
const groundLine = (ctx, y = 38) => { };
function mTadpole(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), hop = attack ? Math.sin(f * Math.PI) * 6 : 0, ox = attack ? -Math.sin(f * Math.PI) * 4 : 0;
  ctx.save(); ctx.translate(ox, -hop);
  taper(ctx, bez([26, 28], [32, 28 + sw * 3], [34, 34 - sw * 3], [38, 30 + sw * 4]), 7, 1.4, MD);
  el(ctx, 17, 26, 12, 9.5, MD); el(ctx, 13, 28, 7, 5.5, LT, 0, false);
  el(ctx, 20, 20, 4.4, 4.4, MD); el(ctx, 10, 21, 4, 4, MD);
  eyeG(ctx, 7.6, 20, 3.4, 2.6, AMB); eyeG(ctx, 17.6, 18.6, 3.2, 2.4, AMB);
  ctx.fillStyle = '#0b0b12'; ctx.fillRect(4, 29 + (attack ? 1 : 0), 7, 1.1);
  el(ctx, 12, 35, 4, 2, DK, 0, false); el(ctx, 24, 35, 4, 2, DK, 0, false);
  ctx.restore();
}
function mSapling(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), jump = attack ? Math.abs(Math.sin(f * Math.PI * 2)) * 5 : 0;
  ctx.save(); ctx.translate(0, -jump);
  taper(ctx, [[16, 30], [12, 38]], 4, 3, DK); taper(ctx, [[24, 30], [28 + sw, 38]], 4, 3, DK);
  sh(ctx, [[14, 36], [14, 20], [18, 14], [26, 14], [28, 22], [26, 36]], MD);
  taper(ctx, [[14, 22], [8, 24], [5, 29 + sw * 2]], 3, 1.6, MD); taper(ctx, [[27, 22], [32, 20], [35, 15 - sw * 2]], 3, 1.6, MD);
  eyeG(ctx, 15.4, 20.6, 3, 1.8, GREEN); eyeG(ctx, 21, 20, 3, 1.8, GREEN);
  ctx.fillStyle = '#0b0b12'; ctx.fillRect(17, 26, 5, 1.4);
  [[12, 11, 7, 5], [22, 8, 8, 6], [28, 13, 5, 4], [17, 6, 5, 4]].forEach(([x, y, rx, ry]) => { el(ctx, x + sw * .7, y, rx, ry, MD, 0, false); });
  ctx.fillStyle = LT[0]; ctx.fillRect(10, 9, 2, 1.4); ctx.fillRect(21, 5, 2, 1.4);
  if (attack) for (let k = 0; k < 4; k++) { const t = (f + k * .25) % 1; ctx.fillStyle = GREEN[1]; ctx.fillRect(18 + Math.cos(k * 1.6 + f * 6) * 12, 12 + Math.sin(k * 1.6 + f * 6) * 8 + jump, 2, 1.4); }
  ctx.restore();
}
function mGrub(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p);
  const segs = [[32, 30], [26, 30], [20, 29.5], [15, 28], [11, 26]];
  segs.forEach(([x, y], i) => { const r = 5.2 - i * .1 + (i === 1 ? .4 : 0), dy = Math.sin(p - i * .9) * 1.2; el(ctx, x, y + dy - (i === 4 ? 0 : 0), r, r - .4, MD); ctx.strokeStyle = DK[0]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x + 2, y + dy - r + 1); ctx.lineTo(x + 2, y + dy + r - 1); ctx.stroke(); });
  [32, 26, 20, 15].forEach((x, i) => taper(ctx, [[x, 34], [x - 2, 37 + (i % 2)]], 2.6, 1.4, DK));
  el(ctx, 9, 24 + sw * .5, 6, 5.4, MD);
  const open = attack ? 3 : 0;
  taper(ctx, [[5, 28], [1, 29 + open], [2, 33 + open]], 2.6, 1, LT); taper(ctx, [[9, 29], [6, 32], [7, 35]], 2.2, 1, LT);
  eyeG(ctx, 6, 21.4, 3, 2, AMB);
  if (attack && f > .25) { const t = (f - .25) / .75; for (let k = 0; k < 3; k++) { const x = 3 - t * 5 - k * 2; if (x < 0) continue; orb(ctx, x, 31 + t * 4 + k * .6, 1.8 - k * .4, GREEN); } }
}
function mPebble(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), hop = attack ? Math.abs(Math.sin(f * Math.PI)) * 7 : 0;
  ctx.save(); ctx.translate(0, -hop);
  sh(ctx, [[10, 36], [10, 28], [14, 26], [14, 36]], DK, false); sh(ctx, [[24, 36], [24, 28], [28, 26], [28, 36]], DK, false);
  sh(ctx, [[8, 28], [11, 14], [20, 9], [30, 13], [32, 24], [28, 32], [14, 33]], MD);
  sh(ctx, [[12, 14], [20, 10], [24, 16], [14, 20]], LT, false);
  ctx.strokeStyle = DK[0]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(14, 20); ctx.lineTo(18, 28); ctx.lineTo(26, 30); ctx.stroke();
  taper(ctx, [[8, 20], [3, 26], [3 + sw, 31]], 5, 4, MD); taper(ctx, [[31, 20], [36, 25], [36, 30 - sw]], 5, 4, DK);
  ctx.fillStyle = '#0b0b12'; ctx.fillRect(13, 17, 14, 2.4); eyeG(ctx, 14, 17.6, 3.4, 1.8, AMB); eyeG(ctx, 21, 17.6, 3.4, 1.8, AMB);
  ctx.fillStyle = FIRE[1]; ctx.fillRect(17, 25, 3, 1);
  ctx.restore();
  if (attack && f > .5 && f < .9) { const t = (f - .5) / .4; for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? AMB[1] : AMB[0]; ctx.fillRect(18 + (k - 3) * t * 7, 37 - Math.sin(t * Math.PI) * 4 * (k % 3), 1.8, 1.8); } }
}
function mGargoylet(ctx, { f, attack }) {
  const p = f * TAU, fl = Math.sin(p * 2), jit = attack ? Math.sin(f * 30) * .7 : 0;
  ctx.save(); ctx.translate(jit, 2);
  // wings: clear of the head, three distinct fingers
  batWing(ctx, [24, 22], [32, 5 + fl * 2], [[38, 3 + fl * 2], [39, 14 + fl], [36, 24]], MD, DK, 3);
  // tail with a spade
  taper(ctx, bez([24, 32], [34, 36], [38, 30], [35 + fl * .6, 22]), 3.2, 1.2, DK); spike(ctx, 35 + fl * .6, 22, 0, -5, 2.4, LT);
  // legs
  taper(ctx, [[19, 32], [15, 36]], 4.4, 3.6, DK); sh(ctx, [[10, 35], [19, 35], [20, 38], [9, 38]], MD, false);
  taper(ctx, [[25, 32], [27, 36]], 4.4, 3.6, DK); sh(ctx, [[22, 35], [31, 35], [32, 38], [21, 38]], MD, false);
  // torso, arm on the plinth
  sh(ctx, [[15, 22], [24, 20], [28, 30], [24, 34], [16, 33]], MD); taper(ctx, [[17, 24], [12, 30], [9, 36]], 4, 3, MD);
  // head with stone ears + horns
  sh(ctx, [[22, 14], [16, 9], [8, 11], [4, 16], [8, 21], [20, 21]], MD);
  sh(ctx, [[5, 17], [14, 17], [13, 21 + (attack ? 3 : 0)], [6, 20 + (attack ? 3 : 0)]], DK, false);
  taper(ctx, [[19, 10], [22, 2], [27, 0]], 3.4, 1, LT); taper(ctx, [[11, 9], [8, 1], [4, 1]], 3, 1, LT);
  spike(ctx, 16, 10, -2, -9, 2.2, MD);
  eyeG(ctx, 7.6, 13.6, 3.4, 2, RED); eyeG(ctx, 13, 13, 3, 1.8, RED);
  ctx.restore();
  if (attack && f > .3 && f < .85) { const t = (f - .3) / .55; for (let k = 0; k < 2; k++) { const r = 4 + t * 9 + k * 4; ctx.strokeStyle = RED[k ? 0 : 1]; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(6, 19, r, Math.PI - .8, Math.PI + .8); ctx.stroke(); } }
}
function mHelm(ctx, { f, attack }) {
  const p = f * TAU, bob = Math.sin(p) * 1.6, th = attack ? Math.sin(f * Math.PI) * 9 : 0;
  ctx.save(); ctx.translate(0, bob);
  // sword hanging, point left
  const sx = 24 - th, sy = 30;
  sh(ctx, [[sx + 2, sy - 1.6], [sx - 15, sy + .2], [sx + 2, sy + 1.8]], LT, false); ctx.fillStyle = GOLD[1]; ctx.fillRect(sx + 2, sy - 3.4, 1.6, 7); ctx.fillStyle = DK[2]; ctx.fillRect(sx + 3.6, sy - .6, 6, 1.8);
  sh(ctx, [[12, 10], [26, 8], [30, 20], [28, 26], [14, 26], [10, 18]], MD);
  ctx.fillStyle = DK[0]; ctx.fillRect(9, 16, 13, 3.4); eyeG(ctx, 10, 16.6, 8, 2, RED);
  ctx.fillStyle = LT[1]; ctx.fillRect(11, 21, 13, 1); [13, 16, 19, 22].forEach(x => ctx.fillRect(x, 22, 1, 3));
  taper(ctx, bez([14, 10], [8, 8], [6, 4], [8, 0]), 3, 1, LT); taper(ctx, bez([25, 9], [32, 8], [34, 3], [32, -1]), 3, 1, LT);
  taper(ctx, bez([28, 14], [34, 14], [38, 18 + Math.sin(p * 2) * 2], [39, 14 + Math.sin(p * 2) * 3]), 3, 1, DK);
  ctx.restore();
  if (attack && f > .3 && f < .7) { ctx.fillStyle = RED[1]; ctx.fillRect(sx - 14, sy + bob - 1, 4, 2); ctx.fillStyle = '#ffffff'; ctx.fillRect(sx - 14, sy + bob - .4, 4, .8); }
}
function mStorm(ctx, { f, attack }) {
  const p = f * TAU, fl = Math.sin(p * 2);
  ctx.save(); ctx.translate(0, 6);
  hawkWing(ctx, [22, 22], -.3 + fl * .5, .4, DK, DK);
  taper(ctx, [[25, 26], [34, 30]], 4, 2, DK);
  el(ctx, 20, 24, 8, 6, MD, .4); taper(ctx, [[14, 22], [10, 17]], 5, 4, MD);
  sh(ctx, [[10, 12], [14, 10], [16, 15], [12, 19], [6, 18]], MD);
  sh(ctx, [[8, 14], [1, 17], [8, 18]], LT, false); eyeG(ctx, 8.4, 13, 2.6, 1.6, YEL);
  taper(ctx, [[18, 30], [16, 35]], 2.4, 1.4, LT); taper(ctx, [[22, 30], [21, 36]], 2.4, 1.4, LT);
  hawkWing(ctx, [23, 21], -.15 - fl * .6, .44, MD, MD);
  ctx.restore();
  if (attack && f > .2 && f < .85) { ctx.strokeStyle = YEL[1]; ctx.lineWidth = 1.6; ctx.beginPath(); let x = 2, y = 18; ctx.moveTo(x, y); for (let j = 0; j < 3; j++) { x -= 1; y += Math.sin(j * 3 + Math.floor(f * 14) * 2) * 3 + 1; ctx.lineTo(Math.max(0, x), y); } ctx.stroke(); ctx.fillStyle = YEL[2]; ctx.fillRect(0, y, 2, 2); }
  else if (!attack && (f * 8 | 0) % 3 === 0) { ctx.fillStyle = YEL[1]; ctx.fillRect(30, 12, 2, 1.4); ctx.fillRect(33, 14, 1.4, 2); }
}
function mEel(ctx, { f, attack }) {
  const p = f * TAU, wl = 31, wy = x => wl + Math.sin(x * .4 + p * 2) * 1;
  const k = attack ? Math.sin(Math.min(1, f * 1.3) * Math.PI) : 0;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, 40, wl + 1); ctx.clip();
  // two humps trailing behind, then the raised neck
  const pts = []; for (let i = 0; i <= 24; i++) { const x = 39 - i * 0.75; pts.push([x, wl + 3 - Math.max(0, Math.sin(i * .5 - p)) * 8]); }
  taper(ctx, pts, 5, 8, MD); pts.forEach((q, i) => { if (i % 4 === 2 && q[1] < wl - 1) spike(ctx, q[0] + 1, q[1] - 2, 0, -4, 1.5, LT); });
  const hx = 10 - k * 3, hy = 11 + k * 3;
  const nk = bez([24, wl + 2], [26, 24], [14, 26 - k * 2], [hx + 4, hy + 3], 10);
  taper(ctx, nk, 8, 6, MD); nk.forEach((q, i) => { if (i % 3 === 1 && i < 9) spike(ctx, q[0] + 3, q[1] - 1, 4, -2, 1.4, LT); });
  head3(ctx, hx, hy, .22, .95, attack ? 2 + k * 5 : .8, MD, { frill: true, frillR: LT, eye: TEAL });
  ctx.restore();
  pool(ctx, 24, 31, 16, 4, p, [TEAL[0], TEAL[1]]);
  if (attack && f > .25 && f < .8) { const t = (f - .25) / .55; for (let j = 0; j < 8; j++) { const tt = t * 1.3 - j * .06; if (tt < 0) continue; ctx.fillStyle = j % 2 ? TEAL[1] : TEAL[2]; ctx.fillRect(hx - 10 - tt * 8, hy + 5 + tt * 10 + tt * tt * 8, 1.8, 1.8); } }
}
function mScarab(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p);
  [[14, 0], [21, 1.6], [28, 3.2]].forEach(([x, ph], i) => { const w = Math.sin(p + ph) * 1.4; taper(ctx, [[x, 28], [x - 5 + w, 24], [x - 8 + w * 1.6, 37]], 3, 1.6, i % 2 ? DK : MD); });
  el(ctx, 22, 25, 13, 9.5, MD);
  ctx.strokeStyle = GOLD[1]; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(22, 16); ctx.lineTo(22, 33); ctx.stroke();
  ctx.fillStyle = AMB[1]; [[16, 20], [28, 20], [14, 26], [30, 26]].forEach(([x, y]) => ctx.fillRect(x, y, 2.4, 2.4)); ctx.fillStyle = AMB[0]; ctx.fillRect(21, 15, 2, 4);
  sh(ctx, [[8, 26], [10, 18], [16, 16], [18, 26]], MD); sh(ctx, [[3, 28], [3, 24], [9, 22], [10, 28]], MD);
  taper(ctx, bez([5, 23], [2, 18], [3, 13], [7, 11]), 3, 1, LT);
  const op = attack ? 2.4 : 0; taper(ctx, [[3, 29], [0, 30 + op], [1, 33 + op]], 2.4, 1, LT);
  eyeG(ctx, 5, 24, 2.4, 1.6, AMB);
  if (attack && f > .3) { const t = (f - .3) / .7; for (let k = 0; k < 7; k++) { ctx.fillStyle = k % 2 ? SANDK[1] : SANDK[2]; ctx.fillRect(2 - t * 4 - k, 34 - Math.sin(k * 2.1) * 4 * t - t * 3, 1.6, 1.6); } }
}
function mEmber(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p);
  sh(ctx, [[10, 36], [10, 30], [14, 28], [14, 36]], DK, false); sh(ctx, [[22, 36], [22, 30], [26, 28], [26, 36]], DK, false);
  el(ctx, 18, 26, 9, 8, MD);
  ctx.strokeStyle = FIRE[1]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(12, 24); ctx.lineTo(16, 28); ctx.lineTo(22, 26); ctx.lineTo(24, 30); ctx.stroke();
  [[-6, 12, 5], [-1, 15, 7], [5, 12, 5.4], [10, 10, 3.6]].forEach(([dx, h, w], k) => { const hh = h + Math.sin(p * 3 + k * 1.3) * 2; sh(ctx, [[18 + dx - w / 2, 22], [18 + dx + Math.sin(p * 2 + k) * 1.4, 22 - hh], [18 + dx + w / 2, 22]], [FIRE[0], FIRE[1], FIRE[2]], false); });
  ctx.fillStyle = FIRE[3]; ctx.fillRect(15, 18, 5, 4);
  ctx.fillStyle = '#0b0b12'; ctx.fillRect(11, 22, 4.6, 2.2); ctx.fillRect(19, 22, 4.6, 2.2); ctx.fillStyle = FIRE[3]; ctx.fillRect(12, 22.4, 2.6, 1.4); ctx.fillRect(20, 22.4, 2.6, 1.4);
  taper(ctx, [[10, 28], [5, 30], [4, 34 + sw]], 3, 2, MD); taper(ctx, [[27, 28], [32, 28 - (attack ? 6 : 0)], [34, 30 - (attack ? 6 : 0) + sw]], 3, 2, DK);
  if (attack && f > .3) { const t = (f - .3) / .7; orb(ctx, 33 - t * 33, 24 - Math.sin(t * Math.PI) * 4, 2.8, FIRE); }
}
function mWisp(ctx, { f, attack }) {
  const p = f * TAU, bob = Math.sin(p) * 2;
  for (let k = 0; k < 4; k++) taper(ctx, bez([18 + k * 2, 24 + bob], [16 + k * 4 + Math.sin(p + k) * 4, 30], [26 + k * 2 + Math.cos(p + k) * 5, 34], [20 + k * 3 + Math.sin(p + k * 2) * 5, 40]), 7 - k, 1.2, k % 2 ? DK : MD);
  sh(ctx, [[14, 24 + bob], [12, 14 + bob], [18, 8 + bob], [26, 12 + bob], [26, 24 + bob]], MD);
  taper(ctx, bez([14, 12 + bob], [10, 6], [12, 2], [16, 1]), 3, 1, DK);
  eyeG(ctx, 14, 16 + bob, 4, 2.6, PURP); eyeG(ctx, 21, 16 + bob, 3.4, 2.4, PURP);
  taper(ctx, [[14, 24 + bob], [8, 28 + bob - (attack ? 4 : 0)], [4, 31 + bob - (attack ? 6 : 0)]], 3, 1.2, MD);
  if (attack && f > .3) { const t = (f - .3) / .7; orb(ctx, 5 - t * 5, 25 + bob - t * 2, 2.6 * (1 - t * .3), PURP); }
}
function mWyrmling(ctx, { f, attack }, V) {
  const p = f * TAU, fl = Math.sin(p * 2), R = V.R;
  // wing: raised behind the shoulder, three finger bones
  batWing(ctx, [22, 23], [29, 4 + fl * 2], [[37, 2 + fl * 2], [38, 12 + fl], [34, 20]], V.mem, R, 3);
  [[37, 2 + fl * 2], [38, 12 + fl], [34, 20]].forEach(t => { ctx.strokeStyle = V.eye[0]; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(29, 6 + fl * 2); ctx.lineTo(...lerp2([29, 6 + fl * 2], t, .8)); ctx.stroke(); });
  // tail with a spade tip
  taper(ctx, bez([26, 31], [34, 37], [38, 31], [36, 24 + Math.sin(p) * 2]), 5.4, 1.4, R); spike(ctx, 36, 24 + Math.sin(p) * 2, 0, -5, 2.6, LT);
  // hind leg, body, front leg
  taper(ctx, [[24, 31], [26, 37]], 5, 3.4, R); sh(ctx, [[22, 36], [30, 36], [31, 38], [22, 38]], R, false);
  el(ctx, 21, 28, 8.4, 6, R, -.25);
  taper(ctx, [[15, 31], [13, 37]], 4.6, 3.2, R); sh(ctx, [[9, 36], [16, 36], [17, 38], [9, 38]], R, false);
  [0, 1, 2].forEach(k => spike(ctx, 19 + k * 4, 22 + k * 1.2, 1, -3.6, 1.3, LT));
  // neck + head with snout, jaw, horns
  taper(ctx, bez([16, 26], [12, 22], [13, 17], [11, 13]), 6.4, 4.4, R);
  const open = attack ? 3 : .6;
  sh(ctx, [[15, 11], [8, 9], [1, 12], [1, 15], [8, 16], [15, 16]], R);
  sh(ctx, [[13, 15], [2, 15], [3, 18 + open], [12, 18 + open]], R, false);
  taper(ctx, [[13, 9], [17, 3], [23, 2]], 3.2, 1, LT); taper(ctx, [[10, 9], [10, 3], [14, 0]], 2.6, 1, LT);
  eyeG(ctx, 6, 11, 3, 1.6, V.eye);
  if (attack && f > .3) { const t = (f - .3) / .7; for (let k = 0; k < 10; k++) { const d = t * 20 * (k / 10 + .4); ctx.fillStyle = V.br[k % 3]; ctx.fillRect(2 - d, 16 + Math.sin(k) * 2 + d * .3, 1.8, 1.8); } }
}
const WL_FROST = { R: ['#16263f', '#2f5680', '#5f97c8'], mem: ['#122036', '#22406a', '#3d6a9c'], eye: TEAL, br: ['#e6f4ff', '#b9fff8', '#ffffff'] };
const WL_MAGMA = { R: ['#1a1210', '#4a3028', '#7a5a4a'], mem: ['#140c0a', '#30201a', '#503a30'], eye: FIRE, br: ['#ff7a1a', '#ffd23a', '#fff0b0'] };
function mSkull(ctx, { f, attack }) {
  const p = f * TAU, bob = Math.sin(p) * 2, jaw = attack ? Math.sin(f * Math.PI * 3) * 3 + 2 : 0;
  for (let k = 0; k < 4; k++) sh(ctx, [[14 + k * 3, 6 + bob], [16 + k * 3, -1 + bob - Math.sin(p * 2 + k) * 2], [18 + k * 3, 6 + bob]], [GREEN[0], GREEN[1], GREEN[2]], false);
  el(ctx, 20, 17 + bob, 11, 10, LT);
  sh(ctx, [[12, 22 + bob], [28, 22 + bob], [26, 30 + bob + jaw], [14, 30 + bob + jaw]], LT, false);
  ctx.fillStyle = DK[0]; [15, 18, 21, 24].forEach(x => ctx.fillRect(x, 26 + bob + jaw * .3, .9, 4 + jaw * .3)); ctx.fillRect(12, 25 + bob + jaw * .5, 16, .8);
  ctx.fillStyle = '#0b0b12'; ctx.fill(ellipse(15, 17 + bob, 3.6, 3.6)); ctx.fill(ellipse(25, 17 + bob, 3.6, 3.6)); sh(ctx, [[19, 20 + bob], [21, 20 + bob], [20, 23 + bob]], DK, false);
  orb(ctx, 14.6, 17 + bob, 1.9, GREEN); orb(ctx, 24.6, 17 + bob, 1.9, GREEN);
  if (attack && f > .3) { const t = (f - .3) / .7; for (let k = 0; k < 3; k++) { const x = 8 - t * 10 - k * 2; if (x < 0) continue; orb(ctx, x, 26 + bob + k * 1.4, 2 - k * .4, GREEN); } }
}
function mSnake(ctx, { f, attack }) {
  const p = f * TAU, st = attack ? Math.sin(Math.min(1, f * 1.4) * Math.PI) : 0;
  // ground coils: two visible loops, tail tip at the right
  const body = []; for (let i = 0; i <= 30; i++) { const t = i / 30; body.push([38 - t * 28, 35 + Math.sin(t * 13 - p) * 2.6 - Math.sin(t * Math.PI) * 1.5]); }
  // S-curved neck rising to the head
  const nk = bez([10, 35], [2, 31], [18, 24], [11 - st * 5, 15 + st * 2], 12);
  taper(ctx, [...body, ...nk.slice(1)], 2.4, 7, MD);
  for (let i = 3; i < body.length; i += 4) { ctx.fillStyle = DK[0]; ctx.fillRect(body[i][0] - 1, body[i][1] - 1.4, 2, 2); }
  for (let i = 1; i < nk.length - 2; i += 3) { ctx.fillStyle = LT[1]; ctx.fillRect(nk[i][0] - 1.4, nk[i][1] - 1, 2.4, 1.2); }
  const hx = 11 - st * 5, hy = 14 + st * 2;
  // triangular head with the mouth open for the strike
  const open = 1 + st * 5;
  sh(ctx, [[hx + 5, hy - 4], [hx - 8, hy - 1], [hx - 9, hy + 1.4], [hx + 5, hy + 2]], MD);
  sh(ctx, [[hx + 4, hy + 2], [hx - 8, hy + 2 + open], [hx - 7, hy + 4 + open], [hx + 4, hy + 5]], DK, false);
  ctx.fillStyle = LT[2]; ctx.fillRect(hx - 7, hy + 1.6, 1, 2 + open * .4); ctx.fillRect(hx - 3, hy + 2, 1, 2 + open * .3);
  spike(ctx, hx + 3, hy - 4, 2, -5, 1.6, MD);
  eyeG(ctx, hx - 4, hy - 3, 3.2, 1.8, GREEN);
  if (attack) { ctx.fillStyle = RED[1]; ctx.fillRect(hx - 13, hy + 1 + open * .5, 4, 1); for (let k = 0; k < 3; k++) { const t = (f * 3 + k * .3) % 1; ctx.fillStyle = GREEN[1]; ctx.fillRect(hx - 10 - t * 6, hy + 4 + open + t * 7, 1.6, 1.6); } }
}
function mCog(ctx, { f, attack }) {
  const p = f * TAU, bob = Math.sin(p) * 1.6, cx = 20, cy = 19 + bob;
  for (let k = 0; k < 8; k++) { const a = p * .5 + k * TAU / 8; spike(ctx, cx + Math.cos(a) * 11, cy + Math.sin(a) * 11, Math.cos(a) * 4, Math.sin(a) * 4, 2.4, LT); }
  el(ctx, cx, cy, 11, 11, MD); el(ctx, cx, cy, 7.4, 7.4, DK, 0, false);
  ctx.strokeStyle = LT[1]; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, 9.4, p, p + 2); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, 9.4, p + 3.14, p + 5.2); ctx.stroke();
  const ex = cx - 1 - (attack ? 2 : 0), ec = attack ? Math.min(1, f * 2) : 0; ctx.fillStyle = PURP[0]; ctx.fill(ellipse(ex, cy, 5.4, 3.6 + ec)); ctx.fillStyle = PURP[1]; ctx.fill(ellipse(ex, cy, 4.2, 2.6 + ec * .6)); ctx.fillStyle = PURP[2]; ctx.fillRect(ex - 2, cy - 1, 2.4, 2);
  taper(ctx, [[cx - 4, cy + 11], [cx - 6, 36]], 2.4, 1.6, DK); taper(ctx, [[cx + 4, cy + 11], [cx + 6, 36]], 2.4, 1.6, DK);
  if (attack && f > .35 && f < .85) { const L = (cx - 6) * Math.min(1, (f - .35) * 4); ctx.fillStyle = PURP[0]; ctx.fillRect(cx - 7 - L, cy - 1.6, L, 3.4); ctx.fillStyle = PURP[1]; ctx.fillRect(cx - 7 - L, cy - .8, L, 1.8); ctx.fillStyle = PURP[2]; ctx.fillRect(cx - 7 - L, cy - .2, L, .8); }
}
function mFiend(ctx, { f, attack }) {
  const p = f * TAU, sw = Math.sin(p), up = attack ? Math.sin(Math.min(1, f * 1.5) * Math.PI) : 0;
  batWing(ctx, [22, 22], [30, 12 + sw * 2], [[38, 14 + sw * 2], [38, 24], [30, 28]], DK, DK, 2);
  taper(ctx, bez([24, 32], [34, 36], [38, 30], [36 + sw, 24]), 3.4, 1, DK); spike(ctx, 36 + sw, 24, 3, -4, 2.4, LT);
  taper(ctx, [[18, 30], [14, 36], [10, 38]], 5, 3.4, MD); taper(ctx, [[24, 30], [26, 36], [24, 38]], 5, 3.4, DK);
  sh(ctx, [[14, 20], [26, 20], [27, 32], [16, 33]], MD);
  sh(ctx, [[26, 8], [16, 6], [9, 10], [8, 17], [16, 19], [26, 16]], MD);
  sh(ctx, [[9, 16], [16, 15], [16, 18 + up * 2], [10, 19 + up * 2]], DK, false);
  taper(ctx, [[22, 6], [26, -1]], 3, 1, LT); taper(ctx, [[14, 5], [11, -2]], 3, 1, LT);
  eyeG(ctx, 10, 11, 3.4, 2, FIRE); eyeG(ctx, 16, 10.4, 3, 1.8, FIRE);
  const hand = [8 - up * 4, 24 - up * 6]; taper(ctx, [[16, 22], [11, 26 - up * 2], hand], 3.4, 2.4, MD);
  if (attack) { const t = f; orb(ctx, hand[0] - 3 - Math.max(0, f - .4) * 20, hand[1] - 2, 2.6 + up, FIRE); } else { sh(ctx, [[hand[0] - 2, hand[1]], [hand[0], hand[1] - 5 - Math.sin(p * 3) * 1.4], [hand[0] + 2, hand[1]]], [FIRE[0], FIRE[1], FIRE[2]], false); }
}
function mVoidling(ctx, { f, attack }) {
  const p = f * TAU, bob = Math.sin(p) * 1.8, cx = 20, cy = 16 + bob;
  for (let k = 0; k < 6; k++) taper(ctx, bez([cx - 8 + k * 3.2, cy + 8], [cx - 12 + k * 4 + Math.sin(p + k) * 4, cy + 16], [cx - 6 + k * 3 + Math.cos(p + k * 1.3) * 5, cy + 22], [cx - 10 + k * 4.4 + Math.sin(p + k * 2) * 6, cy + 28]), 3.4, 1.1, k % 2 ? DK : MD);
  el(ctx, cx, cy, 11, 10, MD);
  for (let k = 0; k < 5; k++) spike(ctx, cx - 8 + k * 4, cy - 8, 0, -5 - (k % 2) * 2, 1.6, LT);
  const op = attack ? 1.4 : 0; ctx.fillStyle = '#0b0b12'; ctx.fill(ellipse(cx - 1, cy, 8, 5.4 + op)); ctx.fillStyle = PURP[1]; ctx.fill(ellipse(cx - 2, cy, 5.8, 4 + op)); ctx.fillStyle = '#0b0b12'; ctx.fillRect(cx - 2.6, cy - 3.6 - op, 1.6, 7.2 + op * 2); ctx.fillStyle = PURP[2]; ctx.fillRect(cx - 5, cy - 2.4, 1.6, 1.6);
  if (attack && f > .35) { const t = (f - .35) / .65; orb(ctx, cx - 10 - t * (cx - 10), cy + 1, 3.4 * (1 - t * .3), PURP); }
}
const mm = (draw, extraKeep) => ({ w: 40, h: 40, draw, palette: [...BASEP, ...extraKeep], keep: extraKeep, thick: false });
const MINION_RIGS = {
  tadpole: mm(mTadpole, [...AMB]),
  sapling: mm(mSapling, [...GREEN]),
  grub: mm(mGrub, [...AMB, ...GREEN]),
  pebble: mm(mPebble, [...AMB, ...FIRE]),
  gargoylet: mm(mGargoylet, [...RED]),
  helm: mm(mHelm, [...RED, ...GOLD]),
  stormling: mm(mStorm, [...YEL]),
  eel: mm(mEel, [...TEAL]),
  scarab: mm(mScarab, [...AMB, ...GOLD, ...SANDK]),
  ember: mm(mEmber, [...FIRE]),
  wisp: mm(mWisp, [...PURP]),
  wyrmling_frost: { w: 40, h: 40, thick: false, draw: (c, o) => mWyrmling(c, o, WL_FROST), palette: [...BASEP, ...WL_FROST.R, ...WL_FROST.mem, ...TEAL, ...WL_FROST.br], keep: [...TEAL, ...WL_FROST.br] },
  wyrmling_magma: { w: 40, h: 40, thick: false, draw: (c, o) => mWyrmling(c, o, WL_MAGMA), palette: [...BASEP, ...WL_MAGMA.R, ...WL_MAGMA.mem, ...FIRE], keep: [...FIRE] },
  skull: mm(mSkull, [...GREEN]),
  snakelet: mm(mSnake, [...GREEN, ...RED]),
  cogeye: mm(mCog, [...PURP]),
  fiend: mm(mFiend, [...FIRE]),
  voidling: mm(mVoidling, [...PURP]),
};
[['tadpole', 1], ['pebble', 2], ['helm', 3], ['ember', 2], ['skull', 6], ['cogeye', 1]].forEach(([k, dy]) => lift(MINION_RIGS, k, dy));
const WORLD_MINIONS = { 1: 'tadpole', 2: 'sapling', 3: 'grub', 4: 'pebble', 5: 'gargoylet', 6: 'helm', 7: 'stormling', 8: 'eel', 9: 'scarab', 10: 'ember', 11: 'wisp', 12: 'wyrmling_frost', 13: 'wyrmling_magma', 14: 'skull', 15: 'snakelet', 16: 'cogeye', 17: 'fiend', 18: 'voidling' };
const MINION_ATTACKS = { tadpole: 'lunge hop', sapling: 'leaf whirl', grub: 'acid spit', pebble: 'stomp + dust', gargoylet: 'shriek', helm: 'sword thrust', stormling: 'spark bolt', eel: 'water spit', scarab: 'sand flick', ember: 'fireball', wisp: 'shadow orb', wyrmling_frost: 'frost puff', wyrmling_magma: 'ember breath', skull: 'flame spit', snakelet: 'venom strike', cogeye: 'laser beam', fiend: 'fireball', voidling: 'void orb' };
const MINION_NAMES = { tadpole: 'Bog Tadpole', sapling: 'Walking Sapling', grub: 'Cave Grub', pebble: 'Pebble Golem', gargoylet: 'Stone Imp', helm: 'Haunted Helm', stormling: 'Stormling', eel: 'Tide Eel', scarab: 'Sand Scarab', ember: 'Ember Sprite', wisp: 'Shadow Wisp', wyrmling_frost: 'Frost Wyrmling', wyrmling_magma: 'Magma Wyrmling', skull: 'Flame Skull', snakelet: 'Reed Viper', cogeye: 'Cog Eye', fiend: 'Fiendling', voidling: 'Voidling' };

// ---------------- frames helper ----------------
function frames(rig, n, attack) {
  const shade = { ramp: SHADOW.ramp, rim: SHADOW.rim, keep: rig.keep };
  return Array.from({ length: n }, (_, i) => pixelize(rig.w, rig.h, ctx => rig.draw(ctx, { f: i / n, attack }), rig.palette, rig.thick === true, shade));
}


return { BOSS_RIGS, WORLD_BOSSES, BOSS_NAMES, ATTACK_NAMES, MINION_RIGS, WORLD_MINIONS, MINION_NAMES, MINION_ATTACKS: typeof MINION_ATTACKS !== 'undefined' ? MINION_ATTACKS : {}, frames };
})();
  // ======================= battle arenas (journal/design/arenas-sketch.html) =======================
  const ARENA = (() => {

/*
 * ARENAS  —  export: renderArena(canvas, biome, t)
 *   canvas : any <canvas>; it is set to 384 x 120 logical pixels (scale it with CSS, image-rendering: pixelated; the demo uses x3 = 1152 x 360)
 *   biome  : 'swamp' | 'fortress' | 'summit' | 'spire' | 'dojo'
 *   t      : integer animation frame (call every ~80-160 ms with t++; everything animated loops on its own). Static layers are
 *            built once per biome and cached; each call copies the cache, draws the animated bits (mist, snow, torches, aurora,
 *            drifting rocks, lantern flicker...) and putImageData()s. Pure background: no fighters, no UI.
 *   Layout contract: the ground line (where feet go) is at ARENA_GROUND[biome] (y, logical px, always in the lower third:
 *   >= 80). Centre-bottom (x 100..284, y >= ground) is deliberately plain and a notch darker; behind the fighters the
 *   scenery is mid-tone and hazy, never near-black.
 *   Also exported: ARENA_GROUND (feet y per biome) and ARENA_SIZE = [384, 120].
 */
const ARENA_SIZE = [384, 120];
const ARENA_GROUND = { swamp: 100, fortress: 98, summit: 100, spire: 100, dojo: 98 };
const ARENA_BIOMES = ['swamp', 'fortress', 'summit', 'spire', 'dojo'];

const _AR = (() => {
  const W = 384, H = 120;
  const hexc = {}; const hex = h => hexc[h] || (hexc[h] = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]);
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rnd = (ix, iy, s = 1) => { let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  const vn = (x, y, s) => { const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy); const a = rnd(ix, iy, s), b = rnd(ix + 1, iy, s), c = rnd(ix, iy + 1, s), d = rnd(ix + 1, iy + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  // periodic value noise (period p cells in x) so drifting layers wrap seamlessly
  const pvn = (x, y, p, s) => { const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy), m = v => ((v % p) + p) % p; const a = rnd(m(ix), iy, s), b = rnd(m(ix + 1), iy, s), c = rnd(m(ix), iy + 1, s), d = rnd(m(ix + 1), iy + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  const fbm = (x, y, s) => vn(x / 30, y / 30, s) * .55 + vn(x / 13, y / 13, s + 1) * .3 + vn(x / 5, y / 5, s + 2) * .15;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const grad = (stops, t) => { t = clamp(t); for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const [t0, c0] = stops[i - 1], [t1, c1] = stops[i]; return mix(hex(c0), hex(c1), (t - t0) / (t1 - t0 || 1)); } return hex(stops[stops.length - 1][1]); };

  function canvasOps(d) {
    const px = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; if (typeof c === 'string') c = hex(c); const i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; };
    const get = (x, y) => { const i = (Math.max(0, Math.min(H - 1, y | 0)) * W + Math.max(0, Math.min(W - 1, x | 0))) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    const blend = (x, y, c, t) => { x = Math.round(x); y = Math.round(y); if (x < 0 || y < 0 || x >= W || y >= H || t <= 0) return; if (typeof c === 'string') c = hex(c); const i = (y * W + x) * 4; d[i] += (c[0] - d[i]) * t; d[i + 1] += (c[1] - d[i + 1]) * t; d[i + 2] += (c[2] - d[i + 2]) * t; };
    const rect = (x, y, w, h, c) => { for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) px(x + xx, y + yy, c); };
    const el = (cx, cy, rx, ry, fn) => { for (let y = Math.floor(-ry); y <= ry; y++) for (let x = Math.floor(-rx); x <= rx; x++) { const e = (x / rx) ** 2 + (y / ry) ** 2; if (e <= 1) fn(cx + x, cy + y, e, x, y); } };
    const line = (x0, y0, x1, y1, c) => { const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1; for (let k = 0; k <= n; k++) px(x0 + (x1 - x0) * k / n, y0 + (y1 - y0) * k / n, c); };
    const draw = (rows, pal, ox, oy) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) px(ox + x, oy + y, pal[ch]); }));
    const glow = (cx, cy, r, c, a) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const k = 1 - Math.hypot(x, y) / r; if (k > 0) blend(cx + x, cy + y, c, a * k * k); } };
    return { px, get, blend, rect, el, line, draw, glow };
  }
  // keeps the middle of the screen calm: flatten contrast behind the fighters, darken the floor between them a notch
  function calm(d, G, haze, amt = .22, dark = .14) {
    for (let y = 0; y < H; y++) for (let x = 90; x < 294; x++) {
      const f = sm(clamp(1 - Math.abs(x - 192) / 102)), i = (y * W + x) * 4;
      if (y >= G - 6) { const k = 1 - dark * f * clamp((y - G + 6) / 10); d[i] *= k; d[i + 1] *= k; d[i + 2] *= k; }
      else if (y > 14) { const k = amt * f * clamp((y - 14) / 24); d[i] += (haze[0] - d[i]) * k; d[i + 1] += (haze[1] - d[i + 1]) * k; d[i + 2] += (haze[2] - d[i + 2]) * k; }
    }
  }
  const fill = (d, fn) => { for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const c = fn(x, y), i = (y * W + x) * 4; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; } };
  // noise tile for drifting mist/cloud bands (wraps horizontally)
  const makeBand = (y0, h, seed, sc = 30, sy = 6) => { const a = new Float32Array(W * h); for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) a[y * W + x] = pvn(x / sc * 1, y / sy, Math.round(W / sc), seed) * .7 + pvn(x / (sc / 2.2), y / (sy / 2), Math.round(W / (sc / 2.2)), seed + 5) * .3; return { y0, h, a }; };
  const drawBand = (c, b, shift, color, strength, thr = .45) => { for (let y = 0; y < b.h; y++) { const edge = Math.sin(y / (b.h - 1) * Math.PI); for (let x = 0; x < W; x++) { const v = b.a[y * W + (((x + shift) % W) + W) % W]; if (v > thr) c.blend(x, b.y0 + y, color, Math.min(1, (v - thr) * 3.2) * strength * edge); } } };

  // ============================== SWAMP ==============================
  const swamp = {
    build(d) {
      const c = canvasOps(d), G = 100, HZ = '#a9bfae';
      fill(d, (x, y) => { const t = y / 78; let col = grad([[0, '#6a8a7c'], [.6, '#9bb5a3'], [1, '#bccfb7']], t); const dd = Math.hypot(x - 300, (y - 30) * 1.2); col = mix(col, hex('#f0f2cc'), Math.pow(clamp(1 - dd / 50), 2) * .5); return col; });
      // background cypress / mangrove trees: buttress roots, gnarled trunks, ragged canopies, drooping moss; three layers fading into the haze
      const cypress = (x, base, h, hw, col, L, k) => {
        const lt = mix(hex(col), hex('#dbe8d6'), .2), dk = mix(hex(col), hex('#2f4a40'), .32), moss = mix(hex(col), hex('#9bbd80'), .3), mossL = mix(hex(col), hex('#c4dcae'), .3);
        const S = L * 100 + k, sway = (rnd(k, L, 40) - .5) * 5, anchors = [];
        const tx = y => x + sway * Math.pow(y / h, 1.6) + Math.sin(y / 7 + k) * .9;
        // buttress fins flaring into the water
        for (const side of [-1, 1]) for (let r = 0; r < 3; r++) {
          const len = hw * (1.6 + rnd(k, r + side * 3, 41) * 2.4) + 2 + r * 2, top = 7 + rnd(k, r, 42) * 6 - r;
          for (let s = 0; s <= len; s++) { const X = x + side * (hw * .5 + s), t = 1 - s / len, y0 = base - Math.round(top * t * t); for (let y = y0; y <= base + 1; y++) c.px(X, y, side < 0 ? lt : (y > y0 + 1 ? dk : col)); }
        }
        // trunk, swollen at the base, with a lit left edge and bark flecks
        for (let y = 0; y < h; y++) { const w = hw * (.62 + 1.3 * Math.exp(-y / 7)) * (1 - .28 * y / h) + (rnd(y, k, 43) > .85 ? .5 : 0), cx = tx(y);
          for (let xx = -Math.ceil(w); xx <= Math.ceil(w); xx++) { if (Math.abs(xx) > w) continue; let cc = xx < -w * .35 ? lt : xx > w * .35 ? dk : col; if (rnd(Math.round(cx) + xx, y, 44) > .93) cc = dk; c.px(cx + xx, base - y, cc); } }
        // gnarled branches reaching sideways and up
        const nB = 3 + Math.floor(rnd(k, L, 45) * 3); anchors.push([tx(h), base - h, 1.15]);
        for (let b = 0; b < nB; b++) {
          const sy = h * (.5 + .42 * (b / nB)) , dir = b % 2 ? 1 : -1, len = 8 + rnd(k, b, 46) * 12 + hw * 2; let bx = tx(sy), by = base - sy;
          for (let s = 0; s < len; s++) { bx += dir * (.8 + rnd(s, b + k, 47) * .5); by -= .25 + rnd(s, k, 48) * .55 - (s > len * .6 ? .35 : 0) * rnd(s, b, 49);
            c.px(bx, by, s % 2 ? dk : col); if (s < len * .5) c.px(bx, by + 1, dk); if (s < len * .25) c.px(bx, by - 1, lt);
            if (s > 3 && s % 5 === 0) { let fx = bx, fy = by; for (let q = 0; q < 4; q++) { fx += dir * .7; fy -= .8; c.px(fx, fy, col); } anchors.push([fx, fy, .7]); } }
          anchors.push([bx, by, .95 + rnd(k, b, 50) * .3]); anchors.push([bx - dir * len * .5, by + len * .25, .8]);
        }
        // irregular canopy clumps along the branches (flat-topped, ragged edge, lit from the upper left)
        for (const [ax, ay, sz] of anchors) {
          const rx = (5 + rnd(ax | 0, k, 51) * 5 + hw * 1.2) * sz, ry = (2.6 + rnd(ax | 0, L, 52) * 2.4 + hw * .4) * sz;
          c.el(ax, ay, rx, ry, (X, Y, e, lx, ly) => { if (e > .5 && rnd(X, Y, S) > 1.15 - e * .8) return; const lit = ly < -ry * .25 && lx < rx * .5; c.px(X, Y, lit ? lt : e > .62 || ly > ry * .3 ? dk : col); });
          for (let q = 0; q < 5; q++) { const qx = ax + (rnd(q, k, 53) - .5) * rx * 2, qy = ay - ry * (.7 + rnd(q, L, 54) * .6); c.px(qx, qy, lt); c.px(qx + 1, qy + 1, col); c.px(qx - 1, qy + 1, col); }
          // drooping moss curtains beneath
          const nm = 3 + Math.floor(rnd(ax | 0, k, 55) * 4) + L;
          for (let m = 0; m < nm; m++) { const mx = ax + (rnd(m, ax | 0, 56) - .5) * rx * 1.7, my = ay + ry * (.4 + rnd(m, k, 57) * .4), ml = 3 + rnd(m, ax | 0, 58) * (7 + L * 3);
            for (let s = 0; s < ml; s++) c.px(mx + Math.sin(s * .6 + m) * .7, my + s, s % 3 === 2 ? mossL : (s > ml * .6 ? col : moss)); }
        }
      };
      for (const [layer, n, base, col, hMin, hVar, hw, hz] of [[0, 20, 77, '#86a190', 30, 14, 1.0, .34], [1, 12, 80, '#6e8c7a', 38, 16, 1.5, .22], [2, 7, 83, '#587768', 46, 18, 2.2, .1]]) {
        for (let k = 0; k < n; k++) cypress(k * (W / n) + 8 + rnd(k, layer, 4) * (W / n - 14), base + Math.round(rnd(k, layer, 9) * 3), hMin + rnd(k, layer, 5) * hVar, hw * (.85 + rnd(k, layer, 8) * .4), col, layer, k);
        // mist between layers pushes the farther trees back
        for (let y = 0; y < 86; y++) for (let x = 0; x < W; x++) c.blend(x, y, HZ, hz * (.25 + .75 * clamp(y / 40)));
      }
      // still water band, mirrors everything above it
      const WT0 = 80, WT1 = 100;
      for (let y = WT0; y < WT1; y++) for (let x = 0; x < W; x++) { const sy = WT0 - 1 - (y - WT0) * 1.1, src = c.get(x, sy); const tone = mix(hex('#6f8f84'), hex('#8fa89a'), (y - WT0) / 20); c.px(x, y, mix(src, tone, .45)); if ((y + (x >> 3)) % 5 === 0 && rnd(x, y, 8) > .6) c.blend(x, y, '#d4e2d0', .35); }
      // lily pads on the water
      for (let k = 0; k < 22; k++) { const x = 8 + rnd(k, 1, 20) * 368, y = 83 + rnd(k, 2, 20) * 14; c.el(x, y, 3 + rnd(k, 3, 20) * 2, 1, (X, Y, e) => c.px(X, Y, e > .6 ? '#4f7a46' : '#6f9a5a')); if (k % 4 === 0) { c.px(x, y - 1, '#f2a3c4'); c.px(x + 1, y - 1, '#ffe1ec'); } }
      // far dead trunks standing in the water (hazy)
      const dead = (x, base, h, col, light, moss, sc = 1) => {
        const lean = (rnd(x, 3, 9) - .5) * 4;
        const trunk = [];
        for (let y = 0; y < h; y++) { const wdt = y < h * .3 ? 2 : y < h * .7 ? 1.4 : .8, cx = x + lean * y / h + Math.sin(y / 9) * .8; trunk.push([cx, base - y]); for (let k = -wdt; k <= wdt; k += .5) c.px(cx + k, base - y, k < -wdt / 2 ? light : col); }
        for (let b = 0; b < 5; b++) { const [bx, by] = trunk[Math.floor(h * (.35 + b * .13))], dir = b % 2 ? 1 : -1, len = (7 - b) * sc + 2; let cx = bx, cy = by; for (let s = 0; s < len; s++) { cx += dir * .9; cy -= .55 + (s > len / 2 ? .3 : 0); c.px(cx, cy, s % 2 ? col : light); if (s > 2 && s % 3 === 0) c.px(cx + dir, cy - 1, col); } if (moss) { c.px(cx, cy - 1, moss); c.px(cx - dir, cy - 1, moss); for (let s = 0; s < 4; s++) c.px(cx - dir * 2, cy + 1 + s, s % 2 ? '#7a9a5a' : '#5f8348'); } }
        if (moss) { for (let k = 0; k < 6; k++) { const [mx, my] = trunk[Math.floor(rnd(x, k, 11) * h * .6)]; c.px(mx, my, moss); c.px(mx + 1, my, moss); } }
        // flared roots
        for (let k = -3; k <= 3; k++) c.px(x + k + lean * 0, base + (Math.abs(k) > 2 ? 0 : 0), col); };
      dead(142, 88, 30, '#7d8873', '#93a083', null); dead(238, 90, 26, '#7d8873', '#93a083', null); dead(204, 86, 20, '#8a9580', '#9fab8f', null);
      // clearing: muddy bank
      const bank = x => 98 + Math.round(Math.sin(x / 19) * 1.2 + (vn(x / 14, 3, 5) - .5) * 3);
      for (let y = 90; y < H; y++) for (let x = 0; x < W; x++) {
        const bt = bank(x); if (y < bt) continue;
        const dd = y - bt, n = vn(x / 3, y / 3, 12), chk = (x + y) & 1;
        let col = dd === 0 ? '#8a9a5a' : dd < 2 ? '#6f8048' : dd < 6 ? (n > .6 ? '#667545' : '#5c6a40') : dd < 14 ? (n > .62 ? '#55623a' : '#4e5a37') : (n > .6 ? '#49553a' : '#424d33');
        if (dd > 1 && rnd(x, y, 21) > .965) col = '#7a8a50'; if (dd > 3 && rnd(x, y, 22) > .97) col = '#38412c';
        c.px(x, y, col);
      }
      // side pools of still water (reflect the sky)
      const pool = (cx, cy, rx, ry) => c.el(cx, cy, rx, ry, (X, Y, e, lx, ly) => { const tone = mix(hex('#78948a'), hex('#a7bcae'), clamp(.5 - ly / ry * .5)); c.px(X, Y, e > .86 ? '#3f5a4c' : mix(tone, hex('#cfdccb'), (Y - cy) % 4 === 0 && rnd(X, Y, 5) > .7 ? .4 : 0)); });
      pool(34, 109, 40, 7); pool(352, 111, 40, 6); pool(300, 116, 26, 4); pool(88, 117, 22, 3);
      // mossy rocks
      const rock = (x, y, w, h) => c.el(x, y, w, h, (X, Y, e, lx, ly) => { const l = -(lx / w * .5 + ly / h * .8); c.px(X, Y, ly < -h * .35 ? (l > 0 ? '#7a9a5a' : '#5f8348') : l > .3 ? '#9aa090' : l > -.2 ? '#757c6e' : '#555c50'); });
      rock(62, 104, 9, 5); rock(70, 106, 5, 3); rock(334, 108, 10, 5); rock(124, 114, 6, 3);
      // reeds and cattails
      const reeds = (x, y, n, hMax) => { for (let k = 0; k < n; k++) { const bx = x + (rnd(k, x, 31) - .5) * 14, h = 7 + rnd(k, y, 32) * hMax, lean = (rnd(k, x, 33) - .5) * 4; for (let s = 0; s < h; s++) { const X = bx + lean * s / h; c.px(X, y - s, s > h * .7 ? '#8aa860' : '#5f8348'); } if (k % 3 === 0) { for (let s = 0; s < 4; s++) c.px(bx + lean, y - h - s, s < 3 ? '#6a4a2c' : '#8a6a3c'); } } };
      reeds(14, 102, 12, 20); reeds(50, 112, 8, 12); reeds(368, 104, 12, 22); reeds(330, 112, 7, 12); reeds(110, 96, 5, 8); reeds(278, 96, 6, 9); reeds(8, 116, 6, 8);
      // near dead trees with moss
      dead(30, 100, 64, '#4f4838', '#6f6652', '#6d8a52', 1.5); dead(94, 98, 42, '#554e3c', '#756b56', '#6d8a52', 1.2);
      dead(318, 99, 52, '#4f4838', '#6f6652', '#6d8a52', 1.3); dead(362, 103, 66, '#4f4838', '#6f6652', '#6d8a52', 1.6);
      calm(d, G, hex('#a9bfae'), .26, .1);
    },
    bands: null,
    animate(c, t) {
      const B = this.bands || (this.bands = [makeBand(70, 16, 41, 36, 5), makeBand(82, 18, 47, 28, 5), makeBand(96, 16, 53, 40, 4)]);
      drawBand(c, B[0], t * 1, '#dde8d6', .55); drawBand(c, B[1], -t * 1.6, '#d4e2d0', .6); drawBand(c, B[2], t * .8, '#c9d8c4', .45, .5);
      for (let k = 0; k < 16; k++) { const ph = (t + k * 7) % 40; if (ph > 22) continue; const x = 20 + rnd(k, 1, 60) * 344 + Math.sin((t + k * 5) / 9) * 6, y = 52 + rnd(k, 2, 60) * 46 + Math.cos((t + k * 3) / 11) * 4, a = Math.sin(ph / 22 * Math.PI); c.px(x, y, '#fff5a8'); c.blend(x + 1, y, '#ffe98a', a * .4); c.blend(x - 1, y, '#ffe98a', a * .4); c.blend(x, y - 1, '#ffe98a', a * .3); c.blend(x, y + 1, '#ffe98a', a * .3); }
      [[34, 109, 36, 5], [352, 111, 36, 4], [300, 116, 20, 3]].forEach(([cx, cy, rx, ry], k) => { const r = ((t * .5 + k * 7) % 14) / 14; for (let a = 0; a < 40; a++) { const ang = a / 40 * Math.PI * 2; c.blend(cx + Math.cos(ang) * rx * (.2 + r * .5), cy + Math.sin(ang) * ry * (.2 + r * .5), '#e6f0e2', (1 - r) * .55); } });
    },
  };

  // ============================== FORTRESS ==============================
  const fortress = {
    torches: [[78, 52], [118, 52], [266, 52], [306, 52]],
    build(d) {
      const c = canvasOps(d), WALLB = 78;
      fill(d, (x, y) => grad([[0, '#6f789e'], [.5, '#a7a3b4'], [1, '#d6b8a8']], y / 34));
      // distant hills behind the wall
      for (let x = 0; x < W; x++) { const hy = 22 - Math.round(vn(x / 30, 2, 3) * 8 + vn(x / 9, 5, 4) * 2); for (let y = hy; y < 30; y++) c.px(x, y, y === hy ? '#8e93ad' : '#7c819c'); }
      // curtain wall: lit from the left, mortar courses, hazy
      for (let y = 24; y < WALLB; y++) for (let x = 0; x < W; x++) {
        const course = Math.floor((y - 24) / 5), joint = (x + (course % 2) * 6) % 12 === 0, line = (y - 24) % 5 === 0, ph = (x + course * 7) % 11;
        let col = line || joint ? '#7e83a0' : ph < 4 ? '#a2a7bf' : '#9499b3'; if (rnd(x, y, 5) > .96) col = '#b5bacf'; if (!line && !joint && ph === 6 && rnd(x, y, 6) > .5) col = '#8a8fa8';
        const fade = clamp((y - 24) / 54); col = mix(hex(col), hex('#6a6f8a'), fade * .35); c.px(x, y, col);
      }
      // crenellations
      for (let x = 0; x < W; x++) { const up = Math.floor(x / 9) % 2 === 0; for (let y = 17; y < 24; y++) { if (up) c.px(x, y, y === 17 ? '#bcc1d6' : x % 9 === 0 ? '#7e83a0' : '#a2a7bf'); } c.px(x, 24, '#6a6f8a'); }
      // towers either side
      for (const tx of [10, 322]) { const tw = 52; for (let y = 4; y < WALLB; y++) for (let x = 0; x < tw; x++) { const course = Math.floor(y / 5), joint = (x + (course % 2) * 5) % 10 === 0, line = y % 5 === 0, lit = x < tw * .4; let col = line || joint ? (lit ? '#8e93ad' : '#6a6f8a') : lit ? '#b0b5ca' : (x > tw * .75 ? '#7c819c' : '#989db6'); if (x === 0 || x === tw - 1) col = '#5b6078'; c.px(tx + x, y, col); }
        for (let x = -2; x < tw + 2; x++) { const up = Math.floor((x + 2) / 8) % 2 === 0; c.px(tx + x, 4, '#5b6078'); for (let y = 0; y < 4; y++) if (up) c.px(tx + x, y, y === 0 ? '#c9cee0' : x < tw / 2 ? '#b0b5ca' : '#989db6'); }
        for (const sx of [tw * .3, tw * .65]) for (const sy of [20, 44]) { c.rect(tx + sx, sy, 3, 8, '#4b4f66'); c.rect(tx + sx + 1, sy + 1, 1, 6, '#ffb347'); } }
      // arched gate with portcullis (mid-tone, not black)
      for (let y = 40; y < WALLB; y++) { const hw = y < 52 ? Math.round(24 * Math.sqrt(Math.max(0, 1 - ((y - 52) / 12) ** 2))) : 24; for (let x = -hw; x <= hw; x++) { const grid = (x + 24) % 6 === 0 || (y % 7) === 0; c.px(192 + x, y, grid ? '#8a8fa8' : '#575c76'); } if (hw) { c.px(192 - hw - 1, y, '#c9cee0'); c.px(192 + hw + 1, y, '#767b92'); } }
      for (let x = -26; x <= 26; x++) c.px(192 + x, 39 + (Math.abs(x) > 18 ? Math.round((Math.abs(x) - 18) / 2.2) : 0) - 0, '#c9cee0');
      // banners
      for (const bx of [136, 160, 224, 248]) { for (let k = 0; k < 28; k++) { const w = k > 22 ? 6 - (k - 22) : 6; for (let xx = -w; xx <= w; xx++) { c.px(bx + xx, 28 + k, xx < -w + 2 ? '#d85a4c' : xx > w - 2 ? '#8e2f2a' : '#be453b'); } } c.rect(bx - 7, 27, 15, 2, '#c79f4a'); c.px(bx, 38, '#ffd86b'); c.px(bx - 1, 39, '#ffd86b'); c.px(bx + 1, 39, '#ffd86b'); c.px(bx, 40, '#ffd86b'); c.px(bx, 41, '#ffd86b'); c.px(bx, 37, '#ffd86b'); }
      // torch brackets (flames are animated)
      for (const [tx, ty] of this.torches) { c.rect(tx - 1, ty + 4, 3, 5, '#4a3420'); c.rect(tx - 2, ty + 3, 5, 2, '#2a1a10'); }
      // wall base trim + ground
      for (let x = 0; x < W; x++) { c.px(x, WALLB, '#c9cee0'); c.px(x, WALLB + 1, '#8a8fa8'); c.px(x, WALLB + 2, '#5b6078'); }
      // flagstone courtyard: perspective rows, staggered slabs
      let y = WALLB + 3, row = 0, rh = 4;
      while (y < H) { const sw = 14 + row * 5; for (let yy = 0; yy < rh && y + yy < H; yy++) for (let x = 0; x < W; x++) { const off = (row % 2) * sw / 2, sx = Math.floor((x - 192 + off + 4000) / sw), lx = (x - 192 + off + 4000) % sw, edge = lx === 0 || yy === 0; const base = (sx + row) % 3 === 0 ? '#9a9aab' : (sx + row) % 3 === 1 ? '#a2a2b2' : '#92929f'; let col = edge ? '#6f7389' : base; if (!edge && yy === 1) col = '#b4b4c4'; if (!edge && rnd(x, y + yy, 9) > .95) col = '#85859a'; c.px(x, y + yy, col); } y += rh; row++; rh = Math.min(10, 4 + Math.floor(row * 1.2)); }
      // barrels and a weapon rack at the edges
      const barrel = (bx, by) => { for (let yy = 0; yy < 14; yy++) { const w = 6 + Math.round(Math.sin(yy / 13 * Math.PI) * 1.5); for (let xx = -w; xx <= w; xx++) c.px(bx + xx, by + yy, xx < -w / 3 ? '#9a6e3e' : xx < w / 2 ? '#7a5430' : '#5e4020'); if (yy === 3 || yy === 10) for (let xx = -w; xx <= w; xx++) c.px(bx + xx, by + yy, '#3a3a4a'); } for (let xx = -6; xx <= 6; xx++) c.px(bx + xx, by - 1, '#b88a52'); };
      barrel(24, 90); barrel(40, 94); barrel(354, 90); barrel(338, 95);
      calm(d, 98, hex('#9a9ab0'), .2, .13);
    },
    animate(c, t) {
      this.torches.forEach(([tx, ty], k) => { const f = (t + k * 2) % 4, fl = [0, 1, 0, 2][f];
        c.glow(tx, ty, 30, '#ffb066', .34 + (f % 2) * .05);
        c.px(tx, ty + 2, '#ff7a3a'); c.px(tx, ty + 1, '#ff9a4a'); c.px(tx, ty, fl === 2 ? '#ffd86b' : '#ffb347'); c.px(tx, ty - 1, fl ? '#ffd86b' : '#ff9a4a'); if (fl === 1) c.px(tx + 1, ty, '#ff7a3a'); if (fl === 2) { c.px(tx - 1, ty + 1, '#ff7a3a'); c.px(tx, ty - 2, '#ffe9a0'); }
        c.px(tx - 1, ty + 1, '#ff7a3a'); c.px(tx + 1, ty + 1, '#ff7a3a'); });
      for (let k = 0; k < 6; k++) { const ph = (t * .5 + k * 11) % 30, tx = this.torches[k % 4][0] + Math.sin(ph / 3 + k) * 2, ty = this.torches[k % 4][1] - ph; c.blend(tx, ty, '#ffb347', Math.max(0, 1 - ph / 26) * .8); }
      // banners ripple: a bright diagonal passing over the cloth
      for (const bx of [136, 160, 224, 248]) { const k = Math.round(((t * 1.2 + bx) % 26)); if (k < 22) for (let xx = -4; xx <= 4; xx++) c.blend(bx + xx, 29 + k, '#ffffff', .12); }
    },
  };

  // ============================== SUMMIT ==============================
  const summit = {
    build(d) {
      const c = canvasOps(d), G = 100;
      fill(d, (x, y) => { let col = grad([[0, '#232f64'], [.45, '#4d5fa0'], [.8, '#8f9fcb'], [1, '#c4cde4']], y / 84); if (y < 56 && rnd(x, y, 3) > .992) col = hex('#e6ecf8'); return col; });
      // ridges: far, mid. Snow caps on lit (left) faces
      const ridge = (base, amp, sc, seed, body, cap, capLine, shade) => { for (let x = 0; x < W; x++) { const top = base - (vn(x / sc, 0, seed) * amp + vn(x / (sc / 3), 1, seed + 1) * amp * .22); for (let y = Math.round(top); y < 90; y++) { const dd = y - top, lit = vn((x - 1) / sc, 0, seed) > vn((x + 1) / sc, 0, seed); let col = dd < 1 ? cap : dd < capLine ? (lit ? cap : mix(hex(cap), hex(shade), .35)) : (lit ? body : shade); if (dd >= capLine && dd < capLine + 2 && (x + y) % 2 === 0) col = lit ? cap : body; c.px(x, y, col); } } };
      ridge(74, 34, 38, 7, '#8b9bc4', '#e6ecf8', 8, '#6f80ac');
      ridge(82, 26, 26, 17, '#7586b2', '#dfe6f4', 6, '#5c6d9c');
      // haze over distant ridges
      for (let y = 52; y < 90; y++) for (let x = 0; x < W; x++) c.blend(x, y, '#b9c6e2', .18);
      // foreground ledge: smooth snow with drifts, rock outcrops
      for (let y = 88; y < H; y++) for (let x = 0; x < W; x++) {
        const top = 90 + Math.round(vn(x / 17, 4, 9) * 3 - 1), dd = y - top; if (dd < 0) continue;
        let col = dd === 0 ? '#f2f6fc' : dd < 3 ? '#dbe3f1' : dd < 10 ? '#c2cee4' : '#aebcd8';
        const n = vn(x / 8, y / 4, 6); if (dd > 2 && n > .64) col = '#e2e9f5'; if (dd > 3 && n < .3) col = '#a2b1d0'; if (rnd(x, y, 8) > .985) col = '#ffffff'; c.px(x, y, col);
      }
      const outcrop = (cx, base, w, h, seed) => { for (let x = -w; x <= w; x++) { const f = 1 - Math.abs(x) / w, top = Math.round(base - h * Math.pow(f, .75) * (.78 + vn((cx + x) / 3, seed, seed) * .4) - (Math.abs(x) % 5 === 0 ? 1 : 0)), bot = base + 6;
          for (let y = top; y <= bot; y++) { const dd = y - top, lit = x < -w * .15 + Math.sin(y / 4 + seed) * 2; let col = lit ? (dd % 6 < 3 ? '#8a94b4' : '#7d88aa') : (dd % 6 < 3 ? '#58628a' : '#4d5780'); if (x > w * .55) col = dd % 5 < 2 ? '#454e72' : '#3e4668'; if (dd < Math.max(2, h * .26 * (lit ? 1 : .6)) - (Math.abs(x + y) % 3 === 0 ? 1 : 0)) col = lit ? '#f2f6fc' : '#c9d4ea'; if (x === -w + 0 && dd < 2) continue; c.px(cx + x, y, col); } }
        for (let k = 0; k < 3; k++) { const ix = cx - w * .4 + k * w * .35, len = 3 + (k * 5 + seed) % 5, ty = Math.round(base - h * Math.pow(1 - Math.abs(ix - cx) / w, .75) * .62); for (let s_ = 0; s_ < len; s_++) c.px(ix, ty + s_, s_ > len - 2 ? '#ffffff' : '#bfe3f4'); } };
      outcrop(28, 104, 28, 36, 5); outcrop(356, 106, 30, 40, 6); outcrop(86, 112, 12, 12, 7); outcrop(300, 114, 12, 10, 8);
      // pine trees on the far slopes (tiny, hazy)
      for (let k = 0; k < 26; k++) { const x = rnd(k, 1, 70) * W, y = 80 + rnd(k, 2, 70) * 6; if (Math.abs(x - 192) < 70) continue; for (let r = 0; r < 7; r++) for (let dx = -Math.floor(r / 2); dx <= Math.floor(r / 2); dx++) c.px(x + dx, y - 7 + r, r % 3 === 0 ? '#e6ecf8' : '#3f5a66'); }
      calm(d, G, hex('#aebce0'), .24, .1);
    },
    aur: null,
    animate(c, t) {
      // aurora ribbons
      for (let x = 0; x < W; x++) { const y0 = 16 + Math.sin(x / 31 + t / 9) * 7 + Math.sin(x / 11 - t / 6) * 2.5, st = .5 + .5 * Math.sin(x / 19 + t / 8);
        for (let k = 0; k < 14; k++) { const y = y0 + k, f = 1 - k / 14, col = k < 4 ? '#6ff0c0' : k < 9 ? '#6fd0e8' : '#a08ae8'; c.blend(x, y, col, f * f * (.35 + .4 * st)); } }
      for (let k = 0; k < 14; k++) { if ((t + k * 5) % 11 < 2) c.px(rnd(k, 3, 90) * W, 2 + rnd(k, 4, 90) * 40, '#ffffff'); }
      // snowfall: two depths, drifting with a gentle wind
      for (let k = 0; k < 150; k++) { const sp = .5 + (k % 3) * .35, x = ((rnd(k, 70, 5) * W + t * sp * .7 + Math.sin((t + k) / 8) * 3) % W + W) % W, y = (rnd(k, 71, 5) * H + t * sp * 1.1) % H; c.blend(x, y, '#ffffff', k % 3 === 0 ? .95 : .6); if (k % 3 === 0) { c.blend(x + 1, y, '#ffffff', .35); c.blend(x, y + 1, '#ffffff', .35); } }
      // ground spindrift
      for (let k = 0; k < 24; k++) { const x = ((rnd(k, 9, 5) * W + t * 3 + k * 20) % (W + 30)) - 15, y = 92 + rnd(k, 8, 5) * 24; for (let s = 0; s < 6; s++) c.blend(x - s, y, '#ffffff', .4 - s * .06); }
    },
  };

  // ============================== SPIRE ==============================
  const spire = {
    build(d) {
      const c = canvasOps(d), G = 100;
      fill(d, (x, y) => { let col = grad([[0, '#241a4a'], [.5, '#4a3a88'], [1, '#8a68b4']], y / 96); const n = fbm(x * 1.1, y * 1.5, 31), m = fbm(x + 200, y * 1.3, 37); col = mix(col, hex('#b0449a'), clamp((n - .5) * 2.2) * .42); col = mix(col, hex('#3a9ab4'), clamp((m - .52) * 2.4) * .38); col = mix(col, hex('#f4d4ee'), clamp((n - .66) * 3) * .3); return col; });
      for (let k = 0; k < 130; k++) { const x = rnd(k, 1, 40) * W, y = rnd(k, 2, 40) * 90; c.px(x, y, k % 6 === 0 ? '#ffffff' : '#c8c0f0'); if (k % 17 === 0) { c.px(x + 1, y, '#8a80c8'); c.px(x - 1, y, '#8a80c8'); c.px(x, y + 1, '#8a80c8'); c.px(x, y - 1, '#8a80c8'); } }
      // a vast distant spire, hazy
      for (let y = 20; y < 92; y++) { const w = 3 + (y - 20) * .06 + (y > 80 ? (y - 80) * .5 : 0); for (let x = -w; x <= w; x++) c.blend(320 + x, y, x < 0 ? '#9a86c8' : '#6a58a0', .55); } for (let k = 0; k < 7; k++) c.px(320, 13 + k, '#b9fff8'); for (let y = 24; y < 80; y += 9) for (let x = -2; x <= 2; x++) c.blend(320 + x, y, '#ff9a5a', .55);
      // distant floating rock isles
      const isle = (cx, cy, w, col1, col2, col3) => { for (let x = -w; x <= w; x++) { const f = 1 - (x / w) ** 2, depth = Math.round(f * w * .9 + vn((cx + x) / 4, cy, 3) * 3); c.px(cx + x, cy, col1); c.px(cx + x, cy - 1, col1); for (let y = 1; y <= depth; y++) c.px(cx + x, cy + y, y > depth - 2 ? col3 : x < 0 ? col2 : col3); } };
      isle(60, 44, 18, '#a89ac8', '#7a6aa8', '#5a4a88'); isle(120, 28, 9, '#a89ac8', '#7a6aa8', '#5a4a88'); isle(268, 36, 14, '#a89ac8', '#7a6aa8', '#5a4a88'); isle(356, 60, 12, '#a89ac8', '#7a6aa8', '#5a4a88');
      // floating platform: lit top edge, rune-carved face, rock underside
      const top = 100;
      for (let x = 0; x < W; x++) { const cx = Math.abs(x - 192) / 192, ft = top - 1 + Math.round(vn(x / 24, 2, 5) * 2), under = 120 + Math.round(-Math.pow(cx, 1.4) * 22 + vn(x / 8, 7, 5) * 5);
        for (let y = ft; y < H; y++) { if (y > under) break; const dd = y - ft; let col = dd === 0 ? '#c0b0e0' : dd < 4 ? (x % 17 < 8 ? '#8a78b4' : '#7c6aa8') : dd < 12 ? '#52427e' : '#3c2f62'; if (dd >= 4 && dd < 12 && (x % 24 === 0 || (dd === 7 && x % 24 < 12))) col = '#3c2f62'; if (dd > 3 && rnd(x, y, 6) > .96) col = '#9a88c8'; if (dd < 4 && rnd(x, y, 5) > .93) col = '#6a58a0'; c.px(x, y, col); } }
      // rune band
      for (let x = 18; x < 366; x += 12) { if (Math.abs(x - 192) < 64) { for (let k = 0; k < 3; k++) c.px(x + 1, top + 6 + k, '#8a68c0'); continue; } for (let k = 0; k < 4; k++) c.px(x + 1, top + 5 + k, '#4fb8b0'); c.px(x, top + 7, '#4fb8b0'); c.px(x + 2, top + 7, '#4fb8b0'); }
      // stalactites under the platform
      for (let k = 0; k < 14; k++) { const x = 20 + k * 25 + rnd(k, 1, 8) * 8, len = 4 + rnd(k, 2, 8) * 8 + (1 - Math.abs(x - 192) / 192) * 4; for (let s = 0; s < len; s++) { const w = Math.max(0, 2 - Math.floor(s / 3)); for (let xx = -w; xx <= w; xx++) c.px(x + xx, 113 + s - (Math.abs(x - 192) > 120 ? 6 : 0), xx < 0 ? '#52427e' : '#3c2f62'); } }
      // crystal clusters
      const crystal = (x, base, h, lean, hue) => { const [L, M, D, G] = hue; for (let y = 0; y < h; y++) { const w = Math.max(0, Math.round((h - y) < 4 ? (h - y) * .6 : 2.2 - y / h * .5)); const cx = x + lean * y / h; for (let xx = -w; xx <= w; xx++) c.px(cx + xx, base - y, xx < 0 ? L : xx === 0 ? M : D); } c.px(x + lean, base - h, '#ffffff'); c.glow(x + lean * .5, base - h * .6, 14, G, .16); };
      const TEAL = ['#b9fff8', '#8fe3df', '#2c8a7e', '#4fe0d0'], VIO = ['#e0c8ff', '#b490e8', '#6a48a8', '#a070e8'];
      crystal(24, 102, 30, -2, TEAL); crystal(32, 103, 20, 3, VIO); crystal(18, 104, 15, -4, TEAL); crystal(364, 102, 34, 2, VIO); crystal(354, 103, 21, -3, TEAL); crystal(372, 104, 14, 4, VIO);
      crystal(70, 105, 10, 2, TEAL); crystal(318, 105, 9, -2, VIO);
      calm(d, G, hex('#8a6eb8'), .26, .12);
    },
    animate(c, t) {
      for (let k = 0; k < 40; k++) { const tw = (t + k * 3) % 14; if (tw < 3) { const x = rnd(k, 1, 40) * W, y = rnd(k, 2, 40) * 90; c.blend(x, y, '#ffffff', 1); c.blend(x + 1, y, '#ffffff', .5); c.blend(x - 1, y, '#ffffff', .5); c.blend(x, y + 1, '#ffffff', .5); c.blend(x, y - 1, '#ffffff', .5); } }
      // drifting rocks
      [[110, 56, 0, 5], [250, 18, 3, 4], [30, 24, 5, 3], [350, 30, 8, 4], [176, 14, 11, 3], [210, 70, 6, 3]].forEach(([x, y, p, s]) => { const ox = Math.round(Math.sin((t + p * 6) / 12) * 4), oy = Math.round(Math.cos((t + p * 5) / 15) * 3); c.draw(s > 3 ? ['..oo..', '.oRRo.', 'oRRrro', '.orro.', '..oo..'] : ['.oo.', 'oRro', '.or.'], { o: '#2a1f48', R: '#9a88c8', r: '#6a58a0' }, x + ox, y + oy); });
      // rune pulse + crystal glow flicker
      for (let x = 18; x < 366; x += 12) if (Math.abs(x - 192) >= 64) { const a = .5 + .5 * Math.sin((t - x / 14) / 3); for (let k = 0; k < 4; k++) c.blend(x + 1, 105 + k, '#b9fff8', a * .55); }
      for (let k = 0; k < 10; k++) { const ph = (t * .5 + k * 9) % 36, x = (k < 5 ? 24 : 364) + Math.sin(k * 3 + t / 8) * 10, y = 100 - ph; c.blend(x, y, '#b9fff8', Math.max(0, 1 - ph / 32) * .9); }
      if (t % 70 < 5) { const k = t % 70; for (let s = 0; s < 14; s++) c.blend(250 - k * 12 + s * 2, 10 + k * 5 + s, '#ffffff', 1 - s / 14); }
    },
  };

  // ============================== DOJO ==============================
  const dojo = {
    lamps: [[64, 30], [320, 30]],
    build(d) {
      const c = canvasOps(d), FL = 78;
      // ceiling + beams
      fill(d, (x, y) => y < 12 ? grad([[0, '#6a4a34'], [1, '#8a6444']], y / 12) : [0, 0, 0]);
      // back wall: shoji panels in a timber frame
      for (let y = 12; y < FL; y++) for (let x = 0; x < W; x++) {
        const px_ = x % 48, py_ = (y - 12) % 22, frame = px_ === 0 || px_ === 47 || py_ === 0 || py_ === 21, lat = !frame && (px_ % 8 === 0 || py_ % 7 === 0);
        let col = frame ? '#6a4a30' : lat ? '#b9a278' : (y < 40 ? '#e4d6b2' : '#dccca6'); if (!frame && !lat && rnd(x, y, 5) > .985) col = '#d0bf98';
        if (frame && px_ === 1) col = '#8a6444'; c.px(x, y, col);
      }
      // upper moonlit window glow and lower wainscot
      for (let y = 12; y < 36; y++) for (let x = 0; x < W; x++) c.blend(x, y, '#cfe0ff', .08);
      for (let x = 0; x < W; x++) { c.rect(x, 68, 1, 10, (x % 12 < 6) ? '#8a6444' : '#7a5636'); c.px(x, 68, '#a07850'); c.px(x, 67, '#4a3220'); }
      // beams, posts
      for (let x = 0; x < W; x++) { for (let y = 12; y < 16; y++) c.px(x, y, y === 12 ? '#3a2616' : y === 13 ? '#a07850' : '#6a4a30'); }
      for (const px_ of [0, 96, 288, 376]) for (let y = 12; y < FL; y++) { c.rect(px_ - 3, y, 7, 1, y % 7 === 0 ? '#5a3a24' : '#7a5636'); c.px(px_ - 3, y, '#9a7448'); c.px(px_ + 3, y, '#4a3220'); }
      // hanging scroll with an enso brush circle
      c.rect(168, 20, 48, 2, '#4a3220'); for (let y = 22; y < 62; y++) for (let x = 170; x < 214; x++) c.px(x, y, (x < 172 || x > 211) ? '#8a2f2a' : '#e8ddc0'); c.rect(168, 62, 48, 2, '#4a3220'); c.px(167, 63, '#c79f4a'); c.px(216, 63, '#c79f4a');
      for (let a = 0; a < 80; a++) { const ang = a / 80 * Math.PI * 1.85 + .6, r = 12; c.px(192 + Math.cos(ang) * r, 41 + Math.sin(ang) * r * 1.05, a > 60 ? '#8a7a6a' : '#3a2a22'); c.px(192 + Math.cos(ang) * (r - 1), 41 + Math.sin(ang) * (r - 1) * 1.05, a > 55 ? '#a89a88' : '#4a3a30'); }
      c.rect(190, 56, 4, 4, '#c2463f');
      // weapon rack (right) and training post (left)
      c.rect(318, 56, 56, 3, '#4a3220'); c.rect(318, 66, 56, 3, '#4a3220'); c.rect(318, 56, 3, 14, '#3a2616'); c.rect(371, 56, 3, 14, '#3a2616');
      for (let k = 0; k < 5; k++) { const x = 326 + k * 10; c.rect(x, 36, 2, 24, k % 2 ? '#c9cee0' : '#a3a9bf'); c.rect(x - 1, 59, 4, 2, '#c79f4a'); c.rect(x, 61, 2, 8, '#2a1a10'); }
      for (let y = 36; y < 78; y++) { c.rect(26, y, 9, 1, y % 6 === 0 ? '#5a3a24' : '#8a6444'); c.px(26, y, '#a07850'); c.px(34, y, '#4a3220'); } for (let y = 44; y < 70; y += 8) { c.rect(24, y, 13, 3, '#e4d6b2'); c.rect(24, y, 13, 1, '#c9ae78'); }
      // floor: planks converging, tatami mat centre
      for (let y = FL; y < H; y++) for (let x = 0; x < W; x++) {
        const t_ = (y - FL) / (H - FL), spread = 14 + t_ * 38, lx = ((x - 192) / spread + 200) % 1, plank = Math.floor((x - 192) / spread + 200), edge = lx < 1 / spread * 1.2;
        let col = edge ? '#5a3a24' : (plank % 3 === 0 ? '#b88c5a' : plank % 3 === 1 ? '#ad8250' : '#a47a48'); if (y === FL) col = '#e0b878'; if (!edge && rnd(x, y, 7) > .97) col = '#8a6444'; if (!edge && ((x + plank * 17) % 53 === 0) && y % 9 === 0) col = '#6a4a30';
        c.px(x, y, col);
      }
      for (let y = FL + 6; y < H; y++) for (let x = 108; x < 276; x++) { const lx = x - 108, ly = y - FL - 6; let col = (lx % 56 < 2 || ly === 0 || ly === H - FL - 7) ? '#4a5232' : ((lx + ly) % 4 === 0 ? '#7f9060' : '#8a9a68'); if (lx % 56 === 2) col = '#a9b886'; c.px(x, y, col); }
      c.rect(108, FL + 5, 168, 1, '#2f3a22'); for (let y = FL + 6; y < H; y++) { c.px(107, y, '#2f3a22'); c.px(276, y, '#2f3a22'); }
      // hanging paper lanterns
      for (const [lx, ly] of this.lamps) { c.rect(lx, 14, 1, ly - 14, '#2a1a10'); for (let y = 0; y < 16; y++) { const w = Math.round(6 * Math.sqrt(1 - ((y - 8) / 9) ** 2)); for (let x = -w; x <= w; x++) c.px(lx + x, ly + y, x < -w / 3 ? '#f0705a' : x < w / 2 ? '#d85a4c' : '#a8382f'); if (y % 5 === 2) for (let x = -w; x <= w; x++) c.px(lx + x, ly + y, '#8e2f2a'); } c.rect(lx - 4, ly - 1, 9, 2, '#2a1a10'); c.rect(lx - 4, ly + 16, 9, 2, '#2a1a10'); c.rect(lx, ly + 18, 1, 5, '#c79f4a'); }
      // floor lamps either side of the mat
      calm(d, 98, hex('#d6c4a0'), .2, .15);
    },
    animate(c, t) {
      this.lamps.forEach(([lx, ly], k) => { const f = .5 + .5 * Math.sin(t / 2.3 + k * 2) * .6 + (((t + k) % 5) === 0 ? .15 : 0); c.glow(lx, ly + 8, 40, '#ffb066', .22 + f * .12); c.glow(lx, ly + 8, 10, '#ffd9a0', .3 + f * .15); });
      // sunbeams through the shoji
      for (let k = 0; k < 4; k++) { const x0 = 70 + k * 80 + Math.sin(t / 30 + k) * 3; for (let y = 14; y < 90; y++) for (let w = 0; w < 10; w++) c.blend(x0 + w + (y - 14) * .35, y, '#fff0c8', .035 * (1 - (y - 14) / 90)); }
      // drifting dust motes
      for (let k = 0; k < 26; k++) { const x = ((rnd(k, 1, 80) * W + t * (.2 + k % 3 * .1) + Math.sin((t + k * 7) / 14) * 5) % W + W) % W, y = 18 + ((rnd(k, 2, 80) * 74 + t * .15 * (1 + k % 2)) % 74); c.blend(x, y, '#fff5d8', .55 + .3 * Math.sin((t + k * 5) / 5)); }
    },
  };

  const BIOMES = { swamp, fortress, summit, spire, dojo };
  const cache = {};
  function get(biome) { if (!cache[biome]) { const d = new Uint8ClampedArray(W * H * 4); BIOMES[biome].build(d); for (let i = 3; i < d.length; i += 4) d[i] = 255; cache[biome] = d; } return cache[biome]; }
  return { W, H, BIOMES, get, canvasOps };
})();

function renderArena(canvas, biome, t = 0) {
  if (!_AR.BIOMES[biome]) biome = 'dojo';
  if (canvas.width !== _AR.W || canvas.height !== _AR.H) { canvas.width = _AR.W; canvas.height = _AR.H; }
  const ctx = canvas.getContext('2d'), img = canvas._arImg || (canvas._arImg = ctx.createImageData(_AR.W, _AR.H));
  img.data.set(_AR.get(biome));
  _AR.BIOMES[biome].animate(_AR.canvasOps(img.data), t);
  ctx.putImageData(img, 0, 0);
}


return { renderArena, ARENA_GROUND, ARENA_SIZE };
})();
  // ======================= 3/4 overworld (journal/design/overworld34-sketch.html) =======================
  const OW34 = (() => {

/*
 * OVERWORLD 3/4  —  exports (top level):
 *   renderOverworld34(host, { worlds, onPick, heroWorld = 0, heroFrames, onCustom })
 *       worlds[i] = { week, name, done, current }  (18 entries)
 *       onPick(i)  fired when the hero arrives at world i (or immediately if already there)
 *       onCustom() fired when the hero arrives at the Custom Dojo
 *       heroFrames = { idle: [dataURL], run: [dataURL] }  (placeholder ninja silhouette if missing)
 *       Adds class "ow34-frame" to host, injects its own CSS (.ow34-*), builds:
 *         <canvas> (384 x OW34_SIZE[1] logical), .ow34-plaque (pointer-events:none, % positioned),
 *         .ow34-hot invisible hotspots (19), .ow34-ninja <img>. One runner at a time; a new click cancels the run and
 *         re-routes from where the hero is; any trip takes at most ~0.8s.
 *       Returns { go(i), stop() }  (i = 0..17 worlds, 18 = Custom Dojo)
 *   WORLD_XY_34   array of 19 [x, y] in logical canvas pixels (castle / temple footing, already projected for terrain
 *                 height). Index 18 = Custom Dojo. Convert to % with x / OW34_SIZE[0], y / OW34_SIZE[1].
 *   OW34_SIZE     [384, 184]
 */
const MODEL34 = buildModel34();
const WORLD_XY_34 = MODEL34.xy;
const OW34_SIZE = [MODEL34.W, MODEL34.GH];

function ensureStyle34() {
  if (document.getElementById('ow34-style')) return;
  const s = document.createElement('style'); s.id = 'ow34-style';
  s.textContent = `
  .ow34-frame { position: relative; width: 100%; border-radius: 12px; overflow: hidden; box-shadow: 0 0 0 1px rgba(255,255,255,.12), 0 14px 34px rgba(0,0,0,.5); }
  .ow34-frame canvas { width: 100%; display: block; image-rendering: pixelated; }
  .ow34-plaque { position: absolute; transform: translateX(-50%); padding: 1px 5px 2px; background: #2a1a10; color: #f3e4c8; font: 700 9.5px/1.25 "Segoe UI", system-ui; letter-spacing: -.1px; white-space: nowrap; pointer-events: none;
    box-shadow: inset 0 0 0 1px #a9865a, inset 0 0 0 2px #2a1a10, 2px 2px 0 rgba(0,0,0,.55); border-radius: 2px; }
  .ow34-plaque.done { color: #ffe9a8; }
  .ow34-plaque.cur { background: #ff9a5a; color: #2a0f08; box-shadow: inset 0 0 0 1px #ffe1c4, 2px 2px 0 rgba(0,0,0,.55); z-index: 2; }
  .ow34-plaque.dojo { background: #14303a; color: #d9f4ef; box-shadow: inset 0 0 0 1px #4fb8b0, inset 0 0 0 2px #14303a, 2px 2px 0 rgba(0,0,0,.55); }
  .ow34-hot { position: absolute; width: 4.5%; height: 9%; transform: translate(-50%, -85%); cursor: pointer; }
  .ow34-ninja { position: absolute; width: 3.6%; pointer-events: none; z-index: 3; image-rendering: pixelated; }`;
  document.head.appendChild(s);
}

function buildModel34() {
  const W = 384, H = 168, OFF = 16, GH = H + OFF, N = W * GH, SEED = 1337;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  const rnd = (ix, iy, s = SEED) => { let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  const vn = (x, y, s) => { const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy); const a = rnd(ix, iy, s), b = rnd(ix + 1, iy, s), c = rnd(ix, iy + 1, s), d = rnd(ix + 1, iy + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  const fbm = (x, y, s = SEED) => vn(x / 30, y / 30, s) * .55 + vn(x / 13, y / 13, s + 1) * .3 + vn(x / 5, y / 5, s + 2) * .15;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const I = (x, y) => (y + OFF) * W + x;           // plane coords (y may be negative: headroom) -> grid index
  const inB = (x, y) => x >= 0 && x < W && y >= -OFF && y < H;

  const WP = [[30,128],[67,138],[101,117],[77,96],[40,62],[101,38],[144,50],[175,80],[148,107],[195,128],[232,101],[215,56],
              [295,128],[332,138],[356,107],[322,84],[295,56],[339,32]];
  const CUSTOM = [262, 148];
  const NAMES = ['Query Swamp','Schema Woods','Index Caves','Pattern Peaks',"Architect's Keep",'Auth Fortress','Cloud Highlands','Event Harbour','Distributed Dunes','Pipeline Works','Runtime Ruins','Design Summit','Terraform Forge','Prompt Lab','Flow River','Agent Arena','Review Tower','Staff Spire','Custom Dojo'];
  const ALLP = [...WP, CUSTOM];
  const BUMPS = [[226, 138, 9]];                     // landing for the dojo bridge
  const MTN = [[58,80,14,17],[71,72,15,23],[94,79,12,15],[200,40,14,19],[222,33,16,27],[242,46,13,17],[250,76,9,11],[352,52,12,16],[310,31,10,14]];

  const ell = (x, y, cx, cy, rx, ry) => 1 - (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2);
  const inCircle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r * (0.78 + vn(x / 9, y / 9, 61) * 0.44);

  // ---------- land masks ----------
  const land = new Uint8Array(N), cust = new Uint8Array(N);
  for (let gy = 0; gy < GH; gy++) for (let x = 0; x < W; x++) {
    const y = gy - OFF; let m = Math.max(ell(x, y, 132, 88, 126, 70), ell(x, y, 324, 85, 52, 66));
    for (const [wx, wy] of WP) { const d = Math.hypot(x - wx, y - wy); if (d < 13) m += (13 - d) / 13 * .7; }
    for (const [bx, by, br] of BUMPS) { const d = Math.hypot(x - bx, y - by); if (d < br) m += (br - d) / br * .9; }
    const main = m + (fbm(x, y) - .5) * .6 > 0;
    const c = x > 236 && ell(x, y, 258, 148, 21, 10) + (fbm(x * 1.4 + 90, y * 1.4, 5) - .5) * .45 > 0;
    land[gy * W + x] = main || c ? 1 : 0; cust[gy * W + x] = c && !main ? 1 : 0;
  }
  function distTo(target, mask, cap = 8) {
    const D = new Uint8Array(N).fill(255), q = new Int32Array(N); let qt = 0;
    for (let i = 0; i < N; i++) if (mask[i] === target) { D[i] = 0; q[qt++] = i; }
    for (let h = 0; h < qt; h++) { const i = q[h], x = i % W, y = (i / W) | 0; if (D[i] >= cap) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= GH) continue; const j = ny * W + nx; if (D[j] > D[i] + 1) { D[j] = D[i] + 1; q[qt++] = j; } } }
    return D;
  }
  const toLand = distTo(1, land), toWater = distTo(0, land);

  // ---------- roads (chain through the 18 worlds + a spur over the rope bridge to the dojo) ----------
  const quad = (a, b, ctrl, dens = 2) => { const c = ctrl || [(a[0] + b[0]) / 2 + (a[1] - b[1]) * .18, (a[1] + b[1]) / 2 + (b[0] - a[0]) * .18]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * dens); const out = []; for (let k = 0; k <= n; k++) { const t = k / n; out.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]); } return out; };
  const chain = [], widx = [0]; chain.push(WP[0]);
  for (let i = 1; i < 18; i++) { chain.push(...quad(WP[i - 1], WP[i], i === 12 ? [272, 66] : null).slice(1)); widx.push(chain.length - 1); }
  const spur = quad(WP[9], CUSTOM, [224, 143]);
  const hub = widx[9]; spur[0] = chain[hub];
  const road = new Uint8Array(N);
  for (const pts of [chain, spur]) for (const [x, y] of pts) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = Math.round(x) + dx, Y = Math.round(y) + dy; if (inB(X, Y)) road[I(X, Y)] = 1; }
  const dRoad = distTo(0, road.map(v => v ? 0 : 1), 8);   // distance to road
  const deck = new Uint8Array(N); for (let i = 0; i < N; i++) deck[i] = road[i] && !land[i] ? 1 : 0;

  // ---------- height field ----------
  const hr = new Float32Array(N), hm = new Float32Array(N);
  const mtnH = (x, y) => { let m = 0; for (const [cx, cy, R, P] of MTN) { const d = Math.hypot(x - cx, (y - cy) * 1.15); if (d < R) m = Math.max(m, P * Math.pow(1 - d / R, 1.1) * (.8 + .5 * vn(x / 4 + cx, y / 4, 33))); } return m; };
  for (let gy = 0; gy < GH; gy++) for (let x = 0; x < W; x++) {
    const i = gy * W + x, y = gy - OFF;
    if (deck[i]) { hr[i] = hm[i] = 6; continue; }
    if (!land[i]) continue;
    const tw = toWater[i];
    let base;
    if (cust[i]) base = 8;
    else {
      const cliff = vn(x / 16 + 7, y / 16, 41) > .5;
      base = tw <= 2 ? (cliff ? 8 : 2) : tw <= 4 ? (cliff ? 8 : 4) : 8;
    }
    let dW = 99; for (const [wx, wy] of ALLP) dW = Math.min(dW, Math.hypot(x - wx, y - wy));
    const cl = sm(clamp((dW - 9) / 10)) * sm(clamp(dRoad[i] / 5)), inner = tw > 4 && !cust[i];
    const f = fbm(x * .9 + 200, y * .9, 17);
    const hill = f > .6 ? 2 * clamp((f - .6) / .07) : 0;
    hr[i] = base + (inner ? (mtnH(x, y) + hill) * cl : 0);
    hm[i] = Math.round(hr[i] / 2) * 2;
  }
  const HR = (x, gy) => hr[clamp(gy, 0, GH - 1) * W + clamp(x, 0, W - 1)];
  const hAt = (x, y) => hm[clamp(Math.round(y) + OFF, 0, GH - 1) * W + clamp(Math.round(x), 0, W - 1)];

  // ---------- terrain colour ----------
  const col = new Uint8ClampedArray(N * 3), kind = new Uint8Array(N);
  const setC = (i, c) => { const k = i * 3; col[k] = c[0]; col[k + 1] = c[1]; col[k + 2] = c[2]; };
  const H_ = s => hex(s);
  const K = { deep: H_('#1b3550'), mid: H_('#21425f'), shallow: H_('#2c5878'), foam: H_('#a9cfe3'), wave: H_('#2a5474') };
  for (let gy = 0; gy < GH; gy++) for (let x = 0; x < W; x++) {
    const i = gy * W + x, y = gy - OFF, chk = (x + y) & 1;
    if (!land[i]) {
      const d = toLand[i];
      let c = d === 1 ? (chk ? K.foam : K.shallow) : d <= 3 ? (d === 2 && chk && rnd(x, y, 9) > .6 ? K.foam : K.shallow) : d <= 5 ? K.mid : ((y % 7 === 0 || (y + 7) % 7 === 0) && (((x + ((y / 7) | 0) * 5) % 14 + 14) % 14) < 3 ? K.wave : K.deep);
      if (deck[i]) c = mix(c, [10, 20, 32], .45);
      setC(i, c); continue;
    }
    const tw = toWater[i], h = hm[i], e = hr[i] - 8;
    if (cust[i]) { // dojo island: moss rim, raked gravel garden
      kind[i] = 2;
      const q = ell(x, y, 258, 148, 21, 10);
      if (q < .38 || tw <= 1) setC(i, rnd(x, y, 5) > .8 ? H_('#5d8a4e') : chk ? H_('#4f7a46') : H_('#45703d'));
      else { const rake = (y + Math.round(Math.sin(x / 5) * 1.2)) % 2 === 0; setC(i, rake ? H_('#bdb299') : (rnd(x, y, 6) > .93 ? H_('#9d937c') : H_('#d4cbb4'))); }
      if (road[i]) setC(i, (x + y) % 3 === 0 ? H_('#8a8fa6') : H_('#b6b9c8'));
      continue;
    }
    if (road[i]) { setC(i, rnd(x, y, 3) > .8 ? H_('#b49e62') : H_('#dccb94')); continue; }
    if (dRoad[i] === 1) { setC(i, H_('#8a6a3e')); continue; }
    const lit = HR(x - 1, gy - 1) < HR(x + 1, gy + 1);
    if (e > 2.6) { // mountains
      const n = rnd(x, y, 12), sn = 13 + (vn(x / 5, y / 5, 8) - .5) * 5;
      if (e > sn) setC(i, lit ? H_('#eef2f8') : H_('#c9d2e2'));
      else if (e > 8) setC(i, lit ? (n > .75 ? H_('#eef2f8') : H_('#a7adc0')) : (n > .8 ? H_('#c9d2e2') : H_('#6d7287')));
      else if (e > 3.5) setC(i, lit ? (n > .7 ? H_('#a3a9bf') : H_('#8a8fa6')) : (n > .75 ? H_('#6d7287') : H_('#5d6178')));
      else setC(i, chk ? H_('#5d6178') : H_('#4f7a46'));
      kind[i] = 2; continue;
    }
    if (h <= 2 && tw <= 3) { kind[i] = 1; setC(i, rnd(x, y, 4) > .85 ? H_('#b49e62') : H_('#d8c48a')); continue; }
    if (h <= 4 && h > 2 && tw <= 5) { setC(i, chk ? H_('#d8c48a') : H_('#5d8a4e')); continue; }
    if (tw === 1 && h >= 6) { setC(i, chk ? H_('#3a5f36') : H_('#45703d')); continue; }
    if (inCircle(x, y, 30, 126, 19)) { const s = fbm(x + 300, y + 300); setC(i, s > .6 ? (s > .66 ? H_('#2e4a40') : (chk ? H_('#2e4a40') : H_('#22382f'))) : (chk ? H_('#3a5f36') : H_('#45703d'))); continue; }
    if (inCircle(x, y, 170, 116, 24)) { const rip = (y + Math.floor(x / 4) + Math.floor(fbm(x, y) * 6)) % 5 === 0; setC(i, rip ? H_('#b49e62') : (inCircle(x, y, 170, 116, 21) || chk ? H_('#d8c48a') : H_('#4f7a46'))); kind[i] = 1; continue; }
    const g = fbm(x + 500, y + 500), band = g < .42 ? '#45703d' : g < .58 ? '#4f7a46' : '#5d8a4e', near = Math.abs(g - .42) < .02 || Math.abs(g - .58) < .02;
    setC(i, near && chk ? H_(g < .5 ? '#4f7a46' : '#45703d') : H_(band));
  }

  // ---------- projection ----------
  const out = new ImageData(W, GH), o = out.data, wmask = new Uint8Array(N);
  for (let i = 0; i < N; i++) { o[i * 4] = 27; o[i * 4 + 1] = 53; o[i * 4 + 2] = 80; o[i * 4 + 3] = 255; }
  const EARTH = ['#9a8260', '#7a6648', '#5c4a34'], SLATE = ['#9a9fb2', '#7b8196', '#565b70'], SAND = ['#e0cf9a', '#c4ae74', '#a08a52'];
  function wallColor(x, gy, d, h, i) {
    const elev = h - d, sdx = HR(x + 1, gy) - HR(x - 1, gy), side = sdx > .6 ? 0 : sdx < -.6 ? 2 : 1, n = rnd(x, gy + d * 3, 15), k = kind[i];
    if (k === 1 && h <= 4) { const c = hex(SAND[side]); return d % 3 === 0 ? hex(SAND[2]) : n > .9 ? hex(SAND[0]) : c; }
    if (elev >= 15 || (elev >= 11 && n > .55 && k === 2)) return hex(['#eef2f8', '#cfd7e6', '#97a2bb'][side]);
    if (elev >= 7.5 && k === 2) { let c = hex(['#9a9fb2', '#7b8196', '#4e5268'][side]); if ((d + Math.round(vn(x / 6, 0, 7) * 3)) % 4 === 0) c = mix(c, [20, 22, 36], .3); if (n > .93) c = mix(c, [255, 255, 255], .2); return c; }
    if (d <= 1 && !cust[i] && k !== 2) return hex(side === 2 ? '#2f4f2c' : '#3a5f36');
    const pal = (cust[i] || k === 2) ? SLATE : EARTH; let c = hex(pal[side]);
    if ((d + Math.round(vn(x / 5, 0, 3) * 2)) % 3 === 0) c = mix(c, [18, 14, 20], .22);
    if (n > .94) c = mix(c, [255, 240, 210], .18);
    if (elev <= 1.5) c = mix(c, [27, 53, 80], .3);
    return c;
  }
  for (let gy = 0; gy < GH; gy++) for (let x = 0; x < W; x++) {
    const i = gy * W + x, h = hm[i], sy = gy - h, hn = gy + 1 < GH ? hm[i + W] : 0, bottom = gy + 1 - hn;
    let r = col[i * 3], g = col[i * 3 + 1], b = col[i * 3 + 2];
    const isW = !land[i] && !deck[i], lit = gy > 0 && hm[i - W] < h;
    const put = (yy, c, w) => { if (yy < 0 || yy >= GH) return; const j = yy * W + x; o[j * 4] = c[0]; o[j * 4 + 1] = c[1]; o[j * 4 + 2] = c[2]; wmask[j] = w ? 1 : 0; };
    if (deck[i]) { const pl = (x + gy) % 3 === 0 ? [94, 68, 40] : [138, 106, 62]; put(sy, pl, 0); for (let yy = sy + 1; yy < bottom; yy++) { const dd = yy - sy; put(yy, x % 3 === 0 && dd < 4 ? [74, 52, 32] : [12, 24, 38], 0); } continue; }
    if (isW) { put(sy, [r, g, b], 1); continue; }
    put(sy, lit ? [r * 1.16, g * 1.16, b * 1.16] : [r, g, b], 0);
    for (let yy = sy + 1; yy < bottom; yy++) { const c = wallColor(x, gy, yy - sy, h, i); put(yy, c, 0); }
  }
  // rope rails along the deck
  for (let gy = 1; gy < GH - 1; gy++) for (let x = 0; x < W; x++) { const i = gy * W + x; if (!deck[i]) continue;
    const sy = gy - 6; if (!deck[i - W]) { const j = (sy - 2) * W + x; if (sy - 2 >= 0) { const c = (x % 6 === 0) ? [74, 52, 32] : [214, 196, 150]; o[j * 4] = c[0]; o[j * 4 + 1] = c[1]; o[j * 4 + 2] = c[2]; wmask[j] = 0; if (x % 6 === 0) for (let k = 1; k < 3; k++) { const jj = (sy - 2 + k) * W + x; o[jj * 4] = 74; o[jj * 4 + 1] = 52; o[jj * 4 + 2] = 32; wmask[jj] = 0; } } } }
  const staticBase = new Uint8ClampedArray(o);
  const sparkles = []; for (let i = 0; i < N; i++) if (wmask[i]) { const r = o[i * 4 + 2]; if (r < 100 || true) sparkles.push(i); }

  // ---------- pixel helpers + sprites ----------
  function makeC(data) {
    const px = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= GH) return; if (typeof c === 'string') c = hex(c); const i = (y * W + x) * 4; data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; };
    const blend = (x, y, c, t) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= GH) return; if (typeof c === 'string') c = hex(c); const i = (y * W + x) * 4; data[i] += (c[0] - data[i]) * t; data[i + 1] += (c[1] - data[i + 1]) * t; data[i + 2] += (c[2] - data[i + 2]) * t; };
    const draw = (rows, pal, ox, oy) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) px(ox + x, oy + y, pal[ch]); }));
    return { px, blend, draw };
  }
  const shadow = (c, x, by, rx) => { for (let dx = -rx; dx <= rx; dx++) { c.blend(x + dx, by, '#0a1208', Math.abs(dx) > rx - 1 ? .16 : .34); if (Math.abs(dx) < rx - 1) c.blend(x + dx + 1, by + 1, '#0a1208', .18); } };
  const TREE = ['..ggg..', '.gLgLg.', 'gLgggLg', 'ggLgggg', 'dgggggd', '.ddgdd.', '...t...', '...t...'], TREEP = { g: '#2f5a35', L: '#4f8a52', d: '#22432a', t: '#5a3d22' };
  const PINE = ['...g...', '..ggg..', '..gLg..', '.ggggg.', '.gLgLg.', 'ggggggg', '...t...'], PINEP = { g: '#2a4a35', L: '#e6ebf3', t: '#4a3420' };
  const DEAD = ['.o..o.', '..oo..', 'o.oo.o', '.oooo.', '..oo..', '..oo..', '..oo..', '.oooo.'];
  const CACT = ['..c..', 'c.cd.', 'c.cd.', 'ccccd', '..cd.', '..cd.', '..cd.'], CACTP = { c: '#6f9a4a', d: '#45703d' };
  const CASTLE = ['.....p.....', '.....pFF...', '.....pF....', '.....p.....', '....oRo....', '...oRrRo...', '..o.o.o.o..', '..sssssss..', '..sSssSSs..', '..sssssss..', '..ssDDDss..', '..ssDDDss..', '..ooooooo..'];
  const FLAGS = ['p..', 'pFF', 'pF.', 'p..'];
  const BOAT = ['....w....', '....ww...', '....www..', '....wwww.', '....p....', 'bbbbbbbbb', '.bbbbbbb.'];

  const things = [];   // static upright objects: { x, by, draw(c) }
  const th = (px_, py_, fn) => { const sy = py_ + OFF - hAt(px_, py_); things.push({ x: px_, by: sy, draw: c => fn(c, px_, sy) }); };
  // forest, cacti, dead trees, reeds
  for (let y = 6; y < H - 6; y += 6) for (let x = 4; x < W - 8; x += 6) {
    const jx = x + Math.floor(rnd(x, y, 21) * 4) - 2, jy = y + Math.floor(rnd(x, y, 22) * 3) - 1, bx = jx + 3, by = jy + 7;
    if (!inB(bx, by)) continue; const i = I(bx, by);
    if (!land[i] || cust[i] || toWater[i] < 4 || deck[i]) continue;
    let dW = 99; for (const [wx, wy] of WP) dW = Math.min(dW, Math.hypot(bx - wx, by - wy)); if (dW < 11) continue;
    let blk = false; for (let dy = -3; dy <= 3 && !blk; dy++) for (let dx = -4; dx <= 4; dx++) if (inB(bx + dx, by + dy) && road[I(bx + dx, by + dy)]) { blk = true; break; } if (blk) continue;
    const e = hr[i] - 8, sw = inCircle(bx, by, 30, 126, 22), de = inCircle(bx, by, 170, 116, 27);
    if (sw) { if (rnd(x, y, 31) > .45 || fbm(bx, by) > .55) continue; th(bx, by, (c, px_, sy) => { shadow(c, px_, sy, 2); c.draw(DEAD, { o: '#4b4236' }, px_ - 3, sy - 7); }); continue; }
    if (de) { if (rnd(x, y, 32) > .3) continue; th(bx, by, (c, px_, sy) => { shadow(c, px_, sy, 2); c.draw(CACT, CACTP, px_ - 2, sy - 6); }); continue; }
    if (e > 9) continue;
    if (e > 2.5) { if (rnd(x, y, 33) > .55) continue; th(bx, by, (c, px_, sy) => { shadow(c, px_, sy, 3); c.draw(PINE, { ...PINEP, L: e > 5 ? '#e6ebf3' : '#4f8a52' }, px_ - 3, sy - 6); }); continue; }
    if (vn(jx / 11 + 40, jy / 11 + 40, 77) < .58) continue;
    th(bx, by, (c, px_, sy) => { shadow(c, px_, sy, 3); c.draw(TREE, TREEP, px_ - 3, sy - 7); });
  }
  for (let k = 0; k < 70; k++) { const x = 8 + Math.floor(rnd(k, 1, 7) * 40), y = 108 + Math.floor(rnd(k, 2, 7) * 34); if (!inB(x, y) || !land[I(x, y)] || road[I(x, y)] || !inCircle(x, y, 30, 126, 19)) continue; th(x, y, (c, px_, sy) => { c.px(px_, sy, '#7a9a5a'); c.px(px_, sy - 1, '#7a9a5a'); c.px(px_, sy - 2, '#93b06a'); if (k % 3 === 0) c.px(px_ + 1, sy - 2, '#93b06a'); }); }
  for (let k = 0; k < 26; k++) { const x = Math.floor(rnd(k, 5, 9) * W), y = 14 + Math.floor(rnd(k, 6, 9) * 150); if (!inB(x, y) || !land[I(x, y)] || road[I(x, y)] || cust[I(x, y)] || hr[I(x, y)] > 7 || toWater[I(x, y)] < 3) continue; th(x, y, (c, px_, sy) => { c.px(px_, sy, '#c25858'); c.px(px_, sy + 1, '#e6dccb'); }); }

  // ----- the dojo -----
  const drawDojo = (c, x, b) => {
    shadow(c, x, b + 1, 13);
    for (let k = 0; k < 3; k++) { const hw = 12 - k; for (let dx = -hw; dx <= hw; dx++) c.px(x + dx, b - k, k === 2 ? (dx < 0 ? '#b9bdd0' : '#9096ad') : k === 1 ? (dx < 0 ? '#8a8fa6' : '#6f7488') : '#4b4f62'); }
    for (let dx = -3; dx <= 3; dx++) { c.px(x + dx, b + 1, '#8a8fa6'); c.px(x + dx, b, '#c9cee0'); c.px(x + dx, b - 1, dx < 0 ? '#dfe3ee' : '#c9cee0'); }
    const wallTop = b - 3, wallH = 6;
    for (let yy = 0; yy < wallH; yy++) for (let xx = -8; xx <= 8; xx++) {
      const Y = wallTop - yy, ax = Math.abs(xx); let col_;
      if (ax <= 2) col_ = yy >= 5 ? '#3a2516' : yy === 0 ? '#ffd86b' : yy === 1 ? '#ffb347' : '#6a3a1a';
      else if (ax === 3 || ax === 8) col_ = xx < 0 ? '#c2463f' : '#8e2f2a';
      else col_ = (yy % 3 === 1 ? (xx < 0 ? '#c9ae78' : '#a58d5c') : (xx < 0 ? '#efe7d4' : '#cdbfa4'));
      if (ax >= 4 && ax <= 7 && ax % 2 === 0 && yy > 0 && yy < 5) col_ = xx < 0 ? '#d8c9a6' : '#b4a583';
      c.px(x + xx, Y, col_);
    }
    const roof = (cx, ry, hw, rows, tips) => {
      for (let r = 0; r < rows; r++) { const span = hw + rows - 1 - r; for (let xx = -span; xx <= span; xx++) { const tip = tips && Math.abs(xx) >= span - 1 && r < 2 ? -1 : 0, t = (xx + span) / (2 * span); c.px(cx + xx, ry - r + tip, r === 0 ? '#2a1a14' : r % 2 ? (t < .45 ? '#4a5a7a' : '#34405a') : (t < .45 ? '#5d6f94' : '#3e4a66')); } }
      for (let xx = -hw + 1; xx <= hw - 1; xx++) c.px(cx + xx, ry - rows, '#c79f4a');
    };
    const ry = wallTop - wallH; roof(x, ry, 8, 5, true);
    for (let yy = 0; yy < 3; yy++) for (let xx = -4; xx <= 4; xx++) { const Y = ry - 6 - yy, ax = Math.abs(xx); c.px(x + xx, Y, ax === 4 ? (xx < 0 ? '#c2463f' : '#8e2f2a') : (ax <= 1 && yy === 1) ? '#c2463f' : (xx < 0 ? '#efe7d4' : '#cdbfa4')); }
    roof(x, ry - 9, 4, 4, true);
    for (let k = 0; k < 6; k++) c.px(x, ry - 14 - k, k % 3 === 1 ? '#ffe08a' : '#c79f4a'); c.px(x, ry - 20, '#fff3c4');
    for (const s of [-1, 1]) { c.px(x + s * 12, ry - 1, '#c79f4a'); c.px(x + s * 12, ry + 1, '#2a1a10'); c.px(x + s * 12, ry + 2, '#ffb347'); }
  };
  const drawTorii = (c, x, b) => {
    shadow(c, x, b + 1, 7);
    for (const s of [-1, 1]) for (let k = 0; k < 11; k++) { c.px(x + s * 5 - 1, b - k, '#d9513f'); c.px(x + s * 5, b - k, '#8e2f2a'); }
    for (const s of [-1, 1]) { c.px(x + s * 5 - 1, b + 0, '#5b5f74'); c.px(x + s * 5, b, '#4b4f62'); }
    for (let dx = -8; dx <= 8; dx++) { c.px(x + dx, b - 11, '#2a1a24'); c.px(x + dx, b - 10, Math.abs(dx) > 6 ? '#2a1a24' : '#d9513f'); if (Math.abs(dx) >= 7) c.px(x + dx, b - 12, '#2a1a24'); }
    for (let dx = -6; dx <= 6; dx++) c.px(x + dx, b - 7, dx < 0 ? '#d9513f' : '#8e2f2a');
    c.px(x, b - 9, '#e8b84a'); c.px(x, b - 8, '#e8b84a');
  };
  const toro = (c, x, b) => { shadow(c, x, b + 1, 2); c.draw(['..c..', '.ccc.', '.cfc.', '.ccc.', '..d..', '.ddd.'], { c: '#a3a9bf', d: '#6f7488', f: '#ffb347' }, x - 2, b - 5); };
  const canopy = (c, cx, cy, rx, ry, ramp, seed) => { for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) { const e = (x / rx) ** 2 + (y / ry) ** 2 + (rnd(cx + x, cy + y, seed) - .5) * .25; if (e > 1) continue; const lightv = -(x / rx * .5 + y / ry * .8) + (rnd(cx + x, cy + y, seed + 1) - .5) * .5; c.px(cx + x, cy + y, lightv > .5 ? ramp[0] : lightv > 0 ? ramp[1] : lightv > -.5 ? ramp[2] : ramp[3]); } };
  const sakura = (c, x, b) => { shadow(c, x, b + 1, 6); for (let k = 0; k < 6; k++) { c.px(x, b - k, '#4a3420'); if (k > 1) c.px(x + 1, b - k, '#2e2014'); } c.px(x - 1, b, '#4a3420'); c.px(x + 1, b, '#2e2014');
    canopy(c, x - 4, b - 9, 5, 4, ['#f4cfdb', '#e3a9bd', '#c98098', '#a86078'], 61); canopy(c, x + 4, b - 8, 5, 4, ['#f4cfdb', '#e3a9bd', '#c98098', '#a86078'], 62); canopy(c, x, b - 12, 5, 4, ['#f9dfe7', '#ecb7c8', '#d390a8', '#b06a82'], 63); };
  const bonsai = (c, x, b) => { shadow(c, x, b + 1, 4); for (let k = 0; k < 5; k++) { c.px(x + (k > 2 ? -1 : 0), b - k, '#4a3420'); } for (const [dx, dy, w] of [[-1, 6, 4], [2, 4, 4], [-2, 2, 3]]) { for (let xx = -w; xx <= w; xx++) { c.px(x + dx + xx, b - dy, xx < 0 ? '#3f6a37' : '#2a4a35'); c.px(x + dx + xx, b - dy - 1, xx < -1 ? '#6f9a4a' : '#45703d'); if (Math.abs(xx) < w - 1) c.px(x + dx + xx, b - dy - 2, '#6f9a4a'); } } };
  const rock = (c, x, b, w = 3) => { for (let k = 0; k < w; k++) { c.px(x + k, b, '#4b4f62'); c.px(x + k, b - 1, k === 0 ? '#9096ad' : '#6f7488'); } for (let k = 1; k < w - 1; k++) c.px(x + k, b - 2, '#b9bdd0'); };
  const dojoFlames = [];
  // place the dojo objects
  th(CUSTOM[0], CUSTOM[1] - 1, (c, px_, sy) => drawDojo(c, px_, sy));
  th(247, 147, (c, px_, sy) => drawTorii(c, px_, sy));
  [[CUSTOM[0] - 11, CUSTOM[1] + 2], [CUSTOM[0] + 11, CUSTOM[1] + 2]].forEach(([x, y]) => th(x, y, (c, px_, sy) => { toro(c, px_, sy); dojoFlames.push([px_, sy - 3]); }));
  th(272, 146, (c, px_, sy) => sakura(c, px_, sy));
  th(250, 153, (c, px_, sy) => bonsai(c, px_, sy));
  th(268, 154, (c, px_, sy) => bonsai(c, px_, sy));
  th(252, 142, (c, px_, sy) => rock(c, px_, sy, 4)); th(274, 152, (c, px_, sy) => rock(c, px_, sy, 3));
  // skerries off the dojo island
  [[240, 156], [281, 156], [237, 133]].forEach(([x, y]) => { if (inB(x, y) && !land[I(x, y)]) things.push({ x, by: y + OFF, draw: c => { rock(c, x, y + OFF, 3); c.blend(x - 1, y + OFF + 1, '#a9cfe3', .5); c.blend(x + 3, y + OFF + 1, '#a9cfe3', .5); } }); });

  // ---------- composition ----------
  const xy = ALLP.map(([x, y]) => [x, y + OFF - hAt(x, y)]);
  function composeStatic(states) {
    const buf = new Uint8ClampedArray(staticBase), c = makeC(buf);
    const list = things.slice();
    WP.forEach(([x, y], i) => {
      const st = states[i], by = y + OFF - hAt(x, y);
      list.push({ x, by, draw: cc => {
        const roof = st === 'done' ? ['#e0b24a', '#a87d22'] : st === 'cur' ? ['#d9513f', '#8e2f2a'] : ['#c4584a', '#7e2f2a'];
        const flag = st === 'done' ? '#ffd86b' : st === 'cur' ? '#ff9a5a' : '#e0a060';
        shadow(cc, x + 1, by, 6);
        cc.draw(CASTLE, { p: '#2a1a10', F: flag, R: roof[0], r: roof[1], o: '#5b5f74', s: '#a3a9bf', S: '#1a1d2c', D: '#3a2516' }, x - 5, by - 12);
        if (st === 'done') cc.draw(FLAGS, { p: '#2a1a10', F: '#ffd86b' }, x + 6, by - 14);
      } });
    });
    list.sort((a, b) => a.by - b.by).forEach(t => t.draw(c));
    return buf;
  }
  function animate(buf, t) {
    const c = makeC(buf);
    for (let k = 0; k < sparkles.length; k++) { const i = sparkles[k], x = i % W, y = (i / W) | 0; if ((x * 7 + y * 13 + t * 5) % 97 === 0 && buf[i * 4 + 2] < 130) { const j = i * 4; buf[j] = 70; buf[j + 1] = 120; buf[j + 2] = 160; } }
    const bob = Math.round(Math.sin(t / 4)); c.draw(BOAT, { w: '#e6ebf3', p: '#2a1a10', b: '#6b4a2a' }, 262, 94 + OFF + bob);
    for (let dx = 0; dx < 9; dx++) c.blend(262 + dx, 94 + OFF + 7, '#a9cfe3', .5);
    dojoFlames.forEach(([x, y], k) => { const f = (t + k * 2) % 3; c.px(x, y, f ? '#ffb347' : '#ffd86b'); c.px(x, y - 1, f === 2 ? '#ff7a3a' : '#ffb347'); c.blend(x - 2, y, '#ffb347', .25); c.blend(x + 2, y, '#ffb347', .25); });
    for (let k = 0; k < 3; k++) { const gx = (t * (.6 + k * .2) + k * 120) % (W + 20) - 10, gy = 5 + k * 4 + Math.sin((t + k * 9) / 5) * 2, fl = (t + k * 3) % 4 < 2; c.px(gx, gy, '#e6ebf3'); c.px(gx - 1, gy + (fl ? -1 : 1), '#e6ebf3'); c.px(gx + 1, gy + (fl ? -1 : 1), '#e6ebf3'); }
  }
  return { W, H, GH, OFF, xy, composeStatic, animate, hAt, chain, spur, hub, widx, NAMES, WP, CUSTOM };
}

// ===================== the renderer =====================
function renderOverworld34(host, { worlds, onPick, heroWorld = 0, heroFrames, onCustom }) {
  const M = MODEL34, W = M.W, GH = M.GH;
  if (host._ow34stop) host._ow34stop();
  ensureStyle34();
  host.innerHTML = ''; host.classList.add('ow34-frame');
  const timers = new Set(); const every = (ms, fn) => { const id = setInterval(fn, ms); timers.add(id); return id; };
  const stopT = id => { clearInterval(id); timers.delete(id); };
  let ro = null;
  const stop = () => { timers.forEach(clearInterval); timers.clear(); if (ro) { ro.disconnect(); ro = null; } };
  host._ow34stop = stop;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = GH; host.appendChild(cv);
  const ctx = cv.getContext('2d');
  const STATE = i => worlds[i].done ? 'done' : worlds[i].current ? 'cur' : 'open';
  const states = worlds.map((_, i) => STATE(i));
  const frame = new ImageData(W, GH), baseBuf = M.composeStatic(states);
  let t = 0; const tick = () => { frame.data.set(baseBuf); M.animate(frame.data, t++); ctx.putImageData(frame, 0, 0); }; tick(); every(160, tick);

  // plaques + hotspots (all % of the frame)
  const pct = ([x, y]) => [x / W * 100, y / GH * 100];
  const plaques = [];
  for (let i = 0; i < 19; i++) {
    const [lx, ly] = pct(M.xy[i]), dojo = i === 18, nm = dojo ? 'Custom Dojo' : (worlds[i].name || M.NAMES[i]);
    const p = document.createElement('div'); p.className = 'ow34-plaque ' + (dojo ? 'dojo' : states[i]);
    p.textContent = nm + (!dojo && states[i] === 'done' ? ' ★' : ''); p.style.left = lx + '%'; p.style.top = ly + ((dojo ? 9 : 2) / GH * 100) + '%'; host.appendChild(p); plaques.push(p);
    const hs = document.createElement('div'); hs.className = 'ow34-hot'; hs.title = nm; Object.assign(hs.style, { left: lx + '%', top: (M.xy[i][1] - 4) / GH * 100 + '%' }); hs.onclick = () => go(i); host.appendChild(hs);
  }

  // collision pass: try below the footing, then nudged sideways, then a second row, then above; clamp inside the frame
  function layoutPlaques() {
    const fw = host.clientWidth, fh = host.clientHeight; if (!fw || !fh) return;
    const k = fw / W, placed = [], GAP = 2, order = plaques.map((_, i) => i).sort((a, b) => (b === 18) - (a === 18) || (plaques[b].classList.contains('cur') - plaques[a].classList.contains('cur')) || M.xy[a][1] - M.xy[b][1]);
    const hit = (r) => placed.some(q => r[0] < q[2] + GAP && r[2] > q[0] - GAP && r[1] < q[3] + GAP && r[3] > q[1] - GAP);
    for (const i of order) {
      const p = plaques[i], w = p.offsetWidth, h = p.offsetHeight, ax = M.xy[i][0] * k, ay = M.xy[i][1] * k, base = i === 18 ? 9 * k : 2 * k;
      const cands = []; for (const row of [0, 1, 2]) for (const dx of [0, -.28, .28, -.56, .56, -.84, .84]) cands.push([dx * w, base + row * (h + 1)]);
      for (const dx of [0, -.4, .4, -.8, .8]) cands.push([dx * w, -h - 12 * k]);
      let best = null;
      for (const [dx, dy] of cands) {
        let x0 = ax + dx - w / 2, y0 = ay + dy; x0 = Math.max(1, Math.min(fw - w - 1, x0)); y0 = Math.max(1, Math.min(fh - h - 1, y0));
        const r = [x0, y0, x0 + w, y0 + h]; if (!hit(r)) { best = r; break; }
      }
      if (!best) { const x0 = Math.max(1, Math.min(fw - w - 1, ax - w / 2)), y0 = Math.max(1, Math.min(fh - h - 1, ay + base)); best = [x0, y0, x0 + w, y0 + h]; }
      placed.push(best); p.style.left = (best[0] + w / 2) / fw * 100 + '%'; p.style.top = best[1] / fh * 100 + '%';
    }
  }
  layoutPlaques();
  if (typeof ResizeObserver !== 'undefined') { ro = new ResizeObserver(layoutPlaques); ro.observe(host); }

  // hero sprites (placeholder ninja silhouette when no frames given)
  const NJ = ['..oooo..', '.onnnno.', '.orrrrR.', '.oneeno.', '..onno..', '.onnnno.', 'osnggnso', '.onnnno.', '.on..no.', '.oo..oo.'];
  const NJP = { o: '#07060d', n: '#2a2f45', r: '#b23a45', R: '#74222c', e: '#8fe3df', g: '#c79f4a', s: '#d9a983' };
  const njUrl = (rows) => { const cc = document.createElement('canvas'); cc.width = 16; cc.height = 14; const g = cc.getContext('2d'); rows.forEach((r, y) => [...r].forEach((ch, x) => { if (NJP[ch]) { g.fillStyle = NJP[ch]; g.fillRect(x + 4, y + 2, 1, 1); } })); return cc.toDataURL(); };
  const frames = {
    idle: heroFrames && heroFrames.idle && heroFrames.idle.length ? heroFrames.idle : [njUrl(NJ)],
    run: heroFrames && heroFrames.run && heroFrames.run.length ? heroFrames.run : [njUrl(NJ.map((r, y) => y === 8 ? '.on..no.' : y === 9 ? 'oo....oo' : r)), njUrl(NJ.map((r, y) => y === 8 ? '..onno..' : y === 9 ? '..oooo..' : r))],
  };
  const hero = new Image(); hero.className = 'ow34-ninja'; host.appendChild(hero);
  let anim = null; const play = (list, fps) => { if (anim) stopT(anim); let k = 0; hero.src = list[0]; if (list.length > 1) anim = every(1000 / fps, () => { k = (k + 1) % list.length; hero.src = list[k]; }); };
  const place = (x, y, flip) => { const sy = y + M.OFF - M.hAt(x, y); hero.style.left = x / W * 100 + '%'; hero.style.top = (sy - 1) / GH * 100 + '%'; hero.style.transform = `translate(-50%, -92%)${flip ? ' scaleX(-1)' : ''}`; };
  const startAt = i => i === 18 ? { kind: 's', k: M.spur.length - 1 } : { kind: 'c', k: M.widx[i] };
  let st = startAt(heroWorld), mover = null, at = heroWorld;
  const pointOf = s => (s.kind === 'c' ? M.chain : M.spur)[s.k];
  place(...pointOf(st)); play(frames.idle, 6);

  function pathTo(from, target) {
    const tgt = startAt(target), out = [];
    const walk = (arr, kind, a, b) => { const dir = b >= a ? 1 : -1; for (let k = a + dir; dir > 0 ? k <= b : k >= b; k += dir) out.push({ p: arr[k], kind, k }); };
    if (from.kind === 'c' && tgt.kind === 'c') walk(M.chain, 'c', from.k, tgt.k);
    else if (from.kind === 'c') { walk(M.chain, 'c', from.k, M.hub); walk(M.spur, 's', 0, tgt.k); }
    else if (tgt.kind === 's') walk(M.spur, 's', from.k, tgt.k);
    else { walk(M.spur, 's', from.k, 0); walk(M.chain, 'c', M.hub, tgt.k); }
    return out;
  }
  const arrive = i => { at = i; if (i === 18) onCustom && onCustom(); else onPick && onPick(i); };
  function go(i) {
    if (mover) { stopT(mover); mover = null; }
    const path = pathTo(st, i);
    if (!path.length) { place(...pointOf(st)); play(frames.idle, 6); return arrive(i); }
    const step = Math.max(3, Math.ceil(path.length / 48)); let k = -1; // any trip takes at most ~0.8s
    play(frames.run, 16);
    mover = every(16, () => {
      k += step;
      if (k >= path.length - 1) { k = path.length - 1; const last = path[k]; st = { kind: last.kind, k: last.k }; stopT(mover); mover = null; place(...last.p); play(frames.idle, 6); arrive(i); return; }
      const cur = path[k], nxt = path[Math.min(path.length - 1, k + 1)]; st = { kind: cur.kind, k: cur.k }; place(...cur.p, nxt.p[0] < cur.p[0]);
    });
  }
  return { go, stop };
}


return { renderOverworld34, WORLD_XY_34, OW34_SIZE };
})();

  // the ninja wears the robe: it keeps the silhouette and changes the scarf/belt colour
  const NINJA_SIZE = N.STYLES.C.size;
  const cache = {};
  const memo = (key, make) => cache[key] || (cache[key] = make());
  const ninja = (mode = 'idle', robe = 'midnight') => memo(`ninja:${mode}:${robe}`, () => GEAR.frames(GEAR.styleFor(robe), mode, mode === 'slash' ? 10 : 8));
  const mapNinja = (mode = 'idle', robe = 'midnight') => memo(`mapninja:${mode}:${robe}`, () => GEAR.frames(GEAR.styleFor(robe), mode, 8, [NINJA_SIZE[0] / 2, NINJA_SIZE[1] / 2], .5));
  const attackFrames = (weapon = 'fists', robe = 'midnight') => memo(`atk:${weapon}:${robe}`, () => GEAR.ninjaAttackFrames(weapon, 12, robe));
  const { WEAPONS, ROBES } = GEAR;
  const weaponIcon = id => GEAR.weaponIconDataURL(WEAPONS.find(w => w.id === id) || WEAPONS[0]);

  // monsters: one boss and one minion per world
  const rigOf = kind => BOSSES.BOSS_RIGS[kind] || BOSSES.MINION_RIGS[kind] || BOSSES.BOSS_RIGS.frog;
  const monster = (kind, mode = 'idle') => memo(`m:${kind}:${mode}`, () => BOSSES.frames(rigOf(kind), mode === 'attack' ? 12 : 10, mode === 'attack'));
  const monsterSize = kind => { const r = rigOf(kind); return [r.w, r.h]; };
  const isBossKind = kind => !!BOSSES.BOSS_RIGS[kind];
  const monsterName = kind => BOSSES.BOSS_NAMES[kind] || BOSSES.MINION_NAMES[kind] || 'Monster';
  const monsterAttackName = kind => BOSSES.ATTACK_NAMES[kind] || BOSSES.MINION_ATTACKS[kind] || '';
  // custom stages borrow the world that matches their difficulty
  const worldForDifficulty = d => [2, 5, 9, 13, 17][Math.max(1, Math.min(5, d || 2)) - 1];
  const foeFor = (week, boss = false) => { const w = Math.max(1, Math.min(18, week | 0 || 1)); return boss ? BOSSES.WORLD_BOSSES[w] : BOSSES.WORLD_MINIONS[w]; };
  // a sprite scale that keeps any foe inside a box of maxH px (never above cap)
  const foeScale = (kind, maxH, cap) => Math.min(cap, maxH / monsterSize(kind)[1]);

  // play a frame list into an <img>; loop or run once then call onEnd
  function play(img, list, fps, { loop = true, onEnd } = {}) {
    if (img._t) stop(img._t);
    let i = 0; img.src = list[0];
    img._t = every(1000 / fps, () => { i++; if (i >= list.length) { if (!loop) { stop(img._t); img._t = null; onEnd && onEnd(); return; } i = 0; } img.src = list[i]; });
  }
  function spriteImg(list, w, h, scale, fps) { const img = new Image(); img.width = w * scale; img.height = h * scale; img.className = 'px-sprite'; play(img, list, fps); return img; }

  // ======================= 3/4 world maps =======================
  const WM = (() => {
  const W = 384, H = 176, SC = 3;
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const rnd = (ix, iy, s) => { let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  const vn = (x, y, s) => { const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy); const a = rnd(ix, iy, s), b = rnd(ix + 1, iy, s), c = rnd(ix, iy + 1, s), d = rnd(ix + 1, iy + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  const fbm = (x, y, s) => vn(x / 30, y / 30, s) * .55 + vn(x / 13, y / 13, s + 1) * .3 + vn(x / 5, y / 5, s + 2) * .15;
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

  function makeCanvas(img) {
    const IW = img.width, IH = img.height;
    const px = (x, y, c) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= IW || y >= IH) return; if (typeof c === 'string') c = hex(c); const i = (y * IW + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
    const get = (x, y) => { const i = ((y | 0) * IW + (x | 0)) * 4; return [img.data[i], img.data[i + 1], img.data[i + 2]]; };
    const blend = (x, y, c, t) => { if (x < 0 || y < 0 || x >= IW || y >= IH) return; px(x, y, mix(get(x, y), typeof c === 'string' ? hex(c) : c, t)); };
    const draw = (rows, pal, ox, oy, dim = 0) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (!pal[ch]) return; let c = hex(pal[ch]); if (dim) c = mix(c, [26, 29, 44], dim); px(ox + x, oy + y, c); }));
    return { px, get, blend, draw };
  }
  const curvePts = (a, b, bend = .18, ctrl) => { const c = ctrl || [(a[0] + b[0]) / 2 + (a[1] - b[1]) * bend, (a[1] + b[1]) / 2 + (b[0] - a[0]) * bend]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3); const out = []; for (let k = 0; k <= n; k++) { const t = k / n; out.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]); } return out; };
  // Winding road: between each pair of stages add meandering waypoints (alternating switchbacks plus noise),
  // then run a Catmull-Rom spline through everything so it bends smoothly.
  function windingPoints(stages, seed, wiggle = .5) {
    const pts = [stages[0]];
    for (let i = 1; i < stages.length; i++) {
      const [ax, ay] = stages[i - 1], [bx, by] = stages[i];
      const len = Math.hypot(bx - ax, by - ay), nx = -(by - ay) / len, ny = (bx - ax) / len;
      const n = Math.max(2, Math.round(len / 22));
      for (let k = 1; k <= n; k++) {
        const t = k / (n + 1), side = k % 2 ? 1 : -1;
        const off = (side * .55 + (vn(k * 1.3, i * 3.1, seed) - .5)) * Math.min(26, len * wiggle * .5);
        pts.push([ax + (bx - ax) * t + nx * off, ay + (by - ay) * t + ny * off]);
      }
      pts.push(stages[i]);
    }
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
      const steps = Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 3);
      for (let k = 0; k <= steps; k++) {
        const t = k / steps, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map(j => .5 * (2 * p1[j] + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3)));
      }
    }
    return out.map(([x, y]) => [Math.max(3, Math.min(W - 4, x)), Math.max(3, Math.min(H - 4, y))]);
  }
  function roadMask(stages, seed, wiggle) {
    const m = new Uint8Array(W * H);
    for (const [x, y] of windingPoints(stages, seed, wiggle)) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = Math.round(x) + dx, Y = Math.round(y) + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) m[Y * W + X] = 1; }
    return m;
  }
  // a sinuous river band: returns distance from the river centre line (in px)
  const riverDist = (x, y, y0, amp, period, s) => Math.abs(y - (y0 + Math.sin(x / period) * amp + (vn(x / 25, 0, s) - .5) * amp));
  const near = (x, y, pts, r) => pts.some(([a, b]) => Math.hypot(x - a, y - b) < r);

  // ---------- stage sprites ----------
  const HUT = ['...ttt...', '..ttTtt..', '.ttTTTtt.', 'ttTTtTTtt', '.wwwwwww.', '.wDwwwSw.', '.wDwwwww.', '.ooooooo.'];
  const HUTP = { t: '#7a5a32', T: '#b08d55', w: '#6b5a44', D: '#2a1a10', S: '#ffd86b', o: '#2a2418' };
  const TOWER = ['.o.o.o.', '.sssss.', '.sSsss.', '..sss..', '..sWs..', '..sSs..', '..sss..', '..sWs..', '..sss..', '.sssss.', '.sDDDs.', '.ooooo.'];
  const TOWERP = { s: '#a3a9bf', S: '#c9cee0', o: '#4b4f62', W: '#ffd86b', D: '#3a2516' };
  const SHRINE = ['RRRRRRRRR', '.rrrrrrr.', '..p...p..', '..p.L.p..', '..p.l.p..', '..p...p..', '.sssssss.', 'sssssssss'];
  const SHRINEP = { R: '#c2463f', r: '#74222c', p: '#74222c', L: '#ffd86b', l: '#a3a9bf', s: '#8a8fa6' };
  const OBELISK = ['..c..', '.cCc.', '.cCc.', '.cCc.', 'cCCCc', 'cCcCc', '.cCc.', '.cCc.', '.cCc.', '.kCk.', 'kkkkk'];
  const OBELISKP = { k: '#2a2238', c: '#4fb8b0', C: '#b9fff8' };
  const FLAG = ['p..', 'pFF', 'pF.', 'p..'];
  const NJ = ['..oooo..', '.onnnno.', '.orrrrR.', '.oneeno.', '..onno..', '.onnnno.', 'osnggnso', '.onnnno.', '.on..no.', '.oo..oo.'];
  const NJP = { o: '#07060d', n: '#2a2f45', r: '#b23a45', R: '#74222c', e: '#8fe3df', g: '#c79f4a', s: '#d9a983' };

  // ---------- architecture helpers for boss lairs (lit from the top-left) ----------
  const STONE = ['#dfe3ee', '#bcc1d3', '#9096ad', '#62667e'], MORTAR = '#565a70', SLATE_OUT = '#26283a';
  const ROOF_RED = ['#ee7468', '#cc4a42', '#962f2c', '#5e1c1c'];
  // brick face: left part lit, right part in shade; mortar courses every 3px, staggered joints
  function brickFace(c, x0, y0, w, h, ramp = STONE, litFrac = .55) {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const course = Math.floor(y / 3), joint = (x + (course % 2) * 3) % 6 === 0;
      const lit = x < w * litFrac, base = lit ? ramp[1] : ramp[2];
      let col = (y % 3 === 0 || joint) ? (lit ? ramp[2] : MORTAR) : base;
      if (x === 0 || x === w - 1) col = SLATE_OUT;
      if (y === h - 1) col = ramp[3];
      if (lit && y % 3 === 1 && !joint && (x + course) % 7 === 1) col = ramp[0];
      c.px(x0 + x, y0 + y, col);
    }
  }
  // round tower: cylindrical shading across the width, brick courses, outline
  function tower(c, cx, yTop, r, h, ramp = STONE) {
    for (let y = 0; y < h; y++) for (let dx = -r; dx <= r; dx++) {
      const t = (dx + r) / (2 * r), band = t < .22 ? 0 : t < .45 ? 1 : t < .78 ? 2 : 3;
      const course = Math.floor(y / 3), joint = (dx + r + (course % 2) * 2) % 4 === 0 && band < 3;
      let col = ramp[band]; if (y % 3 === 0 || joint) col = band < 2 ? ramp[band + 1] : MORTAR;
      if (Math.abs(dx) === r) col = SLATE_OUT;
      c.px(cx + dx, yTop + y, col);
    }
    for (let dx = -r; dx <= r; dx++) c.px(cx + dx, yTop + h, SLATE_OUT);
  }
  // conical tiled roof
  function cone(c, cx, yBase, r, h, ramp = ROOF_RED) {
    for (let k = 0; k <= h; k++) {
      const y = yBase - h + k, hw = Math.round(r * k / h);
      for (let dx = -hw; dx <= hw; dx++) {
        const t = hw ? (dx + hw) / (2 * hw) : .3, band = t < .3 ? 0 : t < .55 ? 1 : t < .82 ? 2 : 3;
        let col = ramp[band]; if (k % 3 === 2 && band > 0) col = ramp[Math.min(3, band + 1)];
        if (Math.abs(dx) === hw) col = SLATE_OUT;
        c.px(cx + dx, y, col);
      }
    }
    for (let dx = -r - 1; dx <= r + 1; dx++) c.px(cx + dx, yBase + 1, dx < 0 ? ramp[2] : ramp[3]);
  }
  function merlons(c, x0, y, w, ramp = STONE) { for (let x = 0; x < w; x++) { const up = Math.floor(x / 3) % 2 === 0; c.px(x0 + x, y, x < w * .55 ? ramp[1] : ramp[2]); if (up) { c.px(x0 + x, y - 1, x % 3 === 0 ? ramp[0] : x < w * .55 ? ramp[1] : ramp[2]); c.px(x0 + x, y - 2, SLATE_OUT); } else c.px(x0 + x, y - 1, SLATE_OUT); } }
  function flag(c, x, y, col = '#d9513f') { for (let k = 0; k < 7; k++) c.px(x, y - k, '#2a1a10'); for (let k = 0; k < 4; k++) { c.px(x + 1 + k, y - 6, col); c.px(x + 1 + k, y - 5, k < 3 ? col : '#8e2f2a'); if (k < 2) c.px(x + 1 + k, y - 4, '#8e2f2a'); } }
  function slit(c, x, y, lit) { c.px(x, y, '#1a1d2c'); c.px(x, y + 1, lit ? '#ffb347' : '#1a1d2c'); c.px(x, y + 2, lit ? '#ffd86b' : '#1a1d2c'); }
  // rocky mass with directional shading, noise and moss on top
  function rockMass(c, cx, cy, rx, ry, s, ramp = ['#8a9488', '#68745f', '#4a5444', '#2e362b'], moss = ['#7cab64', '#5a8a4a', '#3f6634']) {
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) {
      const e = (x / rx) ** 2 + (y / ry) ** 2 + (vn((cx + x) / 5, (cy + y) / 5, s + 90) - .5) * .35;
      if (e > 1) continue;
      const light = -(x / rx * .55 + y / ry * .85) + (vn((cx + x) / 3, (cy + y) / 3, s + 91) - .5) * .6;
      let col = light > .45 ? ramp[0] : light > 0 ? ramp[1] : light > -.5 ? ramp[2] : ramp[3];
      if (y < -ry * .3 + Math.sin(x / 3) * 2 + (vn((cx + x) / 4, 0, s + 92) - .5) * 6) col = light > .3 ? moss[0] : light > -.2 ? moss[1] : moss[2];
      if (e > .9) col = '#1f251c';
      c.px(cx + x, cy + y, col);
    }
  }
  // ---------- biomes ----------
  const BIOMES = {
    // ---------------- World 1: swamp (epic 1) ----------------
    swamp: {
      seed: 11, stages: [[30,150],[92,128],[150,150],[204,114],[262,136],[330,56]], bends: [.2,-.25,.2,-.2,.15],
      sprite: [HUT, HUTP, 9, 8], road: { core: ['#8a6a3e', '#6e5230'], edge: '#3a2a18', overWater: true },
      isWater(x, y, s) { return riverDist(x, y, 88, 14, 38, s) < 4 || fbm(x * .7, y * .7, s) > .6; },
      wall: '#4a3a2a', bossBox: [36, 22, 18], off: 12,
      height(x, y, s) { if (this.isWater(x, y, s)) return 0; let h = 3 + (fbm(x * .5 + 50, y * .5, s + 40) > .55 ? 4 : 0); return h; },
      terrain(x, y, s) {
        const chk = (x + y) & 1, rd = riverDist(x, y, 88, 14, 38, s);
        if (rd < 4) return rd < 2.6 ? (rd < 1.2 && (x + Math.floor(y / 2)) % 9 === 0 ? '#3b5c50' : '#2b463d') : (chk ? '#4a4030' : '#2b463d');
        const v = fbm(x * .7, y * .7, s);
        if (v > .6) return v > .68 ? '#1f3530' : (rnd(x, y, s + 7) > .965 ? '#5d8a4e' : '#2b463d');
        if (v > .575) return chk ? '#4a4030' : '#2b463d';
        const m = fbm(x + 400, y + 400, s + 3);
        if (m > .66) return chk || m > .7 ? '#4d3f2b' : '#3a5a36';
        const g = fbm(x + 900, y + 900, s + 5);
        return g < .44 ? '#344f31' : g < .56 ? (Math.abs(g - .5) < .015 && chk ? '#3a5a36' : '#3d5d38') : '#486b40';
      },
      decorate(c, s, roads, stages) {
        const DEAD = ['.o..o.', '..oo..', 'o.oo.o', '.oooo.', '..oo..', '..oo..', '..oo..', '.oooo.'];
        for (let k = 0; k < 26; k++) { const x = 8 + Math.floor(rnd(k, 1, s) * 360), y = 8 + Math.floor(rnd(k, 2, s) * 150); if (fbm(x, y, s) > .55 || near(x + 3, y + 4, stages, 14) || roads[(y + 7) * W + x + 3]) continue; c.draw(DEAD, { o: '#4b4236' }, x, y); }
        for (let k = 0; k < 160; k++) { const x = Math.floor(rnd(k, 3, s) * W), y = Math.floor(rnd(k, 4, s) * H), v = fbm(x, y, s); if (v > .54 && v < .6 && !roads[y * W + x]) { c.px(x, y, '#7a9a5a'); c.px(x, y - 1, '#7a9a5a'); if (k % 3 === 0) c.px(x + 1, y - 2, '#93b06a'); } }
        for (let k = 0; k < 30; k++) { const x = Math.floor(rnd(k, 5, s) * W), y = Math.floor(rnd(k, 6, s) * H); if (!this.isWater(x, y, s) && !roads[y * W + x]) { c.px(x, y, '#c25858'); c.px(x, y + 1, '#e6dccb'); } }
        // giant lily pads with flowers on open water
        const PAD = ['.ggg.', 'gGgg.', 'gggGg', '.gggg', '..gg.'];
        for (let k = 0; k < 60; k++) { const x = Math.floor(rnd(k, 8, s) * W), y = Math.floor(rnd(k, 9, s) * H); if (!this.isWater(x, y, s) || !this.isWater(x + 4, y + 4, s) || roads[y * W + x]) continue; c.draw(PAD, { g: '#4f7a46', G: '#6f9a5a' }, x, y); if (k % 3 === 0) { c.px(x + 2, y + 1, '#f2a3c4'); c.px(x + 2, y + 2, '#ffe1ec'); } }
        // sunken ruins: broken pillars and a half-drowned arch
        const RUIN = ['ooooooooo', 'oSssssSso', 'oso...oso', 'oso...oso', 'oso...oso', 'oso...oso'];
        c.draw(RUIN, { o: '#3a4438', s: '#7b8578', S: '#a3ab98' }, 226, 74);
        [[200, 62, 7], [252, 96, 5], [120, 66, 6], [178, 34, 4]].forEach(([x, y, h]) => { for (let k = 0; k < h; k++) { c.px(x, y - k, k === h - 1 ? '#a3ab98' : '#7b8578'); c.px(x + 1, y - k, '#4e5a4a'); } c.px(x + 2, y, '#4e5a4a'); });
        // a stilt hut on the river
        c.draw(['.ttt.', 'tTTTt', '.www.', '.wDw.', '.p.p.', '.p.p.'], { t: '#7a5a32', T: '#b08d55', w: '#6b5a44', D: '#2a1a10', p: '#4b4236' }, 66, 82);
      },
      boss(c, x, y, t) {
        // the hydra's den: a mossy rock outcrop with a fanged cave mouth, eyes glinting in the dark
        rockMass(c, x, y - 2, 34, 20, this.seed);
        rockMass(c, x - 24, y + 8, 12, 7, this.seed + 3); rockMass(c, x + 26, y + 9, 10, 6, this.seed + 4);
        // cave mouth: an arch, wider at the base, graded dark inside
        for (let yy = -9; yy <= 10; yy++) { const hw = Math.round(11 * Math.sqrt(Math.max(0, 1 - ((yy - 10) / 20) ** 2))); for (let xx = -hw; xx <= hw; xx++) c.px(x + xx, y + yy, yy < -4 ? '#121612' : yy < 3 ? '#0b0e0b' : '#060806'); c.px(x - hw - 1, y + yy, '#2e362b'); c.px(x + hw + 1, y + yy, '#1f251c'); }
        // rock fangs hanging over the mouth
        [[-8, 4], [-4, 6], [0, 3], [4, 5], [8, 4]].forEach(([dx, len]) => { for (let k = 0; k < len; k++) { const w = Math.max(0, 1 - Math.floor(k / 2)); for (let xx = -w; xx <= w; xx++) c.px(x + dx + xx, y - 9 + k, k === len - 1 ? '#9aa196' : '#68745f'); } });
        // three pairs of eyes: the hydra's heads
        [[-6, 1], [1, -2], [6, 2]].forEach(([dx, dy]) => { c.px(x + dx, y + dy, '#ffd86b'); c.px(x + dx + 2, y + dy, '#ffd86b'); c.px(x + dx, y + dy + 1, '#b56a18'); c.px(x + dx + 2, y + dy + 1, '#b56a18'); });
        // vines over the lip
        [-16, -11, 9, 14, 19].forEach((dx, i) => { const len = 4 + (i * 3) % 6; for (let k = 0; k < len; k++) c.px(x + dx + (k % 3 === 2 ? 1 : 0), y - 12 + k, k % 2 ? '#3f6634' : '#5a8a4a'); });
        // bones and a skull at the threshold
        const SKULL = ['.ooo.', 'oeoeo', 'ooooo', '.o.o.']; c.draw(SKULL, { o: '#e6dccb', e: '#1a1410' }, x - 18, y + 10);
        [[12, 13], [16, 12], [-10, 14]].forEach(([dx, dy]) => { for (let k = 0; k < 4; k++) c.px(x + dx + k, y + dy + (k === 0 || k === 3 ? -1 : 0), '#d8cfb6'); });
      },
      animate(c, t, s) { // fireflies + bubbling pools
        for (let k = 0; k < 40; k++) { if (((t + k * 3) % 9) > 4) continue; const x = Math.floor(rnd(k, 50, s) * W + Math.sin((t + k) / 3) * 2), y = Math.floor(rnd(k, 51, s) * H + Math.cos((t + k) / 4) * 2); c.px(x, y, '#ffe98a'); c.blend(x + 1, y, '#ffe98a', .35); c.blend(x - 1, y, '#ffe98a', .35); }
        for (let k = 0; k < 25; k++) { const x = Math.floor(rnd(k, 60, s) * W), y = Math.floor(rnd(k, 61, s) * H); if (fbm(x, y, s) > .63 && (t + k) % 6 < 2) c.px(x, y, '#6f9a86'); }
      },
    },

    // ---------------- World 6: fortress (epic 2-3) ----------------
    fortress: {
      seed: 66, stages: [[28,152],[86,140],[140,154],[176,118],[228,104],[300,64]], bends: [-.2,.2,-.25,.15,.1],
      sprite: [TOWER, TOWERP, 7, 12], road: { core: ['#b0b0bc', '#8e8ea0'], edge: '#4b4f62', overWater: true, water: ['#8a6a3e', '#5e4428'] },
      center: [300, 66],
      terrain(x, y, s) {
        const [cx, cy] = this.center, d = Math.hypot((x - cx) * 1.15, y - cy), chk = (x + y) & 1;
        if (d < 40) return chk ? '#9a9aa8' : '#8e8ea0';                       // courtyard
        if (d < 45) { const a = Math.atan2(y - cy, x - cx); return d > 43.5 ? (Math.floor(a * 30) & 1 ? '#c9cee0' : '#5b5f74') : d > 41 ? '#a3a9bf' : '#6f7488'; } // wall + crenellations
        if (d < 52) return d < 46 ? '#2a2f3d' : (chk && d > 51 ? '#a9cfe3' : '#2c5878'); // moat
        const rd = riverDist(x, y, 100, 16, 42, s);
        if (rd < 4.5 && d > 56) return rd > 3.6 ? (chk ? '#a9cfe3' : '#2c5878') : (x + Math.floor(y / 2)) % 11 === 0 ? '#3f74a0' : '#2c5878';
        if (x > 8 && x < 128 && y > 14 && y < 72) { // patchwork farm fields with hedges
          const fx = Math.floor((x - 8) / 30), fy = Math.floor((y - 14) / 20), lx = (x - 8) % 30, ly = (y - 14) % 20;
          if (lx < 1 || ly < 1) return '#2f5a35';
          const crop = (fx + fy * 2) % 3;
          return crop === 0 ? (ly % 3 === 0 ? '#8a7a3a' : '#b8a254') : crop === 1 ? (ly % 3 === 0 ? '#3f6a37' : '#6f9a4a') : (lx % 4 === 0 ? '#6b4a2a' : '#8a6a3e');
        }
        const g = fbm(x + 900, y + 900, s), hill = Math.max(0, 1 - d / 120) * .25;
        const v = g + hill;
        return v < .45 ? '#4f7a46' : v < .6 ? (Math.abs(v - .53) < .012 && chk ? '#5d8a4e' : '#57834b') : v < .7 ? '#679656' : '#74a35f';
      },
      decorate(c, s, roads, stages) {
        const TREE = ['..ggg..', '.gLgLg.', 'gLgggLg', 'ggLgggg', 'dgggggd', '.ddgdd.', '...t...', '...t...'];
        for (let y = 6; y < H - 6; y += 7) for (let x = 4; x < W - 8; x += 7) { const jx = x + Math.floor(rnd(x, y, s) * 4), jy = y + Math.floor(rnd(x, y, s + 1) * 3); if (Math.hypot((jx - this.center[0]) * 1.15, jy - this.center[1]) < 58 || vn(jx / 12, jy / 12, s + 9) < .55 || near(jx + 3, jy + 4, stages, 12)) continue; let blk = false; for (let dy = -1; dy < 10 && !blk; dy++) for (let dx = -1; dx < 8; dx++) if (roads[(jy + dy) * W + jx + dx]) { blk = true; break; } if (!blk) c.draw(TREE, { g: '#2f5a35', L: '#4f8a52', d: '#22432a', t: '#5a3d22' }, jx, jy); }
        // village houses along the road
        const HOUSE = ['..rrr..', '.rRRRr.', 'rRRRRRr', '.wwwww.', '.wDwSw.', '.wDwww.'];
        [[48, 118], [62, 126], [118, 138], [196, 136], [208, 146], [160, 92]].forEach(([x, y], k) => { if (!roads[(y + 3) * W + x + 3]) c.draw(HOUSE, { r: k % 2 ? '#8e2f2a' : '#6b4a2a', R: k % 2 ? '#c2463f' : '#9a6a3a', w: '#d8cdb4', D: '#3a2516', S: '#ffd86b' }, x, y); });
        // windmill tower (blades animate)
        c.draw(['..oo..', '.osso.', '.osso.', '.osso.', 'osssso', 'osDsso', 'oooooo'], { o: '#4b3a2a', s: '#d8cdb4', D: '#3a2516' }, 145, 74);
        // banners on the wall
        for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, x = this.center[0] + Math.cos(a) * 42 / 1.15, y = this.center[1] + Math.sin(a) * 42; c.px(x, y - 3, '#2a1a10'); c.px(x, y - 2, '#2a1a10'); c.px(x + 1, y - 3, '#c2463f'); c.px(x + 2, y - 3, '#c2463f'); c.px(x + 1, y - 2, '#c2463f'); }
      },
      boss(c, x, y) {
        // the citadel: central keep with a tiled roof, two round towers, curtain wall with an arched gate
        brickFace(c, x - 10, y - 36, 20, 26);                       // keep behind
        cone(c, x, y - 37, 13, 12);                                  // keep roof
        for (let k = 0; k < 5; k++) c.px(x, y - 50 - k, k === 4 ? '#ffe08a' : '#c79f4a'); // finial
        slit(c, x - 5, y - 30, true); slit(c, x + 4, y - 30, false); slit(c, x - 1, y - 24, true);
        for (const s of [-1, 1]) { tower(c, x + s * 20, y - 32, 6, 32); cone(c, x + s * 20, y - 33, 8, 11); flag(c, x + s * 20, y - 45, '#d9513f'); slit(c, x + s * 20 - 1, y - 24, s < 0); slit(c, x + s * 20 - 1, y - 14, true); }
        brickFace(c, x - 15, y - 14, 30, 15);                        // curtain wall
        merlons(c, x - 15, y - 15, 30);
        // arched gate with a portcullis
        for (let yy = -9; yy <= 0; yy++) { const hw = yy < -6 ? Math.round(4 * Math.sqrt(Math.max(0, 1 - ((yy + 6) / 3.2) ** 2))) : 4; for (let xx = -hw; xx <= hw; xx++) c.px(x + xx, y + yy, (xx % 2 === 0 || yy % 3 === 0) && yy > -8 ? '#3e4256' : '#0d0f17'); c.px(x - hw - 1, y + yy, STONE[0]); c.px(x + hw + 1, y + yy, STONE[2]); }
        for (let xx = -4; xx <= 4; xx++) c.px(x + xx, y - 10 - (Math.abs(xx) > 2 ? 0 : 1), STONE[0]);
        // banners either side of the gate
        for (const s of [-1, 1]) for (let k = 0; k < 9; k++) for (let w = 0; w < 3; w++) { if (k === 8 && w === 1) continue; c.px(x + s * 9 + w - 1, y - 12 + k, k === 3 && w === 1 ? '#e8b84a' : w === 2 ? '#8e2f2a' : '#c2463f'); }
      },
      isWater(x, y, s) { const d = Math.hypot((x - this.center[0]) * 1.15, y - this.center[1]); return (d >= 45 && d < 52) || (riverDist(x, y, 100, 16, 42, s) < 4.5 && d > 56); },
      wall: '#4a3a2a', bossBox: [30, 52, 12], wallPattern: 'brick', off: 14,
      isMasonry(x, y) { return Math.hypot((x - this.center[0]) * 1.15, y - this.center[1]) < 47; },
      height(x, y, s) { const d = Math.hypot((x - this.center[0]) * 1.15, y - this.center[1]); if (d < 41) return 14; if (d < 45) return 22; if (this.isWater(x, y, s)) return 0; return 3 + Math.max(0, 1 - d / 140) * 10 + (fbm(x + 30, y, s + 50) > .62 ? 3 : 0); },
      animate(c, t) {
        // windmill blades turning
        const cx = 148, cy = 75; for (let b = 0; b < 4; b++) { const a = t * .25 + b * Math.PI / 2; for (let r = 2; r < 12; r++) { c.px(cx + Math.cos(a) * r, cy + Math.sin(a) * r, r > 4 ? '#e6dccb' : '#6b4a2a'); if (r > 4) c.px(cx + Math.cos(a + .18) * r, cy + Math.sin(a + .18) * r, '#bfb49e'); } }
        // torches flicker around the wall
        for (let k = 0; k < 14; k++) { const a = (k + .5) / 14 * Math.PI * 2, x = Math.round(this.center[0] + Math.cos(a) * 44 / 1.15), y = Math.round(this.center[1] + Math.sin(a) * 44); const f = (t + k) % 3; c.px(x, y - 1, f ? '#ffb347' : '#ffd86b'); c.px(x, y - 2 - (f === 2), '#ff7a3a'); c.blend(x + 1, y - 1, '#ffb347', .4); c.blend(x - 1, y - 1, '#ffb347', .4); }
      },
    },

    // ---------------- World 12: summit (epic 4) ----------------
    summit: {
      seed: 120, stages: [[34,164],[104,156],[176,148],[146,116],[214,98],[300,46]], bends: [.15,-.2,.3,-.3,.2], sky: 26,
      sprite: [SHRINE, SHRINEP, 9, 8], road: { core: ['#e6ebf3', '#cfd7e6'], edge: '#7b8599', water: ['#8a6a3e', '#5e4428'] },
      chasm(x, y, s) { return y > 62 ? Math.abs(x - (186 + Math.sin(y / 14) * 5 + (vn(y / 20, 3, s) - .5) * 8)) : 99; },
      isWater(x, y, s) { return this.chasm(x, y, s) < 3.4; },
      wall: '#3e4256', wallPattern: 'strata', background: [13, 16, 36], off: 40, bossBox: [18, 40, 8],
      height(x, y, s) { const ridge = this.sky + Math.round(vn(x / 14, 0, s + 3) * 16 + vn(x / 5, 0, s + 4) * 5) - 6; if (y < ridge) return 0; if (this.chasm(x, y, s) < 3.4) return 0; if (((x - 76) / 38) ** 2 + ((y - 120) / 13) ** 2 < 1) return 8; const sm = vn(x / 30, y / 30, s) * .6 + vn(x / 13, y / 13, s + 1) * .4; const e = sm * .55 + (1 - y / H) * .65 + Math.max(0, 1 - Math.hypot(x - 300, y - 40) / 90) * .25; return Math.max(5, (e - .42) * 70); },
      elev(x, y, s) { return fbm(x, y, s) * .55 + (1 - y / H) * .65 + Math.max(0, 1 - Math.hypot(x - 300, y - 40) / 90) * .25; },
      terrain(x, y, s) {
        const ridge = this.sky + Math.round(vn(x / 14, 0, s + 3) * 16 + vn(x / 5, 0, s + 4) * 5) - 6;
        if (y < ridge) { // night sky
          const t = Math.max(0, y / ridge); const base = mix(hex('#0d1024'), hex('#2a2350'), t);
          return rnd(x, y, s + 8) > .985 ? '#dfe6f2' : base;
        }
        const chk0 = (x + y) & 1;
        const lake = ((x - 76) / 38) ** 2 + ((y - 120) / 13) ** 2;
        if (lake < 1) return lake > .8 ? '#dfe6f2' : ((x * 3 + y * 7) % 23 === 0 || (x - y * 2) % 31 === 0 ? '#eaf6ff' : (chk0 ? '#9cc3dd' : '#a9cfe3'));
        const cd = this.chasm(x, y, s);
        if (cd < 3.4) return cd < 2.2 ? '#07080e' : '#3e4256';
        const e = this.elev(x, y, s), shade = this.elev(x - 1, y - 1, s) - e, chk = (x + y) & 1;
        if (e > .82) return shade > .004 ? '#c9d2e2' : '#eef2f8';
        if (e > .74) return chk && shade > 0 ? '#c9d2e2' : (shade > .004 ? '#9aa3b8' : '#dfe5ef');
        if (e > .6) return shade > .004 ? '#4e5268' : (fbm(x + 200, y, s) > .66 ? '#9cc3dd' : '#6d7287');
        if (e > .52) return chk ? '#5d6178' : '#3f5e3a';
        return fbm(x + 700, y, s) > .55 ? '#2f4a33' : '#3a5a36';
      },
      decorate(c, s, roads, stages) {
        const PINE = ['...g...', '..ggg..', '..gLg..', '.ggggg.', '.gLgLg.', 'ggggggg', '...t...'];
        for (let y = 40; y < H - 6; y += 6) for (let x = 2; x < W - 8; x += 6) { const jx = x + Math.floor(rnd(x, y, s) * 4), jy = y + Math.floor(rnd(x, y, s + 1) * 3); const e = this.elev(jx, jy, s); if (e > .56 || vn(jx / 9, jy / 9, s + 11) < .45 || near(jx + 3, jy + 3, stages, 11)) continue; let blk = false; for (let dy = -1; dy < 8 && !blk; dy++) for (let dx = -1; dx < 8; dx++) if (roads[(jy + dy) * W + jx + dx]) { blk = true; break; } if (!blk) c.draw(PINE, { g: '#2a4a35', L: '#e6ebf3', t: '#4a3420' }, jx, jy); }
      },
      boss(c, x, y) {
        // three-tier pagoda: stone plinth, plaster walls with red pillars and lattice, upturned tiled eaves, gold finial
        for (let k = 0; k < 4; k++) for (let dx = -18 + k; dx <= 18 - k; dx++) c.px(x + dx, y + 3 - k, k === 0 ? '#4e5268' : dx < 0 ? '#a3a9bf' : '#7b8196');
        const tiers = [[30, 0, 9], [22, -14, 8], [14, -26, 7]];
        tiers.forEach(([w, oy, wallH], ti) => {
          const hw = w / 2;
          for (let yy = 0; yy < wallH; yy++) for (let xx = -hw + 2; xx <= hw - 2; xx++) {
            const pillar = Math.abs(xx) === hw - 2 || xx === 0 || (ti === 0 && Math.abs(xx) === Math.round(hw / 2));
            const lattice = !pillar && yy > 1 && yy < wallH - 1 && ((xx + yy) % 2 === 0) && Math.abs(xx) < hw - 3;
            c.px(x + xx, y + oy - yy, pillar ? (xx < 0 ? '#c2463f' : '#8e2f2a') : lattice ? (yy % 3 ? '#ffd86b' : '#b07a2a') : (xx < 0 ? '#efe7d4' : '#cdbfa4'));
          }
          // eaves: tiled roof that sweeps up at the ends
          const ry = y + oy - wallH;
          for (let r = 0; r < 5; r++) { const span = hw + 4 - r; for (let xx = -span; xx <= span; xx++) { const tip = Math.abs(xx) >= span - 1 && r < 2 ? -1 : 0; const t = (xx + span) / (2 * span); c.px(x + xx, ry - r + tip, r === 0 ? '#2a1a14' : r % 2 ? (t < .45 ? '#4a5a7a' : '#34405a') : (t < .45 ? '#5d6f94' : '#3e4a66')); } }
          for (let xx = -hw - 4; xx <= hw + 4; xx++) c.px(x + xx, ry - 5, '#c79f4a');
          for (const s of [-1, 1]) { c.px(x + s * (hw + 4), ry + 1, '#2a1a10'); c.px(x + s * (hw + 4), ry + 2, '#ffb347'); c.px(x + s * (hw + 4), ry + 3, '#ff8a3a'); }
        });
        for (let k = 0; k < 9; k++) c.px(x, y - 47 - k, k % 3 === 1 ? '#ffe08a' : '#c79f4a');
        c.px(x - 1, y - 52, '#c79f4a'); c.px(x + 1, y - 52, '#a87d22'); c.px(x, y - 57, '#fff3c4');
      },
      bossTop: 58, bossFx(c, x, top, t) { for (let y = 0; y < top; y++) c.blend(x, y, '#ffe98a', .25 + .15 * Math.sin((y + t) / 3)); },
      animate(c, t, s) {
        // aurora ribbons in the sky
        for (let x = 0; x < W; x++) { const y0 = 6 + Math.sin(x / 26 + t / 5) * 4 + Math.sin(x / 9 - t / 3) * 1.5; for (let k = 0; k < 5; k++) { const y = Math.round(y0 + k); if (y < 0 || y > 22) continue; c.blend(x, y, k < 2 ? '#5fe0b0' : '#8a6ad8', (5 - k) / 9 * (.6 + .4 * Math.sin(x / 17 + t / 4))); } }
        // waterfall off the cliff into a plunge pool
        for (let y = 58; y < 86; y++) for (let x = 262; x < 267; x++) c.px(x, y, ((y - t * 2 + x * 3) % 6 < 2) ? '#ffffff' : (x === 262 || x === 266 ? '#6f9ac0' : '#a9cfe3'));
        for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; c.blend(264 + Math.cos(a) * (6 + (t % 3)), 88 + Math.sin(a) * 2.5, '#ffffff', .7); }
        // snowfall
        for (let k = 0; k < 120; k++) { const x = Math.floor((rnd(k, 70, s) * W + t * (1 + k % 3) * .6 + Math.sin((t + k) / 5) * 3) % W), y = Math.floor((rnd(k, 71, s) * H + t * (1 + k % 2)) % H); c.blend(x, y, '#ffffff', .85); }
      },
    },

    // ---------------- World 18: spire (epic 5) ----------------
    spire: {
      seed: 180, stages: [[36,138],[104,122],[166,150],[216,100],[276,130],[332,64]], bends: [.15,-.25,.25,-.25,.1],
      sprite: [OBELISK, OBELISKP, 5, 10], road: { core: ['#ffcf9e', '#ff9a5a'], edge: null, glow: true },
      background: [7, 6, 15], wall: '#2e2540', off: 18, bossBox: [12, 72, 4],
      height(x, y) { return this.islands.some(([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1) ? 4 : 0; },
      islands: [[36,142,24,9],[104,126,22,8],[166,154,22,8],[216,104,20,8],[276,134,22,8],[332,74,40,14]],
      terrain(x, y, s) {
        const n = fbm(x, y, s), chk = (x + y) & 1;
        let base = mix(hex('#07060f'), hex('#1d1238'), Math.max(0, y) / H);
        if (n > .55) base = mix(base, hex('#3a1f5c'), (n - .55) * 2.2);
        if (n > .62 && chk) base = mix(base, hex('#4a2a6e'), .5);
        if (fbm(x + 300, y, s + 5) > .64) base = mix(base, hex('#16304a'), .45);
        if (rnd(x, y, s + 9) > .992) base = hex('#dfe6f2');
        return base;
      },
      decorate(c, s, roads, stages) {
        // floating islands: grassy top, rocky underside with glowing crystals
        this.islands.forEach(([cx, cy, rx, ry], i) => {
          for (let x = -rx; x <= rx; x++) {
            const f = 1 - (x / rx) ** 2; if (f <= 0) continue;
            const topH = Math.round(Math.sqrt(f) * ry), depth = Math.round(f * ry * 2.6 + vn((cx + x) / 4, i, s + 30) * 6);
            for (let y = -topH; y <= topH; y++) { const chk = (x + y) & 1; c.px(cx + x, cy + y, Math.abs(y) === topH || Math.abs(x) === rx ? '#22381f' : (vn((cx + x) / 6, (cy + y) / 6, s + 31) > .55 ? (chk ? '#4f7a5a' : '#45704f') : '#3c6247')); }
            for (let y = topH + 1; y <= topH + depth; y++) { const col = y === topH + depth ? '#120e1c' : x > 0 ? '#2e2540' : '#3d3156'; c.px(cx + x, cy + y, rnd(cx + x, cy + y, s + 32) > .975 ? '#8fe3df' : col); }
          }
          // chains hanging into the void
          for (const side of [-1, 1]) { const x0 = cx + side * Math.round(rx * .6), y0 = cy + Math.round(ry * 1.4); const len = 10 + Math.round(rnd(i, side, s) * 16); for (let k = 0; k < len; k++) c.px(x0 + (k % 4 === 3 ? side : 0), y0 + k, k % 2 ? '#5b5f74' : '#8a8fa6'); }
        });
        // ruined arches on some islands
        const ARCH = ['.ooooooo.', 'osSsssSso', 'os.....so', 'os.....so', 'os.....so', 'oo.....oo'];
        [[1, -14], [3, -13], [4, 12]].forEach(([i, dx]) => { const [cx, cy] = this.islands[i]; c.draw(ARCH, { o: '#2a2238', s: '#6a5a8a', S: '#9a8aba' }, cx + dx - 4, cy - 9); });
        // floating rock shards (static ones; more drift in animate)
        [[70, 40], [140, 70], [250, 40], [196, 160], [370, 120]].forEach(([x, y]) => c.draw(['.oo.', 'oRro', '.or.', '..o.'], { o: '#120e1c', R: '#5a4a7a', r: '#3d3156' }, x, y));
      },
      boss(c, x, y) {
        // obsidian spire: stepped plinth, tapering bevelled shaft with glowing rune bands, crystal crown
        for (let k = 0; k < 5; k++) for (let dx = -14 + k * 2; dx <= 14 - k * 2; dx++) c.px(x + dx, y - k, k === 0 ? '#120e1c' : dx < 0 ? '#4a3d66' : '#2e2540');
        for (let yy = 0; yy < 62; yy++) {
          const w = Math.round(9 - yy / 9), yr = y - 5 - yy;
          for (let xx = -w; xx <= w; xx++) {
            let col = xx <= -w + 1 ? '#7a6aa0' : xx < 0 ? '#3d3156' : xx < w - 1 ? '#271f3a' : '#16121f';
            if (Math.abs(xx) === w) col = '#0c0a14';
            if (yy % 9 === 4 && Math.abs(xx) < w) col = Math.abs(xx) % 2 ? '#ff9a5a' : '#ffcf9e';
            if (yy % 9 === 5 && Math.abs(xx) < w - 1) col = '#b4552a';
            c.px(x + xx, yr, col);
          }
        }
        // crystal crown
        const top = y - 68;
        for (let r = 0; r < 7; r++) for (let xx = -Math.min(r, 6 - r + 1); xx <= Math.min(r, 6 - r + 1); xx++) c.px(x + xx, top - 6 + r, xx < 0 ? '#b9fff8' : xx === 0 ? '#e8fffd' : '#4fb8b0');
        for (const s of [-1, 1]) for (let r = 0; r < 4; r++) for (let xx = -Math.min(r, 3 - r); xx <= Math.min(r, 3 - r); xx++) c.px(x + s * 7 + xx, top + r - 1, xx <= 0 ? '#8fe3df' : '#2c8a7e');
        // arched doorway at the base
        for (let yy = 0; yy < 7; yy++) { const hw = yy > 4 ? 1 : 2; for (let xx = -hw; xx <= hw; xx++) c.px(x + xx, y - 5 - yy, yy < 3 ? '#ff9a5a' : '#ffcf9e'); }
      },
      bossTop: 76, bossFx(c, x, top, t) { for (let y = 0; y < top; y++) { c.blend(x, y, '#b9fff8', .45 + .2 * Math.sin((y - t * 2) / 3)); c.blend(x - 1, y, '#4fb8b0', .25); c.blend(x + 1, y, '#4fb8b0', .25); } },
      animate(c, t, s) {
        for (let k = 0; k < 60; k++) { const x = Math.floor(rnd(k, 80, s) * W + Math.sin((t + k) / 4) * 2), y = Math.floor((rnd(k, 81, s) * H - t * (1 + k % 3) * .7 + H * 10) % H); c.blend(x, y, k % 4 ? '#ff9a5a' : '#ffe1c4', .8); }
        if (t % 37 === 0 || t % 37 === 1) { let x = 300 + (t % 5) * 6; for (let y = 0; y < 40; y++) { x += Math.round((rnd(y, t, 3) - .5) * 3); c.px(x, y, '#ffffff'); c.blend(x + 1, y, '#b9fff8', .5); } }
        // drifting rocks
        [[40, 90, 0], [130, 30, 2], [230, 150, 4], [300, 20, 6], [360, 150, 8]].forEach(([x, y, p]) => c.draw(['.oo.', 'oRro', 'orro', '.oo.'], { o: '#120e1c', R: '#6a5a8a', r: '#3d3156' }, x + Math.round(Math.sin((t + p * 5) / 9) * 3), y + Math.round(Math.cos((t + p * 3) / 11) * 2)));
        // pulse along the light bridges
        this._bridge && this._bridge.forEach(([x, y], i) => { if ((i - t * 3) % 24 < 3 && (i - t * 3) % 24 >= 0) c.px(x, y, '#ffffff'); });
      },
    },
  };


    return { W, H, BIOMES, windingPoints, roadMask, makeCanvas, hex, mix, FLAG, vn };
  })();

  // world → biome (epic rises with difficulty); custom stages pick by their difficulty
  const biomeForWeek = week => week === 'custom' ? 'fortress' : week <= 3 ? 'swamp' : week <= 7 ? 'fortress' : week <= 12 ? 'summit' : 'spire';
  const biomeForDifficulty = d => ['swamp', 'swamp', 'fortress', 'summit', 'spire'][Math.max(1, Math.min(5, d || 2)) - 1];

  function renderWorld(host, { biome, seed, labels, codes, states, heroAt = 0, onPick, robe = 'midnight' }) {
    const { W, H, BIOMES, windingPoints, roadMask, makeCanvas, hex, mix, FLAG, vn: WM_vn } = WM;
    const B = Object.create(BIOMES[biome]); const s = seed ?? B.seed;
    host.innerHTML = ''; host.classList.add('wm-frame');
    const cv = document.createElement('canvas'); cv.width = W; host.appendChild(cv); const ctx = cv.getContext('2d');
    const img = new ImageData(W, H), c = makeCanvas(img);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) c.px(x, y, B.terrain(x, y, s));
    const roads = roadMask(B.stages, s, B.wiggle ?? .55);
    B.decorate && B.decorate(c, s, roads, B.stages);
    const bridge = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (roads[i]) {
        if (B.road.glow) { c.px(x, y, (x + y) % 2 ? B.road.core[0] : B.road.core[1]); bridge.push([x, y]); continue; }
        const wet = B.isWater ? B.isWater(x, y, s) : false;
        const cols = wet ? (B.road.water || ['#8a6a3e', '#5e4428']) : B.road.core;
        c.px(x, y, (x + y) % 3 === 0 ? cols[1] : cols[0]);
      } else if (B.road.edge && (roads[i - 1] || roads[i + 1] || roads[i - W] || roads[i + W])) c.px(x, y, B.road.edge);
      else if (B.road.glow && (roads[i - 1] || roads[i + 1] || roads[i - W] || roads[i + W])) c.blend(x, y, '#ff9a5a', .35);
    }
    B._bridge = bridge;
    const [spr, pal, sw, sh] = B.sprite;
    // 3/4 projection
    const OFF = B.off ?? 0, PH = H + OFF; cv.height = PH;
    const hm = new Float32Array(W * H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) hm[y * W + x] = B.height ? Math.round(B.height(x, y, s) / 2) * 2 : 0;
    // elliptical plateau under a sprite so it stands upright without a boxy cliff around it
    const flatten = (x0, y0, w, up, down) => { const base = hm[Math.round(y0) * W + Math.round(x0)], cy = y0 + (down - up) / 2, ry = (up + down) / 2 + 1; for (let y = Math.round(y0 - up); y <= y0 + down; y++) for (let x = Math.round(x0 - w); x <= x0 + w; x++) { if (x < 0 || y < 0 || x >= W || y >= H) continue; const e = ((x - x0) / (w + 1)) ** 2 + ((y - cy) / ry) ** 2; if (e > 1) continue; const i = y * W + x; hm[i] = e < .7 ? base : Math.round((base + (hm[i] - base) * (e - .7) / .3) / 2) * 2; } };
    // level only the footprint; buildings are drawn upright after projection
    B.stages.slice(0, 5).forEach(([x, y]) => flatten(x, y, 6, 2, 2));
    const [bw, , bd] = B.bossBox || [20, 30, 4]; flatten(B.stages[5][0], B.stages[5][1], bw, 6, bd);
    const hAt = (x, y) => hm[Math.max(0, Math.min(H - 1, Math.round(y))) * W + Math.max(0, Math.min(W - 1, Math.round(x)))];
    const out = new ImageData(W, PH), bg = B.background || [12, 12, 22], wallC = hex(B.wall || '#3a3040');
    // terrain continues beyond the top edge so the headroom above the far edge is land/sky, never an empty band
    const extC = new Uint8ClampedArray(W * OFF * 3), extH = new Float32Array(W * OFF);
    for (let r = 0; r < OFF; r++) for (let x = 0; x < W; x++) { const vy = r - OFF, tc = B.terrain(x, vy, s), col = typeof tc === 'string' ? hex(tc) : tc.map(Math.round); extC.set(col, (r * W + x) * 3); extH[r * W + x] = B.height ? Math.round(B.height(x, vy, s) / 2) * 2 : 0; }
    const project = () => {
      const o = out.data, src = img.data;
      for (let i = 0; i < W * PH; i++) { o[i * 4] = bg[0]; o[i * 4 + 1] = bg[1]; o[i * 4 + 2] = bg[2]; o[i * 4 + 3] = 255; }
      for (let y = -OFF; y < H; y++) for (let x = 0; x < W; x++) {
        const ext = y < 0, ei = (y + OFF) * W + x, i = y * W + x;
        const h = ext ? extH[ei] : hm[i], sy = y + OFF - h;
        const hn = y + 1 < 0 ? extH[ei + W] : y + 1 < H ? hm[(y + 1) * W + x] : 0, bottom = y + 1 + OFF - hn;
        const r = ext ? extC[ei * 3] : src[i * 4], g = ext ? extC[ei * 3 + 1] : src[i * 4 + 1], b = ext ? extC[ei * 3 + 2] : src[i * 4 + 2];
        const hp = y - 1 < -OFF ? h : y - 1 < 0 ? extH[ei - W] : hm[i - W], lit = hp < h;
        const put = (yy, col) => { if (yy < 0 || yy >= PH) return; const j = (yy * W + x) * 4; o[j] = col[0]; o[j + 1] = col[1]; o[j + 2] = col[2]; };
        put(sy, lit ? [r * 1.16, g * 1.16, b * 1.16] : [r, g, b]);
        const tall = bottom - sy >= 8;
        for (let yy = sy + 1; yy < bottom; yy++) { const d = yy - sy; let m = mix([r, g, b], wallC, .55), k = d <= 1 ? .78 : Math.max(.42, .62 - d * .012);
          if (tall && B.wallPattern === 'brick' && (!B.isMasonry || B.isMasonry(x, y))) { const course = Math.floor(d / 3), joint = (x + (course % 2) * 3) % 6 === 0; m = hex(d % 3 === 0 || joint ? '#4b4f62' : (x + course) % 5 === 0 ? '#8a8fa6' : '#767b92'); k = d <= 1 ? 1 : Math.max(.55, .9 - d * .012); }
          else if (tall && B.wallPattern === 'strata' && (d + Math.round(WM_vn(x / 6, 0, 7) * 3)) % 5 === 0) k *= .78;
          put(yy, [m[0] * k, m[1] * k, m[2] * k]); }
      }
    };
    // upright pass: stage buildings, flags, the boss lair and its effects stand on the projected ground
    const upright = tt => {
      const u = makeCanvas(out);
      B.stages.slice(0, 5).forEach(([x, y], i) => { const py = y - hAt(x, y) + OFF; u.draw(spr, pal, x - Math.floor(sw / 2), py - sh); if (states[i] === 'done') u.draw(FLAG, { p: '#2a1a10', F: '#ffd86b' }, x + Math.ceil(sw / 2), py - sh - 2); });
      const [bx, by] = B.stages[5], bpy = by - hAt(bx, by) + OFF;
      B.boss(u, bx, bpy, tt);
      B.bossFx && B.bossFx(u, bx, bpy - (B.bossTop || 50), tt);
    };
    const base = new Uint8ClampedArray(img.data);
    let t = 0; const tick = () => { img.data.set(base); B.animate && B.animate(c, t, s); project(); upright(t++); ctx.putImageData(out, 0, 0); }; tick(); every(160, tick);
    const pct = (x, y) => [x / W * 100, (y - hAt(x, y) + OFF) / PH * 100];
    // plaques + hotspots
    B.stages.forEach(([x, y], i) => {
      const boss = i === 5, st = boss ? 'boss' : states[i] || 'open';
      const p = document.createElement('button'); p.className = 'wm-plaque ' + st;
      p.innerHTML = boss ? '☠ <span class="lbl">' + escHtmlArt(labels[i]) + '</span>' : `<i>${codes[i]}</i><span class="lbl">${escHtmlArt(labels[i])}</span>${states[i] === 'done' ? ' ★' : ''}`;
      const [lx, ly] = pct(x, y + (boss ? (biome === 'swamp' ? 18 : 12) : 2));
      p.style.left = lx + '%'; p.style.top = ly + '%'; if (lx < 12) p.style.transform = 'translateX(-15%)'; else if (lx > 88) p.style.transform = 'translateX(-85%)';
      p.onclick = () => onPick && onPick(i);
      host.appendChild(p);
      const hs = document.createElement('div'); hs.className = 'wm-hot';
      const [hx, hy] = pct(x, y); Object.assign(hs.style, { left: hx + '%', top: hy + '%' }); hs.onclick = () => onPick && onPick(i); host.appendChild(hs);
    });
    // the ninja, standing at a stage; moveTo runs him along the road
    const pts = windingPoints(B.stages, s, B.wiggle ?? .55);
    const stageIdx = B.stages.map(([sx, sy]) => { let best = 0, bd = 1e9; pts.forEach(([x, y], k) => { const d = (x - sx) ** 2 + (y - sy) ** 2; if (d < bd) { bd = d; best = k; } }); return best; });
    const hero = new Image(); hero.className = 'wm-ninja px-sprite'; host.appendChild(hero);
    const place = (x, y, flip) => { const [lx, ly] = pct(x, y); hero.style.left = lx + '%'; hero.style.top = ly + '%'; hero.style.transform = `translate(-50%, -92%)${flip ? ' scaleX(-1)' : ''}`; };
    // one runner at a time: a new click cancels the current run and reroutes from where the ninja is now
    let at = heroAt, k = stageIdx[at], mover = null; place(...B.stages[at]); play(hero, mapNinja('idle', robe), 6);
    function moveTo(i, done) {
      if (mover) { stop(mover); mover = null; }
      const b = stageIdx[i];
      if (k === b) { at = i; place(...B.stages[i]); play(hero, mapNinja('idle', robe), 6); return done && done(); }
      const dir = b > k ? 1 : -1, step = Math.max(2, Math.ceil(Math.abs(b - k) / 48)); // any trip takes at most ~0.8s
      play(hero, mapNinja('run', robe), 16);
      mover = every(16, () => {
        k += dir * step;
        if ((dir > 0 && k >= b) || (dir < 0 && k <= b)) { k = b; stop(mover); mover = null; at = i; place(...B.stages[i], dir < 0); play(hero, mapNinja('idle', robe), 6); done && done(); return; }
        const [x, y] = pts[k], [nx] = pts[Math.min(pts.length - 1, Math.max(0, k + dir))]; place(x, y, nx < x);
      });
    }
    return { moveTo };
  }

  // ======================= pixel overworld =======================
  function renderOverworld(host, { worlds, onPick, heroWorld = 0, robe = 'midnight' }) {
    host.innerHTML = ''; host.classList.add('ow-frame');
    const mapCanvas = document.createElement('canvas'); mapCanvas.width = 384; mapCanvas.height = 160; host.appendChild(mapCanvas);
    const STATE = i => worlds[i].done ? 'done' : worlds[i].current ? 'cur' : 'open';
  const W = 384, H = 160, SC = 3, SEED = 1337;
  const C = {
    deep:'#1b3550', mid:'#21425f', shallow:'#2c5878', foam:'#a9cfe3', wave:'#2a5474',
    sand:'#d8c48a', sandD:'#b49e62', g1:'#4f7a46', g2:'#5d8a4e', g3:'#45703d', gD:'#3a5f36',
    swamp:'#2e4a40', swampD:'#22382f', reed:'#7a9a5a',
    tree:'#2f5a35', treeL:'#4f8a52', treeD:'#22432a', trunk:'#5a3d22',
    rockL:'#8a8fa6', rockD:'#5d6178', out:'#2e3142', snow:'#eef2f8', snowD:'#c9d2e2',
    road:'#dccb94', roadD:'#8a6a3e', plank:'#8a6a3e', plankD:'#5e4428',
    stone:'#a3a9bf', stoneD:'#5b5f74', win:'#1a1d2c', door:'#3a2516', pole:'#2a1a10',
    fog:'#d9e0ec', hull:'#6b4a2a', sail:'#e6ebf3',
  };
  // world positions in map pixels (index = week - 1)
  const WP = [[30,128],[67,138],[101,117],[77,96],[40,62],[101,38],[144,50],[175,80],[148,107],[195,128],[232,101],[215,56],
              [295,128],[332,138],[356,107],[322,84],[295,56],[339,32]];
  const NAMES = ['Query Swamp','Schema Woods','Index Caves','Pattern Peaks',"Architect's Keep",'Auth Fortress','Cloud Highlands','Event Harbour','Distributed Dunes','Pipeline Works','Runtime Ruins','Design Summit','Terraform Forge','Prompt Lab','Flow River','Agent Arena','Review Tower','Staff Spire'];
  const PHASE2_LOCKED = false;

  // ---- noise ----
  const rnd = (ix, iy, s = SEED) => { let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(s, 982451653); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  const sm = t => t * t * (3 - 2 * t);
  const vn = (x, y, s) => { const ix = Math.floor(x), iy = Math.floor(y), fx = sm(x - ix), fy = sm(y - iy); const a = rnd(ix, iy, s), b = rnd(ix + 1, iy, s), c = rnd(ix, iy + 1, s), d = rnd(ix + 1, iy + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; };
  const fbm = (x, y, s = SEED) => vn(x / 30, y / 30, s) * .55 + vn(x / 13, y / 13, s + 1) * .3 + vn(x / 5, y / 5, s + 2) * .15;

  // ---- land mask ----
  const ell = (x, y, cx, cy, rx, ry) => 1 - (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2);
  const land = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let m = Math.max(ell(x, y, 132, 88, 126, 70), ell(x, y, 324, 85, 52, 66));
    for (const [wx, wy] of WP) { const d = Math.hypot(x - wx, y - wy); if (d < 13) m += (13 - d) / 13 * .7; }
    land[y * W + x] = m + (fbm(x, y) - .5) * .6 > 0 ? 1 : 0;
  }
  // distance to the other medium (BFS, 8-neighbour, capped)
  function distTo(target) {
    const D = new Uint8Array(W * H).fill(255), q = [];
    for (let i = 0; i < W * H; i++) if (land[i] === target) { D[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W, y = (i / W) | 0; if (D[i] >= 8) continue;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const j = ny * W + nx; if (D[j] > D[i] + 1) { D[j] = D[i] + 1; q.push(j); } } }
    return D;
  }
  const toLand = distTo(1), toWater = distTo(0);

  const img = new ImageData(W, H);
  const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const P = {}; for (const k in C) P[k] = hex(C[k]);
  const px = (x, y, col) => { x |= 0; y |= 0; if (x < 0 || y < 0 || x >= W || y >= H) return; const c = typeof col === 'string' ? (P[col] || hex(col)) : col; const i = (y * W + x) * 4; img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2]; img.data[i + 3] = 255; };
  const inCircle = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) < r * (0.78 + vn(x / 9, y / 9, 61) * 0.44);

  // ---- terrain ----
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, chk = (x + y) & 1;
    if (!land[i]) {
      const d = toLand[i];
      if (d === 1) px(x, y, chk ? 'foam' : 'shallow');
      else if (d <= 3) px(x, y, d === 2 && chk && rnd(x, y, 9) > .6 ? 'foam' : 'shallow');
      else if (d <= 5) px(x, y, 'mid');
      else px(x, y, (y % 7 === 0 && ((x + ((y / 7) | 0) * 5) % 14) < 3) ? 'wave' : 'deep');
      continue;
    }
    const tw = toWater[i];
    if (tw <= 1 || (tw === 2 && chk)) { px(x, y, rnd(x, y, 4) > .85 ? 'sandD' : 'sand'); continue; }
    if (inCircle(x, y, 30, 126, 19)) { // swamp
      const s = fbm(x + 300, y + 300);
      px(x, y, s > .6 ? (s > .66 ? 'swamp' : (chk ? 'swamp' : 'swampD')) : (chk ? 'gD' : 'g3'));
      continue;
    }
    if (inCircle(x, y, 170, 116, 24)) { // desert
      const ripple = (y + Math.floor(x / 4) + Math.floor(fbm(x, y) * 6)) % 5 === 0;
      px(x, y, ripple ? 'sandD' : (inCircle(x, y, 170, 116, 21) || chk ? 'sand' : 'g1'));
      continue;
    }
    const g = fbm(x + 500, y + 500);
    const band = g < .42 ? 'g3' : g < .58 ? 'g1' : 'g2';
    const near = Math.abs(g - .42) < .02 || Math.abs(g - .58) < .02;
    px(x, y, near && chk ? (g < .5 ? 'g1' : 'g3') : band);
  }
  // reeds in the swamp
  for (let k = 0; k < 40; k++) { const x = 14 + Math.floor(rnd(k, 1, 7) * 34), y = 112 + Math.floor(rnd(k, 2, 7) * 28); if (land[y * W + x] && inCircle(x, y, 30, 126, 18)) { px(x, y, 'reed'); px(x, y - 1, 'reed'); if (k % 3 === 0) px(x + 1, y - 2, 'reed'); } }

  // ---- roads ----
  const road = new Uint8Array(W * H);
  const curve = (a, b, ctrl) => { const c = ctrl || [(a[0] + b[0]) / 2 + (a[1] - b[1]) * .18, (a[1] + b[1]) / 2 + (b[0] - a[0]) * .18]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 3); for (let k = 0; k <= n; k++) { const t = k / n, x = (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], y = (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]; for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = Math.round(x) + dx, Y = Math.round(y) + dy; if (X >= 0 && Y >= 0 && X < W && Y < H) road[Y * W + X] = 1; } } };
  for (let i = 1; i < 12; i++) curve(WP[i - 1], WP[i]);
  curve(WP[11], WP[12], [272, 66]);
  for (let i = 13; i < 18; i++) curve(WP[i - 1], WP[i]);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x;
    if (road[i]) { if (land[i]) px(x, y, rnd(x, y, 3) > .8 ? 'sandD' : 'road'); else px(x, y, (x + y) % 3 === 0 ? 'plankD' : 'plank'); continue; }
    if ((road[i - 1] || road[i + 1] || road[i - W] || road[i + W]) && land[i]) px(x, y, 'roadD');
  }

  // ---- sprites ----
  const draw = (rows, pal, ox, oy) => rows.forEach((r, y) => [...r].forEach((ch, x) => { if (pal[ch]) px(ox + x, oy + y, pal[ch]); }));
  const nearAny = (x, y, pts, r) => pts.some(([a, b]) => Math.hypot(x - a, y - b) < r);
  // trees
  const TREE = ['..ggg..', '.gLgLg.', 'gLgggLg', 'ggLgggg', 'dgggggd', '.ddgdd.', '...t...', '...t...'];
  const treePal = { g: P.tree, L: P.treeL, d: P.treeD, t: P.trunk };
  for (let y = 6; y < H - 4; y += 6) for (let x = 4; x < W - 6; x += 6) {
    const jx = x + Math.floor(rnd(x, y, 21) * 4) - 2, jy = y + Math.floor(rnd(x, y, 22) * 3) - 1;
    const i = jy * W + jx;
    if (!land[i] || toWater[i] < 4 || vn(jx / 11 + 40, jy / 11 + 40, 77) < .58) continue;
    if (inCircle(jx, jy, 30, 126, 22) || inCircle(jx, jy, 170, 116, 28)) continue;
    let blocked = false; for (let dy = -2; dy <= 9 && !blocked; dy++) for (let dx = -1; dx <= 7; dx++) if (road[(jy + dy) * W + jx + dx]) { blocked = true; break; }
    if (blocked || nearAny(jx + 3, jy + 4, WP, 10)) continue;
    draw(TREE, treePal, jx, jy);
  }
  // mountains: shaded triangles with jagged snowcaps
  function mountain(cx, by, h) {
    for (let r = 0; r <= h; r++) {
      const y = by - h + r, hw = r;
      for (let dx = -hw; dx <= hw; dx++) {
        let col = dx < 0 ? 'rockL' : 'rockD';
        const snowLine = h * .38 + ((dx * 7 + cx) % 3);
        if (r < snowLine) col = dx < 0 ? 'snow' : 'snowD';
        if (Math.abs(dx) === hw) col = 'out';
        if (dx < 0 && r > snowLine && (r + dx) % 5 === 0) col = 'rockD';
        px(cx + dx, y, col);
      }
    }
  }
  [[58,92,12],[71,86,15],[94,92,11],[198,52,15],[219,46,19],[240,58,13],[252,82,10],[350,62,12],[310,40,10]]
    .sort((a, b) => a[1] - b[1]).forEach(([x, y, h]) => mountain(x, y, h));
  // boat
  draw(['....w....', '....ww...', '....www..', '....wwww.', '....p....', 'bbbbbbbbb', '.bbbbbbb.'], { w: P.sail, p: P.pole, b: P.hull }, 262, 104);

  // castles
  const CASTLE = [
    '.....p.....',
    '.....pFF...',
    '.....pF....',
    '.....p.....',
    '....oRo....',
    '...oRrRo...',
    '..o.o.o.o..',
    '..sssssss..',
    '..sSssSSs..',
    '..sssssss..',
    '..ssDDDss..',
    '..ssDDDss..',
    '..ooooooo..',
  ];
  WP.forEach(([x, y], i) => {
    const st = STATE(i);
    const roof = st === 'done' ? ['#e0b24a', '#a87d22'] : st === 'cur' ? ['#d9513f', '#8e2f2a'] : ['#5b7fae', '#34507a'];
    const flag = st === 'done' ? '#ffd86b' : st === 'cur' ? '#ff9a5a' : '#c9d2e2';
    const stone = st === 'lock' ? ['#7c8196', '#4b4f62'] : [C.stone, C.stoneD];
    draw(CASTLE, { p: P.pole, F: hex(flag), R: hex(roof[0]), r: hex(roof[1]), o: hex(stone[1]), s: hex(stone[0]), S: P.win, D: P.door }, x - 5, y - 13);
  });

  // fog over the locked island
  if (PHASE2_LOCKED) for (let y = 0; y < H; y++) for (let x = 262; x < W; x++) {
    const f = vn(x / 18, y / 18, 501) * .7 + vn(x / 6, y / 6, 502) * .3;
    const edge = Math.max(0, Math.min(1, (ell(x, y, 324, 85, 70, 86) + 0.15) * 2.2));
    const v = f * edge;
    const i = (y * W + x) * 4;
    const mix = v > .62 ? .78 : v > .5 ? ((x + y) & 1 ? .55 : .25) : v > .4 ? ((x + y) % 4 === 0 ? .35 : 0) : 0;
    if (!mix) continue;
    for (let k = 0; k < 3; k++) img.data[i + k] = img.data[i + k] * (1 - mix) + P.fog[k] * mix;
  }

  // ---- render with animated water sparkle ----
  const cv = mapCanvas, ctx = cv.getContext('2d');
  const base = new Uint8ClampedArray(img.data);
  let t = 0;
  function frame() {
    img.data.set(base);
    for (let y = 2; y < H; y += 3) for (let x = (y * 5 + t) % 23; x < W; x += 23) {
      const i = y * W + x; if (land[i] || toLand[i] < 4) continue;
      const j = i * 4; img.data[j] = 120; img.data[j + 1] = 170; img.data[j + 2] = 205;
    }
    ctx.putImageData(img, 0, 0);
    t = (t + 1) % 23;
  }
  frame(); every(450, frame);

  WP.forEach(([x, y], i) => { const p = document.createElement('div'); p.className = 'plaque ' + STATE(i); p.textContent = NAMES[i] + (worlds[i].done ? ' ★' : ''); p.style.left = x / W * 100 + '%'; p.style.top = (y + 2) / H * 100 + '%'; if (x < 48) p.style.transform = 'translateX(-15%)'; else if (x > 336) p.style.transform = 'translateX(-85%)'; host.appendChild(p); });

    // hotspots + the ninja (run along the roads to a picked world)
    WP.forEach(([x, y], i) => { const hs = document.createElement('div'); hs.className = 'wm-hot'; Object.assign(hs.style, { left: x / W * 100 + '%', top: (y - 4) / H * 100 + '%' }); hs.title = NAMES[i]; hs.onclick = () => go(i); host.appendChild(hs); });
    const route = []; const seg = (a, b, ctrl) => { const c = ctrl || [(a[0] + b[0]) / 2 + (a[1] - b[1]) * .18, (a[1] + b[1]) / 2 + (b[0] - a[0]) * .18]; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); const out = []; for (let k = 0; k <= n; k++) { const t = k / n; out.push([(1 - t) ** 2 * a[0] + 2 * (1 - t) * t * c[0] + t * t * b[0], (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * c[1] + t * t * b[1]]); } return out; };
    const widx = [0]; for (let i = 1; i < 18; i++) { route.push(...seg(WP[i - 1], WP[i], i === 12 ? [272, 66] : null)); widx.push(route.length - 1); }
    const hero = new Image(); hero.className = 'ow-ninja px-sprite'; host.appendChild(hero);
    const place = (x, y, flip) => { hero.style.left = x / W * 100 + '%'; hero.style.top = (y - 3) / H * 100 + '%'; hero.style.transform = `translate(-50%, -92%)${flip ? ' scaleX(-1)' : ''}`; };
    let k = widx[heroWorld], mover = null; place(...WP[heroWorld]); play(hero, mapNinja('idle', robe), 6);
    function go(i) {
      if (mover) { stop(mover); mover = null; }
      const b = widx[i];
      if (k === b) return onPick && onPick(i);
      const dir = b > k ? 1 : -1, step = Math.max(3, Math.ceil(Math.abs(b - k) / 48));
      play(hero, mapNinja('run', robe), 16);
      mover = every(16, () => {
        k += dir * step;
        if ((dir > 0 && k >= b) || (dir < 0 && k <= b)) { k = b; stop(mover); mover = null; place(...WP[i]); play(hero, mapNinja('idle', robe), 6); onPick && onPick(i); return; }
        const [x, y] = route[Math.min(route.length - 1, k)], [nx] = route[Math.min(route.length - 1, Math.max(0, k + dir))]; place(x, y, nx < x);
      });
    }
  }

  // ======================= battle arena backdrop =======================
  // fills `host` (position:relative) with the biome's arena; returns the ground line in host px from the top, and a px scale
  const arenaBiome = week => week === 'custom' ? 'dojo' : biomeForWeek(week);
  function mountArena(host, biome) {
    const [AW, AH] = ARENA.ARENA_SIZE;
    const cv = document.createElement('canvas'); cv.className = 'arena-bg'; cv.width = AW; cv.height = AH; host.prepend(cv);
    let t = 0; ARENA.renderArena(cv, biome, t); every(120, () => ARENA.renderArena(cv, biome, ++t));
    // cover the host, anchored at the bottom, so the ground line stays visible
    const layout = () => { const w = host.clientWidth, h = host.clientHeight, sc = Math.max(w / AW, h / AH); cv.style.width = AW * sc + 'px'; cv.style.height = AH * sc + 'px'; cv.style.left = (w - AW * sc) / 2 + 'px'; return { scale: sc, ground: h - (AH - ARENA.ARENA_GROUND[biome]) * sc }; };
    return { layout };
  }

  // ======================= weapon attack: ninja frames + fx overlay =======================
  // from/to are in overlay-canvas pixels; the overlay is a canvas in logical px (it is stretched with CSS)
  const rafs = new Set();
  function attack({ ninjaImg, foeImg, overlay, weapon = 'fists', robe = 'midnight', from, to, onHit, onEnd }) {
    const w = WEAPONS.find(x => x.id === weapon) || WEAPONS[0];
    const fr = attackFrames(w.id, robe), step = w.id === 'fists' ? 75 : 85, total = fr.length * step, fxStart = w.release * total;
    const end = Math.max(total, fxStart + w.fxMs) + 120, ctx = overlay.getContext('2d'), hits = w.hit.map(h => fxStart + h * w.fxMs), fired = new Set();
    if (ninjaImg._t) { stop(ninjaImg._t); ninjaImg._t = null; }
    const t0 = performance.now(); let id;
    const loop = now => {
      const el = now - t0; ctx.clearRect(0, 0, overlay.width, overlay.height);
      if (el >= end) { rafs.delete(id); onEnd && onEnd(); return; }
      ninjaImg.src = fr[Math.min(fr.length - 1, Math.floor(el / step))];
      GEAR.drawAttackFx(ctx, w, (el - fxStart) / w.fxMs, from, to);
      hits.forEach((h, k) => { if (el >= h && !fired.has(k)) { fired.add(k); onHit && onHit(k); } });
      rafs.delete(id); id = requestAnimationFrame(loop); rafs.add(id);
    };
    id = requestAnimationFrame(loop); rafs.add(id);
  }
  const stopAllBase = stopAll;
  function stopEverything() { stopAllBase(); rafs.forEach(cancelAnimationFrame); rafs.clear(); }

  // ======================= 3/4 overworld =======================
  function renderOverworld34(host, opts) {
    const robe = opts.robe || 'midnight';
    const api = OW34.renderOverworld34(host, { ...opts, heroFrames: { idle: mapNinja('idle', robe), run: mapNinja('run', robe) } });
    ow34Stops.add(api.stop); // Art.stopAll() also stops this map's timers
    return api;
  }
  const ow34Stops = new Set();
  function stopAllArt() { stopEverything(); ow34Stops.forEach(f => f()); ow34Stops.clear(); }

  const escHtmlArt = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return { stopAll: stopAllArt, NINJA_SIZE, ninja, mapNinja, attackFrames, attack, WEAPONS, ROBES, weaponIcon, monster, monsterSize, monsterName, monsterAttackName, isBossKind, foeFor, foeScale, worldForDifficulty, play, spriteImg, renderWorld, renderOverworld, renderOverworld34, mountArena, arenaBiome, biomeForWeek, biomeForDifficulty };
})();
