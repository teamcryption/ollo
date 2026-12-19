/**
 * Glute ham developer: a long base rail with a column under a thick rounded
 * torso pad hinged at its back end, and at the back a post with two ankle
 * rollers over an upright footplate. The pointer's height tilts the pad down
 * and back up around its hinge on a spring. At rest the pad dips a little,
 * bright. The slider is the reach of the tilt.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 46, PZ = 52, PL = 50, PW = 15, PT = 10, REST = 10;
const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
function tube(P, a, b, r, n = 20) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d), e = d.map((x) => x / L);
  let u = cr(e, Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]); const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = cr(e, u), pts = [];
  for (const c of [a, b]) for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2, p = r * Math.cos(t), q = r * Math.sin(t);
    pts.push(P(c[0] + p * u[0] + q * v[0], c[1] + p * u[1] + q * v[1], c[2] + p * u[2] + q * v[2]));
  }
  return poly(hull(pts));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-8, -18, 0], [92, 18, 0], [92, -18, 0], [-8, 18, 0], [PX - PL, 0, PZ + PT + 4], [90, 0, 84], [PX - PL * 0.5, 0, 6]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  blk(-8, -18, 92, 18, 0, 5, 5, 1.8);
  blk(PX - 4, -4, PX + 4, 4, 5, PZ - 2, 2.4, 0.9);
  mk("path", { class: "sil", d: tube(P, [PX, -9, PZ], [PX, 9, PZ], 2.4, 16) }, g);
  const pad = solid(g);
  pad.sil.classList.add("hi");
  blk(70, -4, 76, 4, 5, 80, 2.2, 0.9);
  for (const z of [70, 79]) mk("path", { class: "sil", d: tube(P, [73, -13, z], [73, 13, z], 3.6, 24) }, g);
  blk(80, -13, 84, 13, 46, 66, 1.6, 0.7);
  blk(76, -3, 82, 3, 52, 56, 1.2, 0.5);

  const outer = rrect(-3, -PW, PL, PW, 7, 6), inner = rrect(-1.5, -PW + 1.8, PL - 1.8, PW - 1.8, 5.2, 6);
  const tilt = spring(REST);
  let last = NaN;
  function draw() {
    if (Math.abs(tilt.x - last) < 0.01) return;
    last = tilt.x;
    const t = (tilt.x * Math.PI) / 180, e = [-Math.cos(t), 0, -Math.sin(t)], n = [-Math.sin(t), 0, Math.cos(t)];
    const at = (q, w) => P(PX + q.u * e[0] + w * n[0], q.v, PZ + 2 + q.u * e[2] + w * n[2]);
    const pts = [];
    for (const q of outer) pts.push(at(q, 0), at(q, PT));
    pad.sil.setAttribute("d", poly(hull(pts)));
    pad.cr.setAttribute("d", poly(inner.map((q) => at(q, PT))));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(tilt, dt); draw(); return m; });
  bag.add(B.unregister);

  const top = P(PX - PL, 0, PZ + 20)[1], bot = P(PX - PL * 0.7, 0, 0)[1];
  function move([, sy]) {
    tilt.t = lerp(-10, reach, clamp((sy - top) / (bot - top), 0, 1));
    read.textContent = Math.round(tilt.t) + "°";
    B.wake();
  }
  function leave() { tilt.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "glutehamdev",
  means: "A glute ham developer: the pointer's height tilts the torso pad down around its hinge and back up again.",
  rules: [3, 5, 6, 8],
  range: [20, 45, 60],
  tour: [[170, 102], [110, 290], [110, 60], null],
  mount,
});
