/**
 * Strap hinge: a long tapering strap leaf hung on a pintle, the pin standing
 * from a plate fixed to a post. The pointer is where the gate should swing:
 * the strap turns on the pin to point at it, on a spring, clamped to its
 * travel, and its knuckle is bright. At rest the strap stands a little open.
 * The slider is how quickly the strap follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (officechairs' spring, on one angle); the hit
 * is on the strap's own plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 70, Z0 = 18, Z1 = 32, REST = -35, A0 = -60, A1 = 95;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const deg = Math.PI / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  const ext = [[-16, -12, 0], [-16, 12, 62], [0, 0, 0]];
  for (let a = A0; a <= A1; a += 15) ext.push([L * Math.cos(a * deg), L * Math.sin(a * deg), Z0], [L * Math.cos(a * deg), L * Math.sin(a * deg), Z1]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the post and the pintle's plate on it
  const [pr, pi] = rings(-18, -12, -6, 12, 2, 1);
  put(solid(g), prism(P, front, pr, pi, 0, 62));
  const [lr, li] = rings(-6, -7, -4, 7, 0.8, 0.4);
  put(solid(g), prism(P, front, lr, li, 6, 44));
  const pinG = mk("g", {}, g);
  put(solid(pinG), prism(P, front, rings(-4, -1.6, 0, 1.6, 0.8, 0.4)[0], null, 9, 13));
  put(solid(pinG), prism(P, front, circ(1.7, 20), null, 9, Z1 + 4));
  const knuckle = solid(pinG);
  put(knuckle, prism(P, front, circ(3.6, 28), circ(2.8, 28), Z0 - 1, Z1 + 1));
  const strap = mk("g", {}, g), body = solid(strap), screws = mk("path", { class: "nf lo" }, strap);
  const sp = spring(REST * deg, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, after = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (u, v) => [u * c - v * s, u * s + v * c];
    // the strap tapers from the knuckle to a rounded tip
    const pts = [];
    for (let i = 0; i <= 8; i++) { const u = 3 + (i / 8) * (L - 6), w = 1.1 - 0.45 * (i / 8); pts.push([u, w]); }
    const side = (z0, z1, hw) => {
      const ring = [];
      for (const [u, w] of pts) { const h = hw * w, [x, y] = at(u, 0.9); ring.push(P(x, y, (z0 + z1) / 2 + h)); }
      for (let k = 0; k <= 8; k++) { const t = (k / 8) * Math.PI, [x, y] = at(L - 3 + 2.6 * Math.sin(t), 0); ring.push(P(x, y, (z0 + z1) / 2 + hw * 0.65 * Math.cos(t))); }
      for (const [u, w] of pts.slice().reverse()) { const h = hw * w, [x, y] = at(u, 0.9); ring.push(P(x, y, (z0 + z1) / 2 - h)); }
      return ring;
    };
    const near = side(Z0, Z1, 6.5);
    const back = []; for (const [u, w] of pts) { const [x, y] = at(u, -0.9); back.push(P(x, y, 25 + 6.5 * w), P(x, y, 25 - 6.5 * w)); }
    body.sil.setAttribute("d", poly(hull(near.concat(back))));
    body.cr.setAttribute("d", poly(near));
    let d = "";
    for (const u of [18, 40, 60]) { const [x, y] = at(u, 0.9), q = P(x, y, 25); d += seg([q[0] - 0.8, q[1]], [q[0] + 0.8, q[1]]); }
    screws.setAttribute("d", d);
    const nearer = c + s > 0;
    if (nearer !== after) { after = nearer; if (nearer) pinG.after(strap); else pinG.before(strap); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = (over ?? REST) * deg;
    body.sil.classList.toggle("hi", over !== null);
    knuckle.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 25), r = Math.hypot(x, y);
      over = r < 8 || r > L + 30 ? null : clamp(Math.atan2(y, x) / deg, A0, A1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "straphinge",
  means: "A strap hinge on its pintle: the strap leaf swings on the pin to point where the pointer is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[227, 218], [201, 80], [60, 215], null],
  mount,
});
