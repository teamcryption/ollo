/**
 * Sewercrawler: a sewer inspection crawler, a low rounded chassis on four
 * wheels with a cable reel on its back and a camera head on a short mast at
 * the front. The pointer is where the camera should look: the head tilts and
 * pans toward the pointer on a spring. At rest it peers ahead and down at the
 * pipe floor, its lens bright. The slider is how quickly the head follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one can); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HEAD = [18, 0, 30], REST = [70, 14], RMAX = 80, WR = 7;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 4.0);
  fit(C, [[-26, -18, 0], [30, 18, 0], [30, -18, 0], [-26, 18, 0], [-20, 0, 32], [HEAD[0], 0, HEAD[2] + 11], [HEAD[0] + 10, 0, HEAD[2]]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  /** A cylinder along d through c, from radius r0 at -len/2 to r1 at +len/2: {body, face} path strings. */
  function can(c, d, r0, r1, len) {
    const zz = Math.abs(d[2]) > 0.95 ? [1, 0, 0] : [0, 0, 1];
    let u = [d[1] * zz[2] - d[2] * zz[1], d[2] * zz[0] - d[0] * zz[2], d[0] * zz[1] - d[1] * zz[0]];
    const un = Math.hypot(...u); u = u.map((x) => x / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (off, r) => Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      return P(q(0), q(1), q(2));
    });
    const a = ring(-len / 2, r0), b = ring(len / 2, r1);
    return { body: poly(hull(a.concat(b))), face: poly(b) };
  }
  const wheel = (x, y) => { const w = can([x, y, WR], [0, y < 0 ? -1 : 1, 0], WR, WR, 5); mk("path", { class: "sil", d: w.body }, g); mk("path", { class: "nf lo", d: w.face }, g); };

  // far wheels, the chassis, the reel, near wheels, the mast and the head
  wheel(-14, -13); wheel(16, -13);
  const [co, ci] = rings(-24, -10, 26, 10, 6, 1.8);
  put(solid(g), prism(P, front, co, ci, 5, 17));
  const reel = can([-10, 0, 23], [0, 1, 0], 6, 6, 12);
  mk("path", { class: "sil", d: reel.body }, g); mk("path", { class: "nf lo", d: reel.face }, g);
  wheel(-14, 13); wheel(16, 13);
  put(solid(g), prism(P, front, disc(HEAD[0], 0, 2.4, 16), disc(HEAD[0], 0, 1.4, 16), 17, HEAD[2] - 3));
  const body = mk("path", { class: "sil" }, g), lens = mk("path", { class: "nf" }, g);

  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lastKey = "", over = null;
  const tilt = (x, y) => Math.round((Math.atan2(-HEAD[2], Math.hypot(x - HEAD[0], y - HEAD[1])) * 180) / Math.PI);

  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const d = [tx.x - HEAD[0], ty.x - HEAD[1], -HEAD[2]], n = Math.hypot(...d);
    const h = can(HEAD, d.map((x) => x / n), 4.5, 7, 16);
    body.setAttribute("d", h.body);
    lens.setAttribute("d", h.face);
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    lens.classList.add("hi");
    read.textContent = over ? tilt(x, y) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      // the pointer on the floor, kept ahead of the head and inside a reach
      let [x, y] = unproj(C, p[0], p[1], 0);
      const dx = x - HEAD[0], dy = y - HEAD[1], r = Math.hypot(dx, dy);
      if (r > RMAX + 80) { over = null; return retarget(); }
      const k = clamp(r, 30, RMAX) / (r || 1);
      x = HEAD[0] + Math.max(dx * k, 12); y = HEAD[1] + dy * k;
      over = [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sewercrawler",
  means: "A sewer inspection crawler: its camera head tilts and pans toward the pointer on a spring.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 250], [140, 240], [330, 190], null],
  mount,
});
