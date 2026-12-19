/**
 * Injection moulder: a long machine bed carrying the injection unit (a barrel
 * with heater bands, a hopper on top, a nozzle), a fixed platen, a moving
 * platen on four tie bars and the clamp unit with its ram. The pointer's
 * place along the bed opens the moving platen; past half open the moulded
 * cap is pushed off the mould face and drops onto the bed. At rest the mould
 * stands a little open and the hopper is bright. The slider is the spring.
 *
 * The pattern: a continuous value on a spring; the hit is on the bed's plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BZ = 22, YC = 17, GMAX = 30, REST = 12, SX = 74, MT = 8, CX = 124, TOPZ = 60;
const RODS = [[5, 27], [5, 55], [29, 27], [29, 55]];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [150, 34, 0], [150, 0, 0], [0, 34, 0], [24, YC, 58], [150, 34, TOPZ], [SX, 0, TOPZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // a circle across the bed (in the y–z plane) at x, and a cylinder along x as the hull of two
  const ring = (x, r, yc, zc, n = 20) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return P(x, yc + r * Math.cos(a), zc + r * Math.sin(a)); });
  const cyl = (x0, x1, r, yc, zc) => (x1 - x0 < 0.3 ? "" : poly(hull(ring(x0, r, yc, zc).concat(ring(x1, r, yc, zc)))));

  box(0, 0, 150, 34, 5, 1.6, 0, BZ);
  box(10, 7, 46, 27, 3, 1.2, BZ, 30);
  const barrel = mk("path", { class: "sil", d: cyl(6, 64, 6, YC, 36) }, g);
  // heater bands: the half of a ring the camera sees
  const band = (x) => open(Array.from({ length: 13 }, (_, i) => { const a = 0.686 - Math.PI / 2 + (i / 12) * Math.PI; return P(x, YC + 6 * Math.cos(a), 36 + 6 * Math.sin(a)); }));
  mk("path", { class: "nf lo", d: band(36) + band(48) }, g);
  mk("path", { class: "sil", d: poly(hull(ring(64, 5, YC, 36).concat(ring(SX - 6, 2, YC, 36)))) }, g);
  const hop = solid(g);
  put(hop, { sil: poly(hull(ringAt(P, disc(24, YC, 3.5), 41).concat(ringAt(P, disc(24, YC, 10), 58)))), crease: open(ringAt(P, run(disc(24, YC, 8.6), front), 58)) });
  box(SX - 6, 2, SX, 32, 2, 1, BZ, TOPZ);
  const rodsAb = mk("path", {}, g), part = mk("path", { class: "sil" }, g), partIn = mk("path", { class: "nf lo" }, g), rodsAf = mk("path", {}, g);
  const mov = solid(g);
  const rodsBb = mk("path", {}, g), ram = mk("path", { class: "sil" }, g), rodsBf = mk("path", {}, g);
  box(CX, 3, 148, 31, 3, 1.2, BZ, TOPZ);
  void barrel;

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const rods = (a, b, which) => RODS.filter(([y]) => (which ? y > YC : y < YC)).map(([y, z]) => cyl(a, b, 1.6, y, z)).join("");
  function draw(gap) {
    const q = Math.round(clamp(gap, 0, GMAX) * 100) / 100;
    if (q === last) return;
    last = q;
    const mx = SX + q;
    rodsAb.setAttribute("d", rods(SX, mx, 0));
    rodsAf.setAttribute("d", rods(SX, mx, 1));
    rodsBb.setAttribute("d", rods(mx + MT, CX, 0));
    rodsBf.setAttribute("d", rods(mx + MT, CX, 1));
    box(mx, 2, mx + MT, 32, 2, 1, BZ, TOPZ - 1, mov);
    ram.setAttribute("d", cyl(mx + MT, CX, 4.5, YC, 41));
    if (q < 6) { part.setAttribute("d", ""); partIn.setAttribute("d", ""); return; }
    const e = 5 * clamp((q - 14) / 10, 0, 1), f = clamp((q - 20) / 10, 0, 1), zc = 41 - 13 * f * f;
    const x0 = Math.max(SX + 0.5, mx - 5 - e);
    part.setAttribute("d", cyl(x0, x0 + 4.5, 6, YC, zc));
    partIn.setAttribute("d", poly(ring(x0 + 4.5, 3.4, YC, zc)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function set(gp) {
    sp.t = gp ?? REST;
    hop.sil.classList.toggle("hi", gp === null);
    mov.sil.classList.toggle("hi", gp !== null);
    read.textContent = gp === null ? "rest" : Math.round(gp) + " mm";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, BZ);
      set(x < -10 || x > 165 || y < -30 || y > 64 ? null : GMAX * clamp((x - 60) / 70, 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "injectionmoulder",
  means: "An injection moulder: the pointer along the bed opens the moving platen, and the moulded cap is pushed out and drops.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 160], [230, 180], [262, 195], null],
  mount,
});
