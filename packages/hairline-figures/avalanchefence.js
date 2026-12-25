/**
 * Avalanche fence: a mountain slope on a base with pines at its foot, and four
 * rows of snow fences standing across it, each holding a drift of snow on its
 * uphill side. The pointer picks a row: its drift builds up to the top of the
 * fence, the drifts beside it build a little, staggered from it. At rest the
 * drifts are uneven and one row is bright. The slider is the stagger.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 110, W = 70, H = 56, FH = 12, XR = [24, 46, 68, 90], REST = [13, 17, 10, 15], FAV = 1, D = 18, Y0 = 5, Y1 = W - 5;
const zs = (x) => H * (1 - x / L);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-4, -4, -4], [L + 34, W + 4, -4], [L + 34, -4, -4], [-4, W + 4, -4], [0, 0, H + 2], [0, W, H + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-4, -4, L + 34, W + 4, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, -4, 0));
  // the slope: a wedge, high at x = 0, hulled and rounded; one crease where its face meets the near side
  const wedge = [[0, 0, 0], [0, W, 0], [L, 0, 0], [L, W, 0], [0, 0, H], [0, W, H]].map((p) => P(...p));
  const hp = hull(wedge);
  const slope = solid(g);
  put(slope, { sil: poly(fillet(hp, hp.map(() => 3), 4)), crease: open([P(1, W, H - 1), P(L - 2, W, 1)]) + open([P(0, 2, H), P(0, W - 2, H)]) });
  const rows = XR.map((x, k) => {
    const grp = mk("g", {}, g), snow = mk("path", {}, grp), crest = mk("path", { class: "nf lo" }, grp);
    const z = zs(x), corner = (y, zz) => P(x, y, zz);
    const plate = mk("path", { class: "sil", d: poly(fillet([corner(Y0, z), corner(Y1, z), corner(Y1, z + FH), corner(Y0, z + FH)], [0.6, 0.6, 1, 1], 3)) }, grp);
    let slats = "";
    for (let i = 1; i < 4; i++) slats += open([corner(Y0 + 1, z + (FH * i) / 4), corner(Y1 - 1, z + (FH * i) / 4)]);
    for (let y = Y0 + 6; y < Y1 - 2; y += 10) slats += open([corner(y, z + 0.5), corner(y, z + FH - 0.5)]);
    mk("path", { class: "nf lo", d: slats }, grp);
    return { k, x, z, snow, crest, plate, h: tween(REST[k]), last: NaN };
  });
  // pines at the foot of the slope: a cone on a short trunk
  for (const [x, y, s] of [[L + 12, 14, 1], [L + 22, 30, 0.8], [L + 14, 50, 1.15]]) {
    const [tr, ti] = rings(x - 1.2, y - 1.2, x + 1.2, y + 1.2, 1, 0.4);
    put(solid(g), prism(P, front, tr, ti, 0, 5));
    mk("path", { class: "sil", d: poly(hull(circ(6 * s, 16).map((q) => P(x + q.u, y + q.v, 4)).concat([P(x, y, 4 + 22 * s)]))) }, g);
  }

  function draw(r, h) {
    if (h === r.last) return;
    r.last = h;
    const pts = [];
    for (const y of [Y0, Y1]) pts.push(P(r.x - D, y, zs(r.x - D)), P(r.x - D * 0.45, y, zs(r.x - D * 0.45) + h * 0.55), P(r.x, y, r.z + h), P(r.x, y, r.z));
    r.snow.setAttribute("d", poly(hull(pts)));
    r.crest.setAttribute("d", open([P(r.x - D * 0.3, Y0 + 1, zs(r.x - D * 0.3) + h * 0.75), P(r.x - D * 0.3, Y1 - 1, zs(r.x - D * 0.3) + h * 0.75)]));
  }

  const B = register(stage, (_dt, now) => {
    rows.forEach((r) => draw(r, tval(r.h, now)));
    return rows.some((r) => !tdone(r.h, now));
  });
  bag.add(B.unregister);

  // the hit: distance on screen to each fence's fixed top edge, the nearest within reach
  const tops = rows.map((r) => [P(r.x, Y0, r.z + FH / 2), P(r.x, Y1, r.z + FH / 2)]);
  function dseg([px, py], [a, b]) {
    const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(px - a[0] - t * dx, py - a[1] - t * dy);
  }
  function hit(p) {
    let best = -1, bd = 24;
    tops.forEach((s, k) => { const d = dseg(p, s); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    rows.forEach((r, k) => {
      const d = Math.abs(k - a);
      tset(r.h, a < 0 ? REST[k] : d === 0 ? FH + 11 : d === 1 ? FH + 3 : FH - 3, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      r.plate.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "row " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "avalanchefence",
  means: "Four rows of snow fences on a slope: the row under the pointer fills with a drift to its top, the rows beside it a little.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[140, 118], [168, 152], [218, 200], null],
  mount,
});
