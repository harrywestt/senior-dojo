// Senior Dojo front end. Only buttons marked 🪙 (class "coin") call Claude; everything else is free.
const app = document.getElementById('app');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const escHtml = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

async function api(path, opts) {
  const r = await fetch(path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}
const post = (p, body) => api(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body || {}) });

function toast(msg, kind = '') {
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg;
  $('#toasts').appendChild(t); setTimeout(() => t.remove(), kind === 'err' ? 8000 : 3500);
}
// In-game confirm modal (never the browser's native dialogs). Resolves true on confirm.
function ask({ title, body = '', confirm = 'OK', cancel = 'Cancel', coin = false, danger = false }) {
  return new Promise(resolve => {
    const m = document.createElement('div'); m.className = 'modal-backdrop';
    m.innerHTML = `<div class="modal panel ${danger ? '' : 'sun'}" role="dialog" aria-modal="true" aria-labelledby="mtitle">
      <div class="eyebrow" id="mtitle">${escHtml(title)}</div>
      ${body ? `<div class="modal-body">${body}</div>` : ''}
      ${coin ? '<div class="small" style="color:var(--sun-2);margin-top:10px">🪙 This uses Claude (one coin).</div>' : ''}
      <div class="row" style="justify-content:flex-end;gap:8px;margin-top:18px"><button class="btn ghost" data-v="0">${escHtml(cancel)}</button><button class="btn ${coin ? 'coin' : ''}" data-v="1"${danger ? ' style="background:linear-gradient(180deg,#f08a8a,#d65f5f 55%,#b8434b);color:#2a0808"' : ''}>${escHtml(confirm)}</button></div>
    </div>`;
    const close = v => { document.removeEventListener('keydown', key, true); m.classList.add('out'); setTimeout(() => m.remove(), 140); resolve(v); };
    const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(false); } if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); close(true); } };
    m.addEventListener('click', e => { if (e.target === m) close(false); const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v === '1'); });
    document.addEventListener('keydown', key, true);
    document.body.appendChild(m);
    m.querySelector('[data-v="1"]').focus();
  });
}
function banner(html) { const b = document.createElement('div'); b.className = 'banner'; b.innerHTML = html; document.body.appendChild(b); setTimeout(() => b.remove(), 1300); }

// A 🪙 button: disables itself while Claude works, so a double click never spends twice.
async function spend(btn, label, fn) {
  if (btn.disabled) return;
  const original = btn.innerHTML;
  btn.disabled = true; btn.classList.add('busy'); btn.innerHTML = label || 'Claude is thinking…';
  try { return await fn(); }
  catch (e) { toast(e.message, 'err'); }
  finally { btn.disabled = false; btn.classList.remove('busy'); btn.innerHTML = original; refreshCoins(); }
}

let S = null; // game state from /api/state
async function loadState() { S = await api('/api/state'); return S; }
async function refreshCoins() { try { const s = await api('/api/state'); S = s; const c = $('#coins'); if (c) c.textContent = `🪙 ${s.coins} today`; } catch {} }

// ---------- code + markdown ----------
const LANGS = { cs: 'cs', csharp: 'cs', 'c#': 'cs', ts: 'ts', tsx: 'ts', typescript: 'ts', js: 'ts', javascript: 'ts', jsx: 'ts', sql: 'sql', hcl: 'hcl', terraform: 'hcl', tf: 'hcl', json: 'json', bash: 'bash', sh: 'bash', shell: 'bash', yaml: 'bash', yml: 'bash', mermaid: 'bash', text: 'bash' };
KW.hcl = 'resource|variable|output|module|locals|data|provider|terraform|for_each|count|dynamic|content|true|false|null|for|in|if';
KW.json = 'true|false|null';
KW.bash = 'if|then|fi|for|do|done|echo|export|git|npm|pnpm|node|dotnet|terraform|aws';

function codeBlock({ file = '', lang = 'cs', source = '', bad = [], good = [], spot = false, id = '' }) {
  const l = LANGS[String(lang).toLowerCase()] || 'ts';
  const lines = String(source).replace(/\n$/, '').split('\n').map((ln, i) => {
    const n = i + 1;
    return `<div class="line${bad.includes(n) ? ' bad' : ''}${good.includes(n) ? ' good' : ''}" data-n="${n}"><span class="ln">${n}</span><span>${highlight(ln, l) || ' '}</span></div>`;
  }).join('');
  return `<div class="codeblock${spot ? ' spot' : ''}" ${id ? `id="${id}"` : ''}><div class="cb-head"><span class="dots"><i></i><i></i><i></i></span>${escHtml(file)}<span class="lang">${l.toUpperCase()}</span></div><div class="cb-body">${lines}</div></div>`;
}

