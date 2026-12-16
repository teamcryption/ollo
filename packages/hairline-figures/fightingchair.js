/**
 * Fighting chair: a boat's swivel chair on a deck plate, a pedestal and
 * column under a seat, a tall backrest, two armrests and a footrest bar on a
 * strut. The pointer is where the fish runs: the chair swivels on its column
 * to face it. At rest it faces a little right of the viewer, its back bright.
 * The slider is how quickly the chair follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the
 * hit is on the deck's plane, which never moves. Paint order follows depth.
 */
const {
  Cam, circ, fit, facing, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = rad(18), SZ = 20;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const ext = [[-32, -32, 0], [32, 32, 0], [32, -32, 0], [-32, 32, 0]];
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; ext.push([19 * Math.cos(a), 19 * Math.sin(a), SZ + 24]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [dr, di] = rings(-32, -32, 32, 32, 8, 2);
  put(solid(g), prism(P, front, dr, di, 0, 3));
  put(solid(g), prism(P, front, circ(9, 32), circ(7.6, 32), 3, 5));
  // parts in the chair's own frame, facing +u; c is the centre used for depth order
  const parts = [
    { c: [0, 0, -0.01], f: () => ({ sil: prism(P, front, circ(3.6, 24), null, 5, SZ).sil, crease: "" }) },
    { c: [0, 0, 0], r: rings(-11, -11, 11, 11, 4, 1.3), z: [SZ, SZ + 4] },
    { c: [-13, 0], r: rings(-15, -11, -11.5, 11, 1.6, 0.6), z: [SZ + 2, SZ + 24], hi: true },
    { c: [-1, -13], r: rings(-10, -14.5, 8, -11.5, 1.3, 0.5), z: [SZ + 4, SZ + 9.5] },
    { c: [-1, 13], r: rings(-10, 11.5, 8, 14.5, 1.3, 0.5), z: [SZ + 4, SZ + 9.5] },
    { c: [25.5, 0], r: rings(24, -10, 27, 10, 1.3, 0.5), z: [7, 9.5], strut: true },
  ];
  for (const p of parts) {
    p.g = mk("g", {}, g);
    if (p.strut) p.st = mk("path", { class: "nf sil" }, p.g);
    p.s = solid(p.g);
    if (p.hi) p.s.sil.classList.add("hi");
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, lastOrder = "";
  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const c = Math.cos(a), s = Math.sin(a);
    for (const p of parts) {
      p.key = (p.c[0] * c - p.c[1] * s) + (p.c[0] * s + p.c[1] * c) + (p.c[2] || 0);
      if (p.f) { put(p.s, p.f()); continue; }
      put(p.s, prism(P, front, turn(p.r[0], a), turn(p.r[1], a), p.z[0], p.z[1]));
      if (p.st) p.st.setAttribute("d", seg(P(3.4 * c, 3.4 * s, 13), P(24 * c, 24 * s, 8.2)));
    }
    const sorted = [...parts].sort((p, q) => p.key - q.key);
    const order = sorted.map((p) => parts.indexOf(p)).join();
    if (order !== lastOrder) { lastOrder = order; for (const p of sorted) g.appendChild(p.g); }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    const aim = over ? Math.atan2(over[1], over[0]) : REST;
    sp.t = sp.t + wrap(aim - sp.t);
    read.textContent = over ? ((Math.round((aim * 180) / Math.PI) + 360) % 360) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < 5) return;
      over = r > 90 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fightingchair",
  means: "A boat's fighting chair on its pedestal: the chair swivels on its column to face wherever the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 150], [150, 240], [290, 200], null],
  mount,
});
