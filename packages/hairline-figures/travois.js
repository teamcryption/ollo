/**
 * Travois: two long poles lashed where they cross near the top, their butts
 * splayed on the ground, and a slatted rack bound between them. The frame
 * pivots on its butts: the pointer over it tilts it down toward a dragging
 * angle, lower the further forward the pointer is. At rest it leans high,
 * its rack bright. The slider is the lowest drag angle.
 */
const {
  Cam, clamp, fit, fillet, hull, lerp, poly, proj, seg, spring, stepS, unproj,
  disposer, mk, pointer, register,
} = HL;

const L = 100, Y0 = 20, Y1 = 7, REST = 50, S0 = 0.1, S1 = 0.46;
function tube(P, a, b, r) {
  const e = a.map((v, i) => b[i] - v), n = Math.hypot(...e), d = e.map((v) => v / n);
  let u = Math.abs(d[2]) < 0.9 ? [-d[1], d[0], 0] : [1, 0, 0];
  const un = Math.hypot(...u); u = u.map((v) => v / un);
  const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (c) => Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(...c.map((v, j) => v + r * (Math.cos(t) * u[j] + Math.sin(t) * w[j]))); });
  return poly(hull(ring(a).concat(ring(b))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let low = value;
  const C = Cam(45, 0.5, 2.6);
  const tip = (deg) => [L * Math.cos((deg * Math.PI) / 180), L * Math.sin((deg * Math.PI) / 180)];
  const [hx, hz] = tip(REST), [lx, lz] = tip(12);
  fit(C, [[-2, -Y0 - 2, 0], [-2, Y0 + 2, 0], [-hx, Y1, hz + 2], [-hx, -Y1, hz + 2], [-lx, Y1, lz + 2], [-lx, -Y1, lz], [-lx * 0.7, Y0, 0]], 200, 166);
  const P = proj(C), pp = (q) => P(...q);
  const g = mk("g", {}, svg);
  const poleA = mk("path", { class: "sil" }, g), poleB = mk("path", { class: "sil" }, g);
  const rack = mk("path", { class: "sil hi" }, g), slats = mk("path", { class: "nf lo" }, g);
  const lash = mk("path", { class: "sil" }, g);
  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (Math.abs(a - last) < 0.05) return;
    last = a;
    const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t), nz = [s * 1.6, 0, c * 1.6];
    const at = (k, side, lift = 0) => [-k * L * c + nz[0] * lift, side * lerp(-Y0, Y1, k), k * L * s + nz[2] * lift];
    poleA.setAttribute("d", tube(P, at(0, 1), at(1, 1), 1.8));
    poleB.setAttribute("d", tube(P, at(0, -1), at(1, -1), 1.8));
    const q = [];
    for (const lift of [0.4, 1.4]) for (const [k, sd] of [[S0, 1], [S1, 1], [S1, -1], [S0, -1]]) q.push(pp(at(k, sd * 0.96, lift)));
    const h = hull(q);
    rack.setAttribute("d", poly(fillet(h, h.map(() => 2), 3)));
    let d = "";
    for (let i = 1; i < 6; i++) { const k = lerp(S0, S1, i / 6); d += seg(pp(at(k, 0.9, 1.4)), pp(at(k, -0.9, 1.4))); }
    slats.setAttribute("d", d);
    const kc = Y0 / (Y0 + Y1), m = at(kc, 0, 0);
    lash.setAttribute("d", tube(P, [m[0], -3.2, m[2]], [m[0], 3.2, m[2]], 2.8));
  }
  const B = register(stage, (dt) => { const mv = stepS(ang, dt); draw(ang.x); return mv; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    ang.t = over === null ? REST : lerp(REST - 12, low, over);
    read.textContent = over === null ? "rest" : Math.round(ang.t) + "°";
    B.wake();
  }
  retarget();
  draw(REST);
  const move = ([sx, sy]) => {
    const [x, y] = unproj(C, sx, sy, 20);
    over = x > -L - 20 && x < 30 && Math.abs(y) < 50 ? clamp((10 - x) / 90, 0, 1) : null;
    retarget();
  };
  bag.add(pointer(stage, { move, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { low = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "travois",
  means: "A travois of two crossed poles with a slatted rack: the pointer tilts the frame down on its butts toward a dragging angle.",
  rules: [1, 3, 5, 8],
  range: [12, 18, 26],
  tour: [[245, 207], [180, 165], [103, 137], null],
  mount,
});
