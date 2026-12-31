/* Generators and solvers for the logic games. Pure functions: no DOM. Each returns plain JSON. */

/* ---------- Scarecrows: one per row, column and field, none touching ---------- */
G.crows = {
  units(n, reg) {
    const u = [];
    for (let i = 0; i < n; i++) { u.push(G.range(n).map(k => i * n + k)); u.push(G.range(n).map(k => k * n + i)); }
    for (let i = 0; i < n; i++) u.push(G.range(n * n).filter(c => reg[c] === i));
    return u;
  },
  clash: (n, reg, a, b) => {
    const ar = a / n | 0, br = b / n | 0, ac = a % n, bc = b % n;
    return a !== b && (ar === br || ac === bc || reg[a] === reg[b] || (Math.abs(ar - br) < 2 && Math.abs(ac - bc) < 2));
  },
  /* up to `limit` solutions, each an array of column by row */
  solve(n, reg, limit = 2) {
    const out = [], p = [];
    const go = (r, cols, regs) => {
      if (r === n) { out.push(p.slice()); return; }
      for (let c = 0; c < n && out.length < limit; c++) {
        const g = reg[r * n + c];
        if (cols >> c & 1 || regs >> g & 1 || (r && Math.abs(p[r - 1] - c) < 2)) continue;
        p[r] = c; go(r + 1, cols | 1 << c, regs | 1 << g);
      }
    };
    go(0, 0, 0);
    return out;
  },
  /* Can it be finished by reasoning alone? depth = largest group of fields/lines considered together. */
  logic(n, reg, depth) {
    const units = this.units(n, reg), hit = G.range(n * n).map(a => G.range(n * n).filter(b => this.clash(n, reg, a, b)));
    const ok = new Uint8Array(n * n).fill(1), placed = new Set();
    const put = c => { placed.add(c); for (const b of hit[c]) ok[b] = 0; };
    const rowsOf = cs => new Set(cs.map(c => c / n | 0)), colsOf = cs => new Set(cs.map(c => c % n)), regsOf = cs => new Set(cs.map(c => reg[c]));
    for (;;) {
      let moved = false;
      for (const u of units) {
        const f = u.filter(c => ok[c]);
        if (!f.length) return false;
        if (f.length === 1 && !placed.has(f[0])) { put(f[0]); moved = true; }
      }
      if (placed.size === n) return true;
      if (moved) continue;
      for (let c = 0; c < n * n; c++) if (ok[c] && !placed.has(c)) {
        const h = new Set(hit[c]);
        if (units.some(u => !u.includes(c) && u.every(x => !ok[x] || h.has(x)))) { ok[c] = 0; moved = true; }
      }
      if (moved) continue;
      const kinds = [G.range(n).map(i => units[2 * i]), G.range(n).map(i => units[2 * i + 1]), G.range(n).map(i => units[2 * n + i])];
      const key = [c => c / n | 0, c => c % n, c => reg[c]];
      for (let k = 2; k <= depth && !moved; k++) for (const [a, b] of [[2, 0], [2, 1], [0, 2], [1, 2]]) {
        const live = kinds[a].map(u => u.filter(c => ok[c])), sets = live.map(f => f.reduce((m, c) => m | 1 << key[b](c), 0));
        for (let m = 1; m < 1 << n; m++) {
          let bits = 0, cover = 0;
          for (let i = 0; i < n; i++) if (m >> i & 1) { bits++; cover |= sets[i]; }
          if (bits !== k) continue;
          let cc = 0; for (let x = cover; x; x &= x - 1) cc++;
          if (cc !== k) continue;
          for (let c = 0; c < n * n; c++) if (ok[c] && cover >> key[b](c) & 1 && !(m >> key[a](c) & 1)) { ok[c] = 0; moved = true; }
        }
        if (moved) break;
      }
      if (!moved) return false;
    }
  },
  gen(r, lvl) {
    const n = [7, 8, 9][lvl], depth = [2, 3, 4][lvl], nb = G.nb(n), T = n * n;
    const joined = (reg, g) => {
      const cs = G.range(T).filter(c => reg[c] === g), seen = new Set([cs[0]]), q = [cs[0]];
      while (q.length) for (const b of nb[q.pop()]) if (reg[b] === g && !seen.has(b)) { seen.add(b); q.push(b); }
      return seen.size === cs.length;
    };
    for (;;) {
      let p;
      do p = G.shuffle(r, G.range(n)); while (p.some((c, i) => i && Math.abs(c - p[i - 1]) < 2));
      const reg = Array(T).fill(-1), w = p.map(() => .15 + r() ** 2);
      p.forEach((c, i) => reg[i * n + c] = i);
      for (let left = T - n; left;) {
        const c = G.int(r, T);
        if (reg[c] >= 0) continue;
        const o = nb[c].filter(b => reg[b] >= 0);
        if (!o.length) continue;
        const g = reg[G.pick(r, o)];
        if (r() < w[g]) { reg[c] = g; left--; }
      }
      for (let i = 0; i < 80; i++) {
        const alt = this.solve(n, reg, 2).find(s => s.some((c, y) => c !== p[y]));
        if (!alt) { if (this.logic(n, reg, depth)) return { n, reg, sol: p.map((c, y) => y * n + c) }; break; }
        let fixed = false;
        for (const y of G.shuffle(r, G.range(n).filter(y => alt[y] !== p[y]))) {
          const c = y * n + alt[y], old = reg[c];
          for (const g of G.shuffle(r, [...new Set(nb[c].map(b => reg[b]))].filter(g => g !== old))) {
            reg[c] = g;
            if (joined(reg, old)) { fixed = true; break; }
            reg[c] = old;
          }
          if (fixed) break;
        }
        if (!fixed) break;
      }
    }
  },
};

