// Builds site/public/art.js from the approved design sketches in journal/design/.
// Usage: node scripts/build-art.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const D = p => fs.readFileSync(path.join(ROOT, 'journal', 'design', p), 'utf8');
const TEMPLATE = process.argv[2] || path.join(ROOT, 'scripts', 'art-template.js');
const slice = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error(`markers not found: ${a} … ${b}`); return src.slice(i, j); };
const must = (s, a, b) => { if (!s.includes(a)) throw new Error('missing: ' + a.slice(0, 60)); return s.replace(a, b); };

let chars = slice(D('characters-v2-sketch.html'), '  // ---------------- pixel pipeline ----------------', '  // ---------------- show ----------------');
chars = must(chars, "const ICE = ['#16263f'", "let ICE = ['#16263f'");
chars = must(chars, 'const wyrmPalette =', 'let wyrmPalette =');

const world = slice(D('world-maps-sketch.html'), '  const W = 384, H = 176, SC = 3;', '  const WORLDS = [');

let ow = slice(D('pixel-map-sketch.html'), '  const W = 384, H = 160, SC = 3, SEED = 1337;', '  // ---- plaques + hero ----');
ow = ow.replace(/\n  const STATE = i => [^\n]*\n/, '\n');
ow = must(ow, 'const PHASE2_LOCKED = true;', 'const PHASE2_LOCKED = false;');
ow = must(ow, "const cv = document.getElementById('map'), ctx = cv.getContext('2d');", 'const cv = mapCanvas, ctx = cv.getContext(\'2d\');');
ow = must(ow, 'frame(); setInterval(frame, 450);', 'frame(); every(450, frame);');
ow = must(ow, ": ['#7b7f91', '#4e5268'];", ": ['#5b7fae', '#34507a'];");
ow = must(ow, "'#8b8fa1'", "'#c9d2e2'");
ow += `  WP.forEach(([x, y], i) => { const p = document.createElement('div'); p.className = 'plaque ' + STATE(i); p.textContent = NAMES[i] + (worlds[i].done ? ' ★' : ''); p.style.left = x / W * 100 + '%'; p.style.top = (y + 2) / H * 100 + '%'; if (x < 48) p.style.transform = 'translateX(-15%)'; else if (x > 336) p.style.transform = 'translateX(-85%)'; host.appendChild(p); });\n`;

const ninjaStyle = slice(D('ninja-styles-sketch.html'), '  const hex = h =>', '  const players = [];');

// whole-sketch modules: everything in the sketch's <script> up to its demo/page code, wrapped in its own scope
const mod = (file, start, end, exportsList) => {
  const body = slice(D(file), start, end).slice(start.length);
  return `(() => {\n${body}\nreturn { ${exportsList} };\n})()`;
};
const gear = mod('gear-sketch.html', '<script>\n(function () {', '  /* ================= page ================= */', 'WEAPONS, ROBES, ninjaAttackFrames, drawAttackFx, weaponIconDataURL, styleFor, frames');
const bosses = mod('bosses-sketch.html', '<script>', '// ---------------- page ----------------', "BOSS_RIGS, WORLD_BOSSES, BOSS_NAMES, ATTACK_NAMES, MINION_RIGS, WORLD_MINIONS, MINION_NAMES, MINION_ATTACKS: typeof MINION_ATTACKS !== 'undefined' ? MINION_ATTACKS : {}, frames");
const arenas = mod('arenas-sketch.html', '<script>', '// ===================== demo', 'renderArena, ARENA_GROUND, ARENA_SIZE');
const ow34 = mod('overworld34-sketch.html', '<script>', '// ===================== demo', 'renderOverworld34, WORLD_XY_34, OW34_SIZE');

// String.replace would rewrite $$ and $& in the inserted code, so markers are swapped with split/join
const put = (s, marker, code) => { if (!s.includes(marker)) throw new Error('missing: ' + marker); return s.split(marker).join(code); };
let out = fs.readFileSync(TEMPLATE, 'utf8');
for (const [marker, code] of [['/*NINJASTYLE*/', ninjaStyle], ['/*CHARACTERS*/', chars], ['/*WORLDHELPERS*/', world], ['/*OVERWORLD*/', ow], ['/*GEAR*/', gear], ['/*BOSSES*/', bosses], ['/*ARENAS*/', arenas], ['/*OW34*/', ow34]]) out = put(out, marker, code);
fs.writeFileSync(path.join(ROOT, 'site', 'public', 'art.js'), out);
console.log('art.js built', out.length, 'bytes');
