/**
 * Baghouse: a cut-open dust collector, five fabric bags hanging in a row from
 * the tube sheet, the pulse-jet blowpipe above it, a dust hopper below with
 * its outlet, and the end frames that carry it all. The pointer picks a bag
 * by where it stands along the row: a reverse pulse snaps that bag out full,
 * its neighbours puff a little, staggered from it. At rest one bag hangs
 * inflated, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 18, X0 = 4, R = 5.5, ZB = 26, ZS = 80, FAV = 3, REST = [0.2, 0.5, 0, 1, 0.3];
const XE = X0 + (N - 1) * STEP;
const PA = [940, 1010, 1080, 1150, 1220];
const disc = (x, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-14, -12, 0], [XE + 14, 12, 0], [XE + 14, -12, 0], [-14, 12, 0], [-14, -12, ZS + 14], [XE + 14, 12, ZS + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const post = (x, y) => { const [r, i] = rings(x - 2, y - 2, x + 2, y + 2, 1.5, 0.6); put(solid(g), prism(P, front, r, i, 0, ZS - 1)); };
  const frame = (x) => { post(x, -9); post(x, 9); };
  frame(-12);
  // the hopper: wide at the top under the bags, narrowing to its outlet
  const top = rrect(-9, -9, XE + 9, 9, 3, 6), foot = rrect(XE / 2 - 7, -5, XE / 2 + 7, 5, 2, 6);
  const [or, oi] = rings(XE / 2 - 4, -3, XE / 2 + 4, 3, 1.5, 0.6);
  put(solid(g), prism(P, front, or, oi, 0, 5));
  mk("path", { class: "sil", d: poly(hull(ringAt(P, foot, 4).concat(ringAt(P, top, 16)))) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(rrect(-8, -8, XE + 8, 8, 2.4, 6), front), 14.5)) }, g);

  const bags = [];
  for (let k = 0; k < N; k++) {
    const s = solid(g), marks = mk("path", { class: "nf lo" }, s.g);
    bags.push({ k, x: X0 + k * STEP, s, marks, f: tween(REST[k]), last: NaN });
  }
  function draw(b, f) {
    if (f === b.last) return;
    b.last = f;
    const r = R + 2.2 * f, zb = ZB - 5 * f, ring = disc(b.x, r), pts = ringAt(P, ring, ZS - 1);
    // a bag: a cylinder with a rounded bottom
    for (let i = 0; i <= 4; i++) { const t = (i / 4) * (Math.PI / 2); pts.push(...ringAt(P, disc(b.x, r * Math.cos(t * 0.8), 24), zb - r * 0.5 * Math.sin(t))); }
    b.s.sil.setAttribute("d", poly(hull(pts)));
    b.s.cr.setAttribute("d", "");
    b.marks.setAttribute("d", [44, 62].map((z) => open(ringAt(P, run(disc(b.x, r - 0.3), front), z))).join(""));
  }

  // the tube sheet, the blowpipe with a nozzle over each bag, and the near frame
  const [tr, ti] = rings(-10, -11, XE + 10, 11, 3, 1.2);
  put(solid(g), prism(P, front, tr, ti, ZS - 1, ZS + 4));
  const [br, bi] = rings(-8, -2, XE + 6, 2, 2, 0.6);
  const nz = bags.map((b) => seg(P(b.x, 0, ZS + 4), P(b.x, 0, ZS + 8))).join("");
  mk("path", { class: "nf lo", d: nz }, g);
  put(solid(g), prism(P, front, br, bi, ZS + 8, ZS + 12));
  const [hr, hi] = rings(-14, -6, -8, 6, 2.5, 0.8);
  put(solid(g), prism(P, front, hr, hi, ZS + 4, ZS + 14));
  frame(XE + 12);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bags) { draw(b, tval(b.f, now)); if (!tdone(b.f, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = bags.map((b) => P(b.x, 0, (ZB + ZS) / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 26 && Math.abs(mids[best][1] - sy) < 90 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bags.forEach((b, k) => {
      const d = Math.abs(k - a), f = a < 0 ? REST[k] : d === 0 ? 1 : d === 1 ? 0.45 : 0.1;
      tset(b.f, f, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : PA[a] + " Pa";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "baghouse",
  means: "A cut-open baghouse: a reverse pulse snaps out the bag under the pointer, and its neighbours puff a little after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 140], [203, 162], [256, 190], null],
  mount,
});