/* ---------- Bees & Blooms: balanced rows and columns, never three alike in a line ---------- */
G.bees = {
  lines: n => G.bees['L' + n] || (G.bees['L' + n] = G.range(1 << n).map(m => G.range(n).map(i => m >> i & 1)).filter(a => a.reduce((x, y) => x + y) === n / 2 && !a.some((v, i) => i > 1 && v === a[i - 1] && v === a[i - 2]))),
  line: (n, i) => i < n ? G.range(n).map(k => i * n + k) : G.range(n).map(k => k * n + i - n),
  /* patterns still possible for a line, given what is known */
  fits(n, i, g, signs) {
    const cs = this.line(n, i), sg = cs.map((c, k) => k ? signs[G.edge(cs[k - 1], c)] : 0);
    return this.lines(n).filter(a => a.every((v, k) => (g[cs[k]] < 0 || g[cs[k]] === v) && (!sg[k] || (sg[k] === '=') === (v === a[k - 1]))));
  },
  step(n, g, signs) {
    for (let i = 0; i < 2 * n; i++) {
      const f = this.fits(n, i, g, signs), cs = this.line(n, i);
      if (!f.length) return null;
      for (let k = 0; k < n; k++) if (g[cs[k]] < 0 && f.every(a => a[k] === f[0][k])) return { c: cs[k], v: f[0][k], line: i };
    }
    return null;
  },
  logic(n, giv, signs) {
    const g = giv.slice();
    for (let s; s = this.step(n, g, signs);) g[s.c] = s.v;
    return g.every(v => v >= 0) ? g : null;
  },
  gen(r, lvl) {
    const n = [6, 6, 8][lvl], pats = this.lines(n);
    let sol;
    for (;;) {
      const rows = [];
      let ok = true;
      for (let y = 0; y < n && ok; y++) {
        const o = pats.filter(a => a.every((v, x) => !(y > 1 && rows[y - 1][x] === v && rows[y - 2][x] === v) && rows.reduce((t, q) => t + (q[x] === v), 1) <= n / 2));
        o.length ? rows.push(G.pick(r, o)) : ok = false;
      }
      if (ok) { sol = rows.flat(); break; }
    }
    const all = [];
    for (let c = 0; c < n * n; c++) { if (c % n < n - 1) all.push([c, c + 1]); if (c < n * n - n) all.push([c, c + n]); }
    const signs = {};
    for (const [a, b] of G.shuffle(r, all).slice(0, [10, 10, 16][lvl])) signs[G.edge(a, b)] = sol[a] === sol[b] ? '=' : 'x';
    const giv = sol.slice(), keep = [12, 0, 0][lvl];
    let left = n * n;
    for (const c of G.shuffle(r, G.range(n * n))) {
      if (left <= keep) break;
      giv[c] = -1;
      if (this.logic(n, giv, signs)) left--; else giv[c] = sol[c];
    }
    if (lvl) for (const e of G.shuffle(r, Object.keys(signs))) {
      if (Object.keys(signs).length <= [0, 7, 9][lvl]) break;
      const s = signs[e]; delete signs[e];
      if (!this.logic(n, giv, signs)) signs[e] = s;
    }
    return { n, giv, signs, sol };
  },
};

