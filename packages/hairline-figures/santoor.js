/**
 * Santoor: one trapezoid dulcimer, its strings running across the top in
 * courses, each over a small bridge set alternately left and right, with a
 * pair of light hammers resting on it. The pointer chooses a course: the
 * hammers slide to it on a spring and bounce on the string, which goes bright.
 * At rest they lie on the middle course. The slider is the bounce height.
 *
 * The pattern: a continuous position along one row; the hit is on the plane of
 * the strings at rest, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, proj, prism, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid, rings,
} = HL;

const N = 9, GAP = 6.5, HY = 33, XF = 56, XN = 40, H = 10, SZ = 12.5, FAV = 4;
const ys = Array.from({ length: N }, (_, i) => (i - (N - 1) / 2) * GAP);
const half = (y) => XF + ((XN - XF) * (y + HY)) / (2 * HY);
/** A ring of samples with outward normals from a closed polygon. */
const ringOf = (pts) => pts.map((p, i) => {
  const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
  let nu = b[1] - a[1], nv = a[0] - b[0];
  const l = Math.hypot(nu, nv) || 1; nu /= l; nv /= l;
  if (nu * p[0] + nv * p[1] < 0) { nu = -nu; nv = -nv; }
  return { u: p[0], v: p[1], nu, nv };
});

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let BOUNCE = value * 7, over = null, last = -1;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-XF, -HY, 0], [XF, -HY, 0], [XN, HY, 0], [-XN, HY, 0], [-XF, -HY, H + 14], [XN, HY, H + 14]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const trap = (d) => [[-half(-HY) + d, -HY + d], [half(-HY) - d, -HY + d], [half(HY) - d, HY - d], [-half(HY) + d, HY - d]];
  put(solid(g), prism(P, front, ringOf(fillet(trap(0), [6, 6, 6, 6], 4)), ringOf(fillet(trap(2), [4, 4, 4, 4], 4)), 0, H));
  const strings = ys.map((y, i) => {
    const bx = (i % 2 ? 1 : -1) * 16;
    const [o, n] = rings(bx - 1.2, y - 2.2, bx + 1.2, y + 2.2, 0.6, 0.4);
    put(solid(g), prism(P, front, o, n, H, SZ));
    const el = mk("path", { class: "nf lo", d: open([P(-half(y) + 5, y - 0.8, H + 0.5), P(bx, y - 0.8, SZ), P(half(y) - 5, y - 0.8, H + 0.5)]) + seg(P(-half(y) + 5, y + 0.8, H + 0.5), P(bx, y + 0.8, SZ)) + seg(P(bx, y + 0.8, SZ), P(half(y) - 5, y + 0.8, H + 0.5)) }, g);
    return { i, y, el };
  });
  // the two hammers: a round head on a thin stick, lying along y
  const hammers = [-28, 26].map((hx) => ({ hx, stick: mk("path", { class: "nf sil" }, g), head: solid(g) }));
  const hy = spring(ys[FAV], { eps: 0.02 }), hz = spring(2, { eps: 0.02 });
  let drawn = "";

  function draw() {
    const key = hy.x.toFixed(2) + "," + hz.x.toFixed(2);
    if (key === drawn) return;
    drawn = key;
    const z = SZ + 0.5 + Math.max(0, hz.x);
    for (const h of hammers) {
      h.stick.setAttribute("d", seg(P(h.hx, hy.x + 3.5, z + 2.2), P(h.hx + 6, hy.x + 30, z + 9)));
      const disc = (r) => circ(r, 24).map((q) => ({ ...q, u: q.u + h.hx, v: q.v + hy.x }));
      put(h.head, prism(P, front, disc(4), disc(2.8), z, z + 4.5));
    }
  }
  const B = register(stage, (dt) => { const a = stepS(hy, dt), b = stepS(hz, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const hit = over == null ? -1 : clamp(Math.round(over / GAP + (N - 1) / 2), 0, N - 1);
    hy.t = ys[hit < 0 ? FAV : hit];
    if (hit >= 0 && hit !== last) { hz.x = BOUNCE; hz.v = 40; }
    hz.t = hit < 0 ? 2 : 0;
    last = hit;
    for (const s of strings) s.el.setAttribute("class", s.i === (hit < 0 ? FAV : hit) ? "nf hi" : "nf lo");
    read.textContent = hit < 0 ? "rest" : Math.round(196 * Math.pow(2, (2 * hit) / 12)) + " Hz";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], SZ);
      over = Math.abs(y) < HY + 4 && Math.abs(x) < half(clamp(y, -HY, HY)) + 4 ? y : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { BOUNCE = v * 7; }, destroy: bag.dispose };
}

hairline({
  name: "santoor",
  means: "A santoor: the pair of hammers slides to the course of strings under the pointer and bounces on it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.6],
  tour: [[96, 169], [187, 173], [294, 184], null],
  mount,
});
