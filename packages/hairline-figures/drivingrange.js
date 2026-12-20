/**
 * Driving range: two decks of bays at the back, a rounded green in front and
 * four ringed targets on it. A ball flies from the upper deck to the target
 * nearest the pointer, whose rings step up to meet it. At rest the ball hangs
 * over the middle target. The slider is how high the ball flies.
 *
 * The pattern: a tween for which target, a falloff for the rings; the hit is
 * on the green, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put, register, rings, rrect, solid, spring, stepS, unproj, disposer,
} = HL;

const S = 2, TEE = [-43, -3, 27], FAV = 1;
const TARGETS = [[-8, -26, 13, 95], [20, 14, 20, 140], [46, -24, 15, 185], [-14, 30, 12, 90]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-72, -52, 50], [-72, 52, -6], [74, -52, -6], [66, 46, -6], [10, 0, 72]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, c] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, c, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0, n = 24) => { const at = (R) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p); put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1)); return s; };
  const face = (p, pts, cls = "") => mk("path", { class: cls, d: poly(pts.map((q) => P(...q))) }, p);
  const line = (p, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, p);
  // a limb: the hull of round joints [x, y, z, r]
  const limb = (js) => poly(hull(js.flatMap(([x, y, z, r]) => { const [a, b] = P(x, y, z); return Array.from({ length: 14 }, (_, i) => [a + r * S * Math.cos(i * 0.4488), b + r * S * Math.sin(i * 0.4488)]); })));
  put(solid(g), prism(P, front, rrect(-72, -52, 76, 52, 20, 16), rrect(-70.4, -50.4, 74.4, 50.4, 18.4, 16), -6, 0));
  // the side net on its poles, along the far edge of the green
  const px = [-40, -14, 12, 38, 62], top = (x) => 44 - (x + 40) * 0.16;
  for (let i = 0; i < 4; i++) {
    const a = px[i], b = px[i + 1];
    face(g, [[a, -46, 0], [b, -46, 0], [b, -46, top(b)], [a, -46, top(a)]], "lo");
    for (let k = 1; k < 4; k++) { line(g, [[lerp(a, b, k / 4), -46, 0], [lerp(a, b, k / 4), -46, top(lerp(a, b, k / 4))]]); line(g, [[a, -46, (top(a) * k) / 4], [b, -46, (top(b) * k) / 4]]); }
  }
  for (const x of px) mk("path", { class: "sil", d: limb([[x, -46, 0, 0.8], [x, -46, top(x) + 2, 0.8]]) }, g);
  // the two decks: back wall, floor, golfers on their mats, then the bay walls, far to near
  const golfer = (x, y, z) => {
    for (const j of [[[x, y - 2, z, 0.9], [x - 0.5, y - 1, z + 6, 1.2]], [[x, y + 2, z, 0.9], [x - 0.5, y + 1, z + 6, 1.2]], [[x - 0.5, y, z + 6, 1.7], [x + 0.6, y, z + 11, 1.8]], [[x + 1, y - 1, z + 11, 0.8], [x + 2.6, y - 3.4, z + 14, 0.8]], [[x + 2.6, y - 3.4, z + 14, 0.35], [x - 1, y - 8, z + 12, 0.35]], [[x + 0.8, y, z + 14.2, 1.7]]])
      mk("path", { class: "sil", d: limb(j) }, g);
  };
  for (const z of [0, 23]) {
    box(g, -68, -45, -42, 45, z, z + 2, 1, 0.8);
    face(g, [[-66, -44, z + 2], [-66, 44, z + 2], [-66, 44, z + 23], [-66, -44, z + 23]]);
    for (let i = 0; i <= 5; i++) {
      const y = -44 + i * 17.6;
      box(g, -66, y - 0.9, i % 5 ? -50 : -44, y + 0.9, z + 2, i % 5 ? z + 13 : z + 23, 0.6, 0.4);
      if (i < 5) {
        const m = y + 8.8;
        face(g, [[-54, m - 5, z + 2], [-44, m - 5, z + 2], [-44, m + 5, z + 2], [-54, m + 5, z + 2]], "lo");
        if ((z && i === 2) || (!z && (i === 0 || i === 3))) golfer(-45, m, z + 2);
      }
    }
  }
  box(g, -71, -48, -41, 48, 46, 50, 1.6, 1.2);

  const order = TARGETS.map(([x, y, r, m], k) => ({ k, x, y, r, m, up: spring(0), drawn: NaN })).sort((a, b) => a.x + a.y - b.x - b.y);
  for (const t of order) {
    const p = mk("g", {}, g);
    t.tier = [1, 0.68, 0.36].map(() => solid(p));
    t.pole = mk("path", { class: "sil" }, p);
    t.flag = mk("path", { class: "sil" }, p);
  }
  const arc = mk("path", { class: "nf sil" }, g), ball = mk("path", { class: "sil" }, g);
  let over = null, amt = value, lastBall = "", sel = order.find((t) => t.k === FAV);
  const bx = spring(sel.x), by = spring(sel.y), bz = spring(value), bh = spring(22);
  function drawTarget(t) {
    const h = t.up.x;
    if (Math.abs(h - t.drawn) < 0.01) return;
    t.drawn = h;
    const at = (r) => circ(r, 44).map((q) => ({ ...q, u: q.u + t.x, v: q.v + t.y }));
    [1, 0.68, 0.36].forEach((f, i) => put(t.tier[i], prism(P, front, at(t.r * f), at(t.r * f - 1), i * h, (i + 1) * h)));
    const z = 3 * h;
    t.pole.setAttribute("d", limb([[t.x, t.y, z, 0.45], [t.x, t.y, z + 15, 0.45]]));
    t.flag.setAttribute("d", poly([P(t.x, t.y, z + 15), P(t.x + 7, t.y - 2, z + 12.4), P(t.x, t.y, z + 9.5)]));
  }
  function drawBall() {
    const key = [bx.x, by.x, bz.x, bh.x].map((v) => v.toFixed(2)).join();
    if (key === lastBall) return;
    lastBall = key;
    const at = (t) => [lerp(TEE[0], bx.x, t), lerp(TEE[1], by.x, t), lerp(TEE[2], bh.x, t) + 4 * 34 * bz.x * t * (1 - t)], pts = [];
    for (let i = 0; i <= 30; i++) pts.push(P(...at((i / 30) * 0.97)));
    arc.setAttribute("d", open(pts));
    ball.setAttribute("d", limb([[...at(1), 2.3]]));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const t of order) { if (stepS(t.up, dt)) m = true; drawTarget(t); }
    for (const s of [bx, by, bz, bh]) if (stepS(s, dt)) m = true;
    drawBall();
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    sel = order.find((t) => t.k === FAV);
    if (over) for (const t of order) if (Math.hypot(over[0] - t.x, over[1] - t.y) - t.r < Math.hypot(over[0] - sel.x, over[1] - sel.y) - sel.r) sel = t;
    for (const t of order) {
      const d = Math.hypot(t.x - sel.x, t.y - sel.y);
      t.up.t = over ? 0.6 + 5.4 * Math.exp(-((d / 30) ** 2)) : t === sel ? 1.8 : 0.8;
      for (const s of t.tier) s.sil.classList.toggle("hi", t === sel);
    }
    bx.t = sel.x; by.t = sel.y; bz.t = amt; bh.t = 18 + 3 * sel.up.t;
    read.textContent = over ? sel.m + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x < -80 || x > 96 || Math.abs(y) > 72 ? null : [x, y]; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amt = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "drivingrange",
  means: "A two-deck driving range: the ball flies from the upper bay to the target nearest the pointer, whose rings step up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[298, 221], [136, 216], [207, 229], null],
  mount,
});