/* ---------- Snail Trail: one path through every square, visiting leaves in order ---------- */
G.snail = {
  /* Looks for a valid path other than `not`. Returns a path, null (none exists), or 'budget'. */
  other(n, num, walls, start, not, budget) {
    const T = n * n, last = Math.max(...num), nb = G.nb(n).map((o, c) => o.filter(b => !walls[G.edge(b, c)])), used = new Uint8Array(T), path = [start], seen = new Uint8Array(T);
    let nodes = 0, found = null;
    const reach = (h, left) => {
      seen.set(used); const q = [h]; let k = 0;
      while (q.length) for (const b of nb[q.pop()]) if (!seen[b]) { seen[b] = 1; k++; q.push(b); }
      return k === left;
    };
    const go = (h, next, len) => {
      if (len === T) { if (!not || path.some((c, i) => c !== not[i])) { found = path.slice(); return true; } return false; }
      if (++nodes > budget) { found = 'budget'; return true; }
      if (!reach(h, T - len)) return false;
      for (const b of nb[h]) {
        if (used[b] || (num[b] && num[b] !== next) || (num[b] === last && len + 1 < T)) continue;
        let dead = false;
        for (const a of nb[h]) if (a !== b && !used[a]) {
          let d = 0; for (const x of nb[a]) if (!used[x]) d++;
          if (d < (num[a] === last ? 1 : 2)) { dead = true; break; }
        }
        if (dead) continue;
        used[b] = 1; path.push(b);
        if (go(b, num[b] ? next + 1 : next, len + 1)) return true;
        used[b] = 0; path.pop();
      }
      return false;
    };
    used[start] = 1; go(start, 2, 1);
    return found;
  },
  gen(r, lvl) {
    const n = [5, 6, 7][lvl], T = n * n, sol = G.fullPath(r, n), marks = new Set([0, T - 1]), walls = {}, on = new Set(sol.slice(1).map((c, i) => G.edge(c, sol[i])));
    const start = [6, 7, 8][lvl];
    for (let i = 1; i < start - 1; i++) marks.add(Math.min(T - 2, Math.max(1, Math.round(i * (T - 1) / (start - 1) + (r() - .5) * 4))));
    const number = () => { const num = Array(T).fill(0); [...marks].sort((a, b) => a - b).forEach((i, k) => num[sol[i]] = k + 1); return num; };
    for (;;) {
      const num = number(), alt = this.other(n, num, walls, sol[0], sol, 6000);
      if (!alt) return { n, num, walls, sol };
      const cut = alt === 'budget' ? [] : alt.slice(1).map((c, i) => G.edge(c, alt[i])).filter(e => !on.has(e));
      if (cut.length && Object.keys(walls).length < [5, 9, 14][lvl]) walls[G.pick(r, cut)] = 1;
      else {
        const m = [...marks].sort((a, b) => a - b); let g = 0;
        for (let i = 1; i < m.length; i++) if (m[i] - m[i - 1] > m[g + 1] - m[g]) g = i - 1;
        marks.add((m[g] + m[g + 1]) >> 1);
      }
    }
  },
};

