/**
 * Social media feed: a phone standing on a low foot, three posts down its
 * screen, each a card with an avatar, a picture and a heart standing on its
 * corner. The pointer picks a post: its card comes out of the screen and its
 * heart swells and rises, and the other posts come out a little, staggered
 * from it. At rest the middle post is already half out, bright. The slider
 * is the stagger.
 *
 * The pattern: one of many on a face (lockers); the hit is read on the
 * screen's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 62, H = 122, D = 9, Z0 = 5, M = 5, N = 3, CH = 32, GAP = 3, FAV = 1, OUT = 34, REST = [5, 14, 3], LIKES = ["1.2k", "3.4k", "860"];
const zOf = (k) => Z0 + H - 14 - (k + 1) * CH - k * GAP;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-6, -8, 0], [W + 8, 0, 0], [W, D + OUT, 30], [0, D + OUT, zOf(2)], [0, 0, Z0 + H], [W + 10, D, 90]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const on = (y) => (q) => P(q.u, y, q.v);
  const ring = (x, y, z, r) => poly(circ(r, 18).map((q) => P(x + q.u, y, z + q.v)));

  // the foot and the phone: round its corners on the face, as a phone has
  { const [r, i] = rings(-5, -9, W + 5, D + 11, 6, 1.4); put(solid(g), prism(P, front, r, i, 0, Z0)); }
  const face = rrect(0, Z0, W, Z0 + H, 8, 8), body = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull([...face.map(on(0)), ...face.map(on(D))])) }, body);
  mk("path", { class: "nf lo", d: poly(rrect(1, Z0 + 1, W - 1, Z0 + H - 1, 7, 8).map(on(D))) + poly(rrect(3, Z0 + 3, W - 3, Z0 + H - 3, 5.5, 8).map(on(D))) + poly(rrect(W / 2 - 9, Z0 + H - 9, W / 2 + 9, Z0 + H - 5.4, 1.8, 5).map(on(D))) }, body);

  // half a heart is convex, so a solid heart is two hulls and its face
  const half = [];
  for (let i = 0; i <= 18; i++) { const t = (i / 18) * Math.PI; half.push([16 * Math.sin(t) ** 3 / 16, (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 16]); }

  const posts = [];
  for (let k = N - 1; k >= 0; k--) {
    const el = solid(g), p = { el, z: zOf(k), s: tween(REST[k]), last: NaN };
    p.marks = mk("path", { class: "nf lo" }, el.g);
    p.hl = mk("path", { class: "sil" }, el.g); p.hr = mk("path", { class: "sil" }, el.g);
    p.hf = mk("path", { class: "lo" }, el.g);
    posts[k] = p;
  }

  function draw(p, s, k) {
    const y = D + s, x0 = M, x1 = W - M, z = p.z;
    const c = rrect(x0, z, x1, z + CH, 2.6, 5), i = rrect(x0 + 1, z + 1, x1 - 1, z + CH - 1, 1.8, 5);
    const yb = Math.max(D, y - 5);
    p.el.sil.setAttribute("d", poly(hull([...c.map(on(yb)), ...c.map(on(y))])));
    p.el.cr.setAttribute("d", poly(i.map(on(y))));
    const pic = [x0 + 4, z + 4, x1 - 4, z + CH - 11], pk = [[[0, 4], [12, 12], [19, 6], [28, 14], [44, 3]], [[0, 3], [9, 9], [20, 14], [30, 6], [44, 10]], [[0, 10], [14, 5], [24, 11], [34, 4], [44, 8]]][k];
    p.marks.setAttribute("d", ring(x0 + 7, y, z + CH - 6, 3) + seg(P(x0 + 13, y, z + CH - 4.6), P(x0 + 31, y, z + CH - 4.6)) + seg(P(x0 + 13, y, z + CH - 7.6), P(x0 + 24, y, z + CH - 7.6))
      + poly(rrect(...pic, 1.6, 3).map(on(y))) + open(pk.map(([u, v]) => P(pic[0] + u, y, pic[1] + v))) + ring(pic[0] + (k === 1 ? 35 : 9), y, pic[3] - 3.4, 1.9));
    // the heart stands on the card's corner, and swells as the card comes out
    const f = clamp(s / OUT, 0, 1), R = 7.5 + 6.5 * f, hx = x1 - 2, hz = z + 5 + 10 * f, pt = (u, v, yy, m) => P(hx + u * R * m, yy, hz + v * R * m);
    const side = (d) => poly(hull([...half.map(([u, v]) => pt(d * u, v, y, 1)), ...half.map(([u, v]) => pt(d * u, v, y + 4, 1))]));
    p.hl.setAttribute("d", side(-1)); p.hr.setAttribute("d", side(1));
    p.hf.setAttribute("d", poly([...half, ...half.slice(1, -1).reverse().map(([u, v]) => [-u, v])].map(([u, v]) => pt(u, v, y + 4, 0.86))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    posts.forEach((p, k) => { const s = tval(p.s, now); if (s !== p.last) { draw(p, s, k); p.last = s; } if (!tdone(p.s, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  /** The post under the point, read on the screen's plane (y = D), which never moves. */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c, z = (Y * C.k - (sy - C.oy) / C.S) / Math.sqrt(1 - C.k * C.k);
    if (x < -26 || x > W + 8 || z < Z0 - 12 || z > Z0 + H) return -1;
    return clamp(Math.floor((zOf(0) + CH - z) / (CH + GAP)), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    posts.forEach((p, k) => {
      const d = Math.abs(k - a), hi = k === (a < 0 ? FAV : a);
      tset(p.s, a < 0 ? REST[k] : d === 0 ? OUT : d === 1 ? 7 : 2, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      for (const e of [p.el.sil, p.hl, p.hr]) e.classList.toggle("hi", hi);
    });
    read.textContent = a < 0 ? "rest" : LIKES[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "socialfeed",
  means: "A phone with three posts on its feed: the post under the pointer comes out of the screen and its heart swells.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[210, 100], [210, 158], [210, 215], null],
  mount,
});
