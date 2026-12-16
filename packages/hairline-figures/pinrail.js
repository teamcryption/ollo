/**
 * Pin rail: a rail of belaying pins under a head beam; from each pin a line
 * runs up over the beam and down to a sandbag. The pointer picks a pin by
 * where it stands: its line slips off the pin and its sandbag drops, and the
 * bags beside it sink a little, staggered from it. At rest one line is
 * already let off, its bag low and bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by rest centres.
 */
const {
  Cam, circ, fit, facing, open, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 20, BZ = 112, BY = 24, DROP = 12, FAV = 4;
const REST = [62, 78, 40, 70, 56];
const X1 = (N - 1) * STEP;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-10, -5, 20], [X1 + 10, -5, 20], [-10, BY + 6, DROP], [X1 + 10, BY + 6, DROP], [-10, 0, BZ + 6], [X1 + 10, BY, BZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const beam = (y) => { const [hr, hn] = rings(-10, y - 3, X1 + 10, y + 3, 2.5, 1); put(solid(g), prism(P, front, hr, hn, BZ, BZ + 6)); };
  beam(0);
  const [rr, rn] = rings(-10, -4, X1 + 10, 4, 2.5, 1);
  put(solid(g), prism(P, front, rr, rn, 26, 32));
  const items = [];
  for (let k = 0; k < N; k++) {
    const x = k * STEP;
    put(solid(g), prism(P, front, disc(x, 0, 1.8), disc(x, 0, 1.1), 32, 42));
    items.push({ k, x, z: tween(k === FAV ? DROP + 18 : REST[k]), off: tween(k === FAV ? 6 : 0), last: "" });
  }
  for (const it of items) it.line = mk("path", { class: "nf lo" }, g);
  beam(BY);
  for (const it of items) it.drop = mk("path", { class: "nf lo" }, g);
  for (const it of items) {
    it.grp = mk("g", {}, g);
    it.bag = solid(it.grp);
    it.tie = mk("path", { class: "nf lo" }, it.grp);
  }

  function draw(it, z, off) {
    const key = z.toFixed(2) + "," + off.toFixed(2);
    if (key === it.last) return;
    it.last = key;
    const x = it.x;
    it.line.setAttribute("d", open([P(x, 0, 40 + off), P(x, 0, BZ + 6), P(x, BY - 3, BZ + 6)]));
    it.drop.setAttribute("d", open([P(x, BY - 1, BZ + 6), P(x, BY + 3, BZ + 3), P(x, BY + 3, z + 14)]));
    const [br, bn] = rings(x - 6, BY - 3, x + 6, BY + 9, 4.5, 1.4);
    put(it.bag, prism(P, front, br, bn, z, z + 12));
    it.tie.setAttribute("d", open([P(x - 3, BY + 3, z + 12), P(x, BY + 3, z + 14.5), P(x + 3, BY + 3, z + 12)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now), tval(it.off, now)); if (!tdone(it.z, now) || !tdone(it.off, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, BY, 60));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 20 && Math.abs(mids[best][1] - sy) < 120 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a);
      const z = a < 0 ? (k === FAV ? DROP + 18 : REST[k]) : dd === 0 ? DROP : dd === 1 ? REST[k] - 8 : REST[k];
      const off = a < 0 ? (k === FAV ? 6 : 0) : dd === 0 ? 10 : 0;
      const delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(it.z, z, now, delay); tset(it.off, off, now, delay);
      it.bag.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : ((REST[a] - DROP) / 20).toFixed(1) + " m";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "pinrail",
  means: "A rail of belaying pins: the pointer pulls a line off its pin and its sandbag drops; the bags beside it sink a little.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[160, 200], [210, 225], [185, 211], null],
  mount,
});