/* ---------- Seed Tray: 1 to 6 in every row, column and 2 by 3 tray ---------- */
G.tray = {
  peers: G.range(36).map(a => G.range(36).filter(b => a !== b && ((a / 6 | 0) === (b / 6 | 0) || a % 6 === b % 6 || G_box(a) === G_box(b)))),
  units: [0, 1, 2].flatMap(k => G.range(6).map(i => G.range(36).filter(c => [c / 6 | 0, c % 6, G_box(c)][k] === i))),
  cand(g, c) { const s = new Set([1, 2, 3, 4, 5, 6]); for (const p of this.peers[c]) s.delete(g[p]); return [...s]; },
  count(g, limit = 2) {
    let best = null, c = -1;
    for (let i = 0; i < 36; i++) if (!g[i]) { const o = this.cand(g, i); if (!best || o.length < best.length) { best = o; c = i; } }
    if (!best) return 1;
    let t = 0;
    for (const v of best) { g[c] = v; t += this.count(g, limit - t); g[c] = 0; if (t >= limit) break; }
    return t;
  },
  step(g) {
    const cd = g.map((v, c) => v ? [] : this.cand(g, c));
    for (const u of this.units) for (let v = 1; v < 7; v++) { const o = u.filter(c => cd[c].includes(v)); if (o.length === 1) return { c: o[0], v }; }
    const c = cd.findIndex(o => o.length === 1);
    return c < 0 ? null : { c, v: cd[c][0] };
  },
  logic(g) { g = g.slice(); for (let s; s = this.step(g);) g[s.c] = s.v; return g.every(Boolean); },
  gen(r, lvl) {
    const sol = Array(36).fill(0);
    const fill = c => c === 36 || G.shuffle(r, this.cand(sol, c)).some(v => { sol[c] = v; if (fill(c + 1)) return true; sol[c] = 0; return false; });
    fill(0);
    const giv = sol.slice(), min = [17, 11, 8][lvl]; let left = 36;
    for (const c of G.shuffle(r, G.range(36))) {
      if (left <= min) break;
      const v = giv[c]; giv[c] = 0;
      if (lvl < 2 ? this.logic(giv) : this.count(giv.slice()) === 1) left--; else giv[c] = v;
    }
    return { giv, sol };
  },
};
function G_box(c) { return (c / 12 | 0) * 2 + (c % 6 / 3 | 0); }

/* ---------- Raised Beds: split the plot into rectangles, one sign in each ---------- */
G.beds = {
  cells(n, [x, y, w, h]) { const o = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) o.push((y + j) * n + x + i); return o; },
  shape: ([, , w, h]) => w === h ? 'square' : w > h ? 'wide' : 'tall',
  fits(clue, rect) { return (!clue.k || clue.k === rect[2] * rect[3]) && (!clue.s || clue.s === this.shape(rect)); },
  /* number of ways to finish, up to limit */
  count(n, clues, limit = 2, budget = 20000) {
    const at = {}; clues.forEach((c, i) => at[c.c] = i);
    const by = G.range(n * n).map(() => []);
    clues.forEach((cl, i) => {
      const cx = cl.c % n, cy = cl.c / n | 0;
      for (let x = 0; x <= cx; x++) for (let y = 0; y <= cy; y++) for (let w = cx - x + 1; x + w <= n; w++) for (let h = cy - y + 1; y + h <= n; h++) {
        const rect = [x, y, w, h];
        if (!this.fits(cl, rect)) continue;
        const cs = this.cells(n, rect);
        if (cs.some(c => c in at && at[c] !== i)) continue;
        const o = { i, cs }; cs.forEach(c => by[c].push(o));
      }
    });
    const full = new Uint8Array(n * n), used = new Uint8Array(clues.length);
    let t = 0;
    const go = () => {
      if (--budget < 0) { t = limit; return; }
      let best = null;
      for (let c = 0; c < n * n; c++) if (!full[c]) {
        const o = by[c].filter(p => !used[p.i] && p.cs.every(x => !full[x]));
        if (!best || o.length < best.length) best = o;
        if (!best.length) return;
      }
      if (!best) { if (used.every(Boolean)) t++; return; }
      for (const p of best) { used[p.i] = 1; p.cs.forEach(c => full[c] = 1); go(); used[p.i] = 0; p.cs.forEach(c => full[c] = 0); if (t >= limit) return; }
    };
    go();
    return t;
  },
  gen(r, lvl) {
    const n = [5, 6, 7][lvl], max = [6, 8, 9][lvl];
    for (;;) {
      const g = Array(n * n).fill(-1), rects = [];
      let ok = true;
      for (let c = 0; c < n * n && ok; c++) if (g[c] < 0) {
        const x = c % n, y = c / n | 0, o = [];
        for (let w = 1; x + w <= n && g[y * n + x + w - 1] < 0; w++) for (let h = 1; y + h <= n; h++) if (w * h > 1 && w * h <= max && Math.max(w, h) < 6) o.push([x, y, w, h]);
        if (!o.length) { ok = false; break; }
        const rect = G.pick(r, G.shuffle(r, o).slice(0, 2).sort((a, b) => b[2] * b[3] - a[2] * a[3]).slice(0, r() < .7 ? 1 : 2));
        this.cells(n, rect).forEach(q => g[q] = rects.length); rects.push(rect);
      }
      if (!ok || rects.filter(q => q[2] === 1 || q[3] === 1).length > rects.length * .6) continue;
      const clues = rects.map(q => ({ c: G.pick(r, this.cells(n, q)), k: q[2] * q[3], s: this.shape(q) }));
      if (this.count(n, clues) !== 1) continue;
      const cut = G.shuffle(r, clues.flatMap((_, i) => [[i, 'k'], [i, 's']])); let gone = 0;
      for (const [i, f] of cut) {
        if (gone >= [2, 99, 99][lvl]) break;
        const old = clues[i][f];
        if (!clues[i][f === 'k' ? 's' : 'k'] && lvl < 2) continue;
        clues[i][f] = 0;
        if (this.count(n, clues) === 1) gone++; else clues[i][f] = old;
      }
      return { n, clues, sol: rects };
    }
  },
};

