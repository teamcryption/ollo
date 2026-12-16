/**
 * Truing calipers: a bicycle wheel held by its axle between the two arms of a
 * truing stand, with a caliper rod reaching in from each arm to the rim's top.
 * The pointer's place across the stand sets the caliper gap: the rods back
 * off the rim and the wheel turns with them. At rest the calipers sit close,
 * bright. The slider is how quickly it follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value (spotlights' spring), hit on fixed screen bands.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 40, HZ = 52, UY = 14, TOP = HZ + R + 6, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  const pts = [[-14, -26, 0], [14, 26, 0], [-14, 26, 0], [14, -26, 0], [-R, 0, HZ], [R, 0, HZ], [0, 0, HZ + R + 2], [0, -UY, TOP], [0, UY, TOP]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const s = solid(par), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const vc = (r, y, n = 48, cz = HZ) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(r * Math.cos(t), y, cz + r * Math.sin(t)); });

  box(g, -14, -26, 14, 26, 0, 5, 5, 1.6);
  box(g, -3, -UY - 3, 3, -UY + 3, 5, TOP, 2, 0.8);
  const farRod = solid(g);
  mk("path", { d: seg(P(0, -UY, HZ), P(0, UY, HZ)), class: "nf lo" }, g);
  mk("path", { d: poly(hull(vc(R, -2).concat(vc(R, 2)))), class: "sil" }, g);
  mk("path", { d: poly(vc(R - 3, 2)), class: "nf lo" }, g);
  const spokes = mk("path", { class: "nf lo" }, g);
  mk("path", { d: poly(hull(vc(4, -6, 20).concat(vc(4, 6, 20)))) }, g);
  const nearRod = solid(g);
  box(g, -3, UY - 3, 3, UY + 3, 5, TOP, 2, 0.8);
  farRod.sil.classList.add("hi"); nearRod.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = sp.x;
    if (v === last) return;
    last = v;
    const gap = 0.6 + v * 7, z0 = HZ + R - 5, z1 = HZ + R - 1;
    let [a, i] = rings(-1.6, 2 + gap, 1.6, UY - 3, 1.2, 0.5);
    put(nearRod, prism(P, front, a, i, z0, z1));
    [a, i] = rings(-1.6, -(UY - 3), 1.6, -(2 + gap), 1.2, 0.5);
    put(farRod, prism(P, front, a, i, z0, z1));
    const phi = 0.4 + v * Math.PI * 1.5;
    let d = "";
    for (let k = 0; k < 16; k++) {
      const t = phi + (k / 16) * Math.PI * 2, side = k % 2 ? 5 : -5;
      d += seg(P(4 * Math.cos(t + 0.3), side, HZ + 4 * Math.sin(t + 0.3)), P((R - 3) * Math.cos(t), 0, HZ + (R - 3) * Math.sin(t)));
    }
    spokes.setAttribute("d", d);
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const sc = pts.map((p) => P(...p)), X0 = Math.min(...sc.map((q) => q[0])), X1 = Math.max(...sc.map((q) => q[0]));
  const Y0 = Math.min(...sc.map((q) => q[1])), Y1 = Math.max(...sc.map((q) => q[1]));
  function aim(p) {
    const on = p && p[0] > X0 - 10 && p[0] < X1 + 10 && p[1] > Y0 - 10 && p[1] < Y1 + 10;
    const t = on ? clamp((p[0] - X0) / (X1 - X0), 0, 1) : REST;
    sp.t = t;
    read.textContent = on ? (0.6 + t * 7).toFixed(1) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  aim(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "truingcalipers",
  means: "A wheel in a truing stand: the caliper rods back off the rim as the pointer moves across, and the wheel turns with them.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[131, 114], [200, 64], [269, 183], null],
  mount,
});
