/**
 * Atwood machine: a pulley wheel on a post over a heavy base, a cord over it
 * and a mass hanging from each end, the right one heavier. The pointer lets it
 * run: the further right along the base, the further the heavy mass drops and
 * the light one rises, and the wheel turns with the cord, on a spring. At rest
 * the heavy mass already hangs lower, bright. The slider is the top speed.
 *
 * The pattern: a continuous press read along one axis, pick by screen x.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 16, HZ = 104, D = 20, ZL = 56, ZR = 44;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.2);
  const pts = [[-34, -18, 0], [34, 14, 0], [34, -18, 0], [-34, 14, 0], [0, 0, HZ + R + 1], [-R - 6, 0, HZ], [R + 6, 0, HZ]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.6) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const vr = (y, r, n = 44) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(r * Math.cos(t), y, HZ + r * Math.sin(t)); });

  // base, post and the axle bracket, far to near
  box(-34, -18, 34, 14, 0, 5, 5, 1.6);
  box(-3, -13, 3, -7, 5, HZ + 3);
  box(-2.5, -7, 2.5, -1.6, HZ - 2.5, HZ + 2.5, 1, 0.5);
  // the light mass on the far side of the wheel
  const cordL = mk("path", { class: "nf" }, g), light = solid(g);
  // the wheel: a disc on edge, its face rim, its hub and the turning spokes
  mk("path", { d: poly(hull(vr(-1.6, R).concat(vr(1.6, R)))), class: "sil" }, g);
  mk("path", { d: poly(vr(1.6, R - 2.2)), class: "nf lo" }, g);
  mk("path", { d: poly(vr(1.7, 3, 20)), class: "nf lo" }, g);
  const spokes = mk("path", { class: "nf lo" }, g);
  const cordR = mk("path", { class: "nf" }, g), heavy = solid(g);
  heavy.sil.classList.add("hi");

  const sp = spring(0);
  let last = NaN;
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const d = r * D, zl = ZL + d, zr = ZR - d;
    let [a, i] = rings(-R - 4, -4, -R + 4, 4, 1.2, 0.6);
    put(light, prism(P, front, a, i, zl, zl + 9));
    [a, i] = rings(R - 6, -6, R + 6, 6, 1.6, 0.8);
    put(heavy, prism(P, front, a, i, zr, zr + 14));
    cordL.setAttribute("d", seg(P(-R, 0, HZ), P(-R, 0, zl + 9)));
    cordR.setAttribute("d", seg(P(R, 0, HZ), P(R, 0, zr + 14)));
    const th = 0.4 - d / R;
    let s = "";
    for (let k = 0; k < 3; k++) {
      const t = th + (k * 2 * Math.PI) / 3, c = Math.cos(t), n = Math.sin(t);
      s += seg(P(3 * c, 1.7, HZ + 3 * n), P((R - 2.2) * c, 1.7, HZ + (R - 2.2) * n));
    }
    spokes.setAttribute("d", s);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0 - 20) / (X1 - X0 - 40), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? 0 : p;
    read.textContent = p < 0 ? "rest" : (p * top).toFixed(1) + " m/s";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "atwoodmachine",
  means: "An Atwood machine: the pointer lets it run, the heavy mass drops, the light one rises and the pulley turns.",
  rules: [1, 3, 5, 8],
  range: [1, 2, 4],
  tour: [[150, 230], [219, 165], [262, 250], null],
  mount,
});
