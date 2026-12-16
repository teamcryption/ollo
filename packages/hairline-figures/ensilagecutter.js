/**
 * Ensilage cutter: a cutter housing on a skid with a long feed table
 * reaching back, a spoked flywheel on its side and a tall blower pipe
 * rising from the top, crowned by a swivelling hood that spouts the cut
 * fodder. The hood turns on its collar to face the pointer, as if swung
 * toward the silo. At rest it faces right, bright. The slider is how far
 * either way it can swing.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 12, PY = 10, PZ0 = 30, PZ1 = 84, PR = 4.5, SL = 22, REST = 10;
function tube(P, a, b, r0, r1) {
  const e = a.map((v, i) => b[i] - v), n = Math.hypot(...e), d = e.map((v) => v / n);
  let u = Math.abs(d[2]) < 0.9 ? [-d[1], d[0], 0] : [1, 0, 0];
  const un = Math.hypot(...u); u = u.map((v) => v / un);
  const w = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (c, r) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(...c.map((v, j) => v + r * (Math.cos(t) * u[j] + Math.sin(t) * w[j]))); });
  const end = ring(b, r1);
  return { sil: poly(hull(ring(a, r0).concat(end))), mouth: poly(end) };
}
function tsolid(P, [ring, inner], z0, z1, T) {
  const at = (z) => ring.map((q) => P(...T([q.u, q.v, z])));
  return { sil: poly(hull(at(z0).concat(at(z1)))), crease: poly(inner.map((q) => P(...T([q.u, q.v, z1])))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lim = value;
  const C = Cam(45, 0.5, 2.75);
  const ext = [[-50, 3, 24], [-50, 17, 18], [-4, -2, 0], [28, 22, 0], [PX + SL + 3, PY, PZ1 + 6], [PX - SL - 3, PY, PZ1 + 6], [PX, PY + SL + 3, PZ1], [PX, PY - SL - 3, PZ1 + 6], [12, 26, 6]];
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-4, -2, 28, 22, 2, 1, 0, 3);
  box(-50, 3, 2, 17, 2, 1.6, 18, 24);
  mk("path", { d: seg(P(-46, 10, 24), P(-2, 10, 24)), class: "nf lo" }, g);
  box(0, 0, 24, 20, 5, 1.6, 3, PZ0);
  // the flywheel on the near side, spoked
  const T = ([u, v, w]) => [12 + u, 21 + w, 17 + v];
  put(solid(g), tsolid(P, [circ(13, 40), circ(11.4, 40)], 0, 2.5, T));
  let d = poly(circ(2.6, 12).map((q) => P(...T([q.u, q.v, 2.5]))));
  for (let k = 0; k < 6; k++) { const c = Math.cos((k / 6) * Math.PI * 2), s = Math.sin((k / 6) * Math.PI * 2); d += seg(P(...T([2.6 * c, 2.6 * s, 2.5])), P(...T([11.4 * c, 11.4 * s, 2.5]))); }
  mk("path", { d, class: "nf lo" }, g);
  // the blower pipe and its swivel collar
  const back = mk("g", {}, g);
  const pipe = tube(P, [PX, PY, PZ0], [PX, PY, PZ1], PR, PR);
  mk("path", { d: pipe.sil, class: "sil" }, g);
  const col = tube(P, [PX, PY, PZ1 - 8], [PX, PY, PZ1 - 5], PR + 1.4, PR + 1.4);
  mk("path", { d: col.sil, class: "sil" }, g);
  const fore = mk("g", {}, g);
  const hood = mk("path", { class: "sil hi" }, fore), mouth = mk("path", { class: "nf lo" }, fore);

  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (Math.abs(a - last) < 0.05) return;
    last = a;
    const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    const s1 = tube(P, [PX - 1.5 * c, PY - 1.5 * s, PZ1 - 4], [PX + SL * c, PY + SL * s, PZ1 - 9], PR + 1.2, PR + 2.4);
    hood.setAttribute("d", s1.sil);
    mouth.setAttribute("d", s1.mouth);
    (c + s >= -0.3 ? fore : back).append(hood, mouth);
  }
  const B = register(stage, (dt) => { const mv = stepS(ang, dt); draw(ang.x); return mv; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    ang.t = over === null ? REST : clamp(over, REST - lim, REST + lim);
    const deg = ((Math.round(ang.t) % 360) + 360) % 360;
    read.textContent = over === null ? "rest" : deg + "°";
    B.wake();
  }
  retarget();
  draw(REST);
  const move = ([sx, sy]) => {
    const [x, y] = unproj(C, sx, sy, 50), r = Math.hypot(x - PX, y - PY);
    if (r < 6 || r > 160) { over = null; retarget(); return; }
    let a = (Math.atan2(y - PY, x - PX) * 180) / Math.PI;
    a = REST + ((((a - REST) % 360) + 540) % 360) - 180;
    over = a;
    retarget();
  };
  bag.add(pointer(stage, { move, leave: () => { over = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lim = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "ensilagecutter",
  means: "An ensilage cutter with a feed table, flywheel and tall blower pipe: the hood on top swivels to spout toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [60, 120, 170],
  tour: [[184, 180], [142, 100], [320, 170], null],
  mount,
});
