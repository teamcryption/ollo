/**
 * Acoustic locator: a 1930s listening post, four flared horns in a square
 * on an axle, carried by a yoke on a round plinth. The pointer's height is
 * where the listener aims: the horn array swings in elevation on a spring,
 * from near the horizon to steep overhead. At rest it leans at 28 degrees.
 * The slider is how quickly the array follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (spotlights' rotated cylinder hull); the hit
 * reads the pointer's screen height, which never moves with the array.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 40, LEN = 40, OFF = 9.5, REST = 28, LO = 5, HI = 75;
const D = (e) => [Math.cos(e * Math.PI / 180), 0, Math.sin(e * Math.PI / 180)];
const W = (e) => [-Math.sin(e * Math.PI / 180), 0, Math.cos(e * Math.PI / 180)];

/** A tube from a along unit d for len, radius r0 at a and r1 at the far end. */
function tube(P, a, d, len, r0, r1, n = 22) {
  const z = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (off, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2;
    return P(...[0, 1, 2].map((j) => a[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  const A = ring(0, r0), B = ring(len, r1);
  return { sil: poly(hull(A.concat(B))), end: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const ext = [[-26, -26, 0], [26, 26, 0], [-26, 26, 0], [26, -26, 0]];
  for (const e of [LO, HI]) for (const s of [-1, 1]) for (const t of [-1, 1]) {
    const d = D(e), w = W(e);
    ext.push([0, 0, 1].map((_, j) => [0, 0, H][j] + d[j] * (LEN * 0.7) + w[j] * s * 17 + (j === 1 ? t * 17 : 0)));
  }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(26, 56), circ(24.6, 56), 0, 4));
  put(solid(g), prism(P, front, circ(5, 24), circ(4, 24), 4, H - 10));
  const [yr, yi] = rings(-4, -23, 4, 23, 2, 0.8);
  put(solid(g), prism(P, front, yr, yi, H - 10, H - 6));
  const arm = (y0, y1) => { const [r, i] = rings(-3, y0, 3, y1, 1.2, 0.5); put(solid(g), prism(P, front, r, i, H - 6, H + 4)); };
  arm(-23, -19.5);
  const hg = mk("g", {}, g);
  arm(19.5, 23);
  const axle = { g: mk("path", { class: "sil" }, hg), c: [0, 0, H] };
  const horns = [];
  for (const sy of [-OFF, OFF]) for (const sw of [-OFF, OFF]) {
    const hgp = mk("g", {}, hg);
    horns.push({ sy, sw, g: hgp, body: mk("path", { class: "sil" }, hgp), mouth: mk("path", { class: "nf hi" }, hgp) });
  }
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const d = D(sp.x), w = W(sp.x), items = [axle];
    axle.g.setAttribute("d", tube(P, [0, -20, H], [0, 1, 0], 40, 2.2, 2.2).sil);
    for (const h of horns) {
      const a = [0, 1, 2].map((j) => [0, h.sy, H][j] + w[j] * h.sw - d[j] * LEN * 0.3);
      const t = tube(P, a, d, LEN, 1.8, 7.6);
      h.body.setAttribute("d", t.sil); h.mouth.setAttribute("d", t.end);
      h.c = [0, 1, 2].map((j) => a[j] + d[j] * LEN * 0.5);
      items.push(h);
    }
    items.sort((p, q) => (p.c[0] + p.c[1]) * 0.61 + p.c[2] * 0.5 - ((q.c[0] + q.c[1]) * 0.61 + q.c[2] * 0.5));
    for (const it of items) hg.appendChild(it.g);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const base = P(0, 0, H - 30)[1], top = P(0, 0, H + 50)[1];

  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over == null ? "rest" : Math.round(over) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > 260 ? null : clamp(LO + ((base - p[1]) / (base - top)) * (HI - LO), LO, HI);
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
  name: "acousticlocator",
  means: "An acoustic locator: four listening horns on a yoke swing in elevation toward the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[241, 87], [200, 192], [282, 57], null],
  mount,
});