function inlineMd(s) {
  return escHtml(s)
    .replace(/`([^`]+)`/g, '<code class="ic">$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g, '$1<i>$2</i>');
}
function md(src = '') {
  const blocks = [];
  src = String(src).replace(/```([\w#+-]*)[^\n]*\n([\s\S]*?)```/g, (_, lang, code) => { blocks.push(codeBlock({ lang: lang || 'ts', source: code })); return `\n\u0000${blocks.length - 1}\u0000\n`; });
  let html = '', list = null, para = [], tbl = [];
  const flushPara = () => { if (para.length) { html += `<p>${inlineMd(para.join(' '))}</p>`; para = []; } };
  const closeList = () => { if (list) { html += `</${list}>`; list = null; } };
  // small markdown tables (worked examples: input rows → output rows)
  const cells = r => r.trim().replace(/^\||\|$/g, '').split('|').map(c => c.trim());
  const flushTable = () => {
    if (!tbl.length) return;
    const rows = tbl.filter(r => !/^\|?\s*:?-{2,}/.test(r.trim()));
    const [head, ...body] = rows.map(cells);
    html += `<div class="mdt-wrap"><table class="mdt"><tr>${head.map(c => `<th>${inlineMd(c)}</th>`).join('')}</tr>${body.map(r => `<tr>${r.map(c => `<td>${c === 'NULL' ? '<span class="null">NULL</span>' : inlineMd(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;
    tbl = [];
  };
  for (const raw of src.split('\n')) {
    const line = raw.trimEnd();
    if (line.trim().startsWith('|')) { flushPara(); closeList(); tbl.push(line); continue; }
    flushTable();
    const blk = line.trim().match(/^\u0000(\d+)\u0000$/);
    if (blk) { flushPara(); closeList(); html += blocks[+blk[1]]; continue; }
    let m;
    if ((m = line.match(/^#{1,6}\s+(.*)/))) { flushPara(); closeList(); html += `<h4>${inlineMd(m[1])}</h4>`; continue; }
    if ((m = line.match(/^\s*[-*•]\s+(.*)/))) { flushPara(); if (list !== 'ul') { closeList(); html += '<ul>'; list = 'ul'; } html += `<li>${inlineMd(m[1])}</li>`; continue; }
    if ((m = line.match(/^\s*\d+[.)]\s+(.*)/))) { flushPara(); if (list !== 'ol') { closeList(); html += '<ol>'; list = 'ol'; } html += `<li>${inlineMd(m[1])}</li>`; continue; }
    if (!line.trim()) { flushPara(); closeList(); continue; }
    closeList(); para.push(line.trim());
  }
  flushTable(); flushPara(); closeList();
  return `<div class="md">${html}</div>`;
}

// ---------- shared chrome ----------
function hud(extra = '') {
  const p = S.player;
  const pct = p.nextAt ? Math.round(((S.xp - p.floor) / (p.nextAt - p.floor)) * 100) : 100;
  const hearts = [0, 1].map(i => `<span class="heart${i < (p.streak.freezes || 0) ? '' : ' off'}" title="streak freezes">♥</span>`).join('');
  return `<div class="panel hud">
    <span class="eyebrow">Lv ${p.index}</span><span style="font-weight:600">${escHtml(p.name)}</span>
    <div class="grow"><div class="xp"><i style="width:${pct}%"></i></div></div>
    <span class="small muted">${S.xp} / ${p.nextAt ?? '∞'} XP</span>
    <span title="streak">🔥 ${p.streak.current}</span><span>${hearts}</span>
    <span class="chip" title="badges">🏅 ${S.badges.length}</span><span class="chip cost" id="coins" title="Claude calls today">🪙 ${S.coins} today</span><span class="chip" title="endless best">∞ best ${(S.endless.best || 0).toLocaleString('en-GB')}</span><button class="chip gearbtn" id="gearbtn" title="Weapons and robes"><img src="${Art.weaponIcon(gear().weapon)}" alt=""> Gear</button>
    ${extra}
  </div>`;
}
function setScreen(html, lit = false) { Art.stopAll(); document.onkeydown = null; window.onresize = null; app.className = 'scr' + (lit ? ' lit' : ''); app.innerHTML = `<div class="wrap">${html}</div>`; window.scrollTo(0, 0); const gb = $('#gearbtn'); if (gb) gb.onclick = () => renderGear(); }
const gear = () => S.gear || { weapon: 'fists', robe: 'midnight' };
function stageCode(lessonId) {
  for (const w of S.worlds) { const i = w.lessons.findIndex(l => l.id === lessonId); if (i >= 0) return { code: w.lessons[i].type === 'boss' ? `Boss ${w.week}` : `${w.week}-${i + 1}`, world: w }; }
  const ci = (S.custom || []).findIndex(c => c.id === lessonId);
  if (ci >= 0) return { code: 'C-' + (ci + 1), world: null };
  return { code: 'Bonus', world: null };
}

// ---------- title ----------
function renderTitle() {
  const today = S.lesson ? S.lesson.title : 'Bonus round';
  setScreen(`<div style="display:grid;place-items:center;text-align:center;min-height:calc(100vh - 60px)"><div class="col" style="align-items:center;gap:22px">
    <div class="eyebrow" style="letter-spacing:9px;color:#f3ece4">Daily senior engineering training</div>
    <div style="display:flex;flex-direction:column;align-items:center"><div class="chrome" style="font-size:112px">SENIOR</div><div class="script" style="font-size:92px;margin-top:-24px">Dojo</div></div>
    <div id="sp-title" style="height:256px"></div>
    <div class="blink eyebrow" style="color:var(--sun-2);letter-spacing:4px">▶ Press start</div>
    <div class="row small muted"><span>Level ${S.player.index} · ${escHtml(S.player.name)}</span><span>🔥 ${S.player.streak.current}-day streak</span><span>Today: ${escHtml(today)}</span></div>
    <button class="btn" id="start" style="padding:11px 34px">Start</button>
  </div></div>`, true);
  $('#sp-title').appendChild(Art.spriteImg(Art.ninja('idle', gear().robe), ...Art.NINJA_SIZE, 4, 6));
  $('#start').onclick = () => renderMap();
  document.onkeydown = e => { if (e.key === 'Enter' && $('#start')) renderMap(); };
}

// ---------- map ----------
// short plaque labels for map stages
function shortTitle(l) {
  let t = String(l.short || l.title).replace(/\s*\(.*?\)\s*/g, ' ').trim();
  if (l.type === 'boss') return t.replace(/^.*?:\s*/, '');
  if (t.length > 26 && t.includes(':')) t = t.split(':')[0];
  if (t.length > 26) t = t.split(/,| and | & /)[0];
  return t.trim();
}

// ---------- topic search (free, runs locally) ----------
let SEARCH = null;
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9#+.\s-]/g, ' ');
const SYNONYMS = { auth: 'oauth jwt auth0 authorisation authentication', db: 'sql postgres database', k8s: 'kubernetes', tf: 'terraform', ai: 'llm agent rag prompt', perf: 'performance index slow', queue: 'sqs sns eventbridge messaging', cache: 'caching redis', test: 'testing tests', ci: 'cicd pipeline', ddd: 'domain-driven bounded context aggregate' };
function searchStages(query) {
  const words = norm(query).split(/\s+/).filter(w => w.length > 1);
  if (!words.length || !SEARCH) return [];
  const out = [];
  const esc = a => a.replace(/[.*+?^${}()|[\]\\#]/g, m => '\\' + m);
  // whole-word (or word-prefix) matches only, so "groups" doesn't match "GROUP BY" via a substring
  const hit = (text, a) => new RegExp('(^|[^a-z0-9])' + esc(a) + (a.length > 3 ? '' : '([^a-z0-9]|$)')).test(text);
  for (const s of SEARCH) {
    const fields = [[norm(s.title + ' ' + s.short), 6], [norm(s.track), 4], [norm(s.mustCover.join(' ')), 2], [norm(s.objectives.join(' ') + ' ' + s.onTheJob.join(' ')), 1.5], [norm(s.theme + ' ' + s.interviewQ), 1]];
    let score = 0, hits = 0, snippet = '';
    for (const w of words) {
      const alts = [w, ...(SYNONYMS[w] || '').split(' ').filter(Boolean)];
      let best = 0;
      for (const [text, weight] of fields) if (alts.some(a => hit(text, a))) best = Math.max(best, weight);
      if (best) hits++;
      score += best;
      if (!snippet) snippet = s.mustCover.find(m => alts.some(a => hit(norm(m), a))) || '';
    }
    if (!score) continue;
    score *= hits / words.length; // results that cover every word rank far above partial ones
    if (s.type === 'boss') score *= .8;
    out.push({ s, score, snippet, full: hits === words.length });
  }
  out.sort((a, b) => b.score - a.score);
  const top = out[0]?.score || 0;
  return out.filter(r => r.score >= top * .35).slice(0, 8); // drop the long tail of weak matches
}
function openStage(s) {
  if (s.custom) return renderLesson(s.id);
  const w = S.worlds.find(x => x.week === s.week);
  return w ? renderWorld(w.week, s.id) : renderLesson(s.id);
}
async function wireSearch() {
  const q = $('#q'), box = $('#results');
  if (!SEARCH) SEARCH = await api('/api/search-index').catch(() => []);
  let sel = 0, hits = [];
  const draw = () => {
    const query = q.value.trim();
    if (!query) { box.hidden = true; return; }
    hits = searchStages(query);
    const world = s => s.custom ? 'Custom Dojo' : S.worlds.find(w => w.week === s.week)?.name || '';
    const code = s => s.custom ? 'C' : s.type === 'boss' ? 'Boss ' + s.week : stageCode(s.id).code;
    const weak = !hits.length || !hits[0].full || hits[0].score < 4; // offer a custom stage when nothing covers the whole query
    box.innerHTML = hits.map((r, i) => `<button class="result${i === sel ? ' sel' : ''}" data-i="${i}">
        <span class="chip">${escHtml(code(r.s))}</span>
        <span class="rt"><b>${escHtml(r.s.title)}</b><span class="small muted">${escHtml(r.s.track)} · ${escHtml(world(r.s))}${r.s.status === 'done' ? ' · <span style="color:var(--ok)">cleared</span>' : ''}</span>${r.snippet ? `<span class="small" style="color:#cfd4e4">${inlineMd(r.snippet)}</span>` : ''}</span>
      </button>`).join('') + (weak ? `<button class="result make" data-make="1"><span class="chip cost">🪙</span><span class="rt"><b>Create a stage on “${escHtml(query)}”</b><span class="small muted">${hits.length ? 'Not quite it? ' : 'Nothing in the course covers this yet. '}Claude writes a custom stage for it (about a minute).</span></span></button>` : '');
    box.hidden = false;
    $$('.result[data-i]', box).forEach(b => b.onclick = () => openStage(hits[+b.dataset.i].s));
    const mk = $('.result.make', box); if (mk) mk.onclick = () => spend(mk, 'Designing your stage…', async () => { const st = await post('/api/claude/stage', { topics: query }); toast('Stage ready: ' + st.title, 'ok'); S = await loadState(); SEARCH = null; renderLesson(st.id); });
  };
  q.oninput = () => { sel = 0; draw(); };
  q.onkeydown = e => {
    const n = box.querySelectorAll('.result').length;
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(n - 1, sel + 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); box.querySelectorAll('.result')[sel]?.click(); }
    else if (e.key === 'Escape') { q.value = ''; box.hidden = true; q.blur(); }
  };
  if (!window.__searchDoc) { // attach once; look the elements up each time because the map re-renders
    window.__searchDoc = true;
    document.addEventListener('keydown', e => { const qq = $('#q'); if (e.key === '/' && qq && document.activeElement !== qq && !e.target.matches('input, textarea')) { e.preventDefault(); qq.focus(); } });
    document.addEventListener('click', e => { const b = $('#results'); if (b && !e.target.closest('#search')) b.hidden = true; });
  }
}

// ---------- overworld ----------
function renderMap() {
  document.onkeydown = null;
  const curWorld = S.worlds.find(w => w.current) || S.worlds[0];
  const todayCard = S.lesson ? (() => {
    const sc = stageCode(S.lesson.id);
    return `<div class="eyebrow">Suggested · ${stageLabel(sc)}</div>
      <div style="font-size:17px;font-weight:650;margin:6px 0 4px">${escHtml(S.lesson.title)}</div>
      <div class="small muted" style="margin-bottom:14px">${escHtml(S.lesson.track?.name || '')} · or pick any world on the map</div>`;
  })() : `<div class="eyebrow">Every stage cleared</div><div style="margin:6px 0 14px">Endless mode and reviews keep you sharp.</div>`;
  const redo = S.redo?.length ? `<div class="small muted" style="margin-top:10px">↩ To redo: ${S.redo.map(r => `<a href="#" data-redo="${r.id}" style="color:var(--sun-2)">${escHtml(r.title)}</a>`).join(', ')}</div>` : '';
  setScreen(`${hud()}
    <div class="search panel" id="search">
      <span class="search-icon">⌕</span>
      <input class="input" id="q" placeholder="Search a topic: caching, OAuth, window functions, Terraform state…" autocomplete="off" spellcheck="false">
      <kbd>/</kbd>
      <div class="results" id="results" hidden></div>
    </div>
    <div class="panel" style="padding:0;overflow:hidden"><div id="ow"></div></div>
    <div class="world-list">${S.worlds.map(w => `<button class="chip" data-w="${w.week}"${w.current ? ' style="color:var(--sun-2)"' : ''}>${w.week} · ${escHtml(w.name)}${w.done ? ' ★' : ''}</button>`).join('')}</div>
    <div class="row" style="margin-top:18px;align-items:stretch">
      <div class="panel grow">
        <div class="row" style="justify-content:space-between"><span class="eyebrow">Custom Dojo · your own stages</span><span class="small muted">Any topic, or a few together</span></div>
        <div class="row" style="margin-top:12px;gap:8px;flex-wrap:wrap">${(S.custom || []).map((c, i) => `<button class="chip stagepick" data-id="${c.id}" style="cursor:pointer;font-size:13px;padding:6px 12px;${c.status === 'done' ? 'color:var(--ok)' : ''}">${c.status === 'done' ? '★ ' : ''}C-${i + 1} · ${escHtml(c.short)} <span style="opacity:.6">${'★'.repeat(c.difficulty || 2)}</span></button>`).join('') || '<span class="small muted">No custom stages yet.</span>'}</div>
        <form class="row" id="mkstage" style="margin-top:14px;gap:8px">
          <input class="input" id="topics" placeholder="e.g. Kafka consumer groups · Redis + caching patterns" autocomplete="off">
          <select class="input" id="diff" style="flex:none;width:150px"><option value="">Any difficulty</option><option value="1">★ Fundamentals</option><option value="2">★★</option><option value="3">★★★ Senior</option><option value="4">★★★★</option><option value="5">★★★★★ Staff</option></select>
          <button class="btn coin" id="mkgo">Create a stage</button>
        </form>
        ${redo}
      </div>
      <div class="panel sun" style="width:350px">${todayCard}
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
          ${S.lesson ? `<button class="btn" id="enter" style="grid-column:span 2">▶ Go to stage</button>` : ''}
          <button class="btn ghost" id="review" ${S.dueReviews.length || S.worlds.some(w => w.lessons.some(l => l.status === "done")) ? "" : "data-off title=\"Clear a stage first: its questions come back here\""}>↻ Review · ${S.dueReviews.length}</button><button class="btn ghost" id="endless" ${S.worlds.some(w => w.lessons.some(l => l.status === "done")) ? "" : "data-off title=\"Clear a stage to unlock endless mode\""}>∞ Endless</button>
        </div>
      </div>
    </div>`);
  wireSearch();
  Art.renderOverworld34($('#ow'), { worlds: S.worlds.map(w => ({ week: w.week, name: w.name, done: w.done, current: w.current })), heroWorld: curWorld.week - 1, robe: gear().robe, onPick: i => renderWorld(i + 1), onCustom: renderCustomDojo });
  $$('.stagepick').forEach(n => n.onclick = () => renderLesson(n.dataset.id));
  $$('.world-list [data-w]').forEach(b => b.onclick = () => renderWorld(+b.dataset.w));
  $$('[data-redo]').forEach(a => a.onclick = e => { e.preventDefault(); renderLesson(a.dataset.redo); });
  if ($('#enter')) $('#enter').onclick = () => { const w = stageCode(S.lesson.id).world; w ? renderWorld(w.week, S.lesson.id) : renderLesson(S.lesson.id); };
  $('#review').onclick = startReview;
  $('#endless').onclick = renderEndless;
  $('#mkstage').onsubmit = e => {
    e.preventDefault();
    const topics = $('#topics').value.trim(); if (!topics) return toast('Name a topic first');
    spend($('#mkgo'), 'Designing your stage…', async () => { const st = await post('/api/claude/stage', { topics, difficulty: $('#diff').value }); toast('Stage ready: ' + st.title, 'ok'); S = await loadState(); renderLesson(st.id); });
  };
}

// ---------- gear: weapons unlock by level, robes are won ----------
const ROBE_RULES = {
  midnight: () => true,
  crimson: () => (S.bossesBeaten || 0) >= 3,
  ivory: () => S.badges.some(b => b.id === 'streak-7'),
  jade: () => (S.perfectStages || 0) >= 5,
  gold: () => S.badges.some(b => b.id === 'senior-certified'),
  void: () => S.badges.some(b => b.id === 'staff-certified'),
};
function renderGear() {
  const lv = S.player.index, g = gear();
  const weapons = Art.WEAPONS.map(w => { const locked = w.level > lv; return `<button class="wcard${locked ? ' locked' : ''}${w.id === g.weapon ? ' on' : ''}" data-w="${w.id}" ${locked ? 'disabled' : ''}>
      <img class="ico" src="${Art.weaponIcon(w.id)}" alt=""><div class="grow"><div class="row" style="justify-content:space-between"><b>${escHtml(w.name)}</b><span class="chip lv">Lv ${w.level}</span></div>
      <div class="small muted">${locked ? 'Unlocks at level ' + w.level : escHtml(w.desc)}</div></div></button>`; }).join('');
  const robes = Art.ROBES.map(r => { const open = (ROBE_RULES[r.id] || (() => false))(); return `<button class="rcard${open ? '' : ' locked'}${r.id === g.robe ? ' on' : ''}" data-r="${r.id}" ${open ? '' : 'disabled'}>
      <img class="px-sprite" src="${Art.ninja('idle', r.id)[0]}" alt=""><b>${escHtml(r.name)}</b><span class="small muted">${open ? (r.id === g.robe ? 'Wearing' : 'Unlocked') : '🔒 ' + escHtml(r.how)}</span></button>`; }).join('');
  setScreen(`${hud()}
    <div class="row" style="justify-content:space-between;margin-bottom:12px"><div class="row" style="gap:14px"><button class="btn ghost sm" id="back">◀ World map</button><span class="eyebrow">Gear</span></div><span class="small muted">Weapons unlock as you level up. Robes are won.</span></div>
    <div class="stage" id="stage" style="gap:200px"><div style="display:flex;flex-direction:column;align-items:center"><span id="sp-ninja"></span><div class="shadow" style="width:90px"></div></div>
      <div style="display:flex;flex-direction:column;align-items:center"><span id="sp-foe"></span><div class="shadow" style="width:100px"></div></div></div>
    <div class="row" style="justify-content:center;margin:8px 0 18px"><span class="small muted">Pick a weapon to try it on the training dummy.</span></div>
    <div class="eyebrow" style="margin-bottom:10px">Weapons · you are level ${lv}</div><div class="gear-grid">${weapons}</div>
    <div class="eyebrow" style="margin:22px 0 10px">Robes</div><div class="robe-grid">${robes}</div>`);
  mountFighters('tadpole', { biome: 'dojo', small: true });
  $('#back').onclick = () => renderMap();
  const equip = async patch => { S.gear = await post('/api/gear', patch); };
  $$('.wcard[data-w]').forEach(b => b.onclick = async () => { await equip({ weapon: b.dataset.w }); $$('.wcard').forEach(x => x.classList.toggle('on', x === b)); const gb = $('#gearbtn img'); if (gb) gb.src = Art.weaponIcon(b.dataset.w); react(true); });
  $$('.rcard[data-r]').forEach(b => b.onclick = async () => { await equip({ robe: b.dataset.r }); renderGear(); });
}

// ---------- Custom Dojo: your own stages ----------
function renderCustomDojo() {
  setScreen(`${hud()}
    <div class="row" style="justify-content:space-between;margin-bottom:12px"><div class="row" style="gap:14px"><button class="btn ghost sm" id="back">◀ World map</button><span class="eyebrow">Custom Dojo · your own stages</span></div><span class="small muted">Any topic, or a few together</span></div>
    <div class="stage" id="stage" style="gap:200px"><div style="display:flex;flex-direction:column;align-items:center"><span id="sp-ninja"></span><div class="shadow" style="width:90px"></div></div>
      <div style="display:flex;flex-direction:column;align-items:center"><span id="sp-foe"></span><div class="shadow" style="width:100px"></div></div></div>
    <div class="panel" style="margin-top:14px">
      <div class="row" style="gap:8px;flex-wrap:wrap">${(S.custom || []).map((c, i) => `<button class="chip stagepick" data-id="${c.id}" style="cursor:pointer;font-size:13px;padding:6px 12px;${c.status === 'done' ? 'color:var(--ok)' : ''}">${c.status === 'done' ? '★ ' : ''}C-${i + 1} · ${escHtml(c.short)} <span style="opacity:.6">${'★'.repeat(c.difficulty || 2)}</span></button>`).join('') || '<span class="small muted">No custom stages yet. Name a topic below.</span>'}</div>
      <form class="row" id="mkstage" style="margin-top:14px;gap:8px">
        <input class="input" id="topics" placeholder="e.g. Kafka consumer groups · Redis + caching patterns" autocomplete="off">
        <select class="input" id="diff" style="flex:none;width:150px"><option value="">Any difficulty</option><option value="1">★ Fundamentals</option><option value="2">★★</option><option value="3">★★★ Senior</option><option value="4">★★★★</option><option value="5">★★★★★ Staff</option></select>
        <button class="btn coin" id="mkgo">Create a stage</button>
      </form>
    </div>`);
  mountFighters(Art.foeFor(5), { biome: 'dojo', small: true });
  $('#back').onclick = () => renderMap();
  $$('.stagepick').forEach(n => n.onclick = () => renderLesson(n.dataset.id));
  $('#mkstage').onsubmit = e => {
    e.preventDefault();
    const topics = $('#topics').value.trim(); if (!topics) return toast('Name a topic first');
    spend($('#mkgo'), 'Designing your stage…', async () => { const st = await post('/api/claude/stage', { topics, difficulty: $('#diff').value }); toast('Stage ready: ' + st.title, 'ok'); S = await loadState(); renderLesson(st.id); });
  };
}

// ---------- a world's own 3/4 map ----------
function renderWorld(week, walkTo) {
  const w = S.worlds.find(x => x.week === week);
  const cleared = w.lessons.filter(l => l.status === 'done').length;
  const epic = Math.min(5, Math.ceil(week / 3.6));
  const suggestedIdx = w.lessons.findIndex(l => S.lesson && l.id === S.lesson.id);
  const heroAt = suggestedIdx >= 0 ? suggestedIdx : Math.max(0, w.lessons.findIndex(l => l.status !== 'done'));
  setScreen(`${hud()}
    <div class="row" style="justify-content:space-between;margin-bottom:12px">
      <div class="row" style="gap:14px"><button class="btn ghost sm" id="back">◀ World map</button><span class="eyebrow">World ${week} · ${escHtml(w.name)}</span><span class="small" style="color:var(--sun-2);letter-spacing:2px">${'★'.repeat(epic)}${'☆'.repeat(5 - epic)}</span></div>
      <span class="small muted">${cleared} of ${w.lessons.length} cleared · pick any stage</span>
    </div>
    <div class="panel" style="padding:0;overflow:hidden"><div id="wm"></div></div>
    <div class="row" style="margin-top:14px;gap:8px;flex-wrap:wrap">${w.lessons.map((l, i) => `<button class="chip stagepick" data-i="${i}" style="cursor:pointer;font-size:13px;padding:6px 12px;${l.status === 'done' ? 'color:var(--ok)' : ''}">${l.type === 'boss' ? '☠' : `${week}-${i + 1}`} · ${escHtml(l.title)}${l.bestPct != null ? ` · ${l.bestPct}%` : ''}</button>`).join('')}</div>`);
  const states = w.lessons.map(l => l.status === 'done' ? 'done' : (S.lesson && l.id === S.lesson.id) || l.status === 'redo' ? 'cur' : 'open');
  const map = Art.renderWorld($('#wm'), {
    biome: Art.biomeForWeek(week), seed: 1000 + week * 17,
    labels: w.lessons.map(shortTitle), codes: w.lessons.map((_, i) => `${week}-${i + 1}`), states, heroAt, robe: gear().robe,
    onPick: i => map.moveTo(i, () => renderLesson(w.lessons[i].id)),
  });
  $('#back').onclick = () => renderMap();
  $$('.stagepick').forEach(n => n.onclick = () => { const i = +n.dataset.i; map.moveTo(i, () => renderLesson(w.lessons[i].id)); });
  if (walkTo) { const i = w.lessons.findIndex(l => l.id === walkTo); if (i >= 0) setTimeout(() => map.moveTo(i, () => renderLesson(walkTo)), 450); }
}

const stageLabel = sc => sc.code.startsWith('Boss') ? sc.code : 'Stage ' + sc.code;

// ---------- boss intro (no lesson deck: the boss is the lesson) ----------
function renderBossIntro(spec, quiz, sc) {
  const week = sc.world?.week ?? 'custom', kind = foeForStage(spec.id, true).kind, [mw, mh] = Art.monsterSize(kind);
  const name = spec.title.replace(/^.*?:\s*/, '');
  const fight = quiz
    ? '<button class="btn" id="fight" style="padding:12px 28px;font-size:15px">⚔ Fight · free</button><span class="small muted">The fight is saved, so it costs nothing.</span>'
    : '<button class="btn coin" id="summon" style="padding:12px 28px;font-size:15px;color:#2a0f08;background:linear-gradient(180deg,#ffc89a,#ff9a5a 55%,#f07f45)">Summon the boss ⚔</button><span class="small muted">Claude writes the fight once (about a minute); after that it is free.</span>';
  const jobs = (spec.onTheJob || []).map(j => `<div class="panel grow"><div class="eyebrow">On the job</div><div style="margin-top:8px">${inlineMd(j)}</div></div>`).join('');
  setScreen(`<div class="panel hud"><span class="eyebrow" style="color:#e9a3a3">${stageLabel(sc)}</span><span style="font-weight:600">${escHtml(name)}</span><div class="grow"></div><span class="chip cost" id="coins">🪙 ${S.coins} today</span><button class="btn ghost sm" id="back">◀ Map</button></div>
    <div class="panel boss-intro">
      <div class="boss-stage" id="bossSprite"></div>
      <div class="col" style="gap:12px">
        <div class="eyebrow" style="color:#e9a3a3">World ${week} boss · ${escHtml(Art.monsterName(kind))} · ${escHtml(Art.monsterAttackName(kind))}</div>
        <div class="chrome" style="font-size:44px;line-height:1.05">${escHtml(name.toUpperCase())}</div>
        <div class="small muted" style="font-style:italic">${escHtml(spec.theme || '')}</div>
        <div class="md" style="font-size:15.5px">${inlineMd(spec.exercise.prompt)}</div>
        <div class="row" style="gap:8px;flex-wrap:wrap"><span class="chip" style="color:var(--sun-2)">⚔ Double XP</span><span class="chip">6 questions + a special move worth 40</span></div>
        <div class="row" style="margin-top:6px">${fight}</div>
      </div>
    </div>
    ${jobs ? `<div class="row" style="align-items:stretch;margin-top:18px">${jobs}</div>` : ''}`);
  { const host = $('#bossSprite'); host.classList.add('arena'); const { layout } = Art.mountArena(host, foeForStage(spec.id, true).biome); const lay = () => { const { ground } = layout(); host.style.paddingBottom = Math.max(0, host.clientHeight - ground - 4) + 'px'; return ground; };
    const room = lay() - 12; host.appendChild(Art.spriteImg(Art.monster(kind, 'idle'), mw, mh, Art.foeScale(kind, room, 3), 8)); window.onresize = lay; }
  $('#back').onclick = () => (sc.world ? renderWorld(sc.world.week) : renderMap());
  if ($('#fight')) $('#fight').onclick = () => startBattle(spec.id, quiz);
  if ($('#summon')) $('#summon').onclick = e => spend(e.currentTarget, 'Summoning… (about a minute)', async () => { const q = await post('/api/claude/quiz/' + spec.id); startBattle(spec.id, q); });
}

// ---------- lesson ----------
let chatHistory = [];
async function renderLesson(id) {
  const data = await api('/api/lesson/' + id);
  const { spec, lesson, quiz, extras } = data;
  const sc = stageCode(id);
  const isBoss = spec.type === 'boss';
  chatHistory = [];
  if (isBoss) return renderBossIntro(spec, quiz, sc);
  const jobs = (lesson?.onTheJob?.length ? lesson.onTheJob.map(j => `<b>${escHtml(j.title)}.</b> ${inlineMd(j.story)}`) : (spec.onTheJob || []).map(inlineMd))
    .map(t => `<div class="panel grow"><div class="eyebrow">On the job</div><div style="margin-top:8px">${t}</div></div>`).join('');
  const briefing = `<div class="panel">
      <div class="row" style="justify-content:space-between"><span class="eyebrow">${isBoss ? 'Boss brief' : 'Briefing'} <span class="chip free" style="margin-left:6px;letter-spacing:0">free</span></span>${!isBoss && !lesson ? '<span class="small muted">Press 🪙 Generate full lesson for the worked lesson</span>' : ''}</div>
      ${isBoss ? `<div style="margin-top:10px">${inlineMd(spec.exercise.prompt)}</div>` : `
      <div class="row" style="align-items:flex-start;margin-top:8px;gap:24px">
        <div class="grow"><div class="small muted">You'll be able to</div><ul class="list-clean">${spec.objectives.map(o => `<li>${inlineMd(o)}</li>`).join('')}</ul></div>
        <div class="grow"><div class="small muted">Must know</div><ul class="list-clean">${spec.mustCover.map(o => `<li>${inlineMd(o)}</li>`).join('')}</ul></div>
      </div>
      ${spec.pitfalls?.length ? `<div class="small muted" style="margin-top:10px">Pitfalls</div><ul class="list-clean">${spec.pitfalls.map(o => `<li>${inlineMd(o)}</li>`).join('')}</ul>` : ''}`}
      <div class="small muted" style="margin-top:12px">Interview question: <span style="color:var(--fg)">${escHtml(spec.interviewQ)}</span></div>
    </div>`;
  // the lesson is a deck: long sections are split into ~200-word pages at paragraph breaks
  const splitWords = (markdown, max = 200) => { // screen-sized pages, split at paragraph breaks
    const blocks = String(markdown || '').split(/\n\s*\n/); const pages = []; let cur = [], n = 0;
    // code and table rows take screen space out of proportion to their words: count each line as ~9 words
    const words = s => { const lines = (s.match(/```[\s\S]*?```/g) || []).reduce((n, b) => n + b.split('\n').length, 0) + (s.match(/^\s*\|.*$/gm) || []).filter(r => !/^\s*\|?\s*:?-{2,}/.test(r)).length; return s.replace(/```[\s\S]*?```/g, ' ').replace(/^\s*\|.*$/gm, ' ').split(/\s+/).filter(Boolean).length + lines * 9; };
    for (const b of blocks) { const w = words(b); if (n && n + w > max) { pages.push(cur.join('\n\n')); cur = []; n = 0; } cur.push(b); n += w; }
    if (cur.length) pages.push(cur.join('\n\n'));
    return pages;
  };
  // every page has a key (extras attach to it) and its source text (so an extra can be about that page)
  const pages = [...(jobs ? [{ key: 'jobs', title: 'On the job', html: `<div class="jobs">${jobs}</div>`, text: (lesson?.onTheJob || []).map(j => j.title + '. ' + j.story).join('\n\n') || (spec.onTheJob || []).join('\n\n') }] : []), { key: 'brief', title: isBoss ? 'Boss brief' : 'Briefing', html: briefing, text: [...spec.objectives, ...spec.mustCover].join('\n') }];
  if (lesson) {
    pages.push({ key: 'idea', text: lesson.oneLiner, title: 'The idea', html: `<div class="panel"><div class="oneliner">${inlineMd(lesson.oneLiner)}</div>${(lesson.code || []).length ? `<div class="col" style="gap:10px;margin-top:16px">${lesson.code.map(c => `<div>${c.caption ? `<div class="caption">${escHtml(c.caption)}</div>` : ''}${codeBlock(c)}</div>`).join('')}</div>` : ''}</div>` });
    for (const s of lesson.sections || []) { const parts = splitWords(s.markdown); parts.forEach((m, k) => pages.push({ key: `sec:${s.heading}:${k}`, text: m, title: s.heading + (parts.length > 1 ? ` (${k + 1}/${parts.length})` : ''), html: `<div class="panel section"><h3>${escHtml(s.heading)}${parts.length > 1 ? ` · ${k + 1}/${parts.length}` : ''}</h3>${md(m)}</div>` })); }
    if (lesson.soundbite) pages.push({ key: 'soundbite', text: lesson.soundbite, title: 'Interview soundbite', html: `<div class="panel sun"><div class="eyebrow">Interview soundbite</div><div style="margin-top:8px;font-size:17px;line-height:1.5">${inlineMd(lesson.soundbite)}</div><div class="small muted" style="margin-top:14px">Asked as: ${escHtml(spec.interviewQ)}</div></div>` });
  }
  // an extra sits right after the page it was asked from (after any extras already there); old ones without a page go last
  const placeExtra = (x, parentKey) => {
    const pg = { key: 'extra', parent: parentKey, title: extraTitle(x), html: renderExtra(x), text: x.markdown || '' };
    let i = parentKey ? pages.findIndex(p => p.key === parentKey) : -1;
    if (i < 0) { pages.push(pg); return pages.length - 1; }
    while (i + 1 < pages.length && pages[i + 1].parent === parentKey) i++;
    pages.splice(i + 1, 0, pg); return i + 1;
  };
  (extras || []).forEach(x => placeExtra(x, x.page));
  let page = 0;
  const fightBtn = quiz ? `<button class="btn" id="fight">⚔ Fight · free</button>` : `<button class="btn coin" id="summon" style="color:#2a0f08;background:linear-gradient(180deg,#ffc89a,#ff9a5a 55%,#f07f45)">Summon monster ⚔</button>`;
  setScreen(`<div class="panel hud"><span class="eyebrow" style="color:var(--sun-2)">${stageLabel(sc)}</span><span style="font-weight:600">${escHtml(spec.title)}</span><div class="grow"></div><span class="chip cost" id="coins">🪙 ${S.coins} today</span><button class="btn ghost sm" id="back">◀ Map</button></div>
    <div class="row" style="align-items:flex-start;gap:18px">
      <div class="col grow">
        <div class="deck-nav"><button class="btn ghost sm" id="prev">◀</button><div class="dots" id="dots"></div><span class="small muted" id="ptitle"></span><div class="grow"></div>
          ${!isBoss && !lesson ? '<button class="btn coin sm" id="gen">Generate full lesson</button>' : ''}${!isBoss && lesson ? '<button class="btn coin sm" id="regen" title="Rewrite this lesson (replaces the saved one)">Rewrite</button>' : ''}<button class="btn sm" id="next">Next ▶</button></div>
        <div class="deck-page col" id="page"></div>
        <div class="row" style="flex-wrap:wrap;gap:8px">
          ${isBoss ? '' : `<button class="btn coin" data-ask="simpler">Explain simpler</button><button class="btn coin" data-ask="deeper">Go deeper</button><button class="btn coin" data-ask="draw">Draw it</button><button class="btn coin" data-ask="example">Another example</button>`}
          <div class="grow"></div>${fightBtn}
        </div>
      </div>
      <div class="panel col chat" style="width:330px;gap:10px">
        <div class="row" style="justify-content:space-between"><span class="eyebrow">Sensei</span><span class="chip cost">🪙 per message</span></div>
        <div class="msgs" id="msgs"><div class="m">Ask about this lesson, or paste code and I'll tell you where it bends the rules.</div></div>
        <form class="row" style="gap:8px" id="chatform"><input class="input" id="chatin" placeholder="Ask about this lesson…" autocomplete="off"><button class="btn coin sm" id="send">Send</button></form>
      </div>
    </div>`);
  const show = i => {
    page = Math.max(0, Math.min(pages.length - 1, i));
    $('#page').innerHTML = pages[page].html;
    $('#ptitle').textContent = `${page + 1} / ${pages.length} · ${pages[page].title}`;
    $('#dots').innerHTML = pages.map((_, k) => `<i class="${k === page ? 'on' : ''}" data-k="${k}"></i>`).join('');
    $$('#dots i').forEach(d => d.onclick = () => show(+d.dataset.k));
    $('#prev').disabled = page === 0; $('#next').disabled = page === pages.length - 1;
  };
  show(0);
  $('#prev').onclick = () => show(page - 1); $('#next').onclick = () => show(page + 1);
  document.onkeydown = e => { if (e.target.matches('input, textarea')) return; if (e.key === 'ArrowRight') show(page + 1); if (e.key === 'ArrowLeft') show(page - 1); };
  $('#back').onclick = () => (sc.world ? renderWorld(sc.world.week) : renderMap());
  if ($('#regen')) $('#regen').onclick = async e => {
    const btn = e.currentTarget;
    if (await ask({ title: 'Rewrite this lesson?', body: 'Claude writes a fresh version in the current style. It replaces the saved one.', confirm: 'Rewrite', coin: true }))
      spend(btn, 'Rewriting… (~1 min)', async () => { await post('/api/claude/lesson/' + id); renderLesson(id); });
  };
  if ($('#gen')) $('#gen').onclick = e => spend(e.currentTarget, 'Writing your lesson… (~1 min)', async () => { await post('/api/claude/lesson/' + id); renderLesson(id); });
  $$('[data-ask]').forEach(b => b.onclick = () => spend(b, b.dataset.ask === 'draw' ? 'Drawing…' : 'Thinking…', async () => {
    const cur = pages[page], parent = cur.parent || cur.key, base = pages.find(p => p.key === parent) || cur;
    const item = await post('/api/claude/ask/' + id, { kind: b.dataset.ask, focus: { key: parent, heading: base.title, text: base.text || '' } });
    show(placeExtra(item, parent));
  }));
  if ($('#fight')) $('#fight').onclick = () => startBattle(id, quiz);
  if ($('#summon')) $('#summon').onclick = e => spend(e.currentTarget, 'Summoning… (~1 min)', async () => { const q = await post('/api/claude/quiz/' + id); startBattle(id, q); });
  $('#chatform').onsubmit = e => {
    e.preventDefault();
    const msg = $('#chatin').value.trim(); if (!msg) return;
    $('#chatin').value = '';
    $('#msgs').insertAdjacentHTML('beforeend', `<div class="m me">${escHtml(msg)}</div>`);
    spend($('#send'), '…', async () => {
      const r = await post('/api/claude/ask/' + id, { kind: 'chat', message: msg, history: chatHistory });
      chatHistory.push({ role: 'me', text: msg }, { role: 'sensei', text: r.markdown });
      $('#msgs').insertAdjacentHTML('beforeend', `<div class="m">${md(r.markdown)}</div>`);
      $('#msgs').scrollTop = 1e9;
    });
  };
}
const extraTitle = x => ({ simpler: 'Explained simply', deeper: 'Going deeper', example: 'Another example', draw: 'Diagram' }[x.kind] || x.kind);
function renderExtra(x) {
  const title = extraTitle(x);
  const body = x.kind === 'draw'
    ? `<img class="svgdiagram" alt="diagram" src="data:image/svg+xml;charset=utf-8,${encodeURIComponent(x.svg || '')}">${x.caption ? `<div class="caption" style="margin-top:6px">${escHtml(x.caption)}</div>` : ''}`
    : md(x.markdown);
  return `<div class="panel section"><h3>${title} <span class="chip" style="letter-spacing:0;margin-left:6px">saved</span></h3>${body}</div>`;
}

// ---------- questions (shared by battle, review and endless) ----------
// renderQuestion(q, host, done) → calls done({ ok }) once answered
function renderQuestion(q, host, done) {
  const type = q.type || 'single';
  const code = q.code?.source ? codeBlock({ ...q.code, spot: type === 'spot', id: type === 'spot' ? 'spotcode' : '' }) : '';
  const head = `${q.situation ? `<div class="situation">${escHtml(q.situation)}</div>` : ''}<div class="q">${inlineMd(q.prompt)}</div>`;
  let answered = false;
  const finish = ok => { if (answered) return; answered = true; done({ ok }); };

  if (type === 'single' || type === 'multi') {
    const opts = (q.options || []).map((o, i) => `<button class="opt" data-i="${i}"><span class="key">${type === 'multi' ? '' : 'ABCDEF'[i]}</span><span>${inlineMd(o)}</span></button>`).join('');
    const lockin = type === 'multi' ? `<div class="row" style="margin-top:4px"><span class="small muted" id="mcount">0 selected</span><div class="grow"></div><button class="btn sm" id="mgo">Lock in</button></div>` : '';
    host.innerHTML = code
      ? `<div class="qgrid"><div class="left">${head}${code}</div><div class="right">${opts}${lockin}</div></div>`
      : `${head}<div class="opts">${opts}</div>${lockin}`;
    const buttons = $$('.opt', host);
    if (type === 'single') {
      buttons.forEach(b => b.onclick = () => {
        if (answered) return;
        const ok = Number(b.dataset.i) === Number(q.answer);
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) buttons[Number(q.answer)]?.classList.add('right');
        finish(ok);
      });
    } else {
      const want = new Set((q.answers || []).map(Number));
      buttons.forEach(b => b.onclick = () => { if (answered) return; b.classList.toggle('sel'); $('#mcount', host).textContent = $$('.opt.sel', host).length + ' selected'; });
      $('#mgo', host).onclick = () => {
        if (answered) return;
        let ok = true;
        buttons.forEach(b => { const i = Number(b.dataset.i), got = b.classList.contains('sel'); b.classList.remove('sel'); if (want.has(i)) b.classList.add('right'); else if (got) b.classList.add('wrong'); if (want.has(i) !== got) ok = false; });
        $('#mgo', host).disabled = true; finish(ok);
      };
    }
  } else if (type === 'order') {
    const items = (q.items || []).map((t, i) => ({ t, i }));
    // long lists get anchors: the first step is pinned from 5 items, the last too from 6, so you order 3-5 in the middle
    const pinned = new Set(items.length >= 5 ? [0, ...(items.length >= 6 ? [items.length - 1] : [])] : []);
    const free = items.filter(x => !pinned.has(x.i));
    let shuffled = shuffle(free); let tries = 0;
    while (free.length > 1 && shuffled.every((x, k) => x.i === free[k].i) && tries++ < 10) shuffled = shuffle(free);
    let fi = 0; const laid = items.map(x => pinned.has(x.i) ? x : shuffled[fi++]);
    host.innerHTML = `${head}${code}<ol class="order" id="order" style="margin-top:${code ? 12 : 0}px">${laid.map(x => pinned.has(x.i)
      ? `<li class="pinned" data-i="${x.i}"><span class="grip">📌</span><span>${inlineMd(x.t)}</span><span class="small muted">fixed</span></li>`
      : `<li draggable="true" data-i="${x.i}"><span class="grip">⋮⋮</span><span>${inlineMd(x.t)}</span><span class="mv"><button data-up>▲</button><button data-down>▼</button></span></li>`).join('')}</ol>
      <div class="row" style="margin-top:12px"><span class="small muted">${pinned.size ? 'Order the steps between the 📌 ones. ' : ''}Drag, or use the arrows</span><div class="grow"></div><button class="btn sm" id="ogo">Lock in</button></div>`;
    const list = $('#order', host); let dragEl = null;
    const isPin = el => el && el.classList.contains('pinned');
    list.addEventListener('dragstart', e => { const li = e.target.closest('li'); if (isPin(li)) return e.preventDefault(); dragEl = li; dragEl.classList.add('dragging'); });
    list.addEventListener('dragend', () => dragEl && dragEl.classList.remove('dragging'));
    list.addEventListener('dragover', e => { e.preventDefault(); const over = e.target.closest('li'); if (!over || over === dragEl || !dragEl || isPin(over)) return; const r = over.getBoundingClientRect(); list.insertBefore(dragEl, e.clientY < r.top + r.height / 2 ? over : over.nextSibling); });
    list.addEventListener('click', e => { if (answered) return; const li = e.target.closest('li'); if (!li || isPin(li)) return; const prev = li.previousElementSibling, next = li.nextElementSibling; if (e.target.matches('[data-up]') && prev && !isPin(prev)) list.insertBefore(li, prev); if (e.target.matches('[data-down]') && next && !isPin(next)) list.insertBefore(next, li); });
    $('#ogo', host).onclick = () => {
      if (answered) return;
      let ok = true;
      [...list.children].forEach((li, k) => { const good = Number(li.dataset.i) === k; li.classList.add(good ? 'right' : 'wrong'); if (!good) ok = false; li.draggable = false; });
      if (!ok) list.insertAdjacentHTML('afterend', `<div class="small muted" style="margin-top:8px">Correct order: ${items.map((x, k) => `${k + 1}. ${escHtml(x.t)}`).join(' → ')}</div>`);
      $('#ogo', host).disabled = true; list.classList.add('locked'); finish(ok);
    };
  } else if (type === 'match') {
    const pairs = (q.pairs || []).map((p, i) => ({ ...p, k: i }));
    const rights = shuffle(pairs);
    host.innerHTML = `${head}${code}<div class="match" id="match" style="margin-top:${code ? 12 : 0}px">${pairs.map((p, i) => `<button data-l="${p.k}">${inlineMd(p.left)}</button><button data-r="${rights[i].k}">${inlineMd(rights[i].right)}</button>`).join('')}</div>`;
    let picked = null, matched = 0, slipped = false, slips = 0;
    $$('#match button', host).forEach(b => b.onclick = () => {
      if (answered || b.classList.contains('done')) return;
      if (b.dataset.l != null) { $$('#match [data-l]', host).forEach(x => x.classList.remove('picked')); picked = b; b.classList.add('picked'); return; }
      if (!picked) { toast('Pick a situation on the left first'); return; }
      if (picked.dataset.l === b.dataset.r) {
        matched++;
        [picked, b].forEach(x => { x.classList.remove('picked'); x.classList.add('done'); x.insertAdjacentHTML('beforeend', `<span class="pair">${matched}</span>`); });
        if (matched === pairs.length) { q._slips = slips; finish(!slipped); }
      } else { slipped = true; slips++; b.classList.add('nope'); setTimeout(() => b.classList.remove('nope'), 500); }
      picked = null;
    });
  } else if (type === 'spot') {
    host.innerHTML = `${head}${code}`;
    $$('#spotcode .line', host).forEach(line => line.onclick = () => {
      if (answered) return;
      const ok = Number(line.dataset.n) === Number(q.answerLine);
      line.classList.add(ok ? 'good' : 'bad');
      if (!ok) $(`#spotcode .line[data-n="${q.answerLine}"]`, host)?.classList.add('good');
      finish(ok);
    });
  } else {
    host.innerHTML = `${head}<div class="small muted">Unsupported question type "${escHtml(type)}".</div><button class="btn sm" id="skipq">Skip</button>`;
    $('#skipq', host).onclick = () => finish(false);
  }
}
const explanation = (q, ok) => `<div class="explain${ok ? '' : ' wrong'}"><b>${ok ? 'Correct.' : q._slips ? `Matched, but with ${q._slips} wrong pairing${q._slips > 1 ? 's' : ''} on the way, so it counts as a miss.` : 'Not quite.'}</b> ${md(q.explanation || '')}${!ok && q.tempting ? `<div class="small muted" style="margin-top:6px">Why the tempting answer fails: ${inlineMd(q.tempting)}</div>` : ''}</div>`;

// ---------- fighters (approved rigged art) ----------
let fighters = {};
// a foe for a stage: the world's boss on boss stages, its minion otherwise; custom stages borrow a world by difficulty
function foeForStage(lessonId, boss) {
  const sc = stageCode(lessonId), custom = (S.custom || []).find(c => c.id === lessonId);
  const week = sc.world?.week ?? Art.worldForDifficulty(custom?.difficulty);
  return { kind: Art.foeFor(week, boss), biome: sc.world ? Art.arenaBiome(week) : 'dojo' };
}
function mountFighters(kind, { boss = false, biome = 'dojo', small = false } = {}) {
  const stage = $('#stage'); stage.classList.add('arena'); stage.classList.toggle('boss', boss);
  const hudEl = $('.fhud'); if (hudEl) stage.style.setProperty('--fh', Math.round(hudEl.getBoundingClientRect().height - 10) + 'px'); else stage.style.setProperty('--fh', '0px');
  const { layout } = Art.mountArena(stage, biome);
  const fx = document.createElement('canvas'); fx.className = 'fx-overlay'; stage.appendChild(fx);
  const [w, h] = Art.monsterSize(kind), robe = gear().robe;
  // feet go on the arena's ground line; sprites are sized to the room above it
  const fit = () => { if (!stage.isConnected) return 0; const { scale: px, ground } = layout(); stage.style.paddingBottom = Math.max(0, stage.clientHeight - ground - 8) + 'px'; fx.width = Math.round(stage.clientWidth / px); fx.height = Math.round(stage.clientHeight / px); fighters.px = px; return ground; };
  fighters = { kind, fx, stage, robe };
  const room = fit() - 14;
  const n = Art.spriteImg(Art.ninja('idle', robe), ...Art.NINJA_SIZE, Math.min(3.4, room * .82 / Art.NINJA_SIZE[1]), 6); n.id = 'sp-ninja'; $('#sp-ninja').replaceWith(n);
  const scale = Art.foeScale(kind, small ? Math.min(110, room * .55) : boss ? room : Math.min(140, room * .7), small ? 2.6 : boss ? 2.6 : 3.4);
  const f = Art.spriteImg(Art.monster(kind, 'idle'), w, h, scale, 8); f.id = 'sp-foe'; $('#sp-foe').replaceWith(f);
  Object.assign(fighters, { n, f });
  window.onresize = fit;
}
function react(ok) {
  const { n, f, kind, fx, stage, robe, px } = fighters; if (!n) return;
  if (ok) {
    if (n._busy) return; n._busy = true;
    const sr = stage.getBoundingClientRect(), nr = n.getBoundingClientRect(), fr = f.getBoundingClientRect();
    const from = [(nr.left - sr.left + nr.width * 41 / 48) / px, (nr.top - sr.top + nr.height * 22 / 52) / px];
    const to = [(fr.left - sr.left + fr.width * .45) / px, (fr.top - sr.top + fr.height * .55) / px];
    Art.attack({ ninjaImg: n, foeImg: f, overlay: fx, weapon: gear().weapon, robe, from, to,
      onHit: () => { f.classList.remove('hurt'); void f.offsetWidth; f.classList.add('hurt'); },
      onEnd: () => { n._busy = false; Art.play(n, Art.ninja('idle', robe), 6); } });
  } else Art.play(f, Art.monster(kind, 'attack'), 12, { loop: false, onEnd: () => Art.play(f, Art.monster(kind, 'idle'), 8) });
}

// ---------- battle ----------
let B = null;
async function startBattle(lessonId, quiz, mode = null) {
  S = await loadState();
  const st = S.worlds.flatMap(w => w.lessons).find(l => l.id === lessonId);
  mode = mode || (st?.status ? 'redo' : 'lesson');
  let reviews = [];
  if (mode !== 'review') {
    try { const r = await api('/api/review'); if (!r.practice) reviews = r.questions.filter(q => q.lessonId !== lessonId).slice(0, 2).map(q => ({ ...q, review: true })); } catch {}
  }
  const main = (quiz.questions || []).map(q => ({ ...q, lessonId }));
  const wk = stageCode(lessonId).world?.week ?? 'custom', isBossStage = (quiz.questions || []).length && S.worlds.some(w => w.lessons.some(l => l.id === lessonId && l.type === 'boss'));
  const foe = foeForStage(lessonId, !!isBossStage);
  B = { foe: foe.kind, biome: foe.biome, boss: !!isBossStage, lessonId, mode, quiz, qs: [...main, ...reviews], i: 0, correct: 0, total: main.length, reviews: [], mistakes: [], hp: 100, hearts: 4, practical: 0, practicalMax: 0 };
  renderBattle();
}
function battleHud() {
  const name = B.mode === 'review' ? 'Review minions' : (B.quiz.monster?.name || 'The Monster');
  return `<div class="fhud">
    <div><div class="fbar"><i style="width:calc(${B.hearts * 25}% - 4px)"></i></div><div class="fname">Ninja · Lv ${S.player.index} <span>${[0, 1, 2, 3].map(i => `<span class="heart${i < B.hearts ? '' : ' off'}">♥</span>`).join('')}</span></div></div>
    <div style="text-align:center"><div class="chrome fcount">${Math.min(B.i + 1, B.qs.length)}</div><div class="eyebrow" style="margin-top:6px;color:var(--muted)">of ${B.qs.length}</div></div>
    <div><div class="fbar r"><i id="hp" style="width:calc(${B.hp}% - 4px)"></i></div><div class="fname" style="justify-content:flex-end">${escHtml(name)}</div></div>
  </div>`;
}
function renderBattle() {
  const q = B.qs[B.i];
  if (!q) return renderSpecial();
  const isReview = q.review || B.mode === 'review';
  setScreen(`${battleHud()}
    <div class="stage" id="stage"><div style="display:flex;flex-direction:column;align-items:center"><span id="sp-ninja"></span><div class="shadow" style="width:90px"></div></div>
      <div style="display:flex;flex-direction:column;align-items:center">${isReview ? '<span class="chip tag-review">🔁 review minion</span><span id="sp-foe"></span><div class="shadow" style="width:100px"></div>' : '<span id="sp-foe"></span><div class="shadow" style="width:140px"></div>'}</div></div>
    ${B.i === 0 && B.quiz.monster?.taunt && B.mode !== 'review' ? `<div class="small muted" style="text-align:center;margin:-4px 0 8px">“${escHtml(B.quiz.monster.taunt)}”</div>` : ''}
    <div class="panel" style="margin-top:6px"><div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="eyebrow">${isReview ? `🔁 Review · ${escHtml(q.lessonId)}` : escHtml((q.type || 'single').replace('single', 'choose the fix').replace('multi', 'select all').replace('order', 'order it').replace('spot', 'spot the bug'))}</span><span class="chip free">answers checked locally</span></div>
      <div id="qhost"></div><div id="after"></div></div>
    <div class="row" style="margin-top:12px"><button class="btn ghost sm" id="flee">Flee to map</button><div class="grow"></div></div>`);
  mountFighters(isReview ? 'tadpole' : B.foe, { boss: !isReview && B.boss, biome: B.biome, small: isReview });
  $('#flee').onclick = async () => { if (await ask({ title: 'Flee the battle?', body: `You've answered ${B.i} of ${B.qs.length}. Nothing is saved if you leave now.`, confirm: 'Flee to map', cancel: 'Keep fighting', danger: true })) renderMap(); };
  renderQuestion(q, $('#qhost'), ({ ok }) => {
    hit(ok);
    if (q.review) B.reviews.push({ id: q.lessonId, ok });
    else if (B.mode === 'review') { B.reviews.push({ id: q.lessonId, ok }); if (ok) B.correct++; }
    else if (ok) B.correct++;
    if (!ok) B.mistakes.push({ prompt: q.prompt, explanation: q.explanation, lessonId: q.lessonId });
    $('#after').innerHTML = explanation(q, ok) + `<div class="row" style="margin-top:12px"><div class="grow"></div><button class="btn" id="nextq">${B.i + 1 < B.qs.length ? 'Next ▶' : B.mode === 'review' || !B.quiz.special ? 'Finish ▶' : 'Special move ⚡'}</button></div>`;
    $('#nextq').onclick = () => { B.i++; renderBattle(); };
    $('#nextq').focus();
  });
}
function hit(ok) {
  react(ok);
  const stage = $('#stage'); const f = document.createElement('div'); f.className = 'float';
  const per = 100 / Math.max(1, B.qs.length + (B.quiz.special && B.mode !== 'review' ? 1 : 0));
  if (ok) { B.hp = Math.max(0, B.hp - per); $('#hp').style.width = `calc(${B.hp}% - 4px)`; f.textContent = 'HIT!'; f.style.right = '30%'; f.style.top = '10px'; const foe = $('#sp-foe'); foe.classList.remove('shake'); void foe.getBoundingClientRect(); foe.classList.add('shake'); }
  else { B.hearts = Math.max(0, B.hearts - 1); f.textContent = 'OUCH −♥'; f.style.color = '#e46a6a'; f.style.left = '30%'; f.style.top = '20px'; app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake'); $$('.fhud .heart').forEach((h, i) => h.classList.toggle('off', i >= B.hearts)); const pb = $('.fhud .fbar:not(.r) i'); if (pb) pb.style.width = `calc(${B.hearts * 25}% - 4px)`; }
  stage.appendChild(f); setTimeout(() => f.remove(), 1000);
}
function renderSpecial() {
  const sp = B.quiz.special;
  if (B.mode === 'review' || !sp) return finishBattle();
  const isSql = sp.kind === 'sql';
  setScreen(`${battleHud()}
    <div class="stage" id="stage"><div style="display:flex;flex-direction:column;align-items:center"><span id="sp-ninja"></span><div class="shadow" style="width:90px"></div></div>
      <div style="text-align:center"><div class="chrome" style="font-size:54px">SPECIAL</div><div class="script" style="font-size:40px;margin-top:-8px">move</div></div>
      <div style="display:flex;flex-direction:column;align-items:center"><span id="sp-foe"></span><div class="shadow" style="width:140px"></div></div></div>
    <div class="panel">
      <div class="row" style="justify-content:space-between"><span class="eyebrow">⚡ ${escHtml(sp.kind)} · worth ${sp.max} points</span>${isSql ? '<span class="chip free">running SQL is free</span>' : ''}</div>
      <div class="md" style="margin:8px 0 12px">${md(sp.prompt)}</div>
      ${sp.rubric?.length ? `<details style="margin-bottom:10px"><summary>Rubric</summary><ul class="list-clean">${sp.rubric.map(r => `<li>${inlineMd(r)}</li>`).join('')}</ul></details>` : ''}
      <textarea class="textarea" id="answer" spellcheck="false" placeholder="${isSql ? 'Write your SQL…' : sp.kind === 'diagram' ? 'Write Mermaid…' : 'Write your answer…'}">${escHtml(sp.starter || '')}</textarea>
      <div id="sqlres" class="sqlres"></div>
      <div class="row" style="margin-top:12px">${isSql ? '<button class="btn ghost" id="run">▶ Run (free)</button><button class="btn ghost" id="tables">Tables</button>' : ''}<button class="btn ghost" id="skipsp">Skip special move</button><div class="grow"></div><button class="btn coin" id="cast">Cast · grade it</button></div>
      <div id="graded"></div>
    </div>`);
  mountFighters(B.foe, { boss: B.boss, biome: B.biome });
  $('#answer').addEventListener('keydown', e => { if (e.key === 'Tab') { e.preventDefault(); const t = e.target, s = t.selectionStart; t.value = t.value.slice(0, s) + '  ' + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = s + 2; } });
  const table = r => r.error ? `<div class="explain wrong">${escHtml(r.error)}</div>` : `${r.label ? `<div class="small muted" style="margin:10px 0 4px">${escHtml(r.label)}</div>` : ''}<table><tr>${r.columns.map(c => `<th>${escHtml(c)}</th>`).join('')}</tr>${r.rows.map(row => `<tr>${r.columns.map(c => `<td>${escHtml(row[c] ?? 'NULL')}</td>`).join('')}</tr>`).join('')}</table><div class="small muted" style="margin-top:4px">${r.count} row(s)${r.count > 50 ? ', first 50 shown' : ''}</div>`;
  if (isSql) $('#run').onclick = async () => { const r = await post('/api/sql', { sql: $('#answer').value, all: true }); $('#sqlres').innerHTML = (r.results || [r]).map(table).join(''); };
  if (isSql) $('#tables').onclick = async () => { const r = await post('/api/sql', { schema: true }); $('#sqlres').innerHTML = `<div class="small muted" style="margin:6px 0">Sandbox tables (SQLite)</div>${(r.tables || []).map(t => `<div style="margin-bottom:8px">${codeBlock({ file: t.name, lang: 'sql', source: t.sql })}</div>`).join('')}`; };
  $('#skipsp').onclick = () => { B.practicalMax = sp.max || 20; B.practical = 0; finishBattle(); };
  $('#cast').onclick = e => spend(e.currentTarget, 'Grading…', async () => {
    const g = await post('/api/claude/grade/' + B.lessonId, { answer: $('#answer').value });
    B.practical = Math.max(0, Math.min(Number(g.score) || 0, Number(g.max) || sp.max || 20)); B.practicalMax = Number(g.max) || sp.max || 20;
    hit(B.practical >= B.practicalMax * 0.6);
    $('#graded').innerHTML = `<div class="explain${B.practical >= B.practicalMax * 0.6 ? '' : ' wrong'}"><b>${B.practical} / ${B.practicalMax}</b>
      ${g.breakdown?.length ? `<table style="width:100%;margin:8px 0;border-collapse:collapse">${g.breakdown.map(r => `<tr class="grade-row"><td>${inlineMd(r.criterion)}</td><td style="white-space:nowrap;color:var(--sun-2)">${r.points}/${r.max}</td><td class="small muted">${inlineMd(r.note || '')}</td></tr>`).join('')}</table>` : ''}
      ${md(g.feedback || '')}
      ${g.modelAnswer ? `<details style="margin-top:8px"><summary>Model answer</summary>${md(g.modelAnswer)}</details>` : ''}</div>
      <div class="row" style="margin-top:12px"><div class="grow"></div><button class="btn" id="fin">Finish ▶</button></div>`;
    $('#cast').disabled = true; $('#skipsp').remove();
    $('#fin').onclick = finishBattle;
  });
}
async function finishBattle() {
  try {
    const body = { mode: B.mode, correct: B.correct, total: B.mode === 'review' ? B.qs.length : B.total, practical: B.practical, practicalMax: B.practicalMax, reviews: B.reviews, mistakes: B.mistakes };
    const r = await post('/api/record/' + B.lessonId, body);
    S = r.state;
    renderClear(r.result, body);
  } catch (e) { toast(e.message, 'err'); }
}

// ---------- review ----------
async function startReview() {
  const r = await api('/api/review');
  if (!r.questions.length) return toast('Nothing to review yet. Clear a stage and its questions come back here.');
  B = { foe: 'tadpole', biome: 'dojo', lessonId: r.questions[0].lessonId, mode: 'review', quiz: { questions: r.questions }, qs: r.questions, i: 0, correct: 0, total: r.questions.length, reviews: [], mistakes: [], hp: 100, hearts: 4, practical: 0, practicalMax: 0 };
  if (r.practice) toast('No reviews due: this is a free practice round.');
  renderBattle();
}

// ---------- clear ----------
function renderClear(res, body) {
  const passed = res.mode === 'review' || res.status === 'done';
  const lv = res.level;
  const pct = lv.nextAt ? Math.round(((res.totalXp - lv.floor) / (lv.nextAt - lv.floor)) * 100) : 100;
  setScreen(`<div style="display:grid;place-items:center;text-align:center;min-height:calc(100vh - 60px)"><div class="col" style="align-items:center;gap:18px">
    <div style="display:flex;flex-direction:column;align-items:center"><div class="chrome" style="font-size:96px">${passed ? 'K.O.!' : 'RETRY'}</div><div class="script" style="font-size:58px;margin-top:-18px">${res.mode === 'review' ? 'Reviewed' : passed ? 'Stage clear' : 'So close'}</div></div>
    ${res.levelUp ? `<div class="chip" style="font-size:15px;padding:8px 14px;color:var(--sun-2)">⬆ Level up · ${escHtml(lv.name)}</div>` : ''}
    <div class="panel sun" style="min-width:380px;text-align:left"><table class="board">
      <tr><td>Questions</td><td>${body.correct} / ${body.total}</td></tr>
      ${body.practicalMax ? `<tr><td>Special move</td><td>${body.practical} / ${body.practicalMax}</td></tr>` : ''}
      ${body.reviews.length && res.mode !== 'review' ? `<tr><td>Review minions</td><td>${body.reviews.filter(r => r.ok).length} / ${body.reviews.length}</td></tr>` : ''}
      <tr><td>Score</td><td>${res.pct}%</td></tr>
      <tr><td>Streak bonus</td><td>×${res.streakMultiplier.toFixed(2)}${res.freezeUsed ? ' · 🧊 freeze used' : ''}</td></tr>
      <tr><td><b>XP gained</b></td><td>+${res.xpGained}</td></tr></table></div>
    <div style="width:400px"><div class="xp"><i style="width:${pct}%"></i></div><div class="small muted" style="margin-top:6px">${res.totalXp} XP${lv.nextAt ? ` · ${lv.nextAt - res.totalXp} to ${escHtml(lv.nextName)}` : ''}</div></div>
    ${res.badgesEarned.map(b => `<span class="chip" style="font-size:13px;padding:6px 12px;color:var(--sun-2)">🏅 ${escHtml(b.name)}</span>`).join('')}
    <div class="small muted">${!passed ? 'Under 60%: this stage comes back for a redo. ' : ''}${body.mistakes.length ? `${body.mistakes.length} mistake(s) logged for review.` : 'No mistakes.'} 🔥 ${res.streak.current}-day streak</div>
    <div class="row"><button class="btn" id="cont">Continue ▶</button>${body.mistakes.length ? '<button class="btn coin" id="why">Explain my mistakes</button>' : ''}</div>
    <div id="whybox" style="max-width:760px;text-align:left"></div>
  </div></div>`, true);
  $('#cont').onclick = () => renderMap();
  if ($('#why')) $('#why').onclick = e => spend(e.currentTarget, 'Thinking…', async () => {
    const r = await post('/api/claude/ask/' + B.lessonId, { kind: 'mistakes', mistakes: body.mistakes });
    $('#whybox').innerHTML = `<div class="panel">${md(r.markdown)}</div>`; $('#why').remove();
  });
}

// ---------- endless ----------
const stageTitle = id => { for (const w of S.worlds) { const l = w.lessons.find(x => x.id === id); if (l) return shortTitle(l); } const c = (S.custom || []).find(x => x.id === id); return c ? c.short : 'mixed'; };
let E = null;
const TIME = { single: 22, multi: 32, spot: 26, order: 40, match: 40 };
async function renderEndless() {
  const r = await api('/api/endless');
  if (!r.questions.length) {
    setScreen(`${hud()}<div class="panel" style="text-align:center;padding:40px">
      <div class="chrome" style="font-size:56px">ENDLESS</div><div class="script" style="font-size:40px;margin-top:-6px">locked</div>
      <p class="muted" style="margin-top:18px">Endless draws on the questions from stages you've cleared. Clear your first stage to open it.</p>
      <div class="row" style="justify-content:center;margin-top:12px"><button class="btn" id="back">◀ Map</button>${r.cleared ? '<button class="btn coin" id="refill">Refill question pool</button>' : ''}</div></div>`);
    $('#back').onclick = () => renderMap();
    if ($('#refill')) $('#refill').onclick = e => spend(e.currentTarget, 'Writing questions…', async () => { const x = await post('/api/claude/refill'); toast(`${x.added} questions added`, 'ok'); renderEndless(); });
    return;
  }
  const seen = new Set(), quick = q => ['single', 'multi', 'spot'].includes(q.type || 'single');
  let pool = r.questions.filter(q => { const k = q.prompt; if (seen.has(k)) return false; seen.add(k); return true; });
  if (pool.filter(quick).length >= 5) pool = pool.filter(quick); // quick-fire: skip long ordering/matching when there's enough else
  E = { pool, last: null, idx: 0, score: 0, best: r.best, lives: 3, combo: 0, wave: 1, kills: 0, timer: null, left: 1, cleared: r.cleared };
  endlessTurn();
}
function endlessTurn() {
  clearInterval(E.timer);
  if (E.idx >= E.pool.length) { E.pool = shuffle(E.pool); E.idx = 0; if (E.pool.length > 1 && E.pool[0].prompt === E.last) E.pool.push(E.pool.shift()); }
  const q = E.pool[E.idx++]; E.last = q.prompt;
  setScreen(`<div class="fhud" style="grid-template-columns:1fr 150px 1fr">
      <div><div class="eyebrow">Score</div><div class="chrome" style="font-size:42px" id="escore">${E.score.toLocaleString('en-GB')}</div><div class="small muted" style="margin-top:6px">${[0, 1, 2].map(i => `<span class="heart${i < E.lives ? '' : ' off'}">♥</span>`).join('')} · ${E.lives} ${E.lives === 1 ? 'life' : 'lives'}</div></div>
      <div style="text-align:center"><div class="eyebrow">Wave</div><div class="chrome" style="font-size:50px">${E.wave}</div><div class="small muted">minion ${E.kills % 5 + 1} / 5</div></div>
      <div style="text-align:right"><div class="eyebrow">Best</div><div class="chrome" style="font-size:42px">${Math.max(E.best, E.score).toLocaleString('en-GB')}</div><div class="small muted" style="margin-top:6px">∞ from ${E.cleared} cleared stages</div></div>
    </div>
    <div class="stage" style="gap:80px;height:210px" id="stage">
      <div style="display:flex;flex-direction:column;align-items:center"><span id="sp-ninja"></span><div class="shadow" style="width:90px"></div></div>
      <div style="text-align:center;min-width:230px"><div class="chrome" style="font-size:60px" id="ecombo">×${E.combo}</div><div class="script" style="font-size:40px;margin-top:-6px" id="espeed">${E.combo ? 'Combo' : 'Fight!'}</div></div>
      <div style="display:flex;flex-direction:column;align-items:center"><span id="sp-foe"></span><div class="shadow" style="width:100px"></div></div>
    </div>
    <div class="row" style="margin:10px 0 14px"><span class="eyebrow">Time</span><div class="fbar grow" style="height:14px"><i id="etimer" style="width:calc(100% - 4px)"></i></div><span class="small muted">first 30% <b style="color:var(--sun-2)">LIGHTNING ×3</b> · first 60% <b style="color:var(--sun-2)">FAST ×2</b></span></div>
    <div class="panel"><div class="row" style="justify-content:space-between;margin-bottom:6px"><span class="eyebrow">🔁 ${escHtml(stageTitle(q.lessonId))} · quick-fire</span><span class="chip free">free · saved questions</span></div><div id="qhost"></div><div id="after"></div></div>
    <div class="row" style="margin-top:12px"><span class="small muted">Timer tightens every wave. Weak spots from your mistake log turn up more often.</span><div class="grow"></div><button class="btn coin sm" id="refill">Refill question pool</button><button class="btn ghost sm" id="quit">Quit run</button></div>`);
  { const ew = Math.min(18, 1 + (E.wave - 1) * 2); mountFighters(Art.foeFor(ew), { biome: Art.arenaBiome(ew), small: true }); }
  $('#quit').onclick = () => endlessOver(true);
  $('#refill').onclick = e => spend(e.currentTarget, 'Writing questions…', async () => { const x = await post('/api/claude/refill'); toast(`${x.added} questions added to the pool`, 'ok'); const r = await api('/api/endless'); E.pool = E.pool.concat(r.questions.filter(n => !E.pool.some(o => o.prompt === n.prompt))); });
  const total = (TIME[q.type] || 25) * Math.max(0.55, 1 - 0.09 * (E.wave - 1)) * 1000;
  const started = performance.now();
  let over = false;
  const resolve = ok => {
    if (over) return; over = true; clearInterval(E.timer); react(ok);
    const f = document.createElement('div'); f.className = 'float';
    if (ok) {
      E.combo++; E.kills++;
      const mult = E.left > 0.7 ? 3 : E.left > 0.4 ? 2 : 1;
      const pts = 100 * E.combo * mult * E.wave;
      E.score += pts;
      $('#escore').textContent = E.score.toLocaleString('en-GB'); $('#ecombo').textContent = '×' + E.combo;
      $('#espeed').textContent = mult === 3 ? 'Lightning!' : mult === 2 ? 'Fast!' : 'Nice';
      f.textContent = '+' + pts.toLocaleString('en-GB'); f.style.right = '30%'; f.style.top = '10px';
      if (E.kills % 5 === 0) { E.wave++; setTimeout(() => banner(`<div class="chrome" style="font-size:90px">WAVE ${E.wave}</div><div class="script" style="font-size:44px;margin-top:-10px">faster now</div>`), 300); }
      $('#stage').appendChild(f);
      setTimeout(endlessTurn, 900);
    } else {
      E.combo = 0; E.lives--;
      $('#espeed').textContent = 'Combo broken'; $('#ecombo').textContent = '×0';
      f.textContent = 'OUCH −♥'; f.style.color = '#e46a6a'; f.style.left = '30%'; f.style.top = '20px'; $('#stage').appendChild(f);
      app.classList.remove('shake'); void app.offsetWidth; app.classList.add('shake');
      $('#after').innerHTML = explanation(q, false) + `<div class="row" style="margin-top:12px"><div class="grow"></div><button class="btn" id="nextq">${E.lives > 0 ? 'Next ▶' : 'Game over ▶'}</button></div>`;
      $('#nextq').onclick = () => (E.lives > 0 ? endlessTurn() : endlessOver());
      $('#nextq').focus();
    }
  };
  renderQuestion(q, $('#qhost'), ({ ok }) => resolve(ok));
  E.timer = setInterval(() => {
    E.left = Math.max(0, 1 - (performance.now() - started) / total);
    const bar = $('#etimer'); if (bar) bar.style.width = `calc(${E.left * 100}% - 4px)`;
    if (E.left <= 0) { toast("Time's up"); resolve(false); }
  }, 100);
}
async function endlessOver(quit = false) {
  clearInterval(E.timer);
  const r = await post('/api/endless/score', { score: E.score, wave: E.wave });
  S = await loadState();
  setScreen(`<div style="display:grid;place-items:center;text-align:center;min-height:calc(100vh - 60px)"><div class="col" style="align-items:center;gap:18px">
    <div style="display:flex;flex-direction:column;align-items:center"><div class="chrome" style="font-size:88px">${quit ? 'RUN OVER' : 'GAME OVER'}</div><div class="script" style="font-size:54px;margin-top:-14px">${r.newBest ? 'New best!' : 'Again?'}</div></div>
    <div class="panel sun" style="min-width:340px;text-align:left"><table class="board"><tr><td>Score</td><td>${E.score.toLocaleString('en-GB')}</td></tr><tr><td>Wave reached</td><td>${E.wave}</td></tr><tr><td>Best</td><td>${r.best.toLocaleString('en-GB')}</td></tr><tr><td>Runs</td><td>${r.runs}</td></tr></table></div>
    <div class="row"><button class="btn" id="again">∞ Play again</button><button class="btn ghost" id="map">◀ Map</button></div>
  </div></div>`, true);
  $('#again').onclick = renderEndless; $('#map').onclick = () => renderMap();
}

// ---------- boot ----------
loadState().then(renderTitle).catch(e => { app.innerHTML = `<div class="wrap panel" style="margin-top:40px">Couldn't reach the dojo server: ${escHtml(e.message)}</div>`; });
