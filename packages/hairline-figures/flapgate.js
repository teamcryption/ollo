/**
 * Flap gate: a round outfall pipe through a concrete headwall, its mouth
 * closed by a hanging flap hinged at the top, over a splash apron. The
 * pointer is the outflow: the nearer it comes to the mouth across the apron,
 * the further the flap swings open on its hinge. At rest the flap hangs just
 * ajar, bright. The slider is how quickly it swings (a stiffer or softer spring).
 *
 * The pattern: a continuous value on a spring (terrain); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 17, RP = 10, RF = 11.5, XM = 10, HZ = ZC + RF, REST = 6, MAX = 70;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-9, -32, 0], [46, 26, 0], [46, -26, 0], [-9, 32, 0], [-9, -32, 42], [0, 32, 42]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  const ringX = (x, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, r * Math.cos(t), ZC + r * Math.sin(t)); });
  box(-9, -32, 0, 32, 3, 1.2, 0, 42);
  box(0, -26, 46, 26, 5, 1.6, 0, 2);
  put(solid(g), { sil: poly(hull(ringX(-1, RP + 1.5).concat(ringX(XM - 1, RP + 1.5)))), crease: poly(ringX(XM - 1, RP)) });
  const flap = solid(g);
  flap.sil.classList.add("hi");
  const lug = mk("path", { class: "nf sil" }, g);

  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function disc(ang, dx0, r) {
    const ca = Math.cos(rad(ang)), sa = Math.sin(rad(ang));
    return Array.from({ length: 44 }, (_, i) => {
      const t = (i / 44) * Math.PI * 2, dz = r * Math.sin(t) - RF;
      return P(XM + dx0 * ca - dz * sa, r * Math.cos(t), HZ + dx0 * sa + dz * ca);
    });
  }
  function draw() {
    const v = Math.round(a.x * 100) / 100;
    if (v === last) return;
    last = v;
    flap.sil.setAttribute("d", poly(hull(disc(v, 0, RF).concat(disc(v, 1.8, RF)))));
    flap.cr.setAttribute("d", poly(disc(v, 1.8, RF - 2.2)));
    lug.setAttribute("d", seg(P(XM - 1, -4, HZ + 1.5), P(XM - 1, 4, HZ + 1.5)) + seg(P(XM - 1, 0, HZ + 1.5), P(XM + 1.8 * Math.cos(rad(v)), 0, HZ + 1.8 * Math.sin(rad(v)) - 1)));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function set(s) {
    a.t = s == null ? REST : 10 + s * (MAX - 10);
    read.textContent = s == null ? "rest" : `${Math.round(a.t)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - 14, y);
      set(d > 62 ? null : clamp(1 - d / 52, 0, 1));
    },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "flapgate",
  means: "An outfall flap gate in a headwall: the nearer the pointer comes to the pipe's mouth, the wider the flap swings open.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[279, 211], [204, 210], [208, 247], null],
  mount,
});
