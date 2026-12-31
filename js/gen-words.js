/* Generators for the word games. Pure functions: no DOM. */

/* ---------- Wordvine: every letter belongs to exactly one winding word ---------- */
G.vine = {
  load() {
    if (this.byLen) return;
    this.byLen = {}; this.trie = {};
    for (const w of G.COMMON.split(' ')) {
      (this.byLen[w.length] = this.byLen[w.length] || []).push(w);
      let t = this.trie; for (const ch of w) t = t[ch] = t[ch] || {}; t.$ = 1;
    }
    this.dict = new Set((G.COMMON + ' ' + G.EXTRA).split(' '));
  },
  /* how many different sets of common words tile the board (up to 2) */
  count(n, L, lens, budget = 30000) {
    const nb = G.nb(n), by = G.range(n * n).map(() => []), dup = new Set(), need = {};
    lens.forEach(l => need[l] = (need[l] || 0) + 1);
    const walk = (t, c, p) => {
      t = t[L[c]]; if (!t) return;
      p.push(c);
      if (t.$ && need[p.length]) { const w = p.map(q => L[q]).join(''), k = w + p.slice().sort((a, b) => a - b); if (!dup.has(k)) { dup.add(k); const o = { w, cs: p.slice() }; p.forEach(q => by[q].push(o)); } }
      if (p.length < 7) for (const b of nb[c]) if (L[b] && !p.includes(b)) walk(t, b, p);
      p.pop();
    };
    for (let c = 0; c < n * n; c++) if (L[c]) walk(this.trie, c, []);
    const full = L.map(x => !x), found = new Set(), cur = [];
    const go = () => {
      if (--budget < 0) { found.add('?').add('??'); return; }
      let best = null;
      for (let c = 0; c < n * n; c++) if (!full[c]) { const o = by[c].filter(p => need[p.cs.length] && p.cs.every(x => !full[x])); if (!best || o.length < best.length) best = o; if (!best.length) return; }
      if (!best) { found.add(cur.slice().sort().join()); return; }
      for (const p of best) { need[p.cs.length]--; cur.push(p.w); p.cs.forEach(c => full[c] = true); go(); need[p.cs.length]++; cur.pop(); p.cs.forEach(c => full[c] = false); if (found.size > 1) return; }
    };
    go();
    return found.size;
  },
  gen(r, lvl) {
    this.load();
    const n = [4, 5, 6][lvl], T = n * n;
    for (;;) {
      const path = G.fullPath(r, n), lens = []; let left = T;
      while (left > 3) { const l = 4 + G.int(r, Math.min(4, left - 3)); lens.push(l); left -= l; }
      const gaps = lens.map(() => 0).concat(0); while (left--) gaps[G.int(r, gaps.length)]++;
      for (let k = 0; k < 25; k++) {
        const L = Array(T).fill(''), sol = []; let i = gaps[0];
        lens.forEach((l, j) => { const cs = path.slice(i, i + l), w = G.pick(r, this.byLen[l]); if (r() < .5) cs.reverse(); cs.forEach((c, q) => L[c] = w[q]); sol.push({ w, cs }); i += l + gaps[j + 1]; });
        if (new Set(sol.map(s => s.w)).size === sol.length && this.count(n, L, lens) === 1) return { n, L, lens: lens.slice().sort((a, b) => a - b), sol };
      }
    }
  },
};

/* ---------- Trellis: answer the clues, then stack the rungs into a one-letter-at-a-time ladder ---------- */
G.trellis = {
  near: (a, b) => { let d = 0; for (let i = 0; i < 4; i++) d += a[i] !== b[i]; return d === 1; },
  load() {
    if (this.clue) return;
    this.clue = {}; this.next = {};
    for (const l of G.CLUES.trim().split('\n')) { const [w, c] = l.split('|'); this.clue[w] = c; }
    const ws = Object.keys(this.clue);
    for (const w of ws) this.next[w] = ws.filter(x => this.near(w, x));
    this.start = ws.filter(w => this.next[w].length > 1);
  },
  gen(r, lvl) {
    this.load();
    const len = [5, 7, 8][lvl];
    for (;;) {
      const p = [G.pick(r, this.start)];
      while (p.length < len) {
        /* no shortcuts: only consecutive rungs may be one letter apart, so the order is unique (up to flipping) */
        const o = this.next[p[p.length - 1]].filter(x => !p.includes(x) && !p.slice(0, -1).some(q => this.near(q, x)));
        if (!o.length) break;
        p.push(G.pick(r, o));
      }
      if (p.length < len) continue;
      const mid = G.range(len - 2).map(i => i + 1); let order;
      do order = G.shuffle(r, mid); while (this.sorted(order));
      return { words: p, clues: p.map(w => this.clue[w]), order };
    }
  },
  sorted: o => o.every((v, i) => !i || v === o[i - 1] + 1) || o.every((v, i) => !i || v === o[i - 1] - 1),
};

/* ---------- Common Root: five clues, one shared link ---------- */
G.root = {
  load() { if (!this.bank) this.bank = G.THEMES.trim().split('\n').map(l => { const [a, k, c] = l.split('|'); return { a, keys: k.split(','), clues: c.split(';') }; }); },
  /* used: theme indexes already seen, so nothing repeats until the whole bank has been played */
  gen(r, lvl, used = []) {
    this.load();
    let o = G.range(this.bank.length).filter(i => !used.includes(i));
    if (!o.length) o = G.range(this.bank.length);
    const id = G.pick(r, o), b = this.bank[id], n = b.clues.length;
    const drop = new Set(G.shuffle(r, G.range(n)).slice(0, n - 5));
    return { id, a: b.a, keys: b.keys, items: b.clues.filter((_, i) => !drop.has(i)) };
  },
  right(p, guess) { const g = guess.toLowerCase().replace(/[^a-z0-9 -]/g, ''); return p.keys.some(k => g.includes(k)); },
};
