/**
 * Arrow straightener: an arrow shaft laid across two rests on a bench, a
 * fletching vane near its nock, and a dial indicator on a post whose plunger
 * sits on the shaft's middle. The pointer is where the needle looks: it
 * swings toward the pointer on a spring, and the read-out gives the run-out
 * that angle stands for. At rest it leans a little left of zero. The slider
 * is how quickly the needle follows.
 *
 * The pattern: a continuous aim on one angle (spotlights' spring); the hit is
 * a fixed box round the figure's rest pose.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, fillet, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 74, ZS = 20, DZ = 62, R = 22, FY = 3, AMAX = 1.2, AREST = -0.4;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-L, -16, 0], [L, 16, 0], [L, -16, 0], [-L, 16, 0], [0, 0, DZ + R + 2], [0, -13, DZ + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-L + 8, -16, L - 8, 16, 6, 2, 0, 6);
  box(-3, -13, 3, -7, 3, 1, 6, DZ);
  box(-49, -5, -39, 5, 3, 1.2, 6, ZS);
  box(39, -5, 49, 5, 3, 1.2, 6, ZS);
  box(-L, -1.5, L, 1.5, 1.5, 0.5, ZS, ZS + 3);
  // one vane of the fletching, standing on the shaft near the nock
  const vane = [[50, ZS + 3], [68, ZS + 3], [66, ZS + 8], [56, ZS + 6.5]];
  mk("path", { d: poly(fillet(vane.map(([x, z]) => P(x, 0, z)), [1, 1, 2, 2])) }, g);
  put(solid(g), prism(P, front, disc(0, 0, 1.6, 16), disc(0, 0, 1, 16), ZS + 3, DZ - R + 1));
  // the dial: a disc standing in the x-z plane, its face toward +y
  const rim = (y, r) => Array.from({ length: 48 }, (_, i) => { const t = (i / 48) * Math.PI * 2; return P(r * Math.sin(t), y, DZ + r * Math.cos(t)); });
  mk("path", { d: poly(hull(rim(-3, R).concat(rim(FY, R)))), class: "sil" }, g);
  mk("path", { d: poly(rim(FY, R - 1.6)), class: "nf lo" }, g);
  const at = (a, r) => P(r * Math.sin(a), FY, DZ + r * Math.cos(a));
  let ticks = "";
  for (let a = -AMAX; a <= AMAX + 1e-6; a += AMAX / 4) ticks += seg(at(a, R - 4.5), at(a, R - 2.6));
  mk("path", { d: ticks, class: "nf lo" }, g);
  const needle = mk("path", { class: "nf hi" }, g);
  mk("path", { d: poly(Array.from({ length: 12 }, (_, i) => at((i / 12) * Math.PI * 2, 1.4))) }, g);

  const a = spring(AREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const v = Math.round(a.x * 500) / 500;
    if (v === last) return;
    last = v;
    needle.setAttribute("d", seg(at(v + Math.PI, 3), at(v, R - 3.5)));
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  const c0 = P(0, FY, DZ), x0 = P(-L, 0, 0)[0], x1 = P(L, 0, 0)[0], yTop = P(0, 0, DZ + R)[1], yBot = P(L, 16, 0)[1];
  function aim(p) {
    let mm = -1;
    if (p && p[0] > x0 - 20 && p[0] < x1 + 20 && p[1] > yTop - 60 && p[1] < yBot + 30) {
      const t = clamp(Math.atan2(p[0] - c0[0], c0[1] - p[1]), -AMAX, AMAX);
      a.t = t;
      mm = Math.abs(t) / AMAX * 0.5;
    } else a.t = AREST;
    read.textContent = mm < 0 ? "rest" : mm.toFixed(2) + " mm";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { a.k = 100 * v; a.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "arrowstraightener",
  means: "An arrow on two rests under a dial indicator: the needle swings toward the pointer and reads the shaft's run-out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[254, 121], [101, 122], [215, 70], null],
  mount,
});
