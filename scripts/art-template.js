// Senior Dojo art — approved designs only: ninja (style C) + gear, a boss and a minion per world, battle arenas, 3/4 overworld, 3/4 world maps.
// Generated from journal/design/*-sketch.html by scripts/build-art.mjs; edit the sketches, then rebuild.
const Art = (() => {
  const timers = new Set();
  const every = (ms, fn) => { const id = setInterval(fn, ms); timers.add(id); return id; };
  const stop = id => { clearInterval(id); timers.delete(id); };
  function stopAll() { timers.forEach(clearInterval); timers.clear(); }

  // ======================= characters (rigged, pixelised) =======================
  const C = (() => {
/*CHARACTERS*/
    const WYRM_VARIANTS = {
      ice: [['#16263f', '#2f5680', '#5f97c8', '#a8d6f2'], ['#7a7262', '#cfc6b0', '#f2ecdc'], ['#122036', '#22406a', '#3d6a9c']],
      void: [['#0e0a1c', '#2a1d48', '#4a2f7a', '#8a5ac8'], ['#8a3a14', '#e07a3a', '#ffb07a'], ['#0a0612', '#1a1030', '#2e1c52']],
    };
    const wyrmVariantFrames = (n, breath, v) => { [ICE, HORN, MEM] = WYRM_VARIANTS[v]; wyrmPalette = [...ICE, ...HORN, ...MEM, '#b9fff8', '#ffffff', '#0b1020', '#e6f4ff']; return Array.from({ length: n }, (_, i) => pixelize(110, 84, ctx => drawWyrm(ctx, { f: i / n, breath }), wyrmPalette, false, SHADOW)); };
    return { ninjaFrames, ninjaMapFrames, frogFrames, wyrmVariantFrames, RAMPS };
  })();
  // the game's ninja: style C (shadow silhouette), chosen from journal/design/ninja-styles-sketch.html
  const N = (() => {
/*NINJASTYLE*/
    return { frames, STYLES };
  })();
  // ======================= gear (journal/design/gear-sketch.html) =======================
  const GEAR = /*GEAR*/;
  // ======================= bosses + minions (journal/design/bosses-sketch.html) =======================
  const BOSSES = /*BOSSES*/;
  // ======================= battle arenas (journal/design/arenas-sketch.html) =======================
  const ARENA = /*ARENAS*/;
  // ======================= 3/4 overworld (journal/design/overworld34-sketch.html) =======================
  const OW34 = /*OW34*/;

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
/*WORLDHELPERS*/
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
/*OVERWORLD*/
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
