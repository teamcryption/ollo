/**
 * Straight staircase: a flight of eleven steps with a balustrade, and four
 * pull-out drawers fitted to the slope beneath it. The drawer under the
 * pointer rolls out, and the ones beside it ease out less, staggered from
 * it. At rest one drawer stands part open, bright. The slider is the
 * stagger.
 *
 * The pattern: one of many along a face. A tween per drawer; the hit is read
 * on the side of the flight, which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 11, RUN = 12, RISE = 7.6, D = 38, L = N * RUN, OUT = 34, FAV = 1;
const REST = [2, 15, 3.5, 1.5], X0 = 5, DW = 25.5;
const slope = (x) => (N - 1 - x / RUN) * RISE + 1; // just under the steps' inner corners

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.76);
  fit(C, [[-5, -5, -4], [L + 14, D + OUT + 8, -4], [L + 14, D + OUT + 8, -4], [L + 14, -5, -4], [-5, D + OUT + 8, -4], [0, 0, N * RISE], [0, D, N * RISE + 31]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const line = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  const soft = (pts, r) => poly(fillet(pts, pts.map(() => r), 3));
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  box(-5, -5, L + 14, D + OUT + 8, -4, 0, 4, 1.6);
  // the steps, top of the flight first: a tread and its riser, with a nosing line
  for (let k = 0; k < N; k++) {
    const x0 = k * RUN, x1 = x0 + RUN, z = (N - k) * RISE;
    line(soft([P(x0, 0, z), P(x1, 0, z), P(x1, 0, z - RISE), P(x1, D, z - RISE), P(x1, D, z), P(x0, D, z)], 1), "");
    line(seg(P(x1, 0.6, z - 1.8), P(x1, D, z - 1.8)) + seg(P(x1, 0, z), P(x1, D, z)), "nf lo");
  }
  // the side of the flight: one face, stepped along its top
  const side = [[0, 0], [0, N * RISE]];
  for (let k = 0; k < N; k++) side.push([(k + 1) * RUN, (N - k) * RISE], [(k + 1) * RUN, (N - k - 1) * RISE]);
  line(soft(side.map(([x, z]) => P(x, D, z)), 1), "sil");

  // the balustrade: two balusters to a tread, the newels, and the rail
  const rail = (x) => (N - x / RUN) * RISE + 24, yb = D - 3;
  box(1, yb - 2.2, 5.4, yb + 2.2, N * RISE, N * RISE + 27, 1, 0.7);
  for (let k = 0; k < N; k++) for (const t of [4, 10]) {
    const x = k * RUN + t, z = (N - k) * RISE;
    if (x > 7 && x < L - 6) line(poly([P(x - 0.8, yb, z), P(x + 0.8, yb, z), P(x + 0.8, yb, rail(x)), P(x - 0.8, yb, rail(x))]), "");
  }
  const a0 = 5, b0 = L - 5, beam = hull([a0, b0].flatMap((x) => [yb - 1.8, yb + 1.8].flatMap((y) => [P(x, y, rail(x)), P(x, y, rail(x) + 3.4)])));
  put(solid(g), { sil: soft(beam, 1.4), crease: seg(P(a0 + 1, yb + 1, rail(a0) + 3), P(b0, yb + 1, rail(b0) + 3)) });
  box(L - 7, yb - 2.6, L - 1.8, yb + 2.6, RISE, rail(L) + 8, 1.2, 0.8);
  const knob = P(L - 4.4, yb, rail(L) + 10.4);
  line(poly(circ(5.6, 24).map((q) => [knob[0] + q.u, knob[1] + q.v])), "sil");

  const drawers = REST.map((s, k) => {
    const dg = mk("g", {}, g), x0 = X0 + k * DW, x1 = x0 + DW - 1.6;
    return {
      x0, x1, za: slope(x0) - 4, zb: slope(x1) - 4, body: solid(dg), well: line("", "lo", dg), shelf: line("", "nf lo", dg),
      panel: solid(dg), inset: line("", "nf lo", dg), pull: line("", "nf", dg), s: tween(s), last: NaN,
    };
  });
  function draw(d, s) {
    const y = D + s, { x0, x1, za, zb } = d, wide = s > 4, at = (x, dz) => za + ((zb - za) * (x - x0)) / (x1 - x0) - dz;
    const slab = (a, b, ya, yz, dz, z0) => hull([ya, yz].flatMap((v) => [P(a, v, z0), P(b, v, z0), P(a, v, at(a, dz)), P(b, v, at(b, dz))]));
    put(d.body, { sil: soft(slab(x0 + 1, x1 - 1, D, y, 3, 3), 1), crease: "" });
    const top = (x, v) => P(x, v, at(x, 3));
    d.well.setAttribute("d", wide ? poly([top(x0 + 3, D), top(x1 - 3, D), top(x1 - 3, y - 1.5), top(x0 + 3, y - 1.5)]) : "");
    // two shelves show on the open side
    d.shelf.setAttribute("d", wide ? [0.36, 0.68].map((t) => seg(P(x1 - 1, D, 3 + (zb - 6) * t), P(x1 - 1, y - 0.6, 3 + (zb - 6) * t))).join("") : "");
    const w = (x, z) => P(x, y + 2.2, z);
    put(d.panel, { sil: soft(slab(x0, x1, y, y + 2.2, 0, 1.6), 1.6), crease: open([w(x0 + 0.6, at(x0 + 0.6, 0.7)), w(x1 - 0.4, at(x1 - 0.4, 0.7)), w(x1 - 0.4, 2.4)]) });
    d.inset.setAttribute("d", soft([w(x0 + 3.5, 5), w(x1 - 3.5, 5), w(x1 - 3.5, at(x1 - 3.5, 4.5)), w(x0 + 3.5, at(x0 + 3.5, 4.5))], 1.4));
    const zh = Math.max(7, zb * 0.45);
    d.pull.setAttribute("d", poly(rrect(x1 - 8, zh, x1 - 6.2, zh + Math.max(3, zb * 0.25), 0.8, 2).map((q) => w(q.u, q.v))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of drawers) {
      const s = tval(d.s, now);
      if (s !== d.last) { draw(d, s); d.last = s; }
      if (!tdone(d.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const c = Math.SQRT1_2, zf = Math.sqrt(1 - C.k * C.k), x = (sx - C.ox) / C.S / c + D;
    const z = ((x + D) * c * C.k - (sy - C.oy) / C.S) / zf, k = Math.floor((x - X0) / DW);
    return k < 0 || k > 3 || z < -4 || z > slope(x) + 8 ? -1 : k;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    drawers.forEach((d, k) => {
      const n = Math.abs(k - a);
      tset(d.s, a < 0 ? REST[k] : n === 0 ? OUT : n === 1 ? 10 : n === 2 ? 4 : 1.5, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      d.panel.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${OUT * 2} cm`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "staircasehome",
  means: "A straight staircase with storage beneath: the drawer under the pointer rolls out from the slope, and the ones beside it ease out less.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[126, 160], [168, 181], [231, 231], null],
  mount,
});
