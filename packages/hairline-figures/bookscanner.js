/**
 * Book scanner: a V-shaped cradle holding an open book, its two cover boards
 * and page blocks lying on the two slopes, a glass platen of two panes with
 * a handle above it, and a camera on an arm over the spine. The pointer picks
 * the page it is over: the platen comes down onto the open book, the pane on
 * that side first and the other after it. At rest the platen hovers and the
 * camera is bright. The slider is the stagger.
 *
 * The pattern: a choice of two (left or right page) read on a fixed plane
 * through the pages; tweens for the panes.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rings, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 0, X1 = 56, YW = 32, ZV = 12, SL = 0.44, LIFT = 13, PAGES = [46, 47];
const zAt = (y) => ZV + Math.abs(y) * SL;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[X0, -YW, 0], [X1, YW, 0], [X1, -YW, 0], [X0, YW, 0], [-8, -3, 72], [38, 6, 52], [X1, -YW, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };

  // a slab lying on one slope, from the spine (y = 0 side) out to ya: rounded hull, top face inset as crease
  function slab(x0, x1, ya, yb, dz, t) {
    const q = (x, y, z) => P(x, y, zAt(y) + z);
    const pts = [];
    for (const x of [x0, x1]) for (const y of [ya, yb]) for (const z of [dz, dz + t]) pts.push(q(x, y, z));
    const h = hull(pts), s = Math.sign(yb || ya), i = 1;
    const top = [q(x0 + i, ya + s * i, dz + t), q(x1 - i, ya + s * i, dz + t), q(x1 - i, yb - s * i, dz + t), q(x0 + i, yb - s * i, dz + t)];
    return { sil: poly(fillet(h, h.map(() => 3), 3)), crease: poly(fillet(top, [2, 2, 2, 2], 3)) };
  }

  // the arm's post stands behind the cradle, so it goes first
  put(solid(g), block(-8, -3, -2, 3, 1.6, 0.6, 0, 72));
  // the cradle: a block whose top is a V, its hull filled, the valley and near rim as creases
  const cr = solid(g);
  const sec = [[-YW, 0], [YW, 0], [YW, zAt(YW)], [0, ZV], [-YW, zAt(YW)]];
  const end = (x) => sec.map(([y, z]) => P(x, y, z));
  const ch = hull(end(X0).concat(end(X1)));
  cr.sil.setAttribute("d", poly(fillet(ch, ch.map(() => 4), 3)));
  cr.cr.setAttribute("d", open([P(X1 - 1, -YW + 1, zAt(YW) - 0.6), P(X1 - 1, 0, ZV - 0.6), P(X1 - 1, YW - 1, zAt(YW) - 0.6)]));
  cr.cr.setAttribute("class", "nf lo");

  // the book and the panes, far side (y < 0) first
  const sides = [-1, 1].map((s) => {
    put(solid(g), slab(4, 52, s * 0.5, s * 29, 0, 1));
    const page = solid(g);
    put(page, slab(7, 49, s * 1.5, s * 27.5, 1, 2.6));
    const pane = solid(g);
    return { s, page, pane, z: tween(LIFT), last: NaN };
  });
  const handle = solid(g);
  // the camera under the arm's end, then the arm over it
  put(solid(g), block(29, -3, 35, 3, 3, 0.8, 49, 52));
  const cam = solid(g);
  put(cam, block(26, -6, 38, 6, 3, 1.2, 52, 62));
  put(solid(g), block(-8, -3, 34, 3, 1.6, 0.6, 66, 72));

  function drawPane(p, z) {
    if (z === p.last) return;
    p.last = z;
    put(p.pane, slab(9, 47, p.s * 0.4, p.s * 26, 3.6 + z, 1.2));
  }
  let lastH = NaN;
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of sides) { drawPane(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; }
    const hz = Math.max(tval(sides[0].z, now), tval(sides[1].z, now));
    if (hz !== lastH) { lastH = hz; put(handle, block(47, -2.5, 55, 2.5, 1.2, 0.5, ZV + 4.8 + hz, ZV + 7 + hz)); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: a fixed plane through the resting pages; which side of the spine
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZV + 8);
    if (x < X0 - 2 || x > X1 + 2 || Math.abs(y) > YW) return -1;
    return y < 0 ? 0 : 1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now();
    act = a;
    sides.forEach((p, k) => {
      tset(p.z, a < 0 ? LIFT : 0, now, a < 0 || k === a ? 0 : stag);
      p.page.sil.classList.toggle("hi", k === a);
    });
    cam.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "p " + PAGES[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bookscanner",
  means: "A book scanner: over a page the glass platen comes down onto the open book, the pane on that side first.",
  rules: [1, 2, 5, 6],
  range: [0, 90, 180],
  tour: [[178, 199], [235, 168], [150, 215], null],
  mount,
});
