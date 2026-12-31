/* The seven board games. Each registers: how it looks (draw), how it is touched (down/move/up/key), hints and the win test.
   `P` is the running game: P.puz (puzzle), P.st (saved state), P.tmp (scratch, not saved). Cells are 100 units wide. */
{
  const xy = (c, n) => [c % n * 100, (c / n | 0) * 100];
  const mid = (c, n) => xy(c, n).map(v => v + 50);
  const text = (x, y, t, s = 46, f = '#23301f', extra = '') => `<text x="${x}" y="${y}" font-size="${s}" fill="${f}" text-anchor="middle" dominant-baseline="central" ${extra}>${G.esc(t)}</text>`;
  const sq = (c, n, f, extra = '') => { const [x, y] = xy(c, n); return `<rect class="cell" data-k="c${c}" x="${x}" y="${y}" width="100" height="100" fill="${f}" ${extra}/>`; };
  /* a piece that bounces in when it appears and shrinks away when it goes */
  const pop = (c, svg, cls = '') => `<g class="pop ${cls}" data-c="${c}">${svg}</g>`;
  /* a line through cells, one stretch per step, so only the newest stretch draws itself */
  const trail = (cs, n, col, w) => cs.slice(1).map((c, i) => `<path class="seg" pathLength="1" d="M${mid(cs[i], n).join(' ')}L${mid(c, n).join(' ')}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round"/>`).join('');
  const lines = (n, col = '#23301f22') => G.range(n - 1).map(i => `<path d="M${(i + 1) * 100} 0V${n * 100}M0 ${(i + 1) * 100}H${n * 100}" stroke="${col}" stroke-width="3"/>`).join('');
  const bad = (c, n) => { const [x, y] = xy(c, n); return `<rect class="bad" x="${x + 5}" y="${y + 5}" width="90" height="90" rx="12" fill="#d3261f33" stroke="#c81e1e" stroke-width="6"/>`; };
  const add = g => G.games.push(g);

  /* ---------- Scarecrows ---------- */
  const FIELD = ['#f7d154', '#f59a6b', '#8fd0ee', '#c3a5ee', '#93d47f', '#f3a3bd', '#d9c9a3', '#6fcfb8', '#d3dd5c'];
  add({
    id: 'crows', name: 'Scarecrows', icon: 'crow', flower: 'sunf', color: '#ffc62e', ink: '#3a2300', sub: 'One in every field',
    how: ['Put one scarecrow in every row, every column and every colored field.', 'Scarecrows never touch, not even at a corner.', 'Tap once for a cross, twice for a scarecrow. Drag to lay a line of crosses.'],
    gen: (r, l) => G.crows.gen(r, l), size: p => p.n, init: p => ({ m: Array(p.n * p.n).fill(0) }),
    draw({ puz: { n, reg }, st: { m } }) {
      const on = G.range(n * n).filter(c => m[c] === 2); let o = '', b = '';
      for (let c = 0; c < n * n; c++) {
        const [x, y] = xy(c, n), clash = m[c] === 2 && on.some(a => G.crows.clash(n, reg, a, c));
        o += sq(c, n, FIELD[reg[c]]);
        if (c % n < n - 1 && reg[c] !== reg[c + 1]) b += `M${x + 100} ${y}v100`;
        if (c < n * n - n && reg[c] !== reg[c + n]) b += `M${x} ${y + 100}h100`;
        if (clash) o += bad(c, n);
        if (m[c] === 2) o += pop(c, G.use('crow', x + 8, y + 8, 84), 'sway');
        else if (m[c] === 1) o += pop(c, `<path d="M${x + 38} ${y + 38}l24 24m0-24l-24 24" stroke="#23301f" stroke-width="7" stroke-linecap="round" opacity=".65"/>`, 'quick');
        else if (G.auto() && on.some(a => G.crows.clash(n, reg, a, c))) o += `<circle class="dot" cx="${x + 50}" cy="${y + 50}" r="8" fill="#23301f" opacity=".45"/>`;
      }
      return o + lines(n) + `<path d="${b}" stroke="#23301f" stroke-width="7" stroke-linecap="square" fill="none"/>`;
    },
    extra: () => `<button class="chip" data-act="auto" aria-pressed="${G.auto()}">Dot out blocked squares</button>`,
    act() { G.auto(!G.auto()); },
    down(P, c) { P.tmp = { c, from: P.st.m[c], drag: false }; },
    move(P, c) { const t = P.tmp; if (!t) return; if (!t.drag) { t.drag = true; if (t.from === 0) P.st.m[t.c] = 1; } if (t.from === 0 && P.st.m[c] === 0) P.st.m[c] = 1; if (t.from === 1 && P.st.m[c] === 1) P.st.m[c] = P.st.m[t.c] = 0; },
    up(P) { const t = P.tmp; P.tmp = null; if (t && !t.drag) P.st.m[t.c] = (t.from + 1) % 3; },
    key(P, k, c) { if (k === 'Enter' || k === ' ') P.st.m[c] = (P.st.m[c] + 1) % 3; },
    hint(P) {
      const { sol } = P.puz, m = P.st.m, w = m.findIndex((v, c) => v === 2 ? !sol.includes(c) : v === 1 && sol.includes(c));
      if (w >= 0) { m[w] = 0; P.glow = [w]; return 'That square was wrong, so I cleared it.'; }
      const c = sol.find(c => m[c] !== 2); m[c] = 2; P.glow = [c]; return 'A scarecrow belongs here.';
    },
    won: ({ puz: { n, reg }, st: { m } }) => { const on = G.range(n * n).filter(c => m[c] === 2); return on.length === n && !on.some(a => on.some(b => G.crows.clash(n, reg, a, b))); },
  });

  /* ---------- Bees & Blooms ---------- */
  add({
    id: 'bees', name: 'Bees & Blooms', icon: 'bee', flower: 'bloom', color: '#ff7aa8', ink: '#4a0b26', sub: 'Keep the garden balanced',
    how: ['Fill every square with a bee or a bloom.', 'Each row and column holds the same number of each.', 'Never three alike side by side.', '= joins two that match. ≠ joins two that differ.'],
    gen: (r, l) => G.bees.gen(r, l), size: p => p.n, init: p => ({ g: p.giv.slice() }),
    wrong({ puz: { n, signs }, st: { g } }) {
      const w = new Set();
      for (let i = 0; i < 2 * n; i++) {
        const cs = G.bees.line(n, i);
        for (const v of [0, 1]) { const o = cs.filter(c => g[c] === v); if (o.length > n / 2) o.forEach(c => w.add(c)); }
        cs.forEach((c, k) => { if (k > 1 && g[c] >= 0 && g[c] === g[cs[k - 1]] && g[c] === g[cs[k - 2]]) [c, cs[k - 1], cs[k - 2]].forEach(q => w.add(q)); });
      }
      for (const e in signs) { const [a, b] = e.split('-').map(Number); if (g[a] >= 0 && g[b] >= 0 && (g[a] === g[b]) !== (signs[e] === '=')) w.add(a).add(b); }
      return w;
    },
    draw(P) {
      const { puz: { n, giv, signs }, st: { g } } = P, w = this.wrong(P); let o = '';
      for (let c = 0; c < n * n; c++) {
        const [x, y] = xy(c, n);
        o += sq(c, n, giv[c] >= 0 ? '#e3d9b8' : '#fbf7e6');
        if (w.has(c)) o += bad(c, n);
        if (g[c] >= 0) o += pop(c, G.use(g[c] ? 'bee' : 'bloom', x + 14, y + 14, 72), g[c] ? 'buzz' : 'spin');
      }
      o += lines(n, '#23301f44');
      for (const e in signs) {
        const [a, b] = e.split('-').map(q => mid(+q, n)), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
        o += `<circle cx="${x}" cy="${y}" r="17" fill="#23301f"/><path d="M${x - 8} ${y - 4.5}h16M${x - 8} ${y + 4.5}h16${signs[e] === 'x' ? `M${x - 5} ${y + 10}L${x + 5} ${y - 10}` : ''}" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`;
      }
      return o;
    },
    tap(P, c) { if (P.puz.giv[c] < 0) P.st.g[c] = P.st.g[c] === 1 ? 0 : P.st.g[c] === 0 ? -1 : 1; },
    down(P, c) { this.tap(P, c); }, key(P, k, c) { if (k === 'Enter' || k === ' ') this.tap(P, c); },
    hint(P) {
      const { n, sol, signs } = P.puz, g = P.st.g, w = g.findIndex((v, c) => v >= 0 && v !== sol[c]);
      if (w >= 0) { g[w] = -1; P.glow = [w]; return 'That one was wrong, so I cleared it.'; }
      const s = G.bees.step(n, g, signs); g[s.c] = s.v; P.glow = [s.c];
      return `${s.line < n ? 'Row' : 'Column'} ${s.line % n + 1} leaves only one choice here: a ${s.v ? 'bee' : 'bloom'}.`;
    },
    won(P) { return P.st.g.every(v => v >= 0) && !this.wrong(P).size; },
  });

  /* ---------- Snail Trail ---------- */
  add({
    id: 'snail', name: 'Snail Trail', icon: 'snail', flower: 'pansy', color: '#b98be0', ink: '#2b0f45', sub: 'Slide over every square',
    how: ['Drag the snail from leaf 1 to the last leaf, in number order.', 'The trail must cover every square exactly once.', 'It cannot cross a stone wall.', 'Slide back, or tap the trail, to rewind.'],
    gen: (r, l) => G.snail.gen(r, l), size: p => p.n, init: p => ({ p: [p.sol[0]] }),
    draw({ puz: { n, num, walls }, st: { p } }) {
      let o = ''; const on = new Set(p);
      for (let c = 0; c < n * n; c++) o += sq(c, n, on.has(c) ? '#e6d3f3' : (c + (c / n | 0) * (n % 2 ? 0 : 1)) % 2 ? '#dcefb4' : '#e8f6c8');
      o += lines(n, '#23301f1c');
      o += trail(p, n, '#a66bcf', 46) + trail(p, n, '#c99be6', 20);
      for (const e in walls) { const [a, b] = e.split('-').map(Number), [x, y] = xy(b, n); o += `<path d="M${x} ${y}${b - a === 1 ? 'v' : 'h'}100" stroke="#4d4a55" stroke-width="16" stroke-linecap="round"/><path d="M${x} ${y}${b - a === 1 ? 'v' : 'h'}100" stroke="#9a96a5" stroke-width="6" stroke-linecap="round" stroke-dasharray="16 14"/>`; }
      const h = p[p.length - 1], [hx, hy] = xy(h, n);
      for (let c = 0; c < n * n; c++) if (num[c]) { const [x, y] = xy(c, n); o += pop(c, c === h ? G.use('leaf', x + 4, y + 34, 60) + text(x + 34, y + 64, num[c], 32, '#fff', 'font-weight="700"') : G.use('leaf', x + 10, y + 10, 80) + text(x + 50, y + 53, num[c], 38, '#fff', 'font-weight="700"')); }
      /* the snail glides, and faces the way it last went sideways */
      let k = p.length - 1; while (k > 0 && Math.abs(p[k] - p[k - 1]) !== 1) k--;
      const [sx, sy, z] = num[h] ? [hx + 42, hy + 2, .56] : [hx + 8, hy + 8, .84];
      return o + `<g class="snail" data-k="snail" style="transform:translate(${sx}px,${sy}px) scale(${z})"><g class="squish">${G.use('snail', 0, 0, 100, k > 0 && p[k] < p[k - 1] ? 'transform="scale(-1 1)"' : '')}</g></g>`;
    },
    /* walk toward cell c in a straight line, as far as the rules allow */
    walk({ puz: { n, num, walls }, st }, c) {
      const at = st.p.indexOf(c); if (at >= 0) { st.p = st.p.slice(0, at + 1); return; }
      for (;;) {
        const h = st.p[st.p.length - 1]; if (h === c) return;
        const d = h % n === c % n ? Math.sign(c - h) * n : (h / n | 0) === (c / n | 0) ? Math.sign(c - h) : 0, t = h + d;
        if (!d || walls[G.edge(h, t)] || st.p.includes(t) || (num[t] && num[t] !== st.p.filter(q => num[q]).length + 1)) return;
        st.p.push(t);
      }
    },
    down(P, c) { P.tmp = 1; this.walk(P, c); }, move(P, c) { if (P.tmp) this.walk(P, c); }, up(P) { P.tmp = null; },
    arrows(P, d) { const { n } = P.puz, h = P.st.p[P.st.p.length - 1], t = h + d; if (G.nb(n)[h].includes(t)) this.walk(P, t); },
    hint(P) {
      const { sol } = P.puz, p = P.st.p; let k = 0; while (k < p.length && p[k] === sol[k]) k++;
      if (k < p.length) { P.st.p = p.slice(0, k); P.glow = [sol[k - 1]]; return 'The trail went astray, so I rewound it to here.'; }
      P.st.p = sol.slice(0, Math.min(sol.length, k + 3)); P.glow = P.st.p.slice(k); return 'Here are the next few squares.';
    },
    won: ({ puz: { n, num }, st: { p } }) => p.length === n * n && num[p[p.length - 1]] === Math.max(...num),
  });

  /* ---------- Seed Tray ---------- */
  add({
    id: 'tray', name: 'Seed Tray', icon: 'pot', flower: 'tulip', color: '#ff7d52', ink: '#401000', sub: 'Six by six numbers',
    how: ['Fill the tray with the numbers 1 to 6.', 'Each number appears once in every row, column and outlined block.', 'Turn on notes to pencil in small maybes.'],
    gen: (r, l) => G.tray.gen(r, l), size: () => 6, init: p => ({ g: p.giv.slice(), note: Array(36).fill(0) }),
    draw(P) {
      const { puz: { giv }, st: { g, note } } = P, s = P.sel; let o = '';
      for (let c = 0; c < 36; c++) {
        const [x, y] = xy(c, 6), peer = s != null && G.tray.peers[s].includes(c), same = s != null && g[s] && g[c] === g[s];
        o += sq(c, 6, c === s ? '#ffd34d' : same ? '#ffe7a0' : peer ? '#f3e6d0' : giv[c] ? '#eddcc4' : '#fffaf0');
        if (g[c] && G.tray.peers[c].some(q => g[q] === g[c])) o += bad(c, 6);
        if (g[c]) o += pop(c, text(x + 50, y + 53, g[c], 58, giv[c] ? '#2b1a10' : '#c2401a', 'font-weight="700"'));
        else for (let v = 1; v < 7; v++) if (note[c] >> v & 1) o += text(x + 22 + (v - 1) % 3 * 28, y + 32 + (v > 3 ? 40 : 0), v, 27, '#6b4a35');
      }
      return o + lines(6, '#2b1a1040') + '<path d="M300 0V600M0 200H600M0 400H600" stroke="#2b1a10" stroke-width="8"/>';
    },
    extra: P => `<div class="pad">${[1, 2, 3, 4, 5, 6].map(v => `<button data-act="${v}" ${P.st.g.filter(x => x === v).length === 6 ? 'class="spent"' : ''}>${v}</button>`).join('')}</div><button class="chip" data-act="note" aria-pressed="${!!P.notes}">Notes</button><button class="chip" data-act="0">Erase</button>`,
    act(P, a) { if (a === 'note') P.notes = !P.notes; else if (P.sel == null) P.say('Pick a square first.'); else this.put(P, +a); },
    put({ puz, st, sel, notes }, v) {
      if (sel == null || puz.giv[sel]) return;
      if (notes && v) { if (!st.g[sel]) st.note[sel] ^= 1 << v; return; }
      st.g[sel] = st.g[sel] === v ? 0 : v; if (!v) st.note[sel] = 0; else for (const q of G.tray.peers[sel]) st.note[q] &= ~(1 << v);
    },
    down(P, c) { P.sel = c; }, focus(P, c) { P.sel = c; },
    key(P, k) { if (/^[1-6]$/.test(k)) this.put(P, +k); else if (/^(0|Backspace|Delete)$/.test(k)) this.put(P, 0); else if (k === 'n') P.notes = !P.notes; },
    hint(P) {
      const { sol } = P.puz, g = P.st.g, w = g.findIndex((v, c) => v && v !== sol[c]);
      if (w >= 0) { g[w] = 0; P.sel = w; P.glow = [w]; return 'That number was wrong, so I cleared it.'; }
      const s = G.tray.step(g) || { c: g.indexOf(0) }; g[s.c] = sol[s.c]; P.sel = s.c; P.glow = [s.c]; return `This square can only be ${sol[s.c]}.`;
    },
    won: ({ st: { g } }) => g.every((v, c) => v && !G.tray.peers[c].some(q => g[q] === v)),
  });

  /* ---------- Raised Beds ---------- */
  const SOIL = ['#f7a072', '#8fd0ee', '#f7d154', '#c3a5ee', '#93d47f', '#f3a3bd', '#6fcfb8', '#d3dd5c', '#e0b98a', '#a9b8f0', '#f08c8c', '#9fd8c8', '#e6c3ea', '#c9d6a0'];
  add({
    id: 'beds', name: 'Raised Beds', icon: 'bed', flower: 'puff', color: '#8fcf4f', ink: '#16300a', sub: 'Divide up the plot',
    how: ['Drag to mark out rectangular beds until the whole plot is used.', 'Every bed holds exactly one sign.', 'A number is how many squares the bed covers.', 'The outline shows its shape: square, wide or tall. A dashed ring means any shape.', 'Tap a bed to remove it.'],
    gen: (r, l) => G.beds.gen(r, l), size: p => p.n, init: () => ({ b: [] }),
    box: (n, a, b) => { const x = Math.min(a % n, b % n), y = Math.min(a / n | 0, b / n | 0); return [x, y, Math.abs(a % n - b % n) + 1, Math.abs((a / n | 0) - (b / n | 0)) + 1]; },
    clue: ({ n, clues }, q) => { const cs = G.beds.cells(n, q), i = clues.map((c, i) => cs.includes(c.c) ? i : -1).filter(i => i >= 0); return i.length === 1 ? i[0] : -1; },
    draw(P) {
      const { puz, st: { b }, tmp } = P, { n, clues } = puz; let o = '';
      for (let c = 0; c < n * n; c++) o += sq(c, n, '#ecdcc0');
      o += lines(n, '#5b3a1f3a');
      const rect = ([x, y, w, h], f, s, more = '') => `<rect x="${x * 100 + 5}" y="${y * 100 + 5}" width="${w * 100 - 10}" height="${h * 100 - 10}" rx="16" fill="${f}" stroke="${s}" stroke-width="8" ${more}/>`;
      for (const q of b) { const i = this.clue(puz, q), good = G.beds.fits(clues[i], q); o += rect(q, SOIL[i % SOIL.length], good ? '#5b3a1f' : '#c81e1e', `class="pop" data-c="${q[1] * n + q[0]}"` + (good ? '' : ' stroke-dasharray="18 12"')); }
      for (const { c, k, s } of clues) {
        const [x, y] = mid(c, n), [w, h] = { square: [56, 56], wide: [76, 46], tall: [46, 76], 0: [62, 62] }[s || 0];
        o += pop(c, `<rect x="${x - w / 2}" y="${y - h / 2}" width="${w}" height="${h}" rx="${s ? 6 : 31}" fill="#fffaf0" stroke="#5b3a1f" stroke-width="5" ${s ? '' : 'stroke-dasharray="9 7"'}/>` + (k ? text(x, y + 2, k, 36, '#3a2411', 'font-weight="700"') : ''));
      }
      if (tmp) { const q = this.box(n, tmp.a, tmp.b); o += rect(q, '#ffffff66', '#23301f', 'class="grow" data-k="sel"'); if (q[2] * q[3] > 1) o += text((q[0] + q[2] / 2) * 100, (q[1] + q[3] / 2) * 100, q[2] * q[3], 70, '#23301f', 'font-weight="700" opacity=".55"'); }
      return o;
    },
    place(P, q) {
      const { n } = P.puz;
      if (this.clue(P.puz, q) < 0) { P.say('A bed needs exactly one sign inside it.'); return; }
      const cs = G.beds.cells(n, q);
      P.st.b = P.st.b.filter(o => !G.beds.cells(n, o).some(c => cs.includes(c))); P.st.b.push(q);
      if (!G.beds.fits(P.puz.clues[this.clue(P.puz, q)], q)) P.say('That bed does not match its sign yet.');
    },
    down(P, c) { if (P.tmp && P.tmp.wait) { P.tmp.b = c; P.tmp.wait = false; P.tmp.second = true; } else P.tmp = { a: c, b: c }; },
    move(P, c) { if (P.tmp && !P.tmp.wait) P.tmp.b = c; },
    up(P) {
      const t = P.tmp; if (!t || t.wait) return;
      if (t.a !== t.b) { P.tmp = null; this.place(P, this.box(P.puz.n, t.a, t.b)); return; }
      const hit = P.st.b.findIndex(q => G.beds.cells(P.puz.n, q).includes(t.a));
      if (hit >= 0) P.st.b.splice(hit, 1);
      if (hit >= 0 || t.second) P.tmp = null; else { t.wait = true; P.say('Now tap the opposite corner, or drag.'); }
    },
    focus(P, c) { if (P.tmp) P.tmp.b = c; },
    key(P, k, c) { if (k === 'Enter' || k === ' ') { if (!P.tmp) this.down(P, c); else P.tmp.b = c, P.tmp.wait = false, P.tmp.second = true; this.up(P); } if (k === 'Escape') P.tmp = null; },
    hint(P) {
      const { sol } = P.puz, same = (a, b) => a.join() === b.join(), w = P.st.b.findIndex(q => !sol.some(s => same(s, q))); P.tmp = null;
      if (w >= 0) { P.glow = G.beds.cells(P.puz.n, P.st.b[w]); P.st.b.splice(w, 1); return 'That bed was wrong, so I dug it up.'; }
      const q = sol.find(s => !P.st.b.some(b => same(s, b))); P.st.b.push(q); P.glow = G.beds.cells(P.puz.n, q); return 'This bed goes here.';
    },
    won: ({ puz: { n, clues }, st: { b } }) => b.reduce((t, q) => t + q[2] * q[3], 0) === n * n && b.every(q => clues.some(c => G.beds.cells(n, q).includes(c.c) && G.beds.fits(c, q))),
  });

  /* ---------- Dewdrops ---------- */
  add({
    id: 'dew', name: 'Dewdrops', icon: 'dew', flower: 'bell', color: '#5cc0ee', ink: '#04283a', sub: 'Join down to one',
    how: ['Drag a drop onto a neighbor with the same number. They join into their sum.', 'Leaf drops such as +2 or ×3 change any number they meet.', 'Nothing slides: an empty square is a gap for good.', 'Finish with a single drop.'],
    gen: (r, l) => G.dew.gen(r, l), size: p => p.n, init: p => ({ g: p.g.slice() }),
    draw({ puz: { n }, st: { g }, sel, tmp }) {
      let o = '';
      for (let c = 0; c < n * n; c++) {
        const [x, y] = xy(c, n), v = g[c];
        o += sq(c, n, '#cfe9b4') + `<rect x="${x + 8}" y="${y + 8}" width="84" height="84" rx="22" fill="#bcdc9c"/>`;
        if (v == null) continue;
        const s = sel === c, can = sel != null && G.nb(n)[sel].includes(c) && G.dew.join(g[sel], v) != null;
        if (s || can) o += `<rect class="ring" x="${x + 4}" y="${y + 4}" width="92" height="92" rx="24" fill="${s ? '#ffd34d' : '#fff6cf'}" stroke="#e0a400" stroke-width="5"/>`;
        o += pop(c, G.use(typeof v === 'string' ? 'leaf' : 'drop', x + 6, y + 5, 88) + text(x + 50, y + (typeof v === 'string' ? 51 : 59), String(v).replace('x', '×'), String(v).length > 2 ? 32 : 40, '#fff', 'font-weight="700"'), 'wet');
      }
      return o;
    },
    go(P, a, b) {
      const { n } = P.puz, g = P.st.g;
      if (!G.nb(n)[a].includes(b) || g[b] == null) return false;
      if (G.dew.join(g[a], g[b]) == null) { P.say('Those two do not join.'); return false; }
      P.st.g = G.dew.move(g, a, b); P.sel = null; P.fly = [a, b];
      if (P.st.g.filter(v => v != null).length > 1 && !G.dew.moves(n, P.st.g).length) P.say('No drops can join now. Undo a few steps.');
      return true;
    },
    down(P, c) { P.tmp = null; if (P.sel != null && P.sel !== c && this.go(P, P.sel, c)) return; P.sel = P.sel === c || P.st.g[c] == null ? null : c; P.tmp = P.st.g[c] == null ? null : { c }; },
    move(P, c) { if (P.tmp && c !== P.tmp.c) { const a = P.tmp.c; P.tmp = null; this.go(P, a, c); P.sel = null; } },
    up(P) { P.tmp = null; },
    arrows(P, d, c) { if (P.sel == null) return false; const t = P.sel + d; if (G.nb(P.puz.n)[P.sel].includes(t) && this.go(P, P.sel, t)) P.cur = t; },
    key(P, k, c) { if (k === 'Enter' || k === ' ') P.sel = P.sel === c || P.st.g[c] == null ? null : c; },
    hint(P) {
      const { n, g: g0, sol } = P.puz, now = P.st.g.join(); let g = g0, mv = null;
      for (const m of sol) { if (g.join() === now) { mv = m; break; } g = G.dew.move(g, ...m); }
      if (!mv) { const s = G.dew.solve(n, P.st.g); mv = s && s[0]; }
      if (mv) { this.go(P, ...mv); return 'This join keeps the board solvable.'; }
      P.rewind = true; return 'This position is a dead end, so I took back a step.';
    },
    won: ({ st: { g } }) => g.filter(v => v != null).length === 1,
  });

  /* ---------- Wordvine ---------- */
  const VINE = ['#c9ec9a', '#ffd98a', '#f8bcd0', '#bfe3f7', '#dcc8f5', '#ffc3a3', '#b5ead6', '#eee79a', '#d8d3ff'];
  add({
    id: 'vine', name: 'Wordvine', icon: 'vine', flower: 'daisy', color: '#c56be0', ink: '#30053f', sub: 'Wind words together',
    how: ['Trace words through neighboring letters: up, down, left or right.', 'The slots below show how long each word is.', 'Every letter belongs to exactly one word, so a real word can still be the wrong one.', 'Tap a found word to let it go.'],
    gen: (r, l) => G.vine.gen(r, l), size: p => p.n, init: () => ({ w: [] }),
    draw({ puz: { n, L }, st: { w }, tmp }) {
      let o = ''; const vine = (cs, a, b) => { const d = 'M' + cs.map(c => mid(c, n).join(' ')).join('L'); return `<g class="vine"><path d="${d}" fill="none" stroke="${b}" stroke-width="80" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${a}" stroke-width="68" stroke-linecap="round" stroke-linejoin="round"/></g>`; };
      for (let c = 0; c < n * n; c++) o += L[c] ? sq(c, n, '#f4fbe4') : sq(c, n, '#7a5233') + G.use('pot', xy(c, n)[0] + 20, xy(c, n)[1] + 18, 60, 'opacity=".9"');
      o += lines(n, '#23301f1f');
      w.forEach((cs, i) => o += vine(cs, VINE[i % VINE.length], '#3f7a35'));
      if (tmp && tmp.p.length) o += [['#8a6400', 80], ['#ffd34d', 68]].map(([f, w]) => `<circle class="dot" cx="${mid(tmp.p[0], n)[0]}" cy="${mid(tmp.p[0], n)[1]}" r="${w / 2}" fill="${f}"/>` + trail(tmp.p, n, f, w)).join('') + `<circle cx="${mid(tmp.p[0], n)[0]}" cy="${mid(tmp.p[0], n)[1]}" r="40" fill="none" stroke="#8a6400" stroke-width="6"/>`;
      for (let c = 0; c < n * n; c++) if (L[c]) { const [x, y] = mid(c, n); const at = w.map(q => q.indexOf(c)).find(i => i >= 0); o += `<g class="${at >= 0 ? 'hop' : tmp && tmp.p.includes(c) ? 'lift' : 'rest'}" data-c="${c}"${at > 0 ? ` style="animation-delay:${at * 45}ms"` : ''}>${text(x, y + 3, L[c].toUpperCase(), 48, '#23301f', 'font-weight="700"')}</g>`; }
      return o;
    },
    extra(P) {
      const left = P.st.w.map(cs => cs.map(c => P.puz.L[c]).join(''));
      return `<div class="slots">${P.puz.lens.map(l => { const i = left.findIndex(w => w && w.length === l), w = i < 0 ? '' : left[i]; if (i >= 0) left[i] = ''; return `<span class="slot${w ? ' on' : ''}" aria-label="${w || l + ' letters'}">${G.range(l).map(k => `<i>${w[k] || ''}</i>`).join('')}</span>`; }).join('')}</div>`;
    },
    grow(P, c) {
      const { n, L } = P.puz, p = P.tmp.p, at = p.indexOf(c);
      if (!L[c]) return; if (at >= 0) { p.length = at + 1; return; }
      if (P.st.w.some(w => w.includes(c)) || (p.length && !G.nb(n)[p[p.length - 1]].includes(c))) return;
      p.push(c);
    },
    enter(P) {
      G.vine.load(); const p = P.tmp.p, w = p.map(c => P.puz.L[c]).join(''), k = p.length; P.tmp = null;
      const room = P.puz.lens.filter(l => l === k).length - P.st.w.filter(q => q.length === k).length;
      if (k < 2) return;
      if (!G.vine.dict.has(w) && !P.puz.sol.some(s => s.w === w)) P.say(k < 4 ? 'Words have at least four letters.' : `${w.toUpperCase()} is not in the word list.`);
      else if (room < 1) P.say(`${w.toUpperCase()} is a word, but there is no free ${k}-letter slot.`);
      else P.st.w.push(p);
    },
    down(P, c) {
      const i = P.st.w.findIndex(w => w.includes(c)); if (i >= 0) { P.st.w.splice(i, 1); P.tmp = null; return; }
      const p = P.tmp && P.tmp.p;
      if (p && p.length > 1 && p[p.length - 1] === c) { this.enter(P); return; }
      if (!p || !(p.includes(c) || G.nb(P.puz.n)[p[p.length - 1]].includes(c))) P.tmp = { p: [] };
      P.tmp.drag = false; P.tmp.held = true; this.grow(P, c); if (!P.tmp.p.length) P.tmp = null;
    },
    move(P, c) { if (P.tmp && P.tmp.held) { P.tmp.drag = true; this.grow(P, c); } },
    up(P) { if (!P.tmp) return; P.tmp.held = false; if (P.tmp.drag) this.enter(P); },
    arrows(P, d) { if (!P.tmp) return false; const h = P.tmp.p[P.tmp.p.length - 1], t = h + d; if (G.nb(P.puz.n)[h].includes(t)) { this.grow(P, t); P.cur = P.tmp.p[P.tmp.p.length - 1]; } },
    key(P, k, c) { if (k === 'Escape') P.tmp = null; else if (k === 'Enter' || k === ' ') { if (P.tmp && P.tmp.p.length > 1) this.enter(P); else this.down(P, c), P.tmp && (P.tmp.held = false); } },
    hint(P) {
      const { sol, L } = P.puz, word = cs => cs.map(c => L[c]).join(''), i = P.st.w.findIndex(w => !sol.some(s => s.w === word(w) && s.cs.slice().sort().join() === w.slice().sort().join())); P.tmp = null;
      if (i >= 0) { P.glow = P.st.w[i]; const t = word(P.st.w[i]).toUpperCase(); P.st.w.splice(i, 1); return `${t} is a word, but it strands other letters. I let it go.`; }
      const s = sol.find(s => !P.st.w.some(w => word(w) === s.w)); P.st.w.push(s.cs.slice()); P.glow = s.cs; return `${s.w.toUpperCase()} winds through here.`;
    },
    won: ({ puz: { L }, st: { w } }) => w.reduce((t, p) => t + p.length, 0) === L.filter(Boolean).length,
  });
}
