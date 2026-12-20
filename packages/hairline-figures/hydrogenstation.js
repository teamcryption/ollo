/**
 * Hydrogen station: a thick canopy on two posts over a parked car, a dispenser
 * at its end and two tall round tanks joined by a pipe. The pointer's height is
 * how far the fill has got: the car rolls back to the dispenser, the hose
 * reaches across to its filler and the tanks' level drops. At rest the hose
 * hangs in a loop from the dispenser, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value on a spring.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const CZ = 46, TANK = [[24, -34], [48, -34]], TR = 10.5, TH = 46, Y = 17;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[-64, 42, -4], [62, -48, -4], [62, 42, -4], [-40, -22, CZ + 8], [24, -34, TH + 16]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (cls, d, to = g) => mk("path", { class: cls, d }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1, to = g) => {
    const s = solid(to), [a, c] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, c, z0, z1));
    return s;
  };
  const shape = (pts) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => 1.6), 3)); };
  const quad = (a, b, c, d, r = 0.8) => fillet([[a, b], [c, b], [c, d], [a, d]], [r, r, r, r], 3);
  const onX = (x, y0, z0, y1, z1, r) => poly(quad(y0, z0, y1, z1, r).map(([y, z]) => P(x, y, z)));
  const onY = (y, x0, z0, x1, z1, r) => poly(quad(x0, z0, x1, z1, r).map(([x, z]) => P(x, y, z)));

  box(-64, -48, 62, 42, -4, 0, 5, 2);
  const tube = (x, y, r, z0, z1, to = g) => {
    const at = (q) => ({ ...q, u: q.u + x, v: q.v + y }), s = solid(to);
    put(s, prism(P, front, circ(r, 48).map(at), circ(r * 0.86, 48).map(at), z0, z1));
    return s;
  };
  // the tanks: footing, barrel with a domed crown, a level band
  const bands = TANK.map(([x, y]) => {
    tube(x, y, TR + 1.5, 0, 4);
    const at = (r) => circ(r, 48).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), pts = ringAt(P, at(TR), 4);
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * 1.5; pts.push(...ringAt(P, at(TR * Math.cos(a)), TH + TR * 0.75 * Math.sin(a))); }
    line("sil", poly(hull(pts)));
    line("nf lo", open(ringAt(P, at(TR).filter((q) => front(q)), TH).sort((a, b) => a[0] - b[0])));
    tube(x, y, 2, TH + 7.6, TH + 11);
    return { at: at(TR).filter((q) => front(q)), el: line("nf", "") };
  });
  line("nf", open([P(26, -34, TH + 10), P(46, -34, TH + 10)]) + open([P(26, -34, TH + 8), P(46, -34, TH + 8)]));

  // the back posts and the island
  box(-34, -20, -28, -14, 0, CZ, 1, 0.8);
  box(0, -20, 6, -14, 0, CZ, 1, 0.8);

  // the car, drawn once and rolled along x
  const car = mk("g", {}, g), side = (pts, r, cls) => line(cls, poly(fillet(pts, pts.map(() => r), 4).map(([x, z]) => P(x, Y, z))), car);
  const bar = (pts, r, y0, y1) => line("sil", poly(hull(fillet(pts, pts.map(() => r), 5).flatMap(([x, z]) => [P(x, y0, z), P(x, y1, z)]))), car);
  bar([[-40, 3], [2, 3], [2, 12], [-1, 13.5], [-40, 11]], 3, Y - 19, Y);
  bar([[-29, 11.5], [-1, 12.5], [-6, 21], [-21, 21]], 2.6, Y - 17, Y - 2);
  side([[-26, 13], [-15.5, 13], [-15.5, 19.5], [-20.5, 19.5]], 1, "nf");
  side([[-13.5, 13], [-4, 13], [-7, 19.5], [-13.5, 19.5]], 1, "nf");
  line("nf lo", open([P(2, Y - 2, 9), P(2, Y - 17, 9)]) + open([P(-14.5, Y, 11.5), P(-14.5, Y, 5)]), car);
  for (const x of [-31, -7]) for (const r of [4.6, 2]) line(r > 3 ? "" : "nf lo", poly(circ(r, 28).map((q) => P(x + q.u, Y + 0.3, 4.6 + q.v))), car);
  line("", poly(circ(1.7, 18).map((q) => P(-2.2 + q.u, Y + 0.3, 10 + q.v))), car);

  // the canopy, over everything under it
  box(-44, -26, 14, 18, CZ, CZ + 7, 3, 2);
  line("nf lo", open([P(-41, 18, CZ + 3.5), P(12, 18, CZ + 3.5)]) + open([P(14, 16, CZ + 3.5), P(14, -24, CZ + 3.5)]));

  // the dispenser on its island
  box(22, 4, 48, 26, 0, 2.5, 4, 1.2);
  box(29, 8, 42, 20, 2.5, 33, 2, 1.2);
  line("nf", onY(20, 31, 22.5, 40, 30));
  line("nf lo", onX(42, 10, 8, 18, 29));
  const hose = line("nf hi", ""), noz = line("sil hi", "");

  function draw(t) {
    const k = lerp(-20, 8, t), o = P(0, 0, 0), q = P(k, 0, 0);
    car.setAttribute("transform", `translate(${q[0] - o[0]} ${q[1] - o[1]})`);
    const e = [lerp(34.5, 9.8, t), lerp(20.8, Y + 1.6, t), lerp(17.5, 10.5, t)], s = [39.5, 20.5, 9], c = lerp(-2, 1, t), pts = [];
    for (let i = 0; i <= 24; i++) {
      const u = i / 24, v = 1 - u, f = (a, b, m) => v * v * v * a + 3 * v * v * u * m + 3 * v * u * u * lerp(m, b, 0.35) + u * u * u * b;
      pts.push(P(f(s[0], e[0], lerp(s[0], e[0], 0.4)), f(s[1], e[1], lerp(23, 30, t)), f(s[2], e[2], c)));
    }
    hose.setAttribute("d", open(pts));
    noz.setAttribute("d", shape([0, 1].flatMap((j) => [[e[0] - 5 * j, e[1] - 0.6, e[2] - 1.4], [e[0] - 5 * j, e[1] + 1.2, e[2] + 1.6], [e[0] - 5 * j, e[1] - 0.6, e[2] + 1.6]])));
    for (const b of bands) b.el.setAttribute("d", [0, 3, 6].map((h) => open(ringAt(P, b.at, lerp(36, 9, t) + h - 3).sort((a, c2) => a[0] - c2[0]))).join(""));
  }

  const REST = 0, sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  const B = register(stage, (dt) => {
    const more = stepS(sp, dt);
    if (sp.x !== last) { last = sp.x; draw(clamp(sp.x, 0, 1)); }
    return more;
  });
  bag.add(B.unregister);
  draw(REST);

  // the hit: the pointer's own place on the still frame, never the drawing
  function aim(p) {
    const on = p && p[0] > 30 && p[0] < 370 && p[1] > 16 && p[1] < 308;
    sp.t = on ? clamp((p[1] - 90) / 140, 0, 1) : REST;
    read.textContent = on ? lerp(0, 5.6, sp.t).toFixed(1) + " kg" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "hydrogenstation",
  means: "A hydrogen station: the car rolls up with the pointer, the hose reaches its filler and the level in the round tanks drops.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 120], [190, 190], [200, 240], null],
  mount,
});
