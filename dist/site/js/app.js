/* App shell: garden page, running game, undo, timer, saving, and starting the next puzzle after each solve. */
{
  const $ = id => document.getElementById(id), KEY = 'endless-garden', FUSE = 5;
  const byId = id => G.games.find(g => g.id === id);
  const CHEERS = ['Beautifully grown!', 'Pip is so proud!', 'What a green thumb!', 'Fresh as a daisy!', 'That one bloomed!', 'Hooray, a flower!', 'Dig that!', 'Sunshine all round!'];
  let S = { lvl: {}, auto: false, after: 'same', grown: [], total: 0, shown: 0, wins: {}, best: {}, seen: {}, used: [], cur: {} }, P = null, fuse = null;

  const save = () => { if (P) S.cur[P.g.id] = { puz: P.puz, st: P.st, t: P.t, lvl: P.lvl, undo: P.undo.slice(-60), over: P.over, helped: P.helped }; try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
  const time = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  G.auto = v => { if (v !== undefined) S.auto = v; return S.auto; };

  /* ---------- making puzzles ---------- */
  const seedNow = () => crypto.getRandomValues(new Uint32Array(1))[0];
  /* a puzzle this browser has not shown before */
  function fresh(g, lvl) {
    const seen = S.seen[g.id] = S.seen[g.id] || [];
    if (g.id === 'root' && S.used.length >= G.THEMES.trim().split('\n').length) S.used = [];
    let puz, h, tries = 0;
    do { puz = g.gen(G.rng(seedNow()), lvl, S.used); h = G.hash(JSON.stringify({ ...puz, sol: 0 })); } while (seen.includes(h) && ++tries < 50);
    seen.push(h); if (seen.length > 3000) seen.shift();
    if (g.id === 'root') S.used.push(puz.id);
    return puz;
  }

  /* ---------- running a game ---------- */
  function start(id, renew, slide) {
    stopFuse();
    if (slide) { G.swap($('window'), $('stage'), () => start(id, renew)); return; }
    const g = byId(id), lvl = S.lvl[id] ?? 1, old = S.cur[id], keep = !renew && old && !old.over && old.lvl === lvl;
    const puz = keep ? old.puz : fresh(g, lvl);
    P = { g, puz, lvl, st: keep ? old.st : g.init(puz), t: keep ? old.t : 0, undo: keep ? old.undo : [], helped: keep && old.helped, over: false, tmp: null, sel: null, cur: 0, root: $('stage'), edit, begin, end, say };
    $('gname').textContent = g.name; document.title = g.name + ' · Endless Garden';
    $('how').innerHTML = g.how.map(t => `<li>${G.esc(t)}</li>`).join('');
    $('done').hidden = true; $('tools').hidden = false; $('undo').hidden = $('again').hidden = !!g.noUndo;
    $('tools').style.gridTemplateColumns = g.noUndo ? 'repeat(2,minmax(0,1fr))' : '';
    if (g.size) { const n = g.size(puz) * 100; P.root.innerHTML = `<svg id="board" viewBox="0 0 ${n} ${n}" tabindex="0" role="application" aria-label="${G.esc(g.name)} board. Arrow keys move, Enter acts."></svg>`; } else g.mount(P);
    say(''); side(); draw(); save();
  }
  function side() {
    const id = P.g.id, w = S.wins[id] || 0, b = S.best[id + P.lvl];
    $('lvl').innerHTML = G.LEVELS.map((t, i) => `<button data-v="${i}" aria-pressed="${i === P.lvl}">${t}</button>`).join('');
    if (id === 'root') $('lvl').parentNode.hidden = true; else $('lvl').parentNode.hidden = false;
    for (const q of $('after').children) q.setAttribute('aria-pressed', q.dataset.v === S.after);
    $('stats').textContent = (w ? `${w} solved.` : 'None solved yet.') + (b ? ` Best ${id === 'root' ? '' : G.LEVELS[P.lvl].toLowerCase() + ' '}time without hints: ${time(b)}.` : '');
  }
  function draw() {
    const { g, puz } = P;
    if (g.size) {
      const n = g.size(puz), box = (c, cls) => `<rect class="${cls}" x="${c % n * 100 + 6}" y="${(c / n | 0) * 100 + 6}" width="88" height="88" rx="14"/>`;
      G.morph($('board'), g.draw(P) + (P.glow || []).map(c => box(c, 'glow')).join('') + box(P.cur, 'cursor').replace('/>', ' data-k="cursor" fill="none" stroke="#e01e5a" stroke-width="7"/>'), n, P.fly); P.fly = null;
    } else g.draw(P);
    const x = g.extra ? g.extra(P) : ''; if ($('extra').dataset.x !== x) { const had = [...$('extra').querySelectorAll('.slot.on')].map(e => e.getAttribute('aria-label')), a = document.activeElement?.dataset?.act; $('extra').innerHTML = $('extra').dataset.x = x; if (a) $('extra').querySelector(`[data-act="${a}"]`)?.focus(); $('extra').querySelectorAll('.slot.on').forEach(e => { if (!had.includes(e.getAttribute('aria-label'))) [...e.children].forEach((q, i) => G.anim(q, 'hop', i * 45)); }); }
    $('undo').disabled = !P.undo.length;
  }
  function say(t) { $('msg').textContent = t; }
  let snap = '';
  function begin() { snap = JSON.stringify(P.st); P.glow = null; say(''); }
  function end() { if (JSON.stringify(P.st) !== snap) P.undo.push(snap); draw(); save(); check(); }
  function edit(fn) { if (P.over) return; begin(); fn(); end(); }
  function undo() { if (P.over || !P.undo.length) return; P.st = JSON.parse(P.undo.pop()); P.tmp = P.sel = P.glow = null; say(''); draw(); save(); }

  /* ---------- finishing, then straight on to the next one ---------- */
  function check() {
    if (P.over) return;
    const { g } = P, won = g.won(P), lost = !won && g.lost && g.lost(P);
    if (!won && !lost) return;
    P.over = true; P.tmp = P.sel = null;
    let party = null, head = 'Not this time', sub = 'A new one is on its way.';
    if (won) {
      const k = g.id + P.lvl, rec = !P.helped && (!S.best[k] || P.t < S.best[k]);
      if (rec) S.best[k] = Math.max(1, Math.round(P.t));
      S.wins[g.id] = (S.wins[g.id] || 0) + 1; S.total++; S.grown = [...S.grown, g.id].slice(-90);
      const big = S.total % 10 === 0; head = big ? `${S.total} flowers!` : G.pick(Math.random, CHEERS);
      sub = `Solved in ${time(P.t)}. ` + (rec && S.wins[g.id] > 1 ? 'Your best time yet.' : big ? 'What a garden.' : `Flower ${S.total} is planted.`);
      party = () => celebrate(g, big);
    }
    draw(); save(); side(); say('');
    $('dhead').textContent = head; $('dsub').textContent = sub; $('stay').hidden = false; $('fuse').hidden = false;
    $('pip').innerHTML = G.pip(g.flower, !won); $('tools').hidden = true; $('done').hidden = false; document.activeElement?.blur?.(); $('done').scrollIntoView({ block: 'nearest', behavior: G.calm() ? 'auto' : 'smooth' }); if (party) party();
    const len = (g.id === 'root' ? 8 : FUSE) * 1000;
    $('fuse').getAnimations().forEach(a => a.cancel()); $('fuse').animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(0)' }], { duration: len, fill: 'forwards' });
    fuse = setTimeout(next, len);
  }
  function stopFuse() { clearTimeout(fuse); fuse = null; }
  /* petals from both corners of the crate, and a wave of hops across the solved board */
  function celebrate(g, big) {
    const crate = document.querySelector('.crate'), n = g.size ? g.size(P.puz) : 1, still = G.calm();
    G.petals(crate.getBoundingClientRect(), [g.color, '#ff7aa8', '#ffd34d', '#ffffff', '#8fcf4f', '#b98be0'], big ? 170 : 90);
    if (still) return;
    for (const e of $('stage').querySelectorAll('#board > [data-c], #board > .snail > .squish')) { const c = +(e.dataset.c ?? P.cur); G.anim(e, 'hop', 260 + (c % n + (c / n | 0)) * 55); }
    $('stage').querySelectorAll('li').forEach((e, i) => G.anim(e, 'hop', 260 + i * 70));
    crate.animate([{ transform: 'none' }, { transform: 'scale(1.025) rotate(-.6deg)' }, { transform: 'scale(.99) rotate(.4deg)' }, { transform: 'none' }], { duration: 520, easing: 'ease-out' });
  }
  function next() {
    stopFuse();
    const id = P.g.id, to = S.after === 'mix' ? G.pick(Math.random, G.games.filter(g => g.id !== id)).id : id;
    if (to === id) start(id, true, true), scrollTo({ top: 0, behavior: G.calm() ? 'auto' : 'smooth' }); else location.hash = to;
  }

  /* ---------- input ---------- */
  let last = null;
  const cell = (x, y, inset) => { const n = P.g.size(P.puz), i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j; return i < 0 || j < 0 || i >= n || j >= n || (inset && (Math.min(fx, fy) < .14 || Math.max(fx, fy) > .86)) ? -1 : j * n + i; };
  const pos = e => { const b = $('board').getBoundingClientRect(), n = P.g.size(P.puz); return [(e.clientX - b.left) / b.width * n, (e.clientY - b.top) / b.height * n]; };
  const stage = $('stage');
  stage.addEventListener('pointerdown', e => {
    if (!P?.g.size || P.over || e.button || last || !e.target.closest('#board') || stage.getAnimations().length) return; /* not while the board is sliding in */
    const [x, y] = pos(e), c = cell(x, y); if (c < 0) return;
    stage.setPointerCapture(e.pointerId); last = { x, y, c, id: e.pointerId }; P.cur = c; begin(); P.g.down(P, c); draw();
  });
  stage.addEventListener('pointermove', e => {
    if (!last || e.pointerId !== last.id || !P.g.move) return;
    const [x, y] = pos(e), k = Math.max(1, Math.ceil(Math.hypot(x - last.x, y - last.y) * 5)); let hit = false;
    for (let i = 1; i <= k; i++) { const c = cell(last.x + (x - last.x) * i / k, last.y + (y - last.y) * i / k, true); if (c >= 0 && c !== last.c) { last.c = P.cur = c; P.g.move(P, c); hit = true; } }
    last.x = x; last.y = y; if (hit) draw();
  });
  const lift = e => { if (!last || e.pointerId !== last.id) return; last = null; if (P.g.up) P.g.up(P); end(); };
  stage.addEventListener('pointerup', lift); stage.addEventListener('pointercancel', lift);
  stage.addEventListener('keydown', e => {
    if (!P?.g.size || P.over || last || e.ctrlKey || e.metaKey || e.altKey) return;
    const { g } = P, n = g.size(P.puz), d = { ArrowUp: -n, ArrowDown: n, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!d && !/^([1-9 0n]|Enter|Backspace|Delete|Escape)$/.test(e.key)) return;
    e.preventDefault();
    edit(() => {
      if (!d) { g.key(P, e.key, P.cur); return; }
      if (g.arrows && g.arrows(P, d, P.cur) !== false) return;
      if (G.nb(n)[P.cur].includes(P.cur + d)) { P.cur += d; if (g.focus) g.focus(P, P.cur); }
    });
  });
  addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'z' && P && !$('play').hidden && e.target.tagName !== 'INPUT') { e.preventDefault(); undo(); } });
  $('extra').addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b && !P.over) edit(() => P.g.act(P, b.dataset.act)); });
  $('undo').onclick = undo;
  $('again').onclick = () => { P.tmp = P.sel = null; edit(() => { P.st = P.g.init(P.puz); }); };
  $('skip').onclick = () => start(P.g.id, true, true);
  $('hint').onclick = () => {
    let t = ''; P.helped = true;
    edit(() => { t = P.g.hint(P); });
    if (P.rewind) { P.rewind = false; undo(); }
    if (!P.over) say(t);
  };
  $('next').onclick = next;
  $('stay').onclick = () => { stopFuse(); $('fuse').hidden = $('stay').hidden = true; };
  $('lvl').onclick = e => { const v = e.target.dataset.v; if (v != null && +v !== P.lvl) { S.lvl[P.g.id] = +v; start(P.g.id, true, true); } };
  $('after').onclick = e => { if (e.target.dataset.v) { S.after = e.target.dataset.v; side(); save(); } };
  setInterval(() => { if (P && !P.over && !document.hidden && !$('play').hidden) { P.t++; $('clock').textContent = time(P.t); if (P.t % 5 === 0) save(); } }, 1000);

  /* ---------- pages ---------- */
  function garden() {
    stopFuse(); if (P) save(); P = null; $('stage').innerHTML = ''; document.title = 'Endless Garden puzzles';
    $('scene').innerHTML = G.scene(S.grown, S.total, S.shown, Math.min(1200, 420 * $('scene').parentNode.clientWidth / $('scene').parentNode.clientHeight)); S.shown = S.total; save();
    $('visitor').innerHTML = G.icon('bee');
    $('tally').textContent = S.total ? `${S.total} ${S.total === 1 ? 'flower' : 'flowers'} grown, one for every puzzle solved.` : 'Nine puzzles that never run out. Solve one and a flower grows here.';
    $('packets').innerHTML = G.games.map(g => { const c = S.cur[g.id], w = S.wins[g.id]; return `<a class="packet" href="#${g.id}" style="--pc:${g.color};--pi:${g.ink}"><h2>${G.esc(g.name)}</h2><p>${G.esc(g.sub)}</p>${G.icon(g.icon)}<small>${c && !c.over && c.t > 5 ? 'Carry on, ' + time(c.t) : w ? w + ' solved' : 'Ready to plant'}</small></a>`; }).join('');
  }
  function route() {
    const id = location.hash.slice(1), g = byId(id);
    if (P) save();
    $('home').hidden = !!g; $('play').hidden = !g; scrollTo(0, 0);
    if (g) { start(id); $('clock').textContent = time(P.t); } else garden();
  }
  function boot(data) {
    let kept = null; try { kept = JSON.parse(localStorage.getItem(KEY)); } catch {}
    Object.assign(S, kept, data && data.lvl ? data : null);
    document.body.insertAdjacentHTML('afterbegin', G.symbols);
    addEventListener('hashchange', route); addEventListener('pagehide', save); route();
  }
  const hot = globalThis.claude?.hot;
  hot?.snapshot?.(() => { if (P) save(); return S; });
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
  /* hosted copies keep working offline; the single-file build has no manifest and skips this */
  if (document.querySelector('link[rel=manifest]') && /^https?:$/.test(location.protocol)) try { navigator.serviceWorker?.register('sw.js').catch(() => {}); } catch {}
  G.debug = () => P;
}
