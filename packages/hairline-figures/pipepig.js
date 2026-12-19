/**
 * Pipeline pig: a length of pipe cut away along its top on two saddles, and
 * inside it a bullet-shaped pig: a tail stub, two rubber cups, a brush disc
 * between them and a tapered nose. The pointer along the pipe is where the
 * pig goes: it slides there on a spring. At rest the pig waits near the far
 * end, bright. The slider is the reach.
 *
 * The pattern: one part along a track (abwheel); the hit is on the fixed
 * plane through the pipe's axis.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 140, R = 12, ZC = 16, T = Math.PI, REST = 38, X0 = 16, XM = L - 15;
// [x0, x1, radius, kind] along the pig: 0 body, 1 cup, 2 brush, 3 nose
const PARTS = [[-15, -12, R - 5, 0], [-12.8, -11.2, R - 0.8, 1], [-12, -3, R - 4, 0], [-3.8, -2.2, R - 1, 2],
  [-3, 6, R - 4, 0], [5.2, 6.8, R - 0.8, 1], [6, 14, R - 4, 3]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, -R, 0], [L, R, 0], [0, R, 0], [L, -R, 0], [0, -R, ZC + R], [L, R, ZC + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const arc = (x, a0, a1, r, n = 20) => {
    const o = [];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push(P(x, r * Math.cos(a), ZC + r * Math.sin(a))); }
    return o;
  };
  const g = mk("g", {}, svg);

  // two saddles, then the far half of the cut pipe with its end lip and inner floor
  for (const sx of [24, L - 24]) { const [r, i] = rings(sx - 5, -9, sx + 5, 9, 2, 0.8); put(solid(g), prism(P, front, r, i, 0, ZC - R + 3)); }
  put(solid(g), {
    sil: poly(hull(arc(0, T, 2 * T, R).concat(arc(L, T, 2 * T, R)))),
    crease: open(arc(L, T, 2 * T, R - 1.6)) + seg(P(4, 0, ZC - R + 0.8), P(L - 4, 0, ZC - R + 0.8)),
  });

  const pg = mk("g", {}, g);
  const parts = PARTS.map(([a, b, r, kind]) => ({ a, b, r, kind, el: solid(pg) }));
  parts.forEach((p) => p.el.sil.classList.add("hi"));
  // the near wall, over the pig's lower half
  put(solid(g), { sil: poly(hull(arc(0, 1.5 * T, 2 * T, R, 10).concat(arc(L, 1.5 * T, 2 * T, R, 10)))), crease: "" });

  let last = NaN;
  function draw(x) {
    if (x === last) return;
    last = x;
    for (const p of parts) {
      const x0 = x + p.a, x1 = x + p.b, e = (xx, r) => arc(xx, 0, 2 * T, r);
      let cr = "";
      if (p.kind === 1) cr = poly(e(x1, p.r - 1.4));
      if (p.kind === 2) {
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * 2 * T, c = Math.cos(a), s = Math.sin(a);
          cr += seg(P(x1, (p.r - 3.2) * c, ZC + (p.r - 3.2) * s), P(x1, (p.r - 0.6) * c, ZC + (p.r - 0.6) * s));
        }
      }
      const tip = p.kind === 3 ? p.r - 4 : p.r;
      if (p.kind === 3) cr = poly(e(x1, tip - 1.4));
      put(p.el, { sil: poly(hull(e(x0, p.r).concat(e(x1, tip)))), crease: cr });
    }
  }

  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t;
    read.textContent = t === REST ? "rest" : ((t / L) * 24).toFixed(1) + " m";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZC);
    if (x < -12 || x > L + 12 || Math.abs(y) > R + 16) return aim(REST);
    aim(Math.round(clamp(x, X0, lerp(REST + 20, XM, reach))));
  }
  aim(REST);
  draw(REST);
  bag.add(pointer(stage, { move, leave: () => aim(REST) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "pipepig",
  means: "A pipeline pig with cups and a brush in a cutaway pipe: it slides along the pipe to the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 100, 100],
  tour: [[132, 128], [249, 186], [296, 210], null],
  mount,
});
