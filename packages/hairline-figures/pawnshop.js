/**
 * Pawn shop: a shop counter with a glass-lidded display case on top, a
 * ring, a watch and a gem laid out inside it, and shelving behind holding a
 * radio, a vase, a mantel clock and a camera. The pointer along the case
 * lifts its lid on its back hinge, further the further right it is. At rest
 * the lid is propped ajar, bright. The slider is how far the lid can open.
 *
 * The pattern: one continuous value on a spring; the hit is on the fixed
 * plane of the case's resting top.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CT = 40, H = 7, X0 = 22, X1 = 98, Y0 = 6, Y1 = 30, REST = 12, L = Y1 - Y0 + 2;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-4, -32, 0], [124, 38, 0], [124, -32, 0], [-4, 38, 0], [0, -30, 96], [120, -30, 96]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const yface = (cx, y, cz, r, n = 20) => { const pts = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push(P(cx + r * Math.cos(a), y, cz + r * Math.sin(a))); } return poly(pts); };

  // the shelving behind the counter, with its wares
  box(0, -32, 120, -26, 0, 96, 3, 1.2);
  box(2, -26, 118, -12, 50, 52.5, 1.5, 0.8);
  const radio = box(8, -23, 32, -14, 52.5, 66, 2.5, 1);
  mk("path", { class: "nf lo", d: yface(16, -14, 59, 4) + seg(P(25, -14, 62), P(30, -14, 62)) + seg(P(25, -14, 57), P(30, -14, 57)) }, radio.g);
  put(solid(g), prism(P, front, disc(98, -18, 6), disc(98, -18, 4.8), 52.5, 63));
  put(solid(g), prism(P, front, disc(98, -18, 3), disc(98, -18, 2), 63, 71));
  box(2, -26, 118, -12, 76, 78.5, 1.5, 0.8);
  const clock = box(48, -22, 70, -15, 78.5, 93, 4, 1);
  mk("path", { class: "nf lo", d: yface(59, -15, 85.5, 4.5) + seg(P(59, -15, 85.5), P(59, -15, 89)) + seg(P(59, -15, 85.5), P(62, -15, 85.5)) }, clock.g);
  const cam = box(88, -22, 108, -15, 78.5, 89, 2, 0.8);
  mk("path", { class: "nf lo", d: yface(98, -15, 83.5, 3.5) + yface(98, -15, 83.5, 2) }, cam.g);

  // the counter, panelled on its front
  const counter = box(0, 0, 120, 36, 0, CT, 4, 1.5);
  const panel = (x0, x1) => poly([P(x0, 36, 6), P(x1, 36, 6), P(x1, 36, CT - 8), P(x0, 36, CT - 8)]);
  mk("path", { class: "nf lo", d: panel(8, 56) + panel(64, 112) }, counter.g);

  // the case: a shallow tray holding a ring, a watch and a gem
  const tray = box(X0, Y0, X1, Y1, CT, CT + H, 2.5, 1.4);
  const zt = CT + H - 1.5;
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(40, 18, 5, 28), zt)) + poly(ringAt(P, disc(40, 18, 3.4, 28), zt)) }, tray.g);
  put(solid(g), prism(P, front, disc(40, 13, 2, 12), disc(40, 13, 1.2, 12), zt, zt + 2.5));
  const [sr, si] = rings(57, 8, 63, 28, 1.5, 0.6);
  put(solid(g), prism(P, front, sr, si, zt, zt + 0.8));
  put(solid(g), prism(P, front, disc(60, 18, 5.5), disc(60, 18, 4), zt, zt + 2.6));
  const [gr, gi] = rings(76, 13, 86, 23, 1, 0.8);
  put(solid(g), prism(P, front, gr, gi, zt, zt + 3.5));

  // the lid: a framed glass plate turning on the back edge
  const lid = solid(g), outer = rrect(X0 - 1, 0, X1 + 1, L, 2.5, 4), pane = rrect(X0 + 3, 4, X1 - 3, L - 4, 1.5, 4);
  const sp = spring(REST);
  let last = NaN;
  function at(a, ring, w) {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => P(q.u, Y0 - 1 + q.v * c - w * s, CT + H + q.v * s + w * c));
  }
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = (deg * Math.PI) / 180;
    lid.sil.setAttribute("d", poly(hull(at(a, outer, 0).concat(at(a, outer, 1.6)))));
    lid.cr.setAttribute("d", poly(at(a, pane, 1.6)));
  }
  lid.sil.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    let deg = REST;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], CT + H);
      if (x > X0 - 6 && x < X1 + 6 && y > Y0 - 8 && y < Y1 + 8) deg = REST + (max - REST) * clamp((x - X0) / (0.6 * (X1 - X0)), 0, 1);
    }
    sp.t = deg;
    read.textContent = p && deg !== REST ? Math.round(deg) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "pawnshop",
  means: "A pawn shop counter with a display case: the pointer along the case lifts its glass lid, wider to the right.",
  rules: [1, 3, 5, 6],
  range: [45, 80, 88],
  tour: [[180, 178], [212, 190], [235, 198], null],
  mount,
});
