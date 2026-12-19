/**
 * Bathroom layout: the corner of a bathroom, cut open. A tub along one wall
 * with a shower over it, a washbasin under a round mirror, a toilet against
 * the other wall. The glass shower screen is hinged on the wall at the end of
 * the tub, a towel on its rail: it swings out over the floor to face the
 * pointer, and the running water shuts off as it opens. A dashed arc on the
 * floor shows its sweep. The slider is how quickly it follows.
 *
 * The pattern: a continuous angle (one spring), read round the hinge on a
 * fixed plane.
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

const N = 100, H = 66, TX = 64, TY = 30, TZ = 19, L = 49, ZT = 62, HX = 2, HY = TY - 1.5, REST = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, soft, line, box, fy, fx, top } = kit(svg, 2.02, N, N, H);

  // the shower's riser and head, on the wall over the tub
  line(g, open(fillet([P(1, 15, TZ + 8), P(1, 15, H - 8), P(13, 15, H - 8), P(13, 15, H - 11)], [0, 4, 4, 0], 4)), "nf sil");
  put(solid(g), prism(P, front, disc(13, 15, 4.6), disc(13, 15, 3.8), H - 12.4, H - 11));

  // the tub: its rim, the hollow and the water line on the far side
  box(g, 0, 0, TX, TY, 0, TZ, 3, 1.1);
  line(g, top(TZ, 5, 5, TX - 5, TY - 5, 8), "");
  line(g, open(ringAt(P, run(rrect(7, 7, TX - 7, TY - 7, 7, 6), (q) => !front(q)), TZ - 3)));
  line(g, open(fillet([P(TX - 2.4, 15, TZ), P(TX - 2.4, 15, TZ + 7), P(TX - 9, 15, TZ + 7), P(TX - 9, 15, TZ + 4.6)], [0, 3, 3, 0], 4)), "nf sil");

  // the water, shut off as the screen opens
  const rain = [[9.5, 15], [11, 11.5], [11, 18.5], [14, 12.5], [14, 17.5], [16.5, 15]].map(([x, y]) => ({ x, y, el: line(g, "", "nf sil") }));

  // the basin on its cabinet, the round mirror above
  line(g, poly(circ(10, 40).map((q) => P(83 + q.v, 0, 46 + q.u))), "sil");
  line(g, poly(circ(8.6, 40).map((q) => P(83 + q.v, 0, 46 + q.u))));
  box(g, 70, 0, 97, 19, 5, 24, 1.8, 1);
  line(g, fy(19, 72, 7, 83, 20.5) + fy(19, 84.2, 7, 95, 20.5));
  line(g, poly(ringAt(P, rrect(74, 5.5, 93, 16.5, 5.4, 8), 24)), "");
  line(g, open(fillet([P(83.5, 2.6, 24), P(83.5, 2.6, 31), P(83.5, 9, 31), P(83.5, 9, 28.6)], [0, 3, 3, 0], 4)), "nf sil");

  // the mat, and the screen's sweep on the floor
  line(g, top(0, 54, 46, 84, 65, 2.5), "nf");
  line(g, top(0, 56, 48, 82, 63, 1.8));
  const tip = (a, z, l = L) => P(HX + l * Math.cos(rad(a)), HY + l * Math.sin(rad(a)), z);
  const arc = [];
  for (let a = 4; a <= 92; a += 4) arc.push(tip(a, 0));
  line(g, open(arc), "nf dash");

  const pane = mk("g", {}, g);
  const glass = line(pane, "", "nf hi"), edge = line(pane, ""), towel = line(pane, "", "");

  // the toilet, against the other wall
  box(g, 0, 79, 8, 98, 13, 31, 1.8, 0.9);
  line(g, poly(ringAt(P, disc(4, 88.5, 1.7, 20), 31)));
  const seat = rrect(8, 80, 33, 97.6, 8.7, 10);
  const bowl = poly(hull(ringAt(P, rrect(8, 83, 25, 95, 5, 8), 0).concat(ringAt(P, seat, 11), ringAt(P, seat, 15))));
  put(solid(g), { sil: bowl, crease: open(ringAt(P, run(seat, front), 13)) });
  line(g, poly(ringAt(P, rrect(12.5, 83, 30, 94.6, 5.8, 10), 15)), "nf");

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const A = spring(REST, opt(value));
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(A, dt), a = A.x;
    if (a !== last) {
      last = a;
      const at = (l, z) => tip(a, z, l);
      glass.setAttribute("d", poly(soft([at(0, TZ + 1), at(L, TZ + 1), at(L, ZT), at(0, ZT)], 3)));
      towel.setAttribute("d", poly(soft([at(22, TZ + 29), at(40, TZ + 29), at(40, TZ + 8), at(22, TZ + 8)], 2)) + seg(at(22, TZ + 12), at(40, TZ + 12)) + seg(at(18, TZ + 29), at(44, TZ + 29)));
      const hi = H - 13, low = hi - (hi - TZ + 2) * clamp((62 - a) / 34, 0, 1);
      rain.forEach((w, i) => w.el.setAttribute("d", low > hi - 8 ? "" : seg(P(w.x, w.y, hi), P(w.x, w.y, low + (i % 3) * 2))));
      edge.setAttribute("d", open([at(1.4, ZT - 2), at(L - 1.6, ZT - 2), at(L - 1.6, TZ + 3)]) + seg(at(5, TZ + 18), at(12, TZ + 32)) + seg(at(9, TZ + 16), at(17, TZ + 32)) + seg(at(0, TZ + 9), at(5, TZ + 9)) + seg(at(0, ZT - 9), at(5, ZT - 9)));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const w = p && unproj(C, p[0], p[1], TZ);
    if (!w) A.t = REST;
    else if (Math.hypot(w[0] - HX, w[1] - HY) > 4) {
      const a = (Math.atan2(w[1] - HY, w[0] - HX) * 180) / Math.PI;
      A.t = clamp(a < -135 ? 92 : a, 0, 92);
    }
    read.textContent = w ? Math.round(A.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(A, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "bathroomplan",
  means: "A bathroom cut open at the corner: the glass shower screen swings out from the tub to face the pointer, and the water shuts off.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[106, 171], [200, 250], [290, 220], null],
  mount,
});
