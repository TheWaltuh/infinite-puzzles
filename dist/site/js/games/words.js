/* The two typed games. They draw ordinary HTML into P.root instead of a board. */
{
  const clean = s => s.toLowerCase().replace(/[^a-z]/g, '').slice(0, 4);

  /* ---------- Trellis ---------- */
  G.games.push({
    id: 'trellis', name: 'Trellis', icon: 'trellis', flower: 'pansy', color: '#ffa53c', ink: '#3d1d00', sub: 'Climb letter by letter',
    how: ['Answer each clue with a four-letter word.', 'Move the rungs so each word differs from the next by a single letter.', 'Then the top and bottom rungs unlock. Solve both to finish.'],
    gen: (r, l) => G.trellis.gen(r, l), init: p => ({ order: p.order.slice(), t: {} }),
    ok: (P, i) => P.st.t[i] === P.puz.words[i],
    open(P) { return P.st.order.every(i => this.ok(P, i)) && G.trellis.sorted(P.st.order); },
    /* the ladder may be built upside down, so work out which end is on top */
    ends(P) { const last = P.puz.words.length - 1; return P.st.order[0] === 1 ? [0, last] : [last, 0]; },
    mount(P) {
      P.root.innerHTML = '<ol class="rungs"></ol>';
      const ol = P.root.firstChild, last = P.puz.words.length - 1;
      const row = (i, end) => `<li data-i="${i}" class="${end ? 'end' : ''}">${end ? '' : `<button class="grip" aria-label="Drag to move">${G.range(6).map(() => '<i></i>').join('')}</button>`}<label><span></span><input id="rung${i}" maxlength="4" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" enterkeyhint="next"></label>${end ? '' : '<button class="mv" data-d="-1" aria-label="Move up">▲</button><button class="mv" data-d="1" aria-label="Move down">▼</button>'}</li>`;
      ol.innerHTML = row('a', 1) + P.st.order.map(i => row(i)).join('') + row('b', 1);
      const idx = li => li.dataset.i === 'a' ? this.ends(P)[0] : li.dataset.i === 'b' ? this.ends(P)[1] : +li.dataset.i;
      this.idx = idx;
      ol.addEventListener('input', e => {
        const li = e.target.closest('li'), i = idx(li), v = clean(e.target.value); e.target.value = v.toUpperCase();
        P.edit(() => { P.st.t[i] = v; });
        if (this.ok(P, i) && !P.over) { const nx = [...ol.querySelectorAll('input')].find(q => !q.readOnly && !q.disabled); if (nx) nx.focus(); }
        else if (v.length === 4 && !P.over) P.say('Not that word. Read the clue again.');
      });
      const shift = (li, d) => { const o = P.st.order, a = o.indexOf(+li.dataset.i), b = a + d; if (b < 0 || b >= o.length) return; [o[a], o[b]] = [o[b], o[a]]; };
      ol.addEventListener('click', e => { const b = e.target.closest('.mv'); if (b && !P.over) { P.edit(() => shift(b.closest('li'), +b.dataset.d)); b.focus(); } });
      let held = null;
      ol.addEventListener('pointerdown', e => { const g = e.target.closest('.grip'); if (!g || P.over || this.open(P)) return; e.preventDefault(); held = g.closest('li'); held.classList.add('held'); ol.setPointerCapture(e.pointerId); P.begin(); });
      ol.addEventListener('pointermove', e => {
        if (!held) return;
        const r = held.getBoundingClientRect(), d = e.clientY < r.top ? -1 : e.clientY > r.bottom ? 1 : 0;
        if (d) { shift(held, d); this.draw(P); }
      });
      const drop = () => { if (held) { held.classList.remove('held'); held = null; P.end(); } };
      ol.addEventListener('pointerup', drop); ol.addEventListener('pointercancel', drop);
    },
    draw(P) {
      const ol = P.root.firstChild, li = i => ol.querySelector(`[data-i="${i}"]`), open = this.open(P);
      const now = [...ol.children].slice(1, -1).map(e => +e.dataset.i);
      if (now.join() !== P.st.order.join()) { const act = document.activeElement; G.glide(ol.children, () => P.st.order.forEach(i => ol.insertBefore(li(i), li('b')))); if (act && ol.contains(act)) act.focus(); }
      let prev = null;
      for (const e of ol.children) {
        const end = e.classList.contains('end'), i = this.idx(e), inp = e.querySelector('input'), ok = this.ok(P, i) && (!end || open);
        const v = end && !open ? '' : (P.st.t[i] || '').toUpperCase(); if (inp.value !== v) inp.value = v;
        e.querySelector('span').textContent = end && !open ? (e.dataset.i === 'a' ? 'Top rung: unlocks when the ladder is in order' : 'Bottom rung: unlocks too') : P.puz.clues[i];
        inp.disabled = end && !open; inp.readOnly = ok || P.over; inp.setAttribute('aria-label', e.querySelector('span').textContent);
        if (P.drawn && ok && !e.classList.contains('ok')) G.anim(e, 'hop'); if (P.drawn && end && open && e.classList.contains('shut')) G.anim(e, 'pop'); if (P.drawn && !ok && v.length === 4 && !e.classList.contains('miss')) G.anim(inp, 'shake');
        e.classList.toggle('ok', ok); e.classList.toggle('open', open); e.classList.toggle('shut', end && !open);
        e.classList.toggle('miss', !ok && v.length === 4);
        e.classList.toggle('link', prev != null && ok && G.trellis.near(P.puz.words[prev], P.puz.words[i])); prev = ok ? i : null;
      }
      P.drawn = true;
    },
    hint(P) {
      const list = [...P.st.order, ...(this.open(P) ? this.ends(P) : [])], i = list.find(i => !this.ok(P, i));
      if (i != null) { P.st.t[i] = P.puz.words[i]; return `That one is ${P.puz.words[i].toUpperCase()}.`; }
      const o = P.st.order, up = G.range(o.length).map(i => i + 1), dn = up.slice().reverse(), miss = a => a.filter((v, k) => v !== o[k]).length, t = miss(up) <= miss(dn) ? up : dn, k = t.findIndex((v, k) => v !== o[k]), j = o.indexOf(t[k]);
      [o[k], o[j]] = [o[j], o[k]]; return `${P.puz.words[t[k]].toUpperCase()} moves here.`;
    },
    won(P) { return this.open(P) && P.puz.words.every((_, i) => this.ok(P, i)); },
  });

  /* ---------- Common Root ---------- */
  G.games.push({
    id: 'root', name: 'Common Root', icon: 'root', flower: 'bloom', color: '#f2577a', ink: '#40000f', sub: 'What links the clues?',
    how: ['The clues share one link. Name it in as few clues as you can.', 'Each wrong guess digs up another clue.', 'You get five guesses. A key word is enough: "keys" counts for "Things with keys".'],
    gen(r, l, used) { return G.root.gen(r, l, used); }, init: () => ({ n: 1, bad: [], done: '' }),
    mount(P) {
      P.root.innerHTML = '<ol class="dig"></ol><form class="guess"><input id="guess" autocomplete="off" placeholder="What links them?" aria-label="Your guess" enterkeyhint="go"><button class="big">Guess</button></form><p class="tried"></p>';
      P.root.querySelector('form').addEventListener('submit', e => {
        e.preventDefault(); const inp = P.root.querySelector('input'), v = inp.value.trim(); if (!v || P.over) return;
        P.edit(() => {
          if (G.root.right(P.puz, v)) P.st.done = 'won';
          else { P.st.bad.push(v); if (P.st.n === 5) P.st.done = 'lost'; else { P.st.n++; P.say('Not quite. Here is another clue.'); } }
        });
        inp.value = '';
      });
    },
    draw(P) {
      const { st, puz } = P;
      P.root.querySelector('.dig').innerHTML = puz.items.map((t, i) => i < st.n || st.done ? `<li class="${i < st.n ? 'up' : 'late'}">${G.esc(t)}</li>` : `<li class="down">Clue ${i + 1}</li>`).join('') + (st.done ? `<li class="answer">${G.esc(puz.a)}</li>` : '');
      if (P.drawn) { P.root.querySelectorAll('.dig li').forEach((e, i) => { if (i >= P.drawn.n && (i < st.n || st.done && !P.drawn.done)) G.anim(e, 'dig', st.done ? (i - P.drawn.n) * 70 : 0); }); if (st.bad.length > P.drawn.bad) G.anim(P.root.querySelector('form'), 'shake'); }
      P.drawn = { n: st.n, done: st.done, bad: st.bad.length };
      P.root.querySelector('.tried').textContent = st.bad.length ? 'Tried: ' + st.bad.join(', ') : ' ';
      P.root.querySelector('form').hidden = !!st.done;
    },
    hint(P) {
      if (P.st.n < 5) { P.st.n++; return 'One more clue, no guess used up.'; }
      return `Think of the word "${P.puz.keys[0][0].toUpperCase()}${'·'.repeat(Math.max(2, P.puz.keys[0].length - 1))}".`;
    },
    won: P => P.st.done === 'won', lost: P => P.st.done === 'lost', noUndo: true,
  });
}