/* ---------- Dewdrops: join equal neighbours until one drop is left ---------- */
G.dew = {
  /* what two drops make, or null. Numbers join when equal; "+2" and "x3" drops change a number. */
  join(a, b) {
    if (a == null || b == null) return null;
    if (typeof a === 'number' && typeof b === 'number') return a === b ? a + b : null;
    if (typeof a === 'string' && typeof b === 'string') return null;
    const v = typeof a === 'number' ? a : b, w = typeof a === 'string' ? a : b, k = +w.slice(1);
    return w[0] === '+' ? v + k : v * k;
  },
  moves(n, g) { const o = []; for (let a = 0; a < n * n; a++) if (g[a] != null) for (const b of G.nb(n)[a]) if (this.join(g[a], g[b]) != null) o.push([a, b]); return o; },
  move(g, a, b) { g = g.slice(); g[b] = this.join(g[a], g[b]); g[a] = null; return g; },
  /* a list of moves that finishes the board, null if impossible, undefined if it ran out of budget */
  solve(n, g, budget = 60000) {
    const dead = new Set();
    const go = g => {
      if (g.filter(v => v != null).length === 1) return [];
      const k = g.join(); if (dead.has(k)) return null;
      if (--budget < 0) return undefined;
      for (const [a, b] of this.moves(n, g)) { const s = go(this.move(g, a, b)); if (s) return [[a, b], ...s]; if (s === undefined) return s; }
      dead.add(k); return null;
    };
    return go(g);
  },
  gen(r, lvl) {
    const n = [4, 4, 5][lvl], K = [8, 12, 17][lvl], wild = [1, 2, 4][lvl], easy = [.6, .2, .05][lvl], hard = [.1, .01, 0][lvl], nb = G.nb(n);
    let best = null, bw = 2;
    for (let tries = 0; tries < 60; tries++) {
      let g = Array(n * n).fill(null), w = 0, sol = [], stuck = 0;
      g[G.int(r, n * n)] = G.pick(r, [[16, 24, 20, 12], [32, 40, 48, 36], [64, 80, 96, 72]][lvl]);
      while (sol.length < K - 1 && stuck < 200) {
        const b = G.int(r, n * n), v = g[b], o = nb[b].filter(c => g[c] == null);
        if (typeof v !== 'number' || !o.length || v < 2) { stuck++; continue; }
        const a = G.pick(r, o); let x, y;
        if (w < wild && r() < .3) {
          const ways = [1, 2, 3, 5].filter(k => v - k > 0).map(k => ['+' + k, v - k]).concat([2, 3].filter(k => v % k === 0).map(k => ['x' + k, v / k]));
          [x, y] = G.pick(r, ways); w++;
          if (r() < .5) [x, y] = [y, x];
        } else if (v % 2 === 0) x = y = v / 2; else { stuck++; continue; }
        g[a] = x; g[b] = y; sol.unshift([a, b]);
      }
      if (sol.length < K - 1) continue;
      let win = 0;
      for (let i = 0; i < 100; i++) { let q = g; for (let m; (m = this.moves(n, q)).length;) q = this.move(q, ...G.pick(r, m)); win += q.filter(v => v != null).length === 1; }
      win /= 100;
      const miss = win > easy ? win - easy : win < hard ? hard - win : 0;
      if (miss < bw) { bw = miss; best = { n, g, sol }; if (!miss) break; }
    }
    return best || this.gen(r, lvl);
  },
};
