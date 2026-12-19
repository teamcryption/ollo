/**
 * Thermal camera: a handheld thermal imaging camera, a rugged rounded body
 * with a carry handle arched over its top, a large screen on the back with a
 * crosshair at its centre and three buttons beside it. On the screen a hot
 * spot, three isotherm rings round one point, follows the pointer across the
 * screen on a spring; its inner ring is the bright one. At rest the hot spot
 * sits up and to the left of the crosshair. The slider is the spot's size.
 *
 * The pattern: a continuous aim (two springs); the pointer is carried onto the
 * screen's fixed plane through the body's rest pose, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const X0 = -30, X1 = 30, Y0 = -16, Y1 = 6, H = 50, SX0 = -24, SX1 = 14, SZ0 = 8, SZ1 = 42, REST = [-14, 32];

function mount({ stage, svg, read }, value) {
  let r0 = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 3.05);
  fit(C, [[X0, Y0, 0], [X1, Y1, 0], [X1, Y0, 0], [X0, Y1, 0], [X0, Y0, H], [X1, Y1, H], [0, -5, H + 14]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  { const [r, i] = rings(X0, Y0, X1, Y1, 9, 2); put(solid(g), prism(P, front, r, i, 0, H)); }
  // the carry handle: an arched band in x–z, standing on the top
  const arch = (R) => { const o = []; for (let k = 0; k <= 14; k++) { const a = Math.PI - (k / 14) * Math.PI; o.push([R * Math.cos(a), H + 14 * (R / 20) * Math.sin(a)]); } return o; };
  const band = arch(20).concat(arch(15).reverse()).map(([x, z]) => P(x, -5, z));
  mk("path", { class: "sil", d: poly(band) }, g);
  // the back: screen, crosshair, buttons
  const F = (x, z) => P(x, Y1 + 0.1, z);
  mk("path", { class: "nf", d: poly(rrect(SX0, SZ0, SX1, SZ1, 3, 4).map((q) => F(q.u, q.v))) }, g);
  const cx = (SX0 + SX1) / 2, cz = (SZ0 + SZ1) / 2;
  let marks = seg(F(cx - 3, cz), F(cx + 3, cz)) + seg(F(cx, cz - 3), F(cx, cz + 3));
  for (const bz of [14, 25, 36]) {
    const pts = [];
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; pts.push(F(21 + 2.6 * Math.cos(a), bz + 2.6 * Math.sin(a))); }
    marks += poly(pts);
  }
  mk("path", { class: "nf lo", d: marks }, g);
  const iso = [mk("path", { class: "nf lo" }, g), mk("path", { class: "nf lo" }, g), mk("path", { class: "nf hi" }, g)];

  const su = spring(REST[0]), sv = spring(REST[1]);
  let last = "";
  function draw() {
    const key = su.x.toFixed(2) + "," + sv.x.toFixed(2) + "," + r0;
    if (key === last) return;
    last = key;
    [2.7, 1.8, 1].forEach((m, j) => {
      const R = r0 * m, pts = [];
      for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; pts.push(F(su.x + R * Math.cos(a) * (1 + 0.12 * Math.sin(2 * a)), sv.x + R * 0.85 * Math.sin(a))); }
      iso[j].setAttribute("d", poly(pts));
    });
  }
  const B = register(stage, (dt) => { const a = stepS(su, dt), b = stepS(sv, dt); draw(); return a || b; });
  bag.add(B.unregister);

  // the screen plane is fixed: carry a screen point back onto it
  const O = F(0, 0), ex = [F(1, 0)[0] - O[0], F(1, 0)[1] - O[1]], ez = [F(0, 1)[0] - O[0], F(0, 1)[1] - O[1]];
  const det = ex[0] * ez[1] - ex[1] * ez[0];
  let at = null;
  function aim() {
    const m = r0 * 2.7 + 1;
    const lim = (u, v) => [clamp(u, SX0 + m, SX1 - m), clamp(v, SZ0 + m * 0.85, SZ1 - m * 0.85)];
    const [u, v] = at ? lim(...at) : lim(...REST);
    su.t = u; sv.t = v;
    read.textContent = at ? `${Math.round(60 + 480 * (0.4 * (u - SX0) / (SX1 - SX0) + 0.6 * (v - SZ0) / (SZ1 - SZ0)))}°C` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const dx = sx - O[0], dy = sy - O[1], u = (dx * ez[1] - dy * ez[0]) / det, v = (ex[0] * dy - ex[1] * dx) / det;
      at = u < X0 - 30 || u > X1 + 30 || v < -20 || v > H + 30 ? null : [u, v];
      aim();
    },
    leave: () => { at = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  draw();
  return { set: (v) => { r0 = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "thermalcamera",
  means: "A handheld thermal imaging camera: the hot spot on its screen follows the pointer, and the read-out gives its heat.",
  rules: [1, 3, 5, 8],
  range: [2, 3, 4],
  tour: [[150, 175], [189, 155], [232, 140], null],
  mount,
});
