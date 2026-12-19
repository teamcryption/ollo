/**
 * Induction coil: a wound coil lying on a board between two flanges, with two
 * terminal posts on top, each holding a rod that ends in a brass ball: the
 * spark gap. The nearer the pointer to the gap, the closer the rods slide, on
 * a spring, until the balls nearly touch. At rest the gap stands half open,
 * its balls bright. The slider is how far the rods can close.
 *
 * The pattern: a continuous gap (spring) from how near the pointer is to the
 * gap's rest point on screen, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, open, poly, prism, proj, rings, circ, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 32, ZC = 19, RC = 14, PX = 22, ZR = 46, RB = 3.4, REST = 11, OPEN = 18, SHUT = 4;
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-44, -18, 0], [44, 18, 0], [44, -18, 0], [-44, 18, 0], [-PX, 0, ZR + 4], [PX, 0, ZR + 4]], 200, 170);
  const P = proj(C), front = facing(C);
  const tubeX = (x0, x1, y, z, r, n = 28) => {
    const pts = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2; for (const x of [x0, x1]) pts.push(P(x, y + r * Math.cos(t), z + r * Math.sin(t))); }
    return poly(hull(pts));
  };
  const ball = (x, y, z, r) => {
    const o = P(x, y, z), rs = Math.abs(P(x + r * Math.SQRT1_2, y - r * Math.SQRT1_2, z)[0] - o[0]);
    return poly(Array.from({ length: 24 }, (_, i) => [o[0] + rs * Math.cos((i / 24) * Math.PI * 2), o[1] + rs * Math.sin((i / 24) * Math.PI * 2)]));
  };
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-44, -18, 44, 18, 3, 1.2), 0, 5));
  mk("path", { class: "sil", d: tubeX(-L - 3, -L, 0, ZC, RC + 2.5) }, g);
  mk("path", { class: "sil", d: tubeX(-L, L, 0, ZC, RC) }, g);
  const wind = [];
  for (let k = -3; k <= 3; k++) {
    const x = k * 8, pts = [];
    for (let i = 0; i <= 16; i++) { const t = -0.88 + (i / 16) * 3.14; pts.push(P(x, RC * Math.cos(t), ZC + RC * Math.sin(t))); }
    wind.push(open(pts));
  }
  mk("path", { class: "nf lo", d: wind.join("") }, g);
  mk("path", { class: "sil", d: tubeX(L, L + 3, 0, ZC, RC + 2.5) }, g);
  const side = (sgn) => {
    put(solid(g), prism(P, front, disc(sgn * PX, 0, 2.6), null, ZC + RC - 2, ZR + 3));
    const rod = mk("path", { class: "sil" }, g), b = mk("path", { class: "sil hi" }, g);
    return { sgn, rod, b };
  };
  const ends = [side(-1), side(1)];
  const sp = spring(REST);
  let last = NaN;

  function draw() {
    const x = Math.round(sp.x * 100) / 100;
    if (x === last) return;
    last = x;
    for (const e of ends) {
      e.rod.setAttribute("d", e.sgn < 0 ? tubeX(-PX, -x, 0, ZR, 1.3, 16) : tubeX(x, PX, 0, ZR, 1.3, 16));
      e.b.setAttribute("d", ball(e.sgn * x, 0, ZR, RB));
    }
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const Q = P(0, 0, ZR);
  function aim(pt) {
    const d = pt ? Math.hypot(pt[0] - Q[0], pt[1] - Q[1]) : Infinity, on = d < 170;
    const near = 1 - clamp((d - 15) / 140, 0, 1);
    sp.t = on ? lerp(OPEN, lerp(OPEN, SHUT, most), near) : REST;
    read.textContent = on ? Math.max(0, Math.round(2 * (sp.t - RB))) + " mm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "inductioncoil",
  means: "An induction coil: the nearer the pointer to the spark gap, the closer its two brass-ball electrodes slide.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[150, 140], [185, 110], [200, 101], null],
  mount,
});
