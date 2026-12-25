/**
 * Trolley bay: a row of shopping trolleys nested nose to tail in a covered
 * bay, a guard rail and two posts behind them holding a flat canopy. The
 * pointer picks a trolley along the row: it rolls out of the line toward
 * you, its neighbours ease out a little, staggered from it. At rest the
 * last trolley stands half out, bright. The slider is the stagger.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 11, L = 22, W = (N - 1) * STEP + L, OUT = 24, FAV = 4, REST = [0, 1, 0, 0, 11], Z = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-14, -16, 0], [W + 10, 48, 0], [W + 14, -16, 43], [-10, 48, 0], [-14, -16, 43]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const s = solid(par); const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  box(g, -10, -14, W + 10, 48, 0, Z, 6, 2);
  box(g, -9, -11, -5, -7, Z, 40, 1.5, 0.6);
  box(g, -8, -10, W + 8, -7.5, 12, 15, 1.2, 0.5);
  box(g, W + 5, -11, W + 9, -7, Z, 40, 1.5, 0.6);
  // the bay's floor marking: one dim line where the noses stop
  mk("path", { class: "nf lo", d: seg(P(-6, 26, Z), P(W + 6, 26, Z)) }, g);

  const tg = mk("g", {}, g);
  const items = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, tg);
    const ch = mk("path", { class: "nf lo" }, grp);
    const wheels = [0, 1, 2, 3].map(() => flatDot(grp, C, 1.3, "dot off"));
    const bk = solid(grp), mesh = mk("path", { class: "nf lo" }, grp), hd = solid(grp);
    items.push({ k, x: k * STEP, grp, ch, wheels, bk, mesh, hd, t: tween(REST[k]), last: NaN });
  }
  const roof = mk("g", {}, g);
  box(roof, -14, -16, W + 14, 10, 40, 42.5, 4, 1.6);

  function draw(it, d) {
    if (d === it.last) return;
    it.last = d;
    const x0 = it.x, z = Z;
    it.ch.setAttribute("d", poly(ringAt(P, rrect(x0 + 3, 6 + d, x0 + 21, 18 + d, 2, 3), z + 3)) +
      seg(P(x0 + 4, 18 + d, z + 3), P(x0 + 5, 17 + d, z + 9)) + seg(P(x0 + 20, 18 + d, z + 3), P(x0 + 18, 17 + d, z + 9)));
    [[4, 7], [20, 7], [4, 17], [20, 17]].forEach(([u, v], i) => place(it.wheels[i], P(x0 + u, v + d, z + 1)));
    const foot = rrect(x0 + 4, 7 + d, x0 + 19, 17 + d, 2, 4), top = rrect(x0, 4 + d, x0 + L, 20 + d, 2.5, 4);
    const inner = rrect(x0 + 1.2, 5.2 + d, x0 + L - 1.2, 18.8 + d, 1.6, 4);
    put(it.bk, { sil: poly(hull(ringAt(P, foot, z + 9).concat(ringAt(P, top, z + 19)))), crease: open(ringAt(P, run(inner, front), z + 19)) });
    let m = open([P(x0 + 2, 18.6 + d, z + 14), P(x0 + 20.5, 18.6 + d, z + 14)]);
    for (const f of [0.25, 0.5, 0.75]) m += seg(P(x0 + L * f, 20 + d, z + 19), P(x0 + 4 + 15 * f, 17 + d, z + 9));
    m += seg(P(x0, 4 + d, z + 19), P(x0 - 2, 4 + d, z + 22)) + seg(P(x0, 20 + d, z + 19), P(x0 - 2, 20 + d, z + 22));
    it.mesh.setAttribute("d", m);
    const [hr, hi] = rings(x0 - 3, 3 + d, x0 - 1, 21 + d, 1, 0.4);
    put(it.hd, prism(P, front, hr, hi, z + 21.5, z + 23.5));
  }

  let order = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    const vals = items.map((it) => { const v = tval(it.t, now); draw(it, v); if (!tdone(it.t, now)) moving = true; return v; });
    const sorted = items.slice().sort((a, b) => a.x + 2.2 * vals[a.k] - (b.x + 2.2 * vals[b.k]));
    const key = sorted.map((it) => it.k).join();
    if (key !== order) { order = key; sorted.forEach((it) => tg.appendChild(it.grp)); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: each trolley's rest centre, nearest along the screen's x
  const mids = items.map((it) => P(it.x + L / 2, 12, Z + 12));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 22 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), d = a < 0 ? REST[k] : dd === 0 ? OUT : dd === 1 ? 5 : 0;
      tset(it.t, d, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.bk.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "trolley " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "trolleybay",
  means: "Shopping trolleys nested in a covered bay: the trolley under the pointer rolls out of the line, its neighbours ease out after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[165, 146], [203, 165], [241, 184], null],
  mount,
});
