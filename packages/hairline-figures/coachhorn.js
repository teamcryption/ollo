/**
 * Coach horn: a long straight post horn, a mouthpiece, a slim tube with two
 * ferrules and a wide flared bell, resting on a pivot stand. The pointer is
 * where the call goes: the bell lifts toward it on a spring, and the read-out
 * gives how loud it sounds. At rest the horn lies low, its bell rim bright.
 * The slider is how quickly it follows.
 *
 * The pattern: one continuous aim (terrain's spring); the hit compares the
 * pointer with the bell's target poses, worked out once, which never move.
 */
const {
  Cam, circ, fit, facing, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZP = 30, L0 = -36, L1 = 84, HD = -30, E0 = 4, E1 = 38, REST = 12, NS = 48;
const rad = Math.PI / 180, ch = Math.cos(HD * rad), sh = Math.sin(HD * rad);
const prof = (s) => { const q = (s - L0) / (L1 - L0); return q < 0.035 ? 2.9 : 1.7 + 11.5 * Math.pow(Math.max(0, (q - 0.55) / 0.45), 2.4); };
const basis = (e) => { const ce = Math.cos(e * rad), se = Math.sin(e * rad); return [[ce * ch, ce * sh, se], [-sh, ch, 0], [-se * ch, -se * sh, ce]]; };
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const ends = [[-12, -12, 0], [12, 12, 0], [12, -12, 0], [-12, 12, 0]];
  for (const e of [E0, E1]) {
    const [d] = basis(e);
    for (const s of [L0, L1]) {
      const R = prof(s) + 1, c = [d[0] * s, d[1] * s, ZP + d[2] * s];
      ends.push([c[0], c[1], c[2] + R], [c[0], c[1], c[2] - R], [c[0] - sh * R, c[1] + ch * R, c[2]], [c[0] + sh * R, c[1] - ch * R, c[2]]);
    }
  }
  fit(C, ends, 200, 166);
  const P = proj(C), front = facing(C), O = P(0, 0, 0), Os = P(0, 0, ZP);
  const lin = (w) => { const q = P(w[0], w[1], w[2]); return [q[0] - O[0], q[1] - O[1]]; };
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 12, 40), disc(0, 0, 10.6, 40), 0, 3));
  const tube = mk("path", { class: "sil" }, g), bands = mk("path", { class: "nf lo" }, g);
  const rim = mk("path", { class: "hi" }, g), lip = mk("path", { class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(0, 0, 1.8), null, 3, ZP - 3));
  const [yr, yi] = rings(-2.5, -3.5, 2.5, 3.5, 1.4, 0.6);
  put(solid(g), prism(P, front, yr, yi, ZP - 4, ZP - 1.4));

  function shape(e) {
    const [d, u, v] = basis(e), pu = lin(u), pv = lin(v), pd = lin(d);
    const len = Math.hypot(pd[0], pd[1]), n = [-pd[1] / len, pd[0] / len];
    const ext = Math.hypot(pu[0] * n[0] + pu[1] * n[1], pv[0] * n[0] + pv[1] * n[1]);
    const at = (s) => P(d[0] * s, d[1] * s, ZP + d[2] * s);
    return { pu, pv, n, ext, at };
  }
  // where the bell's mouth would be at each lift: the hit compares against these, never the pose on screen
  const marks = [];
  for (let e = E0; e <= E1; e++) marks.push([e, shape(e).at(L1)]);

  const el = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(el.x - drawn) < 0.02) return;
    drawn = el.x;
    const { pu, pv, n, ext, at } = shape(el.x), Lp = [], Rp = [];
    for (let k = 0; k <= NS; k++) {
      const s = L0 + ((L1 - L0) * k) / NS, c = at(s), r = prof(s) * ext;
      Lp.push([c[0] + n[0] * r, c[1] + n[1] * r]); Rp.push([c[0] - n[0] * r, c[1] - n[1] * r]);
    }
    tube.setAttribute("d", poly(Lp.concat(Rp.reverse())));
    const b1 = Math.round(NS * 0.22), b2 = Math.round(NS * 0.5);
    bands.setAttribute("d", seg(Lp[b1], Rp[NS - b1]) + seg(Lp[b2], Rp[NS - b2]));
    const c = at(L1), ell = (R) => Array.from({ length: 40 }, (_, k) => { const q = (k / 40) * Math.PI * 2; return [c[0] + R * (pu[0] * Math.cos(q) + pv[0] * Math.sin(q)), c[1] + R * (pu[1] * Math.cos(q) + pv[1] * Math.sin(q))]; });
    rim.setAttribute("d", poly(ell(prof(L1))));
    lip.setAttribute("d", poly(ell(prof(L1) - 1.6)));
  }
  const B = register(stage, (dt) => { const m = stepS(el, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { el.t = REST; read.textContent = "rest"; }
    else {
      const want = Math.atan2(p[1] - Os[1], p[0] - Os[0]);
      let best = REST, bd = Infinity;
      for (const [e, m] of marks) { const dd = Math.abs(Math.atan2(m[1] - Os[1], m[0] - Os[0]) - want); if (dd < bd) { bd = dd; best = e; } }
      el.t = best;
      read.textContent = Math.round(86 + (24 * (best - E0)) / (E1 - E0)) + " dB";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => aim(p[0] > Os[0] + 30 ? p : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { el.k = 100 * v; el.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "coachhorn",
  means: "A coach horn on its pivot stand: the bell lifts toward the pointer while it sounds, and lies back low when it leaves.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[330, 70], [360, 130], [380, 200], null],
  mount,
});
