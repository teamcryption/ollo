/**
 * Curtain wall: a three-storey glass block, its floor slabs running past the
 * glazing and a mullion standing on them at every bay. Each bay has its glass
 * panel hung from its head. The pointer picks a bay: that panel tilts up and
 * out and shows the floor behind it, and the panels round it swing less,
 * staggered from it. At rest most are home and a few stand ajar, one bright.
 * The slider is the stagger.
 *
 * The pattern: one of many on a face; a tween per panel, and the hit is read on
 * the face's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NC = 4, NR = 3, CW = 23, ST = 27, SL = 4, D = 34, W = NC * CW, BASE = 5, PW = CW - 3.4;
const REST = [[10, 0, 24], [0, 44, 8], [0, 18, 0], [26, 0, 12]];
const DEG = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  const H = BASE + NR * ST + SL;
  fit(C, [[-8, D + 20, 0], [W + 8, -6, 0], [W + 8, D + 20, 0], [0, 0, H + 8], [-3, D + 20, H - ST]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(-8, -6, W + 8, D + 20, 0, BASE - 2, 4, 1.6);

  const panels = [];
  for (let r = 0; r < NR; r++) {
    const z0 = BASE + r * ST + SL - 2, z1 = BASE + (r + 1) * ST - 2;
    box(-3, -3, W + 3, D + 4, z0 - SL, z0, 1.6, 1.1);                       // the slab, past the glass
    put(solid(g), prism(P, front, rings(0, 0, W, D, 0.8, 0.5)[0], null, z0, z1));
    // the glazing of the end wall
    let side = "";
    for (let k = 0; k < 2; k++) side += poly(rrect(2 + k * 15.5, z0 + 1.5, 16 + k * 15.5, z1 - 1.5, 0.8, 2).map((q) => P(W, q.u, q.v)));
    mk("path", { class: "nf lo", d: side }, g);
    for (let c = 0; c < NC; c++) {
      const x0 = c * CW + 2, x1 = x0 + PW, F = (x, z) => P(x, D, z), d = 7, up = 0.816 * d;
      // the room behind: its floor and its far corner, seen through the bay
      const room = open([F(x0, z0 + 0.6), F(x0 + d, z0 + up), F(x0 + d, z1 - 1)]) + seg(F(x0 + d, z0 + up), F(x1, z0 + up));
      mk("path", { class: "nf lo", d: room }, g);
      box(c * CW - 0.8, D, c * CW + 1.2, D + 2.6, z0, z1, 0.5, 0.4);       // the mullion
      const pg = mk("g", {}, g), sil = mk("path", { class: "sil" }, pg), glint = mk("path", { class: "nf lo" }, pg);
      panels.push({ c, r, x0, z0: z0 + 0.8, z1: z1 - 0.8, sil, glint, a: tween(REST[c][r]), last: NaN });
    }
    box(W - 1.2, D, W + 0.8, D + 2.6, z0, z1, 0.5, 0.4);
  }
  box(-3, -3, W + 3, D + 4, H - SL - 2, H - 2, 1.6, 1.1);
  box(20, 8, 58, 24, H - 2, H + 6, 2, 1.2);                                 // the plant room on the roof

  function draw(p, deg) {
    const a = deg * DEG, ca = Math.cos(a), sa = Math.sin(a), y = D + 1.4;
    // hung from its head: the foot of the pane swings out and up
    const at = (u, z, t) => P(p.x0 + u, y + (p.z1 - z) * sa + t * ca, p.z1 - (p.z1 - z) * ca + t * sa);
    const ring = rrect(0, p.z0, PW, p.z1, 1.2, 3);
    p.sil.setAttribute("d", poly(hull(ring.map((q) => at(q.u, q.v, 0)).concat(ring.map((q) => at(q.u, q.v, 1.2))))));
    const t = 1.2, m = (u, v) => at(PW * u, p.z0 + (p.z1 - p.z0) * v, t);
    p.glint.setAttribute("d", seg(m(0.2, 0.52), m(0.52, 0.84)) + seg(m(0.2, 0.3), m(0.74, 0.84)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of panels) {
      const a = tval(p.a, now);
      if (a !== p.last) { p.last = a; draw(p, a); }
      if (!tdone(p.a, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The bay under the point, read on the glazing's plane (y = D). */
  function hit([sx, sy]) {
    const c = Math.SQRT1_2, zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * c) / c, z = ((x + D) * c * C.k - (sy - C.oy) / C.S) / zf;
    if (x < -4 || x > W + 4 || z < 0 || z > H) return -1;
    return clamp(Math.floor((z - BASE) / ST), 0, NR - 1) * NC + clamp(Math.floor(x / CW), 0, NC - 1);
  }
  let act = -2;
  function setActive(i) {
    if (i === act) return;
    const now = performance.now(), from = i >= 0 ? i : act, f = panels[Math.max(0, from)], OPEN = [72, 40, 20, 9, 3, 0];
    act = i;
    panels.forEach((p, k) => {
      const d = Math.abs(p.c - f.c) + Math.abs(p.r - f.r);
      tset(p.a, i < 0 ? REST[p.c][p.r] : OPEN[d], now, from < 0 ? 0 : d * stag);
      p.sil.classList.toggle("hi", k === (i < 0 ? 1 + NC : i));
    });
    read.textContent = i < 0 ? "rest" : "bay " + (f.c + 1) + "·" + (f.r + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "curtainwall",
  means: "A glass curtain wall on its slab edges: the panel under the pointer tilts out of its bay, and its neighbours tilt less.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[143, 105], [200, 166], [240, 200], null],
  mount,
});
