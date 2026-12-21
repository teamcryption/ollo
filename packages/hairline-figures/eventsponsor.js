/**
 * Event sponsor: a stage deck with steps at the front, a goal-post truss over
 * it, two lattice towers and a lattice beam, and four sponsor banners hanging
 * from the beam on rollers, each weighted by a bar at its hem. The pointer
 * picks a banner by where it is along the stage: that banner unrolls to its
 * full drop, its neighbours unroll part way, staggered out from it. At rest
 * the banners hang at uneven drops, the longest bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row (bookshelf); the hit is the
 * nearest banner by its rest centre's screen x.
 */
const {
  Cam, fit, facing, open, prism, proj, rings, unproj, tset, tval, tween, tdone,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -6, X1 = 96, Y0 = -14, Y1 = 22, DK = 8, TH = 74, BZ = 68, N = 4, BW = 14;
const CX = [16, 34, 52, 70], REST = [16, 9, 32, 12], FAV = 2, FULL = 54, MIN = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[X0, Y0, 0], [X1, Y1 + 9, 0], [X0, Y1 + 9, 0], [X1, Y0, 0], [0, -2, TH], [90, 4, TH]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6, parent = g) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const zig = (pts) => mk("path", { class: "nf lo", d: open(pts) }, g);

  box(X0, Y0, X1, Y1, 0, DK, 2.5, 1.2);
  function tower(x0) {
    box(x0, -2, x0 + 6, 4, DK, TH - 6, 1.2, 0.6);
    const a = [], b = [];
    for (let z = DK + 2, k = 0; z <= TH - 9; z += 5, k++) {
      a.push(P(k % 2 ? x0 + 5.2 : x0 + 0.8, 4, z));
      b.push(P(x0 + 6, k % 2 ? -1.2 : 3.2, z));
    }
    zig(a); zig(b);
  }
  tower(0);

  const bans = CX.map((cx, i) => {
    const grp = mk("g", {}, g);
    box(cx - BW / 2 - 1.5, 0, cx + BW / 2 + 1.5, 2, BZ - 2.2, BZ, 1, 0.4, grp);
    return { i, cx, cloth: solid(grp), bar: solid(grp), hem: mk("path", { class: "nf lo" }, grp), L: tween(REST[i]), last: NaN };
  });
  const [co, ci] = rings(-BW / 2, 0.5, BW / 2, 1.5, 0.45, 0.2);
  const shift = (r, dx) => r.map((q) => ({ ...q, u: q.u + dx }));

  box(0, -2, 90, 4, BZ, TH, 1.2, 0.6);
  const bz = [];
  for (let x = 1, k = 0; x <= 89; x += 4, k++) bz.push(P(x, 4, k % 2 ? TH - 0.8 : BZ + 0.8));
  zig(bz);
  tower(84);
  box(32, Y1 - 1, 58, Y1 + 4.5, 0, DK * 0.72, 1, 0.5);
  box(32, Y1 + 4.5, 58, Y1 + 9, 0, DK * 0.38, 1, 0.5);

  function draw(b, L) {
    if (L === b.last) return;
    b.last = L;
    const bot = BZ - 2.2 - L;
    put(b.cloth, prism(P, front, shift(co, b.cx), shift(ci, b.cx), bot, BZ - 2.2));
    const [ro, ri] = rings(b.cx - BW / 2 - 0.8, 0, b.cx + BW / 2 + 0.8, 2, 0.9, 0.35);
    put(b.bar, prism(P, front, ro, ri, bot - 1.6, bot));
    b.hem.setAttribute("d", L > 8 ? open([P(b.cx - BW / 2 + 1.5, 1.5, bot + 4), P(b.cx + BW / 2 - 1.5, 1.5, bot + 4)]) : "");
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    bans.forEach((b) => { draw(b, tval(b.L, now)); if (!tdone(b.L, now)) m = true; });
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer over the stage, then the banner whose rest centre is nearest on screen x
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 40);
    if (x < X0 - 6 || x > X1 + 6 || y < Y0 - 30 || y > Y1 + 30) return -1;
    let best = 0, bd = Infinity;
    bans.forEach((b, i) => { const d = Math.abs(P(b.cx, 1, BZ - 20)[0] - sx); if (d < bd) { bd = d; best = i; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bans.forEach((b, i) => {
      const L = a < 0 ? REST[i] : Math.max(MIN, FULL - Math.abs(i - a) * 20);
      tset(b.L, L, now, from < 0 ? 0 : Math.abs(i - from) * stag);
      const on = i === (a < 0 ? FAV : a);
      b.cloth.sil.classList.toggle("hi", on);
      b.bar.sil.classList.toggle("hi", on);
    });
    read.textContent = a < 0 ? "rest" : "banner " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "eventsponsor",
  means: "A stage truss with four sponsor banners: the banner under the pointer unrolls to its full drop, its neighbours part way.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[167, 108], [223, 155], [251, 150], null],
  mount,
});
