/**
 * Multi-lens camera: a box camera with six lenses in two rows on its front,
 * a viewfinder hump and a shutter button on top, each lens shut by a cap.
 * The pointer picks a lens: its cap lifts off toward the viewer, the caps
 * round it follow a little, staggered by distance, and the read-out counts
 * the caps that are off. At rest one cap stands off, bright. The slider is
 * the stagger.
 *
 * The pattern: one of many on a face plane (depositboxes); the hit tests the
 * lenses' rest centres, which never move.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 112, Y1 = 44, Z1 = 66, COLS = [22, 56, 90], ROWS = [19, 47], LR = 8.5, LIFT = 22, FAV = 4;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[0, 0, 0], [X1, 0, 0], [0, Y1 + LIFT + 10, 0], [X1, Y1 + LIFT + 10, 0], [0, 0, Z1 + 10], [X1, Y1, Z1 + 10], [0, Y1 + LIFT + 10, ROWS[1] + 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, X1, Y1, 6, 2);
  put(solid(g), prism(P, front, br, bi, 0, Z1));
  const [vr, vi] = rings(34, 8, 70, 30, 4, 1.5);
  put(solid(g), prism(P, front, vr, vi, Z1, Z1 + 10));
  put(solid(g), prism(P, front, disc(92, 20, 4.5, 20), disc(92, 20, 3, 20), Z1, Z1 + 4));

  // a ring of points round a lens axis (along +y) at depth y
  const ringY = (x, z, y, r) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });
  const lenses = [];
  ROWS.forEach((z, r) => COLS.forEach((x, c) => lenses.push({ x, z, r, c })));
  const capLayer = mk("g", {}, g);
  lenses.sort((a, b) => a.x + a.z * 0.8 - (b.x + b.z * 0.8));
  lenses.forEach((l) => {
    l.k = l.r === 0 ? l.c + 3 : l.c; // index in reading order: top row 0..2, bottom 3..5
    l.grp = mk("g", {}, g);
    g.insertBefore(l.grp, capLayer);
    l.cg = mk("g", {}, capLayer);
    mk("path", { d: poly(hull(ringY(l.x, l.z, Y1, LR).concat(ringY(l.x, l.z, Y1 + 6, LR)))), class: "sil" }, l.grp);
    mk("path", { d: poly(ringY(l.x, l.z, Y1 + 6, LR - 2)), class: "nf lo" }, l.grp);
    mk("path", { d: poly(ringY(l.x, l.z, Y1 + 6, LR - 5)), class: "nf lo" }, l.grp);
    l.cap = mk("path", { class: "sil" }, l.cg);
    l.face = mk("path", { class: "nf lo" }, l.cg);
    l.tw = tween(l.k === FAV ? LIFT * 0.7 : 0);
    l.last = NaN;
  });

  function draw(l, v) {
    if (v === l.last) return;
    l.last = v;
    const y0 = Y1 + 5 + v, z = l.z + v * 0.35;
    l.cap.setAttribute("d", poly(hull(ringY(l.x, z, y0, LR + 1.2).concat(ringY(l.x, z, y0 + 3.5, LR + 1.2)))));
    l.face.setAttribute("d", poly(ringY(l.x, z, y0 + 3.5, LR - 1)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of lenses) { draw(l, tval(l.tw, now)); if (!tdone(l.tw, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = lenses.map((l) => P(l.x, Y1 + 6, l.z));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, i) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = i; } });
    return bd < 26 ? lenses[best].k : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const pos = (k) => [k % 3, Math.floor(k / 3)];
    let off = 0;
    lenses.forEach((l) => {
      const [c0, r0] = pos(a), [c1, r1] = pos(l.k), d = Math.hypot(c1 - c0, r1 - r0);
      const v = a < 0 ? (l.k === FAV ? LIFT * 0.7 : 0) : d === 0 ? LIFT : d <= 1 ? 9 : 0;
      if (v >= 9) off++;
      l.v = v;
      const [cf, rf] = pos(from);
      tset(l.tw, v, now, from < 0 ? 0 : Math.hypot(c1 - cf, r1 - rf) * stag);
      l.cap.classList.toggle("hi", l.k === (a < 0 ? FAV : a));
    });
    // caps nearer the viewer paint later: by depth at their target lift
    [...lenses].sort((p, q) => p.x + p.z + p.v * 1.35 - (q.x + q.z + q.v * 1.35)).forEach((l) => capLayer.appendChild(l.cg));
    read.textContent = a < 0 ? "rest" : `${off} off`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "multilenscamera",
  means: "A multi-lens camera: the cap on the lens under the pointer lifts off, and the caps around it follow a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[141, 182], [185, 160], [228, 181], null],
  mount,
});
