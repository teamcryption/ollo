/**
 * Medical courier: a lab's pneumatic tube station, a wall panel with five
 * glass tubes coming down from a ceiling hood into a rack on a cabinet, a
 * pill-shaped sample capsule in each tube. The pointer picks a tube by where
 * it stands along the station: that capsule and every one before it drop
 * down into the rack, staggered from the pointer. At rest one capsule has
 * landed, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the tube
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, hull, open, run, poly, prism, proj, rings, ringAt, circ, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 15, X0 = 12, TY = 13, TR = 5.4, CR = 4.1, CH = 15, RACK = 22, TB = 30, TT = 66, W = X0 * 2 + STEP * (N - 1);
const UP = [47, 49, 42, 48, 44], FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, 0, -3], [W, 0, -3], [0, 34, -3], [W, 34, -3], [0, 0, 78], [W, 0, 78]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // the wall panel, the cabinet and its rack of holders
  box(-2, -3, W + 2, 3, -3, 78, 2, 0.8);
  box(0, 3, W, 34, -3, RACK - 4, 3, 1.2);
  mk("path", { class: "nf lo", d: seg(P(W / 2 - 8, 34, RACK - 9), P(W / 2 + 8, 34, RACK - 9)) }, g);
  box(1, 4, W - 1, 26, RACK - 4, RACK, 2.5, 1);
  const holes = [];
  for (let k = 0; k < N; k++) holes.push(poly(ringAt(P, circ(CR + 0.9, 16).map((s) => ({ ...s, u: s.u + X0 + k * STEP, v: s.v + TY })), RACK)));
  mk("path", { class: "nf lo", d: holes.join("") }, g);
  const caps = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, el = solid(g), seam = mk("path", { class: "nf lo" }, el.g);
    const tube = mk("path", { class: "nf lo" }, g);
    const tr = circ(TR, 16).map((s) => ({ ...s, u: s.u + x, v: s.v + TY }));
    tube.setAttribute("d", poly(hull(ringAt(P, tr, TB).concat(ringAt(P, tr, TT)))) + poly(ringAt(P, tr, TB)));
    caps.push({ k, x, el, seam, z: tween(k === FAV ? RACK - 3 : UP[k]), last: NaN });
  }
  box(-2, 2, W + 2, 20, TT - 2, 78, 3, 1.2);

  const ring = (x, R) => circ(R, 16).map((s) => ({ ...s, u: s.u + x, v: s.v + TY }));
  function draw(c, z) {
    if (z === c.last) return;
    c.last = z;
    const r = ring(c.x, CR), ri = ring(c.x, CR - 1.1);
    const top = ring(c.x, CR - 1.6);
    c.el.sil.setAttribute("d", poly(hull(ringAt(P, r, z).concat(ringAt(P, r, z + CH - 1.5), ringAt(P, top, z + CH)))));
    c.el.cr.setAttribute("d", prism(P, front, r, ri, z, z + CH - 1.5).crease);
    c.seam.setAttribute("d", open(ringAt(P, run(r, front), z + CH / 2)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of caps) { draw(c, tval(c.z, now)); if (!tdone(c.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = caps.map((c) => P(c.x, TY, 44));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < STEP * 1.4 && Math.abs(mids[best][1] - sy) < 90 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    caps.forEach((c, k) => {
      const down = a < 0 ? k === FAV : k <= a;
      tset(c.z, down ? RACK - 3 : UP[k], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : (a + 1) + " caps";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "medicalcourier",
  means: "A lab tube station: the capsule in the tube under the pointer, and each one before it, drops down into the rack.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[153, 108], [207, 135], [261, 162], null],
  mount,
});
