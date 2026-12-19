/**
 * Office phone booth: an acoustic pod with a bench, a wall shelf and a
 * window in its side, closed by a glass door in a slim frame. The pointer
 * leads the door: the farther left it goes, the wider the door swings, and
 * the seat inside comes into view. At rest the door stands ajar, bright. The
 * slider is how wide the door may open.
 *
 * The pattern: a continuous aim, one spring on an angle; the hit is the
 * pointer's place across the pod, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 58, D = 46, Z0 = 6, Z1 = 92, H = 101, T = 4, DL = W - 3, REST = 15, MAX = 102;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, H], [W, 0, H], [W, D, 0], [W, 0, 0], [-8, D + DL, Z0], [0, D + DL, Z0]], 182, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => {
    const s = solid(to), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const line = (to, d) => mk("path", { class: "nf lo", d }, to);
  const area = (p) => p.reduce((a, q, i) => { const n = p[(i + 1) % p.length]; return a + q[0] * n[1] - n[0] * q[1]; }, 0);
  // an outline with a pane cut out of it: the pane runs the other way round
  const pane = (out, hole) => poly(out) + poly(area(out) * area(hole) > 0 ? hole.slice().reverse() : hole);

  box(g, 0, 0, W, D, 0, Z0, 4, 1.6);
  box(g, 0, 0, T, D, Z0, Z1);                              // the far walls, lined with felt panels
  box(g, T, 0, W, T, Z0, Z1);
  line(g, [18, 31, 44].map((x) => seg(P(x, T, Z0 + 1), P(x, T, Z1))).join(""));
  // the bench along the back, its cushion, and the back cushion
  box(g, T, T, W - T, 23, Z0, 24, 1);
  box(g, T, T, W - T, 9, 30, 54, 2, 1);
  box(g, T, T, W - T, 24, 24, 29, 3, 1.3);
  // the shelf on the side wall, with a closed laptop
  box(g, T, 18, 18, D - 4, 43, 45.5, 2, 1);
  box(g, 6.5, 22, 15.5, 36, 45.5, 47, 1, 0.8);

  // the near side wall with its window: the pod shows through the pane
  const side = solid(g), [wr, wi] = rings(W - T, 0, W, D, 1, 0.8);
  const whole = prism(P, front, wr, wi, Z0, Z1), corners = hull(ringAt(P, wr, Z0).concat(ringAt(P, wr, Z1)));
  const win = (m) => rrect(9 + m, 46 + m, D - 9 - m, 84 - m, 4 - m, 5).map((q) => P(W, q.u, q.v));
  put(side, { sil: pane(corners, win(0)), crease: whole.crease });
  line(side.g, [14, 20, 26, 32, 38].map((z) => seg(P(W, 5, z), P(W, D - 5, z))).join(""));
  line(side.g, seg(P(W, 16, 72), P(W, 23, 80)) + seg(P(W, 16, 64), P(W, 29, 80)));
  box(g, 0, 0, W, D, Z1, H, 4, 1.8);                        // the roof

  const door = mk("g", {}, g);
  const frame = mk("path", { class: "sil" }, door), rim = line(door, ""), shine = line(door, ""), bar = solid(door);
  const face = (m, r, a, off) => {
    const c = Math.cos(a), s = Math.sin(a);
    return fillet([[m, Z0 + 1 + m], [DL - m, Z0 + 1 + m], [DL - m, Z1 - m], [m, Z1 - m]], [r, r, r, r], 4)
      .map(([u, z]) => P(1.5 + u * c - off * s, D + 0.6 + u * s + off * c, z));
  };
  const at = (a, u, z, off) => P(1.5 + u * Math.cos(a) - off * Math.sin(a), D + 0.6 + u * Math.sin(a) + off * Math.cos(a), z);

  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const a = rad(deg);
    const nearOff = Math.cos(a) - Math.sin(a) > 0 ? 2 : 0;   // which face of the leaf looks at us
    const n = face(0, 2, a, nearOff), f = face(0, 2, a, 2 - nearOff);
    frame.setAttribute("d", pane(hull(n.concat(f)), face(4.5, 2, a, nearOff)));
    rim.setAttribute("d", open(n.slice(10, 20)));
    shine.setAttribute("d", seg(at(a, 12, 60, nearOff), at(a, 24, 78, nearOff)) + seg(at(a, 12, 48, nearOff), at(a, 32, 78, nearOff)));
    const ho = nearOff ? 3.6 : -1.6, u = DL - 8, c = Math.cos(a), s = Math.sin(a);
    const ring = rrect(-1, -1, 1, 1, 0.9, 3).map((q) => ({ ...q, u: q.u + 1.5 + u * c - ho * s, v: q.v + D + 0.6 + u * s + ho * c }));
    put(bar, prism(P, front, ring, null, 38, 60));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 106)); return m; });
  bag.add(B.unregister);

  const XR = P(W, 0, 0)[0], XL = P(0, D + DL * 0.6, 0)[0];
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : clamp((XR - 30 - over) / (XR - 30 - XL), 0, 1) * MAX * wide;
    frame.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = p[0] < XL - 50 || p[0] > XR + 30 ? null : p[0]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { wide = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "officepod",
  means: "An acoustic phone booth for an office: the pointer leads its glass door, which swings wider the farther left it goes.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.85, 1],
  tour: [[107, 184], [232, 130], [150, 190], null],
  mount,
});
