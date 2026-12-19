/**
 * Box iron: a hollow iron with a pointed sole, its lid hinged at the heel and
 * carrying the handle, and inside it the slug, the block heated in the fire.
 * The pointer is the hand reaching for it: the nearer it comes, the wider the
 * lid flips open on its hinge, on a spring, and the slug shows bright. At
 * rest the lid sits barely ajar, the grip bright. The slider is how quickly
 * the lid follows.
 *
 * The pattern: a continuous opening (terrain's falloff, on one angle); the hit
 * is the distance to the iron at rest, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, poly, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 16, XB = -24, REST = 8, MAX = 72, REACH = 150, FLIP = 39;
const FOOT = fillet([[-24, -14], [8, -14], [28, 0], [8, 14], [-24, 14]], [3, 8, 4, 8, 3], 5);
const INNER = fillet([[-21, -11], [6, -11], [22, 0], [6, 11], [-21, 11]], [2, 6, 3, 6, 2], 5);
const box = (x0, y0, x1, y1, r) => rings(x0, y0, x1, y1, r, 0.6);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.4);
  const R = (a, x, y, z) => { const dx = x - XB, dz = z - H, c = Math.cos(a), s = Math.sin(a); return [XB + dx * c - dz * s, y, H + dx * s + dz * c]; };
  const ext = [[-24, -14, 0], [28, 0, 0], [8, 14, 0], [-24, 14, 0]];
  for (const [x, z] of [[28, H + 2], [-20, H + 15], [18, H + 15]]) for (const y of [-14, 14]) ext.push(R(rad(MAX), x, y, z));
  fit(C, ext, 200, 158);
  const P = proj(C);
  const g = mk("g", {}, svg);
  // the body: sil from sole to rim, the rim inside it, the slug in the hollow
  const ring = (pts, z, T = (x, y, zz) => [x, y, zz]) => pts.map(([x, y]) => P(...T(x, y, z)));
  const body = solid(g);
  put(body, { sil: poly(hull(ring(FOOT, 0).concat(ring(FOOT, H)))), crease: poly(ring(INNER, H)) });
  mk("path", { class: "nf lo", d: "M" + ring(FOOT, 2.5).filter((_, i, a) => i > a.length * 0.15 && i < a.length * 0.85).map((p) => p.join(",")).join("L") }, g);
  const slug = solid(g);
  const [sr, si] = box(-17, -7, 10, 7, 4);
  put(slug, { sil: poly(sr.map((q) => P(q.u, q.v, H - 1.5))), crease: poly(si.map((q) => P(q.u, q.v, H - 1.5))) });
  // the lid and its handle: posts and grip, moved as one with the lid
  const lidG = mk("g", {}, g);
  const lid = solid(lidG), postB = solid(lidG), postF = solid(lidG), grip = solid(lidG);
  const parts = [
    { s: lid, foot: FOOT, inner: INNER, z0: H, z1: H + 2 },
    { s: postB, rg: box(-16, -2, -12, 2, 1.5), z0: H + 2, z1: H + 11 },
    { s: postF, rg: box(10, -2, 14, 2, 1.5), z0: H + 2, z1: H + 11 },
    { s: grip, rg: box(-19, -2.8, 17, 2.8, 2.6), z0: H + 11, z1: H + 15 },
  ];
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, flipped = false;

  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-3) return;
    drawn = t;
    const a = rad(t), T = (x, y, z) => R(a, x, y, z);
    for (const p of parts) {
      const outer = p.foot || p.rg[0].map((q) => [q.u, q.v]), inner = p.inner || p.rg[1].map((q) => [q.u, q.v]);
      put(p.s, { sil: poly(hull(ring(outer, p.z0, T).concat(ring(outer, p.z1, T)))), crease: poly(ring(inner, p.z1, T)) });
    }
    // past FLIP the lid's top turns away, so the handle goes behind it
    const f = t > FLIP;
    if (f !== flipped) {
      flipped = f;
      const order = f ? [grip, postF, postB, lid] : [lid, postB, postF, grip];
      for (const s of order) lidG.append(s.g);
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, H);
  let over = null;
  function retarget() {
    sp.t = over === null ? REST : over;
    grip.sil.classList.toggle("hi", over === null);
    slug.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(90 + over * 2.5) + "°C";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const r = Math.hypot(p[0] - mid[0], p[1] - mid[1]);
      const f = clamp(1 - (r - 25) / (REACH - 25), 0, 1);
      over = r > REACH ? null : REST + (MAX - REST) * f * f * (3 - 2 * f);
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
  name: "boxiron",
  means: "A box iron with its slug inside: the hinged lid and handle flip open wider as the pointer comes near.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[310, 90], [262, 150], [228, 201], null],
  mount,
});
