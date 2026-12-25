/**
 * Bank vault room: an open-top cutaway of a vault, two thick walls lined
 * with safe-deposit boxes, and a round vault door with its wheel hung on a
 * post at the end of the back wall. The pointer's place across the floor
 * swings the door open on its hinge. At rest the door stands ajar, bright.
 * The slider is how far the door may swing.
 *
 * The pattern: a continuous answer (spring) read on the ground plane.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 70, D = 60, T = 4, H = 50, R = 21, TH = 5, HX = W - 2, HY = T + 2, REST = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let swing = value;
  const C = Cam(45, 0.5, 2.2);
  const reach = HX + R * 2 + 3;
  fit(C, [[-4, -4, -4], [W + 4, D + 4, -4], [reach, HY, 0], [reach, HY, 2 * R + 3], [0, 0, H], [HX, HY + 2 * R + 3, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.6, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(-4, -4, W + 4, D + 4, -4, 0, 3, 1.4);
  box(0, 0, W, T, 0, H);
  box(0, 0, T, D, 0, H);
  // the boxes: a grid on each wall's inner face, each with a keyhole
  let d = "";
  const cell = (pt, u0, u1, v0, v1) => {
    d += poly(rrect(u0, v0, u1, v1, 0.8, 2).map((q) => pt(q.u, q.v)));
    d += seg(pt((u0 + u1) / 2, (v0 + v1) / 2 + 1), pt((u0 + u1) / 2, (v0 + v1) / 2 - 1));
  };
  for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) cell((u, v) => P(u, T, v), T + 3 + c * 11, T + 12.5 + c * 11, 6 + r * 10.5, 15 + r * 10.5);
  for (let c = 0; c < 5; c++) for (let r = 0; r < 4; r++) cell((u, v) => P(T, u, v), T + 3 + c * 10.6, T + 12 + c * 10.6, 6 + r * 10.5, 15 + r * 10.5);
  mk("path", { d, class: "nf lo" }, g);
  // the hinge post
  box(HX - 2.4, HY - 2.4, HX + 2.4, HY + 2.4, 0, 2 * R + 6, 2.4, 0.8);

  const door = mk("g", {}, g);
  const sil = mk("path", { class: "sil" }, door), cr = mk("path", { class: "nf lo" }, door), wheel = mk("path", { class: "nf" }, door);
  sil.classList.add("hi");
  const sp = spring(REST);
  let last = NaN;
  function draw(phi) {
    if (phi === last) return;
    last = phi;
    const a = rad(phi), dx = Math.cos(a), dy = Math.sin(a), nx = -dy, ny = dx;
    const side = nx + ny >= 0 ? 1 : -1, cx = HX + (R + 2) * dx, cy = HY + (R + 2) * dy, cz = R + 3;
    const ring = (rr, off) => {
      const o = [];
      for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2; o.push(P(cx + rr * Math.cos(t) * dx + off * nx, cy + rr * Math.cos(t) * dy + off * ny, cz + rr * Math.sin(t))); }
      return o;
    };
    const f = side * TH / 2;
    sil.setAttribute("d", poly(hull(ring(R, f).concat(ring(R, -f)))));
    cr.setAttribute("d", poly(ring(R - 3, f)) + poly(ring(R - 9, f)));
    const at = (u, v) => P(cx + u * dx + (f + side) * nx, cy + u * dy + (f + side) * ny, cz + v);
    let w = poly(ring(2.4, f + side));
    for (let k = 0; k < 4; k++) { const t = rad(45 + k * 90); w += seg(at(2.4 * Math.cos(t), 2.4 * Math.sin(t)), at(10 * Math.cos(t), 10 * Math.sin(t))); }
    wheel.setAttribute("d", w);
    read.textContent = act ? Math.round(90 - phi) + "°" : "rest";
  }
  let act = false;
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    act = x > -8 && x < reach && y > -8 && y < D + 8;
    sp.t = act ? 90 - clamp(x / (W + 20), 0, 1) * swing : REST;
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move, leave: () => { act = false; sp.t = REST; last = NaN; B.wake(); } }));
  draw(REST);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { swing = v; }, destroy: bag.dispose };
}

hairline({
  name: "bankvaultroom",
  means: "A vault room lined with deposit boxes: the round vault door swings open on its hinge as the pointer moves across the floor.",
  rules: [1, 3, 5, 8],
  range: [30, 90, 90],
  tour: [[90, 205], [132, 211], [230, 235], null],
  mount,
});
