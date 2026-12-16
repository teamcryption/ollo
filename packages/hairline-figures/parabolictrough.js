/**
 * Parabolic trough: a long curved mirror on a torque tube between two
 * pylons, the absorber tube held at its focus. The trough tilts about its
 * axis toward the pointer, as a solar collector tracks the sun. At rest it
 * leans toward the viewer, the absorber tube bright. The slider is how
 * stiffly it follows.
 *
 * The pattern: one continuous aim (spotlights); the hit is the ground plane.
 */
const { Cam, circ, clamp, fit, hull, open, poly, proj, rings, run, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const L = 62, W = 26, F = 13, HZ = 34, REST = 22, LO = -28, HI = 58;
const V = [0.6124, 0.6124, 0.5], dot = (a) => a[0] * V[0] + a[1] * V[1] + a[2] * V[2];
const para = (u) => (u * u) / (4 * F) + 3;
const US = Array.from({ length: 17 }, (_, i) => -W + (2 * W * i) / 16);
const tilt = (a) => { const r = (a * Math.PI) / 180, c = Math.cos(r), s = Math.sin(r); return ([x, y, z]) => [x, y * c + z * s, HZ - y * s + z * c]; };
function tsolid(P, T, ring, inner, w0, w1) {
  const o = T([0, 0, 0]), dir = (v) => T(v).map((x, i) => x - o[i]);
  const at = (rg, w) => rg.map((q) => P(...T([q.u, q.v, w])));
  const w = dot(dir([0, 0, 1])) > 0 ? w1 : w0;
  return { sil: poly(hull(at(ring, w0).concat(at(ring, w1)))), crease: open(at(run(inner, (q) => dot(dir([q.nu, q.nv, 0])) > 0), w)) };
}
const box = (P, x0, y0, x1, y1, z0, z1) => tsolid(P, (p) => p, ...rings(x0, y0, x1, y1, 1.6, 0.8), z0, z1);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  const ext = [LO, HI].flatMap((a) => [-L, L].flatMap((x) => US.map((u) => tilt(a)([x, u, para(u)]))));
  fit(C, ext.concat([[-L - 8, -6, 0], [L + 8, 6, 0], [-L - 8, 6, 0], [L + 8, -6, 0]]), 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  put(solid(g), box(P, -L - 12, -7, -L - 4, 7, 0, 3));
  put(solid(g), box(P, -L - 10, -4, -L - 6, 4, 3, HZ + 3));
  const torque = solid(g), mirror = solid(g), face = mk("path", { class: "nf lo" }, mirror.g);
  const struts = mk("path", { class: "nf lo" }, g), tube = solid(g);
  tube.sil.classList.add("hi");
  put(solid(g), box(P, L + 4, -7, L + 12, 7, 0, 3));
  put(solid(g), box(P, L + 6, -4, L + 10, 4, 3, HZ + 3));
  const tr = circ(2.6, 20), ti = circ(1.8, 20), ar = circ(1.9, 20), ai = circ(1.2, 20);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    const T = tilt(sp.x), along = (y, z) => (p) => T([p[2], p[0] + y, p[1] + z]);
    put(torque, tsolid(P, along(0, 0), tr, ti, -L - 8, L + 8));
    const end = (x, d) => US.map((u) => P(...T([x, u, para(u) - d])));
    mirror.sil.setAttribute("d", poly(hull([...end(-L, 0), ...end(L, 0), ...end(-L, 1.6), ...end(L, 1.6)])));
    face.setAttribute("d", poly(end(-L, 0).concat(end(L, 0).reverse())));
    put(tube, tsolid(P, along(0, F + 3), ar, ai, -L, L));
    struts.setAttribute("d", [-L / 2, L / 2].map((x) => seg(P(...T([x, 0, para(0)])), P(...T([x, 0, F + 1.5])))).join(""));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const set = (a, rest) => { sp.t = a; read.textContent = rest ? "rest" : Math.round(a) + "°"; B.wake(); };
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(x) > L + 30 || Math.abs(y) > 80) return set(REST, 1);
      set(clamp(15 + (y / 70) * 43, LO, HI));
    },
    leave: () => set(REST, 1),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(REST, 1);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "parabolictrough",
  means: "A parabolic solar trough on its pylons: the mirror tilts about its axis to track the pointer, the absorber tube at its focus.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1.6],
  tour: [[136, 242], [217, 127], [180, 294], null],
  mount,
});
