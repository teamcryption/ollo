/**
 * Trackball: a desk trackball, a low rounded base with a large ball sunk in
 * its socket and two buttons beside it. The pointer is where the hand pushes:
 * the ball rolls toward it, the bright spot on the ball turning on a spring
 * to face the pointer. At rest the spot sits front-left.
 *
 * The pattern: a continuous aim (spotlights), picked on the base's plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 88, BY = 64, BZ = 10, R = 18, CX = 32, CY = 32, TILT = 0.55, REST = 2.4;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[0, 0, 0], [BX, BY, 0], [BX, 0, 0], [0, BY, 0], [CX, CY, BZ + R + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, BX, BY, 14, 2);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  // two buttons on the right of the ball, far one first
  for (const [y0, y1] of [[8, 29], [35, 56]]) {
    const [r, i] = rings(62, y0, 80, y1, 4, 1.2);
    put(solid(g), prism(P, front, r, i, BZ, BZ + 2.5));
  }
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(CX, CY, R + 3), BZ)) }, g);
  // the ball: the upper half of a sphere standing out of the socket
  const pts = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2); pts.push(...ringAt(P, disc(CX, CY, R * Math.cos(t), 36), BZ + R * Math.sin(t))); }
  mk("path", { class: "sil", d: poly(hull(pts)) }, g);
  const seam = mk("path", { class: "nf lo" }, g);
  const spot = mk("circle", { class: "dot", r: 2.6 }, g);
  const a = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  const on = (az, t) => [CX + R * Math.sin(t) * Math.cos(az), CY + R * Math.sin(t) * Math.sin(az), BZ + R * Math.cos(t)];

  function draw() {
    if (a.x === last) return;
    last = a.x;
    const s = on(a.x, TILT);
    spot.setAttribute("cx", P(...s)[0]); spot.setAttribute("cy", P(...s)[1]);
    // a seam: the great circle through the spot and the top, its front half
    const arc = [];
    for (let i = -24; i <= 24; i++) {
      const w = on(a.x, (i / 24) * 1.5), n = [(w[0] - CX) / R, (w[1] - CY) / R, (w[2] - BZ) / R];
      if (0.612 * (n[0] + n[1]) + 0.5 * n[2] > 0.08 && n[2] > 0.08) arc.push(P(...w));
    }
    seam.setAttribute("d", arc.length > 1 ? open(arc) : "");
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(az) {
    let t = az;
    while (t - a.t > Math.PI) t -= 2 * Math.PI;
    while (t - a.t < -Math.PI) t += 2 * Math.PI;
    a.t = t;
    const deg = ((Math.round((t * 180) / Math.PI) % 360) + 360) % 360;
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], BZ), dx = x - CX, dy = y - CY, r = Math.hypot(dx, dy);
      over = r < 110 && r > 2;
      aim(over ? Math.atan2(dy, dx) : REST);
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  return {
    set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(clamp(v, 0.1, 2)); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "trackball",
  means: "A desk trackball: the ball rolls toward the pointer, its bright spot turning on a spring to face where the hand pushes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[234, 182], [120, 150], [250, 110], null],
  mount,
});
