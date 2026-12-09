/**
 * Knife cleaner: a Victorian rotary drum on two iron brackets over a plank,
 * knife slots round the rim of its front face and a crank on the hub. The
 * pointer is where the crank handle should point: the crank turns toward it
 * the short way round and the drum turns with it, slots and all. At rest the
 * crank stands up and to the right, its handle bright. The slider is how
 * quickly it follows.
 *
 * The pattern: a continuous angle on one spring; the hit is solved against
 * the crank's fixed plane through the hub, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 30, W = 13, HZ = 44, ARM = 18, REST = 0.9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-38, -24, 0], [38, 24, 0], [38, -24, 0], [-38, 24, 0], [0, 0, HZ + R], [0, W + 14, HZ + ARM + 3], [ARM, W + 14, HZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-38, -24, 38, 24, 4, 1.6, 0, 4);
  box(-26, -10, -19, 10, 2, 0.8, 4, HZ - 12);
  box(19, -10, 26, 10, 2, 0.8, 4, HZ - 12);
  // the drum: a cylinder lying along y, its face at y = W
  const ringY = (y, r, n = 48) => circ(r, n).map((q) => P(q.u, y, HZ + q.v));
  const drum = solid(g);
  drum.sil.setAttribute("d", poly(hull(ringY(-W, R).concat(ringY(W, R)))));
  drum.cr.setAttribute("d", poly(ringY(W, R - 2.5)));
  const slots = mk("path", { class: "nf lo" }, g);
  const hub = solid(g);
  hub.sil.setAttribute("d", poly(hull(ringY(W, 5, 20).concat(ringY(W + 4, 5, 20)))));
  const crank = mk("g", {}, g);

  const sp = spring(REST);
  const set = (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); };
  set(value);
  let last = NaN;
  // a flat bar in the x–z plane at depth y, from the hub out along angle a
  const bar = (a, r0, r1, hw, y0, y1) => {
    const c = Math.cos(a), s = Math.sin(a), pts = [];
    for (const y of [y0, y1]) for (const [l, w] of [[r0, -hw], [r1, -hw], [r1, hw], [r0, hw]]) pts.push(P(l * c - w * s, y, HZ + l * s + w * c));
    return poly(hull(pts));
  };
  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 0.001) return;
    last = a;
    let d = "";
    for (let k = 0; k < 10; k++) {
      const t = a + (k / 10) * Math.PI * 2;
      d += bar(t, R - 10, R - 5, 1.2, W, W);
    }
    slots.setAttribute("d", d);
    crank.replaceChildren();
    mk("path", { d: bar(a, -4, ARM, 3, W + 4, W + 6) }, crank);
    const hx = ARM * Math.cos(a), hz = HZ + ARM * Math.sin(a);
    const hd = (y) => circ(2.6, 16).map((q) => P(hx + q.u, y, hz + q.v));
    mk("path", { class: "sil hi", d: poly(hull(hd(W + 6).concat(hd(W + 15)))) }, crank);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const o = P(0, W + 6, HZ), ex = P(1, W + 6, HZ), ez = P(0, W + 6, HZ + 1);
  const ax = [ex[0] - o[0], ex[1] - o[1]], az = [ez[0] - o[0], ez[1] - o[1]], det = ax[0] * az[1] - ax[1] * az[0];

  function aim(p) {
    if (!p) { const r = REST - sp.t; sp.t += r - Math.round(r / (Math.PI * 2)) * Math.PI * 2; read.textContent = "rest"; B.wake(); return; }
    const dx = p[0] - o[0], dy = p[1] - o[1];
    const lx = (dx * az[1] - dy * az[0]) / det, lz = (ax[0] * dy - ax[1] * dx) / det;
    const th = Math.atan2(lz, lx);
    let dd = th - sp.t;
    dd -= Math.round(dd / (Math.PI * 2)) * Math.PI * 2;
    sp.t += dd;
    const deg = ((((th * 180) / Math.PI) % 360) + 360) % 360;
    read.textContent = Math.round(20 + deg / 9) + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => aim(Math.hypot(p[0] - o[0], p[1] - o[1]) > 8 && Math.hypot(p[0] - o[0], p[1] - o[1]) < 130 ? p : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set, destroy: bag.dispose };
}

hairline({
  name: "knifecleaner",
  means: "A Victorian rotary knife cleaner: the crank turns toward the pointer and the slotted drum turns with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[144, 123], [200, 63], [250, 200], null],
  mount,
});
