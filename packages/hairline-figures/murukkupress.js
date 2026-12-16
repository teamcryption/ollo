/**
 * Murukku press: a brass barrel on three legs over a round plate, a screw rod
 * rising from its lid with a T-handle on top, and a star nozzle under it. The
 * pointer turns the handle: the further right across the press, the more
 * turns, on a spring; the rod screws down and the spiral of dough on the plate
 * grows outward. At rest the handle sits askew over a short spiral, which is
 * bright. The slider is the top speed in the read-out.
 *
 * The pattern: a continuous press read along one axis, pick by screen x.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RP = 30, RB = 11, Z0 = 22, Z1 = 56, ZR = 78, DROP = 5, HL2 = 16, REST = 0.35, TMAX = 3.2;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.6);
  const pts = [[-RP, -RP, 0], [RP, RP, 0], [RP, -RP, 0], [-RP, RP, 0], [-HL2, 0, ZR + 2], [HL2, 0, ZR + 2], [0, HL2, ZR + 2], [0, -HL2, ZR + 2]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cyl = (x, y, r, b, z0, z1, n = 48, par = g) => put(solid(par), prism(P, front, disc(x, y, r, n), b ? disc(x, y, r - b, n) : null, z0, z1));

  cyl(0, 0, RP, 1.8, 0, 2, 72);
  const spiral = mk("path", { class: "nf hi" }, g);
  const LEGS = [-0.75 * Math.PI, Math.PI / 12, 0.58 * Math.PI].map((a) => [(RB + 1.6) * Math.cos(a), (RB + 1.6) * Math.sin(a)]);
  const leg = ([x, y]) => cyl(x, y, 1.4, 0, 2, Z1 - 6, 12);
  LEGS.filter(([x, y]) => x + y < 0).forEach(leg);
  cyl(0, 0, 3.6, 1, Z0 - 5, Z0, 6);
  cyl(0, 0, RB, 1.4, Z0, Z1, 56);
  LEGS.filter(([x, y]) => x + y >= 0).forEach(leg);
  cyl(0, 0, RB + 2.4, 1.4, Z1, Z1 + 3, 56);
  const rodG = mk("g", {}, g), barG = mk("g", {}, g);
  const rod = solid(rodG), bar = solid(barG);

  const sp = spring(REST);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    // the dough: an Archimedean spiral, longer with every turn
    const turns = 0.9 + r * 0.9, q = [];
    for (let i = 0; i <= turns * 40; i++) { const a = (i / 40) * Math.PI * 2, rr = 2.5 + 5.6 * (i / 40); q.push(P(rr * Math.cos(a + 1), rr * Math.sin(a + 1), 2.6)); }
    spiral.setAttribute("d", open(q));
    const zt = ZR - r * DROP;
    put(rod, prism(P, front, disc(0, 0, 1.8, 16), null, Z1 + 3, zt));
    const t = 0.6 + r * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), ring = [];
    for (let i = 0; i < 16; i++) {
      const w = (i / 16) * Math.PI * 2, nu = 1.6 * Math.cos(w), nz = 1.6 * Math.sin(w);
      for (const e of [-HL2, HL2]) ring.push(P(e * c - nu * s, e * s + nu * c, zt + 1.6 + nz));
    }
    bar.sil.setAttribute("d", poly(hull(ring)));
    bar.cr.setAttribute("d", "");
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0 - 10) / (X1 - X0 - 20), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + p * TMAX;
    read.textContent = p < 0 ? "rest" : Math.round((p * top) / 5) * 5 + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "murukkupress",
  means: "Murukku press: the pointer turns the screw handle, the rod screws down and the spiral of dough on the plate grows.",
  rules: [1, 3, 5, 8],
  range: [20, 40, 80],
  tour: [[130, 210], [200, 110], [274, 146], null],
  mount,
});
