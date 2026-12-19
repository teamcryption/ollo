/**
 * Bottle machine: a round carousel of six split moulds turning on a column, the
 * kind that made bottles by the thousand. The pointer chooses a mould by its
 * bearing from the column, and the table turns to bring it to the front; that
 * mould is bright. At rest the table stands part-turned, mould one bright.
 *
 * The pattern: a discrete choice (a 700ms tween on the table's angle), picked
 * on the ground plane, with paint order re-sorted as the moulds go round.
 */
const {
  Cam, circ, fit, facing, prism, proj, unproj, tset, tval, tween, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 6, RT = 46, RM = 34, MR = 7.5, TZ = 28, TAU = Math.PI * 2, FRONT = Math.PI / 4;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - TAU * Math.round(a / TAU);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let REST = FRONT - 0.42 * value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-RT - 6, -RT - 6, 0], [RT + 6, RT + 6, 0], [RT + 6, -RT - 6, 0], [-RT - 6, RT + 6, 0], [0, 0, 78]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RT + 6, 72), circ(RT + 4.4, 72), 0, 10));
  put(solid(g), prism(P, front, circ(RT, 72), circ(RT - 1.6, 72), TZ - 4, TZ));
  const grp = mk("g", {}, g);
  const col = solid(grp);
  put(col, prism(P, front, circ(7, 28), circ(5.6, 28), TZ, 72));
  const cap = solid(grp);
  put(cap, prism(P, front, circ(12, 36), circ(10.6, 36), 72, 78));
  const hub = { key: 0, els: [col.g, cap.g] };
  const moulds = Array.from({ length: N }, (_, k) => ({ k, s: solid(grp), neck: solid(grp), key: 0 }));
  const ang = tween(REST);
  let last = NaN, order = "", pick = -1;

  function draw(a) {
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    for (const m of moulds) {
      const t = a + (m.k * TAU) / N, x = RM * Math.cos(t), y = RM * Math.sin(t);
      m.key = x + y;
      put(m.s, prism(P, front, disc(x, y, MR), disc(x, y, MR - 1.4), TZ, TZ + 20));
      put(m.neck, prism(P, front, disc(x, y, 3.2, 20), null, TZ + 20, TZ + 25));
    }
    const all = moulds.map((m) => ({ key: m.key, els: [m.s.g, m.neck.g], k: m.k })).concat([hub]).sort((p, q) => p.key - q.key);
    const o = all.map((e) => e.k ?? "h").join();
    if (o !== order) { order = o; for (const e of all) for (const el of e.els) grp.append(el); }
  }

  const B = register(stage, (_dt, now) => { draw(tval(ang, now)); return !tdone(ang, now); });
  bag.add(B.unregister);

  function choose(k) {
    pick = k;
    const now = performance.now();
    const want = k < 0 ? REST : FRONT - (k * TAU) / N;
    const from = tval(ang, now);
    tset(ang, from + wrap(want - from), now, 0);
    moulds.forEach((m) => m.s.sil.classList.toggle("hi", m.k === (k < 0 ? 0 : k)));
    read.textContent = k < 0 ? "rest" : `no ${k + 1}`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TZ), r = Math.hypot(x, y);
      if (r > RT + 20) { if (pick !== -1) choose(-1); return; }
      // stations fixed at their rest bearings: the hit never moves with the table
      const k = ((Math.round(wrap(Math.atan2(y, x) - REST) / (TAU / N))) % N + N) % N;
      if (k !== pick) choose(k);
    },
    leave: () => choose(-1),
  }));
  bag.add(() => svg.replaceChildren());
  choose(-1);
  return { set: (v) => { REST = FRONT - 0.42 * v; if (pick < 0) choose(-1); }, destroy: bag.dispose };
}

hairline({
  name: "owensmachine",
  means: "A bottle machine's mould carousel: the mould the pointer points at turns round to the front, bright.",
  rules: [1, 5, 6, 8],
  range: [0.2, 1, 1.6],
  tour: [[200, 183], [160, 150], [245, 150], null],
  mount,
});
