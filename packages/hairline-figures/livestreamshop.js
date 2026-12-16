/**
 * Live shopping: a giant phone stands on a slab with a presenter on its screen,
 * and a shop counter with a striped awning comes out through the glass. The
 * pointer draws the counter further out and the goods slide along it, the
 * chosen one first and furthest. At rest the goods wait at uneven depths, the
 * bag bright. The slider is how far the counter comes out.
 *
 * The pattern: one row, picked by resting screen x, staggered by distance.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The builders: boxes, rounds, extrusions, marks on a face. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1);
  const box = (p, ...a) => { const s = solid(p); put(s, boxD(...a)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const shell = (pts, r = 1.2) => { const h = hull(pts); return poly(fillet(h, Array(h.length).fill(r), 3)); };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  return { P, front, line, boxD, box, cyl, shell, fy, fx, top };
}

const ITEMS = [{ x: 18, y: 25, n: 48 }, { x: 39, y: 18, n: 126 }, { x: 60, y: 24, n: 73 }], F = 7, TOP = 27, DEEP = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.42);
  fit(C, [[0, 0, 122], [78, 0, 122], [-10, 78, -5], [92, 78, -5], [92, -8, -5]], 200, 164);
  const { P, line, boxD, box, cyl, shell, fy } = kit(C), g = mk("g", {}, svg);
  box(g, -10, -8, 92, 78, -5, 0, 6, 1.6);

  // the phone, its screen and the presenter
  const outline = (y, i, r) => rrect(i, i, 78 - i, 122 - i, r, 8).map((q) => P(q.u, y, q.v));
  line(g, poly(hull(outline(0, 0, 11).concat(outline(F, 0, 11)))), "sil");
  line(g, poly(outline(F, 1.4, 10)));
  line(g, poly(outline(F, 5, 7)), "");
  line(g, fy(F, 31, 112, 47, 114.6, 1.5), "lo");
  const flat = (cx, cz, rx, rz, a0 = 0, a1 = 360) => Array.from({ length: 33 }, (_, k) => { const a = (a0 + (a1 - a0) * k / 32) * Math.PI / 180; return P(cx + rx * Math.cos(a), F, cz + rz * Math.sin(a)); });
  line(g, open([P(20, F, 28), ...flat(39, 41, 19, 14, 180, 0), P(58, F, 28)]), "");
  line(g, open(flat(39, 55, 5, 5, 200, 340)));
  line(g, poly(flat(39, 66, 11.4, 12.4)), "");
  line(g, poly(flat(39, 64.4, 8, 9)), "");
  line(g, open(flat(39, 64, 3.8, 4, 210, 330)));
  for (const [z, l] of [[58, 8], [52, 6]]) line(g, seg(P(62, F, z), P(62 + l, F, z)));

  // the counter, then the goods standing on it
  const body = solid(g), slats = line(g, ""), slab = solid(g);
  const goods = ITEMS.map((it) => ({ ...it, g: mk("g", {}, g), sx: P(it.x, it.y, TOP + 8)[0], t: tween(it.y) }));
  const [a, b, c] = goods;
  a.s = box(a.g, 11, -5, 25, 5, TOP, TOP + 18, 1, 0.8);
  line(a.g, open(Array.from({ length: 17 }, (_, k) => { const u = k / 16 * Math.PI; return P(18 - 3.8 * Math.cos(u), 0, TOP + 18 + 7 * Math.sin(u)); })), "nf sil");
  b.s = cyl(b.g, 39, 0, 6, TOP, TOP + 15, 1);
  cyl(b.g, 39, 0, 2.2, TOP + 15, TOP + 18, 0);
  cyl(b.g, 39, 0, 3.4, TOP + 18, TOP + 22, 0.7);
  line(b.g, open(Array.from({ length: 13 }, (_, k) => { const u = (-40 + k / 12 * 170) * Math.PI / 180; return P(39 + 6 * Math.cos(u), 6 * Math.sin(u), TOP + 5); })));
  c.s = box(c.g, 52, -6, 68, 6, TOP, TOP + 8, 1, 0.8);
  box(c.g, 51, -7, 69, 7, TOP + 8, TOP + 12, 1.2, 0.9);
  line(c.g, seg(P(60, 7, TOP + 9), P(60, 7, TOP + 11)) + seg(P(60, 6, TOP + 1), P(60, 6, TOP + 7)) + seg(P(60, -6, TOP + 12), P(60, 6, TOP + 12)));

  // the awning over the glass
  line(g, shell([P(2, F, 109), P(76, F, 109), P(2, 21, 101), P(76, 21, 101), P(2, 21, 96), P(76, 21, 96)], 1.6), "sil");
  line(g, seg(P(3, 21, 101), P(75.4, 21, 101)));
  for (let k = 1; k < 7; k++) { const x = 2 + k * 74 / 7; line(g, open([P(x, F, 108.4), P(x, 21, 101), P(x, 21, 96.6)]), k % 2 ? "nf" : "nf lo"); }

  const deep = tween(DEEP);
  let last = NaN;
  function draw(now) {
    const d = tval(deep, now);
    if (d !== last) {
      last = d;
      put(body, boxD(8, F, 70, F + d, 0, TOP - 3, 2, 1));
      put(slab, boxD(5, F, 73, F + d + 3, TOP - 3, TOP, 2, 1));
      slats.setAttribute("d", [18, 28.5, 39, 49.5, 60].map((x) => seg(P(x, F + d, 3), P(x, F + d, TOP - 6))).join(""));
    }
    for (const it of goods) {
      const y = tval(it.t, now);
      if (y === it.last) continue;
      it.last = y;
      const o = P(0, 0, 0), p = P(0, y, 0);
      it.g.setAttribute("transform", `translate(${(p[0] - o[0]).toFixed(2)} ${(p[1] - o[1]).toFixed(2)})`);
    }
  }
  const B = register(stage, (dt, now) => { draw(now); return !tdone(deep, now) || goods.some((it) => !tdone(it.t, now)); });
  bag.add(B.unregister);

  function aim(p) {
    const now = performance.now();
    let k = -1;
    if (p) goods.forEach((it, i) => { if (k < 0 || Math.abs(p[0] - it.sx) < Math.abs(p[0] - goods[k].sx)) k = i; });
    tset(deep, DEEP + (p ? reach : 0), now, 0);
    goods.forEach((it, i) => {
      const far = Math.abs(i - k);
      tset(it.t, p ? F + DEEP + reach - 6 - far * reach * 0.42 : it.y, now, p ? far * 50 : 0);
      it.s.sil.classList.toggle("hi", i === (p ? k : 0));
    });
    read.textContent = p ? goods[k].n + " sold" : "rest";
    B.wake();
  }
  draw(performance.now());
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "livestreamshop",
  means: "Live shopping: the counter comes further out of the phone and the goods slide forward, the one under the pointer first.",
  rules: [1, 2, 4, 5],
  range: [14, 30, 34],
  tour: [[185, 170], [215, 170], [235, 190], null],
  mount,
});
