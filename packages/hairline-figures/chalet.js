/**
 * Ski chalet: a timber storey on a stone base, under a low gable roof with
 * wide eaves, a planked balcony across the front and skis leaning by the
 * side wall. Eight openings have a pair of shutters. The pointer picks the
 * nearest one: its shutters swing back against the wall, and the others open
 * less the farther they are, and later. At rest most are shut, a few ajar, and
 * one pair stands open, bright. The slider is the stagger.
 *
 * The pattern: one of many on two faces; the hit is the nearest opening's
 * centre on the wall, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 66, Y = 44, ZB = 2, ZS = 20, ZR = 61, K = 0.42, FAV = 2, RESTA = [0, 0, 112, 16, 0, 0, 12, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-8, -6, 0], [X + 12, -6, 0], [X + 12, Y + 16, 0], [-8, Y + 16, 0], [X / 2, -8, ZR + 4], [X / 2, 14, ZR + 12]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const flat = (pts, r = 1) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const onY = (y) => (a, z) => [a, y, z], onX = (x) => (a, z) => [x, a, z];
  const rect = (f, a0, a1, z0, z1, r) => flat([f(a0, z0), f(a1, z0), f(a1, z1), f(a0, z1)], r);

  const xm = X / 2, e = -10, f = X + 10, a = -7, b = Y + 9, t = 3, at = (x) => ZR - K * Math.abs(x - xm);
  box(g, -8, -6, X + 12, Y + 16, 0, ZB, 6, 1.6);
  mk("path", { d: flat([[xm, a, ZR + t], [xm, b, ZR + t], [e, b, at(e) + t], [e, a, at(e) + t]]) }, g);
  // the stone base, with a few of its stones, and the door in it
  box(g, -1.5, -1.5, X + 1.5, Y + 1.5, ZB, ZS, 1.4, 1);
  const fy = onY(Y + 1.5), fx = onX(X + 1.5);
  const st = [[fy, 3, 10, 4], [fy, 26, 34, 7], [fx, 19, 24, 12]];
  mk("path", { class: "nf lo", d: st.map(([w, p, q, z]) => rect(w, p, q, z, z + 4, 1.8)).join("") }, g);
  mk("path", { d: rect(fy, 12, 22, ZB, 14.5) }, g);
  mk("path", { class: "nf lo", d: seg(P(17, Y + 1.5, ZB), P(17, Y + 1.5, 14.5)) }, g);
  // the timber storey and its boards
  const wall = [];
  for (const y of [0, Y]) for (const [x, z] of [[0, ZS], [X, ZS], [0, at(0)], [X, at(X)], [xm, ZR]]) wall.push(P(x, y, z));
  const h = hull(wall);
  mk("path", { class: "sil", d: poly(fillet(h, h.map(() => 1.4))) }, g);

  // the openings, far to near on each wall; shutters hang over them
  const wins = [[onY(Y), 7, 19, 24, 45], [onY(Y), 28, 38, 22, 49], [onY(Y), 47, 59, 24, 45], [onX(X), 26, 38, 23, 38], [onX(X), 6, 18, 23, 38], [onX(X + 1.5), 26, 36, 5.5, 14], [onX(X + 1.5), 7, 17, 5.5, 14], [fy, 43, 55, 4.5, 13.5]].map(([w, p, q, z0, z1], k) => {
    mk("path", { d: rect(w, p, q, z0, z1) }, g);
    mk("path", { class: "nf lo", d: seg(P(...w((p + q) / 2, z0)), P(...w((p + q) / 2, z1))) + seg(P(...w(p, (z0 + z1) / 2)), P(...w(q, (z0 + z1) / 2))) }, g);
    return { k, w, p, q, z0, z1, n: w(0, 0)[0] ? 0 : 1, mid: P(...w((p + q) / 2, (z0 + z1) / 2)), s: tween(RESTA[k]), last: NaN };
  });
  for (const i of wins) i.leaves = [0, 1].map(() => [mk("path", {}, g), mk("path", { class: "nf lo" }, g)]);
  // skis against the side wall
  for (const y of [41.5, 45]) mk("path", { d: flat([[X + 8, y - 1.2, ZB], [X + 8, y + 1.2, ZB], [X + 2.5, y + 1.2, 20], [X + 2, y, 23], [X + 2.5, y - 1.2, 20]], 1) }, g);

  // the balcony, boarded, over the base
  box(g, -1, Y, X + 1, Y + 8, ZS - 1.5, ZS + 4.6, 1, 1.2);
  let boards = seg(P(0, Y + 8, ZS + 0.3), P(X, Y + 8, ZS + 0.3));
  for (let x = 5; x < X; x += 7) boards += seg(P(x, Y + 8, ZS + 0.3), P(x, Y + 8, ZS + 4));
  mk("path", { class: "nf lo", d: boards }, g);
  // the roof, near slope and bargeboards in one
  mk("path", { class: "sil", d: flat([[xm, a, ZR + t], [f, a, at(f) + t], [f, a, at(f)], [f, b, at(f)], [xm, b, ZR], [e, b, at(e)], [e, b, at(e) + t], [xm, b, ZR + t]]) }, g);
  let tiles = open([P(f, a, at(f) + t), P(f, b, at(f) + t), P(xm, b, ZR + t)]);
  for (const k of [0.36, 0.7]) { const x = lerp(xm, f, k); tiles += seg(P(x, a + 1, at(x) + t), P(x, b - 1, at(x) + t)); }
  mk("path", { class: "nf lo", d: tiles }, g);
  box(g, xm + 7, 8, xm + 17, 18, at(xm + 12) + 1, ZR + 11, 1, 1);
  box(g, xm + 6, 7, xm + 18, 19, ZR + 11, ZR + 13.5, 1, 1);

  function draw(i, deg) {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), w = (i.q - i.p) / 2;
    i.leaves.forEach(([el, slat], n) => {
      const hinge = n ? i.q : i.p, dir = n ? -1 : 1;
      const pt = (r, z) => { const o = i.w(hinge + dir * r * c, z); o[i.n] += 0.6 + r * s; return o; };
      el.setAttribute("d", flat([pt(0, i.z0), pt(w, i.z0), pt(w, i.z1), pt(0, i.z1)], 0.6));
      let d = "";
      for (let z = i.z0 + 2.6; z < i.z1 - 1; z += 2.6) d += seg(P(...pt(1.2, z)), P(...pt(w - 1.2, z)));
      slat.setAttribute("d", d);
    });
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const i of wins) {
      const s = tval(i.s, now);
      if (s !== i.last) { draw(i, s); i.last = s; }
      if (!tdone(i.s, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 75;
    for (const i of wins) { const d = Math.hypot(i.mid[0] - sx, i.mid[1] - sy); if (d < bd) { bd = d; best = i.k; } }
    return best;
  }
  const far = (i, k) => Math.hypot(i.mid[0] - wins[k].mid[0], i.mid[1] - wins[k].mid[1]);
  const wide = (d) => lerp(168, 78, clamp(d / 130, 0, 1));
  let act = -2;
  function setActive(k) {
    if (k === act) return;
    const now = performance.now(), from = k >= 0 ? k : act;
    act = k;
    for (const i of wins) {
      tset(i.s, k < 0 ? RESTA[i.k] : wide(far(i, k)), now, from < 0 ? 0 : (far(i, from) / 40) * stag);
      for (const [el] of i.leaves) el.classList.toggle("hi", i.k === (k < 0 ? FAV : k));
    }
    read.textContent = k < 0 ? "rest" : wide(0) + "°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "chalet",
  means: "A ski chalet with eight pairs of shutters: the pair nearest the pointer swings right open, the others less the farther they are.",
  rules: [1, 2, 3, 5],
  range: [0, 50, 100],
  tour: [[140, 145], [215, 190], [290, 170], null],
  mount,
});
