/**
 * Vineyard estate: a villa with a tower, an arcade and two cypresses on a
 * terrace at the head of a slope, and eight trellised rows of vines running
 * down the slope before it. The rows near the pointer grow tall, the farther
 * the less, each on its own spring. At rest the rows are young and uneven and
 * one is bright. The slider is the reach, in rows.
 *
 * The pattern: a falloff along a row (terrain); the hit is on the bare slope,
 * which never moves.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 134, D = 124, YT = 44, ZT = 32, ZL = 7, N = 8, Y0 = 52, Y1 = 118, FAV = 4, GROW = 21;
const RX = (k) => 12 + k * 15.6, REST = [4, 6.5, 5, 7.5, 9, 6, 4.5, 6];
const slope = (y) => (y < YT ? ZT : ZT + ((ZL - ZT) * (y - YT)) / (D - YT));
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[0, D, 0], [W, 0, 0], [W, D, 0], [46, 8, 100]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  // a low hipped roof over a footprint, its ridge along x
  const hip = (x0, y0, x1, y1, z, h, q) => {
    const m = (y0 + y1) / 2, a = P(x0 + q, m, z + h), b = P(x1 - q, m, z + h);
    line(g, poly(fillet(hull([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z), P(x1, y1, z - 1.6), P(x1, y0, z - 1.6), P(x0, y1, z - 1.6), a, b]), Array(12).fill(1), 3)), "sil");
    line(g, seg(a, P(x0 + 0.8, y1 - 0.8, z)) + seg(b, P(x1 - 0.8, y1 - 0.8, z)) + (q * 2 < x1 - x0 ? seg(a, b) : ""));
  };
  const arch = (y, x, w, z, h, cls = "") => line(g, poly([P(x - w, y, z), P(x - w, y, z + h), ...Array.from({ length: 9 }, (_, i) => { const a = Math.PI - (i / 8) * Math.PI; return P(x + w * Math.cos(a), y, z + h + w * Math.sin(a)); }), P(x + w, y, z)]), cls);
  const pane = (y, x, w, z, h) => line(g, poly(fillet([P(x - w, y, z), P(x - w, y, z + h), P(x + w, y, z + h), P(x + w, y, z)], [0.6, 0.6, 0.6, 0.6], 3)), "");
  const paneX = (x, y, w, z, h) => line(g, poly(fillet([P(x, y - w, z), P(x, y - w, z + h), P(x, y + w, z + h), P(x, y + w, z)], [0.6, 0.6, 0.6, 0.6], 3)), "");

  // the hill: a level terrace, then the slope
  line(g, poly(fillet([P(0, 0, ZT), P(W, 0, ZT), P(W, 0, 0), P(W, D, 0), P(0, D, 0), P(0, D, ZL), P(0, YT, ZT)], Array(7).fill(3), 4)), "sil");
  line(g, open(fillet([P(W - 1.2, 2, ZT), P(W - 1.2, YT, ZT), P(W - 1.2, D - 1.2, ZL), P(2, D - 1.2, ZL), P(40, D - 1.2, ZL)], [0.1, 2, 3, 0.1, 0.1], 4).slice(0, -5)) + seg(P(2, YT, ZT), P(W - 2, YT, ZT)));

  // the cypresses, the tower, the house and its arcade
  const cypress = (x, y, h, r = 5) => {
    line(g, poly(hull([...ringAt(P, disc(x, y, 1.2), ZT), ...ringAt(P, disc(x, y, 1.2), ZT + 6)])), "");
    line(g, poly(hull([[r * 0.6, 4], [r, 11], [r * 0.8, h * 0.6], [r * 0.3, h * 0.92], [0.4, h]].flatMap(([q, z]) => ringAt(P, disc(x, y, q), ZT + z)))), "sil");
    line(g, seg(P(x, y, ZT + 10), P(x, y, ZT + h * 0.7)));
  };
  cypress(10, 22, 40); cypress(22, 14, 32, 4.4);
  box(34, 4, 56, 26, ZT, ZT + 52);
  for (const x of [40.5, 49.5]) arch(26, x, 2.6, ZT + 39, 5);
  for (const y of [10.5, 19.5]) paneX(56, y, 2.2, ZT + 39, 7);
  hip(31, 1, 59, 29, ZT + 53.6, 10, 14);
  box(56, 6, 108, 30, ZT, ZT + 30);
  for (const x of [64, 76, 88, 100]) pane(30, x, 2.4, ZT + 18.5, 7);
  paneX(108, 18, 2.6, ZT + 18, 8);
  hip(53, 3, 111, 33, ZT + 31.6, 11, 15);
  box(40, 26, 106, 37, ZT, ZT + 14);
  for (let k = 0; k < 5; k++) arch(37, 47 + k * 13, 4.2, ZT, 6);
  cypress(122, 24, 34);

  // the rows: a hedge of vine along the slope, its top in soft swells, posts under it
  const M = 44, ys = Array.from({ length: M + 1 }, (_, i) => Y0 + ((Y1 - Y0) * i) / M);
  const rows = Array.from({ length: N }, (_, k) => {
    const grp = mk("g", {}, g), x = RX(k);
    line(grp, seg(P(x + 6, Y0, slope(Y0)), P(x + 6, Y1, slope(Y1))), "nf lo dash");
    const post = line(grp, "", "nf");
    return { x, post, sil: line(grp, "", "sil"), top: line(grp, ""), wire: line(grp, ""), h: spring(REST[k]), last: NaN };
  });
  function draw(r, h) {
    if (h === r.last) return;
    r.last = h;
    const lo = 2.2 + h * 0.14, w = 2.6 + h * 0.06;
    const end = (y) => Math.min(1, Math.sqrt(Math.max(0, Math.min(y - Y0, Y1 - y)) / 4) * 0.35 + 0.65);
    const z = (y) => slope(y) + lo + (h - 0.12 * h) * end(y) + (0.5 + h * 0.07) * Math.abs(Math.sin(((y - Y0) / (Y1 - Y0)) * Math.PI * 7));
    const far = ys.map((y) => P(r.x - w, y, z(y))), near = ys.map((y) => P(r.x + w, y, z(y) - 0.4));
    r.sil.setAttribute("d", poly(fillet([P(r.x + w, Y0, slope(Y0) + lo), near[0], ...far, P(r.x - w, Y1, slope(Y1) + lo), P(r.x + w, Y1, slope(Y1) + lo)], [1.5, 2, ...far.map((_, i) => (i ? 0.3 : 2)), 1.5, 2], 3)));
    r.top.setAttribute("d", open(near.slice(2, -1)));
    r.wire.setAttribute("d", seg(P(r.x + w, Y0 + 3, slope(Y0 + 3) + lo + h * 0.4), P(r.x + w, Y1 - 3, slope(Y1 - 3) + lo + h * 0.4)));
    r.post.setAttribute("d", [0.02, 0.26, 0.5, 0.74, 0.98].map((t) => { const y = Y0 + (Y1 - Y0) * t; return seg(P(r.x + w * 0.6, y, slope(y)), P(r.x + w * 0.6, y, slope(y) + lo + 1)); }).join(""));
  }
  const B = register(stage, (dt) => { let m = false; for (const r of rows) { if (stepS(r.h, dt)) m = true; draw(r, r.h.x); } return m; });
  bag.add(B.unregister);

  function aim(p) {
    let wx = 0, act = FAV, n = 0;
    if (p) {
      let z = ZT / 2, w;
      for (let i = 0; i < 12; i++) { w = unproj(C, ...p, z); z = slope(Math.min(w[1], D)); } // the point on the bare slope
      wx = w[0];
      rows.forEach((r, k) => { if (Math.abs(r.x - wx) < Math.abs(rows[act].x - wx)) act = k; });
    }
    rows.forEach((r, k) => {
      const f = p ? Math.max(0.12, Math.exp(-(((k - act) / reach) ** 2))) : 0;
      if (f > 0.5) n++;
      r.h.t = REST[k] + (GROW - REST[k]) * f;
      r.sil.classList.toggle("hi", k === act);
    });
    read.textContent = p ? n + " rows" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "vineyardestate",
  means: "A villa above its vineyard: the rows of vines near the pointer grow tall, the farther ones less.",
  rules: [1, 3, 5, 6],
  range: [1.4, 3, 4.2],
  tour: [[106, 180], [160, 204], [228, 241], null],
  mount,
});
