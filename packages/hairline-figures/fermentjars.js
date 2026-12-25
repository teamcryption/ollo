/**
 * Fermenting jars: four shouldered jars of different sizes on a shelf, each
 * with a wide lid, a fill line and an airlock on top: a bulb holding two
 * bubbles and a floating cap on its stem.
 * The pointer picks a jar by where it stands: its bubbles rise up the
 * airlock and the cap floats up, and the jars beside it bubble less, staggered from it. At rest
 * the oldest jar's airlock is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const JARS = [[15, 30, 0.55, 3], [13, 24, 0.7, 6], [16, 34, 0.45, 12], [14, 27, 0.8, 21]];
const STEP = 38, CZ = 4, LA = 20, FL = 9, FAV = 2;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  const X1 = 3 * STEP + 32;
  fit(C, [[-18, -16, 0], [X1, -16, 0], [X1, 16, 0], [-18, 16, 0], [0, 0, CZ + 30 + 9 + LA + FL + 4], [2 * STEP, 0, CZ + 34 + 9 + LA + FL + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(-18, -16, X1, 16, 4, 1.6); put(solid(g), prism(P, front, r, i, 0, CZ)); }

  const items = JARS.map(([R, H, fill, days], k) => {
    const x = k * STEP, grp = mk("g", {}, g), jar = solid(grp), zt = CZ + H;
    jar.sil.setAttribute("d", poly(hull(ringAt(P, disc(x, 0, R), CZ).concat(ringAt(P, disc(x, 0, R), zt), ringAt(P, disc(x, 0, R - 2), zt + 3), ringAt(P, disc(x, 0, R - 3), zt + 5)))));
    jar.cr.setAttribute("d", open(ringAt(P, run(disc(x, 0, R - 1.2), front), zt)));
    mk("path", { d: open(ringAt(P, run(disc(x, 0, R), front), CZ + 2 + (H - 4) * fill)), class: "nf lo" }, grp);
    put(solid(grp), prism(P, front, disc(x, 0, R - 2.5), disc(x, 0, R - 4), zt + 5, zt + 9));
    const za = zt + 9;
    put(solid(grp), prism(P, front, disc(x, 0, 2.4, 16), disc(x, 0, 1.6, 16), za, za + 5));
    const tube = solid(grp);
    put(tube, prism(P, front, disc(x, 0, 4.6, 20), disc(x, 0, 3.6, 20), za + 5, za + LA));
    const stem = solid(grp), cap = solid(grp);
    const dots = [flatDot(grp, C, 1.5, "dot off"), flatDot(grp, C, 1.5, "dot off")];
    return { k, x, za, days, tube, stem, cap, dots, b: tween(k === FAV ? 0.4 : 0), last: NaN };
  });

  function draw(it, b) {
    if (b === it.last) return;
    it.last = b;
    it.dots.forEach((d, j) => place(d, P(it.x, 4.6, it.za + 7 + (LA - 10) * Math.min(1, j * 0.4 + b * 0.6))));
    const zc = it.za + LA + b * FL;
    put(it.stem, prism(P, front, disc(it.x, 0, 1, 10), disc(it.x, 0, 0.5, 10), it.za + LA - 2, zc));
    put(it.cap, prism(P, front, disc(it.x, 0, 5.2, 20), disc(it.x, 0, 4.2, 20), zc, zc + 3));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.b, now)); if (!tdone(it.b, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, 0, CZ + 24));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 34 && Math.abs(mids[best][1] - sy) < 80 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const sel = a < 0 ? FAV : a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), t = a < 0 ? (k === FAV ? 0.4 : 0) : dd === 0 ? 1 : dd === 1 ? 0.4 : 0;
      tset(it.b, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.tube.sil.classList.toggle("hi", k === sel);
      it.dots.forEach((d) => d.setAttribute("class", k === sel ? "dot" : a >= 0 && dd === 1 ? "dot m" : "dot off"));
    });
    read.textContent = a < 0 ? "rest" : items[a].days + " days";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "fermentjars",
  means: "Four fermenting jars with airlocks on a shelf: the jar under the pointer bubbles up its airlock, and its neighbours bubble less.",
  rules: [1, 2, 4, 5],
  range: [0, 45, 90],
  tour: [[114, 125], [190, 160], [267, 201], null],
  mount,
});
