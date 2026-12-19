/**
 * Stilt house: a gabled house with a porch, on a deck carried by twelve
 * stilts with crossed braces, standing in shallow water, with a stair down
 * along its front. The pointer's height is the deck's: the house rides up and
 * the stilts and the stair grow under it on one spring. At rest it stands
 * mid-height, its door bright. The slider is how high the stilts may go.
 *
 * The pattern: a continuous level (terrain's spring, on one height); the hit is
 * the pointer's height on the drawing's fixed frame, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 58, Y = 42, XS = [3, 20.3, 37.7, 55], YS = [3, 21, 39], LOW = 9, TOP = 38, REST = 22, ZB = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lim = value;
  const C = Cam(45, 0.5, 2.62);
  fit(C, [[-8, -8, 0], [66, -8, 0], [66, 58, 0], [-8, 58, 0], [4, 20, TOP + 43], [50, 20, TOP + 40]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), kz = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const box = (par, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const round = (pts, r = 1.6) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  const fy = (y, x0, x1, z0, z1) => round([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]]);
  const fx = (x, y0, y1, z0, z1) => round([[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]]);

  // the water: a low plate with a ring round the stilts and a few ripples
  box(g, -8, -8, 66, 58, 0, ZB, 9, 1.4);
  mk("path", { class: "nf lo", d: [[0, 55, 18], [26, 54.5, 44], [62, 8, 24, 1], [61.5, 32, 48, 1]].map(([a, b, c, v]) => (v ? seg(P(a, b, ZB), P(a, c, ZB)) : seg(P(a, b, ZB), P(c, b, ZB)))).join("") }, g);

  // the stilts, from the far corner, with the braces of the two near rows over them
  const posts = [];
  for (const x of XS) for (const y of YS) posts.push({ x, y });
  posts.sort((a, b) => a.x + a.y - b.x - b.y);
  const at = (o) => circ(1.5, 12).map((q) => ({ ...q, u: q.u + o.x, v: q.v + o.y }));
  const back = mk("path", { class: "nf lo" }, g);
  for (const o of posts) { o.ring = at(o); o.s = mk("path", { class: "sil" }, g); }
  const brace = mk("path", { class: "nf" }, g);

  // the house on its deck: one group that rides at the stilts' height
  const up = mk("g", {}, g);
  const deck = box(up, 0, 0, X, Y, 0, 2.6, 1, 1);
  const hx = 42, y0 = 5, y1 = 37, ym = 21, ze = 18, zr = 36, o = 2.6, t = 2.2, a = 2 - o, b = hx + o;
  mk("path", { class: "sil", d: poly(hull([[2, y1, 2.6], [hx, y1, 2.6], [hx, y0, 2.6], [hx, y0, ze], [hx, ym, zr - 1], [hx, y1, ze], [2, y1, ze]].map((p) => P(...p)))) }, up);
  mk("path", { class: "nf lo", d: fy(y1, 8, 18, 8, 15) + seg(P(13, y1, 8), P(13, y1, 15)) + fy(y1, 25, 35, 8, 15) + seg(P(30, y1, 8), P(30, y1, 15)) + fx(hx, 9, 16, 8, 15) + fx(hx, 18, 24, 21, 27) }, up);
  const door = mk("path", { class: "nf", d: fx(hx, 23, 31, 2.6, 15.5) }, up);
  const roof = mk("g", {}, up);
  const rs = mk("path", { class: "sil", d: round([[a, ym, zr + t], [a, y1 + o, ze - 1.5], [a, y1 + o, ze - 1.5 - t], [b, y1 + o, ze - 1.5 - t], [b, ym, zr - 0.6], [b, y0 - o, ze - 1.5 - t], [b, y0 - o, ze - 1.5], [b, ym, zr + t]], 1.2) }, roof);
  mk("path", { class: "nf lo", d: open([P(a, y1 + o, ze - 1.5), P(b, y1 + o, ze - 1.5), P(b, ym, zr + t)]) + [0.36, 0.68].map((k) => seg(P(a + 1, lerp(ym, y1 + o, k), lerp(zr + t, ze - 1.5, k)), P(b - 0.5, lerp(ym, y1 + o, k), lerp(zr + t, ze - 1.5, k)))).join("") }, roof);
  box(roof, 9, 22, 14, 27, 30, 42, 0.8, 0.8);
  // the porch rail round the deck's open end
  const rail = (p, q, n) => { let d = seg(P(...p, 9), P(...q, 9)); for (let i = 0; i <= n; i++) { const u = [lerp(p[0], q[0], i / n), lerp(p[1], q[1], i / n)]; d += seg(P(...u, 2.6), P(...u, 9)); } return d; };
  mk("path", { class: "nf", d: rail([X - 1, 1], [X - 1, Y - 1], 6) + rail([X - 1, Y - 1], [46, Y - 1], 2) }, up);

  // the stair: two strings down the front, with a tread every 3 units of height
  const stair = mk("path", {}, g), treads = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST);
  let last = NaN;
  function draw(h) {
    if (Math.abs(h - last) < 0.01) return;
    last = h;
    const z = ZB + h;
    up.setAttribute("transform", `translate(0 ${(-z * kz).toFixed(2)})`);
    for (const q of posts) q.s.setAttribute("d", poly(hull(ringAt(P, q.ring, ZB).concat(ringAt(P, q.ring, z + 0.5)))));
    let d = "", e = "";
    for (let i = 0; i < 3; i++) d += seg(P(XS[i], 40.5, ZB + 1), P(XS[i + 1], 40.5, z)) + seg(P(XS[i + 1], 40.5, ZB + 1), P(XS[i], 40.5, z));
    for (let i = 0; i < 2; i++) d += seg(P(56.5, YS[i], ZB + 1), P(56.5, YS[i + 1], z)) + seg(P(56.5, YS[i + 1], ZB + 1), P(56.5, YS[i], z));
    brace.setAttribute("d", d);
    back.setAttribute("d", seg(P(3, 3, ZB + 1), P(55, 3, z)));
    const xt = 7, ya = Y + 1, yb = Y + 8, zt = z + 2.6, foot = xt + (h + 2.6) * 1.05;
    stair.setAttribute("d", round([[xt, ya, zt], [xt, yb, zt], [xt, yb, zt - 3], [foot - 3.2, yb, ZB], [foot, yb, ZB], [foot, ya, ZB]], 0.8));
    e = seg(P(foot, yb, ZB), P(xt, yb, zt));
    for (let k = 3; k < h + 2; k += 3) e += seg(P(xt + k * 1.05, ya, zt - k), P(xt + k * 1.05, yb, zt - k));
    treads.setAttribute("d", e);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let over = null;
  function aim() {
    sp.t = over === null ? REST : lerp(LOW, lim, over);
    door.classList.toggle("hi", over === null);
    deck.sil.classList.toggle("hi", over !== null);
    rs.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : (sp.t / 8).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => { over = x < 60 || x > 340 ? null : clamp((250 - y) / 170, 0, 1); aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  aim();
  return { set: (v) => { lim = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "stilthouse",
  means: "A gabled house on braced stilts over water: the stilts and the stair grow until its deck is as high as the pointer.",
  rules: [1, 3, 5, 8],
  range: [28, 34, 38],
  tour: [[200, 90], [230, 245], [170, 130], null],
  mount,
});
