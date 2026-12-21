/**
 * Painter's studio: an attic corner under one great sloping north light. A
 * sink stands on the gable wall, an easel waits under the glass, and five
 * canvases stand one behind another in the middle of the floor. The pointer
 * picks a canvas by its resting top edge: every canvas in front of it tips
 * forward, staggered from it, and the picked one stands up to be seen. At
 * rest the boat picture is bright. The slider is how far they tip.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the fixed
 * plane through the canvases' resting tops.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 106, D = 108, K = 24, H = 70, R = 28, T = 4, X0 = 50, CW = 46, CH = 38, Y0 = 36, STEP = 9, N = 5, FAV = 2;
const REST = [-13, -12, -8, 24, 36], LEAN = Math.sin(rad(-12)) * CH;
// the five pictures, in the unit square: hills, flowers, a boat, fruit, a sitter
const arc = (x, y, rx, ry, a0 = 0, a1 = 360) => Array.from({ length: 21 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 20); return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
const ART = [
  [arc(0.3, 0.1, 0.24, 0.5, 170, 20), arc(0.68, 0.1, 0.26, 0.36, 130, 0), arc(0.72, 0.74, 0.08, 0.1)],
  [[[0.42, 0.08], [0.36, 0.2], [0.44, 0.4], [0.56, 0.4], [0.64, 0.2], [0.58, 0.08], [0.42, 0.08]], [[0.48, 0.4], [0.3, 0.62]], [[0.5, 0.4], [0.5, 0.74]], [[0.52, 0.4], [0.7, 0.6]], arc(0.27, 0.7, 0.07, 0.08), arc(0.5, 0.82, 0.07, 0.08), arc(0.74, 0.67, 0.07, 0.08)],
  [[[0.2, 0.32], [0.3, 0.16], [0.72, 0.16], [0.84, 0.32], [0.2, 0.32]], [[0.5, 0.38], [0.5, 0.88], [0.82, 0.38], [0.5, 0.38]], [[0.44, 0.38], [0.44, 0.76], [0.22, 0.38], [0.44, 0.38]]],
  [arc(0.5, 0.44, 0.36, 0.26, 180, 360), [[0.14, 0.44], [0.86, 0.44]], [[0.36, 0.1], [0.64, 0.1]], arc(0.28, 0.52, 0.1, 0.12, -40, 220), arc(0.72, 0.52, 0.1, 0.12, -40, 220), arc(0.5, 0.6, 0.13, 0.15, -90, 270), [[0.5, 0.75], [0.56, 0.87]]],
  [arc(0.5, 0.64, 0.15, 0.21), arc(0.5, 0.08, 0.32, 0.32, 180, 0)],
];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-T - 2, D + 2, 0], [W + 2, -T - 2, 0], [W + 2, D + 2, -4], [R, -T, H + 3]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  // a rounded box, a line, the hull of a warped box, and shapes on the two kinds of upright face
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const ln = (p, d, cls = "nf lo") => mk("path", { class: cls, d }, p);
  const slab = (f, u0, u1, v0, v1, d0, d1) => poly(hull([u0, u1].flatMap((u) => [v0, v1].flatMap((v) => [d0, d1].map((d) => f(u, v, d))))));
  const bar = (p, a, b, w = 1) => ln(p, poly(hull([a, b].flatMap(([x, y, z]) => [[-w, -w, -w], [w, -w, -w], [w, w, -w], [-w, w, -w], [-w, -w, w], [w, -w, w], [w, w, w], [-w, w, w]].map(([i, j, k]) => P(x + i, y + j, z + k))))), "sil");
  const onY = (x0, z0, x1, z1, y, r = 1) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const onX = (y0, z0, y1, z1, x, r = 1) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  // a turned thing: its outline from a profile of [radius, height], foot to top
  const turned = (p, x, y, prof) => {
    const arc = ([r, z], a0, a1) => Array.from({ length: 19 }, (_, k) => { const a = rad(a0 + (a1 - a0) * k / 18), q = P(x, y, z); return [q[0] + r * C.S * Math.cos(a), q[1] + r * C.S * C.k * Math.sin(a)]; });
    const e = prof[prof.length - 1], mid = prof.slice(1, -1), side = (s) => ([r, z]) => { const q = P(x, y, z); return [q[0] + s * r * C.S, q[1]]; };
    const s = solid(p); put(s, { sil: poly([...arc(prof[0], 180, 0), ...mid.map(side(1)), ...arc(e, 0, -180), ...mid.slice().reverse().map(side(-1))]), crease: open(arc(e, 0, 180)) }); return s;
  };
  // the attic: a slab, the knee wall with the roof leaning in over it, the gable wall
  box(g, -T - 2, -T - 2, W + 2, D + 2, -4, 0, 3, 1.4);
  ln(g, poly(fillet([P(-T, D, 0), P(-T, D, K + 1), P(R - 3, D, H + 2), P(R - 3, -T, H + 2), P(W, -T, H + 2), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0)], [1, 2, 2, 2, 2, 1, 1, 1, 1], 4)), "sil");
  ln(g, open([P(0, D, 0), P(0, D, K), P(R, D, H), P(R, 0, H), P(W, 0, H), P(W, 0, 0)]) + open([P(0, 0, 0), P(0, 0, K), P(R, 0, H)]) + seg(P(0, 0, K), P(0, D, K)));
  const onR = (y, t) => P(t * R, y, K + t * (H - K)), pane = (a, b, c, d) => poly(fillet([onR(a, c), onR(b, c), onR(b, d), onR(a, d)], [2, 2, 2, 2], 3));
  ln(g, pane(8, D - 8, 0.08, 0.92), "sil");
  for (let k = 0; k < 4; k++) for (const [c, d] of [[0.13, 0.48], [0.53, 0.87]]) ln(g, pane(11 + k * 22, 31 + k * 22, c, d));

  // the sink on the gable wall: splashback, cupboard, basin, tap, and a shelf of jars above
  ln(g, onY(56, 30, 92, 42, 0, 1), "sil");
  box(g, 58, 0, 90, 16, 0, 24, 1.5, 0.8);
  ln(g, seg(P(74, 16, 2), P(74, 16, 22)) + onY(70.5, 12, 72, 16, 16, 0.6) + onY(76, 12, 77.5, 16, 16, 0.6));
  box(g, 55, 0, 93, 19, 24, 31, 3, 1.4);
  ln(g, poly(rrect(59, 4, 89, 16, 4, 5).map((q) => P(q.u, q.v, 31))));
  ln(g, open(fillet([P(74, 2, 31), P(74, 2, 41), P(74, 10, 41), P(74, 10, 37)], [0, 4, 4, 0], 5)), "nf sil");
  box(g, 54, 0, 94, 7, 50, 52, 1, 0.6);
  for (const [x, h] of [[60, 8], [70, 6], [86, 8]]) {
    for (const i of h > 6 ? [-1.5, 0.2, 1.8] : []) ln(g, seg(P(x, 3.5, 58), P(x + i * 1.6, 3.5, 66 - Math.abs(i))), "nf sil");
    turned(g, x, 3.5, [[3, 52], [3, 52 + h]]);
  }

  // the easel under the glass, turned to the right: two legs, a mast, a ledge and a blank canvas begun
  const E = (u, v, d) => P(30 - v * 0.2 + d, 84 + u, v);
  bar(g, [10, 84, 1], [21, 84, 44], 0.8);
  ln(g, slab(E, -12, -9.5, 0, 14, 0, 2), "sil"); ln(g, slab(E, 9.5, 12, 0, 14, 0, 2), "sil");
  ln(g, slab(E, -1.5, 1.5, 4, 56, 0, 2), "sil");
  ln(g, slab(E, -14, 14, 18, 50, 2, 4), "sil");
  ln(g, poly([E(-12, 20, 4), E(12, 20, 4), E(12, 48, 4), E(-12, 48, 4)]) + open(arc(0, 20, 11, 14, 180, 0).map(([u, v]) => E(u, v, 4))) + poly(arc(5, 41, 3, 3).map(([u, v]) => E(u, v, 4))));
  ln(g, slab(E, -15, 15, 14, 18, 0, 6), "sil");

  // the canvases, far to near, hinged on their lower edges
  const items = REST.map((a, k) => {
    const grp = mk("g", {}, g);
    return { k, y: Y0 + k * STEP, sil: ln(grp, "", "sil"), art: ln(grp, ""), a: tween(a), last: NaN };
  });
  function draw(c, deg) {
    if (deg === c.last) return;
    c.last = deg;
    const s = Math.sin(rad(deg)), o = Math.cos(rad(deg)), f = (u, v, d) => P(X0 + u, c.y + v * s + d * o, v * o - d * s + Math.max(0, 2.4 * s));
    c.sil.setAttribute("d", slab(f, 0, CW, 0, CH, 0, 2.4));
    const m = (u, v, d) => f(2.6 + u * (CW - 5.2), 2.6 + v * (CH - 5.2), d), edge = (d) => poly([m(0, 0, d), m(1, 0, d), m(1, 1, d), m(0, 1, d)]);
    // past about fifty degrees the face turns away and the stretcher's back shows
    c.art.setAttribute("d", deg < 49 ? edge(2.4) + ART[c.k].map((l) => open(l.map(([u, v]) => m(u, v, 2.4)))).join("") : edge(0) + seg(m(0.5, 0, 0), m(0.5, 1, 0)));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of items) { draw(c, tval(c.a, now)); if (!tdone(c.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const ZT = CH * Math.cos(rad(12)), YN = Y0 + (N - 1) * STEP + LEAN;
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZT), over = Math.max(0, y - YN);
    if (y < Y0 + LEAN - 7 || over > 46 || x - over < X0 - 4 || x - over > X0 + CW + 4) return -1;
    return clamp(Math.round((y - Y0 - LEAN) / STEP), 0, N - 1);
  }
  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((c, k) => {
      const t = a < 0 ? REST[k] : k < a ? -15 : k === a ? -3 : Math.min(70, most + (k - a - 1) * 4);
      tset(c.a, t, now, from < 0 ? 0 : Math.abs(k - from) * 50);
      c.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : `${a + 1} · ${a === N - 1 ? 0 : Math.round(most)}°`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "paintersstudio",
  means: "A painter's attic under a sloping north light: the canvases in front of the one you point at tip forward to show it.",
  rules: [1, 2, 5, 6],
  range: [40, 60, 66],
  tour: [[252, 150], [227, 165], [240, 158], null],
  mount,
});
