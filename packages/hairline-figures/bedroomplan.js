/**
 * Bedroom cutaway: two walls of a room with a double bed, a night table with
 * its lamp, and a tall wardrobe. The wardrobe has two doors on two tracks:
 * the one under the pointer slides across behind or before the other, and
 * shows its half, coats on a rail on the left, shelves on the right. At rest
 * the left door stands a little open. The slider is how quickly they slide.
 *
 * The pattern: a discrete choice (which door) with a continuous opening, one
 * spring per door; the hit is on the wardrobe's front plane.
 */
const {
  Cam, clamp, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: a box, an L-shaped solid, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // an L in plan, its outer corner at (x0, y0), both arms t thick
  const ell = (p, x0, y0, x1, y1, t, z0, z1, b = 0.9) => {
    const s = solid(p), i = t - b;
    const c = [P(x1 - b, y0 + b, z1), P(x1 - b, y0 + i, z1), P(x0 + i, y0 + i, z1), P(x0 + i, y1 - b, z1), P(x0 + b, y1 - b, z1)];
    put(s, {
      sil: poly(soft([P(x0, y0, z1), P(x1, y0, z1), P(x1, y0, z0), P(x1, y0 + t, z0), P(x0 + t, y0 + t, z0), P(x0 + t, y1, z0), P(x0, y1, z0), P(x0, y1, z1)], 2.4)),
      crease: open(fillet(c, [0, 2, 2, 2, 0], 3)),
    });
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // an opening in the wall y = y, its far edge d behind the face
  const hole = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const walls = ell(g, -T, -T, W, D, T, 0, H);
  // the world x under a screen point, on the wall plane y = y
  const wallX = (p, y) => (p[0] - C.ox) / C.S / Math.SQRT1_2 + y;
  return { C, P, front, g, soft, line, box, ell, fy, fx, top, hole, walls, wallX };
}

const W = 106, D = 100, H = 62, X0 = 22, X1 = 102, MID = 62, F = 20, ZT = 54, MAX = 35, REST = [15, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, box, fy, fx, hole, soft, wallX } = kit(svg, 1.98, W, D, H);

  // a picture over the bed
  line(g, fx(0, 50, 37, 78, 53), "");
  line(g, fx(0, 53, 40, 75, 50));

  box(g, X0, 0, X1, F, 0, ZT, 1.8, 1.1);
  hole(g, F, X0 + 3, 4, MID - 1, ZT - 4, 14);
  hole(g, F, MID + 1, 4, X1 - 3, ZT - 4, 14);
  // coats on the rail, far to near, each hanging square to it
  line(g, seg(P(X0 + 10, 10, 41), P(50, 10, 41)), "nf");
  [20, 11, 15, 22, 13].forEach((z, i) => {
    const x = 27.5 + i * 4.3, q = [[10, 38.5], [5, 34.5], [4.6, z], [15.4, z], [15, 34.5]];
    line(g, poly(soft(q.map(([y, h]) => P(x, y, h)), 2)), "");
  });
  // shelves, and what is folded on them
  for (const z of [4, 19, 34]) {
    if (z > 4) line(g, fy(F, MID + 1, z - 1.4, X1 - 3, z, 0.4), "");
    if (z > 4) line(g, seg(P(MID + 11, F - 10, z), P(X1 - 13, F - 10, z)));
    box(g, MID + 3, 10, MID + 14, 18, z, z + 3.2, 1, 0.6);
    box(g, MID + 3, 10, MID + 14, 18, z + 3.2, z + 6.4, 1, 0.6);
    if (z !== 19) box(g, MID + 17, 11, MID + 27, 18, z, z + 4, 1, 0.6);
  }

  // the two doors, the right one on the back track
  const O = P(0, 0, 0);
  const doors = [[MID - 0.5, X1 - 1.5, F, 1], [X0 + 1.5, MID + 0.5, F + 1.8, 0]].map(([a, b, y, i]) => {
    const el = mk("g", {}, g), s = box(el, a, y, b, y + 1.6, 2, ZT - 2, 0.8, 0.5);
    line(el, fy(y + 1.6, a + 3, 5, b - 3, ZT - 5, 0.8));
    const hx = i ? b - 6 : a + 6;
    line(el, seg(P(hx, y + 1.6, 24), P(hx, y + 1.6, 33)), "nf");
    return { el, s, i, sp: spring(REST[i]), last: NaN };
  }).sort((p, q) => p.i - q.i);

  // the night table and its lamp
  box(g, 0, 24, 13, 37, 0, 15, 1.4, 0.9);
  line(g, fx(13, 25.5, 8, 35.5, 13));
  line(g, seg(P(6, 30.5, 15), P(6, 30.5, 22)), "nf sil");
  const up = disc(6, 30.5, 3, 24), lo = disc(6, 30.5, 5.6, 24);
  line(g, poly(hull(ringAt(P, lo, 21).concat(ringAt(P, up, 29)))), "sil");
  line(g, poly(ringAt(P, disc(6, 30.5, 2.2, 24), 29)));

  // the bed: headboard, base, mattress, pillows, and the duvet turned down
  box(g, 0, 39, 4, 90, 0, 29, 1.8, 0.9);
  box(g, 4, 41, 78, 88, 2, 8, 2, 0.8);
  box(g, 4, 41.6, 77, 87.4, 8, 15, 4, 1.4);
  box(g, 6, 44, 19, 63, 15, 19, 4, 1.6);
  box(g, 6, 66, 19, 85, 15, 19, 4, 1.6);
  box(g, 25, 40.6, 78.4, 88.4, 7, 17, 3.6, 1.4);
  line(g, open([P(33, 42, 17), P(33, 88.4, 17), P(33, 88.4, 8)]));

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  for (const d of doors) Object.assign(d.sp, opt(value));
  const B = register(stage, (dt) => {
    let m = false;
    for (const d of doors) {
      if (stepS(d.sp, dt)) m = true;
      if (d.sp.x === d.last) continue;
      const q = P((d.last = d.sp.x) * (d.i ? -1 : 1), 0, 0);
      d.el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const x = p && wallX(p, F), on = p ? (x < MID ? 0 : 1) : 0;
    // full over the middle of its half, less towards the wardrobe's ends and beyond
    const far = p ? Math.max(0, Math.abs(x - (on ? 82 : 42)) - 12) : 0;
    for (const d of doors) {
      d.sp.t = p ? (d.i === on ? clamp(MAX - far * 0.9, 8, MAX) : 0) : REST[d.i];
      d.s.sil.classList.toggle("hi", d.i === on);
    }
    read.textContent = p ? Math.round(doors[on].sp.t * 2.5) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { for (const d of doors) Object.assign(d.sp, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "bedroomplan",
  means: "A bedroom cut open: the wardrobe door under the pointer slides across and shows the coats or the shelves behind it.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[283, 166], [225, 140], [308, 230], null],
  mount,
});
