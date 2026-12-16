/**
 * Coffee shop: two walls of a cafe with a long counter, an espresso machine,
 * a grinder and a pastry case on it, four stools before it and three pendant
 * lamps on a rail above. The pointer draws the lamps down, the nearest one
 * lowest, and every stool swivels to face it. At rest the lamps hang uneven,
 * one bright, and the stools are swung out. The slider is how far the
 * lamps come down.
 *
 * The pattern: a falloff along a row (terrain), one spring per part; lamps are
 * picked by their resting screen x, stools aim on the floor's plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: boxes, rounds, loaves, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a round ended solid between two world points: a loaf, a towel, a stone
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // openings through the two walls, their far edges d behind the face
  const holeY = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  const holeX = (p, x, y0, z0, y1, z1, d) => {
    line(p, fx(x, y0, z0, y1, z1), "");
    line(p, open([P(x, y0 + d, z1), P(x, y0 + d, z0 + 0.816 * d), P(x, y1, z0 + 0.816 * d)]));
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the world x under a screen point, on the plane y = y
  const wallX = (p, y) => (p[0] - C.ox) / C.S / Math.SQRT1_2 + y;
  return { C, P, front, g, line, box, cyl, pill, fy, fx, top, holeY, holeX, wallX };
}
const LAMPS = [[23, 67], [51, 62], [79, 69]], FAV = 1, LY = 44, RAIL = 82, LOW = 44.5;
const STOOLS = [18, 40, 62, 84], SY = 70, SKEW = [2.6, 3.5, 2.9, 3.9];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box, cyl, pill, fy, fx, top, holeX } = kit(svg, 1.82, 106, 98, 86);
  let reach = value;

  // the shop window on one wall; a shelf of jars and the chalk board on the other
  holeX(g, 0, 50, 22, 90, 62, 3);
  line(g, fx(0, 69.2, 22, 70.8, 62, 0.3), "");
  box(g, 9, 0, 52, 8, 62, 63.6, 0.8, 0.5);
  for (let k = 0; k < 4; k++) cyl(g, 15.5 + k * 10, 4, 3.2, 63.6, k % 2 ? 69 : 73, 0.8);
  line(g, fy(0, 62, 42, 98, 70), "");
  line(g, fy(0, 64.4, 44.4, 95.6, 67.6));
  for (const [z, w] of [[62, 18], [57, 24], [52, 14]]) line(g, seg(P(68, 0, z), P(68 + w, 0, z)));

  // the counter
  box(g, 10, 36, 96, 52, 0, 24, 2);
  for (let x = 17; x < 94; x += 11) line(g, seg(P(x, 52, 3), P(x, 52, 21)));
  box(g, 8, 34.5, 98, 54, 24, 26.4, 2.4, 1);
  // the espresso machine: drip tray, boiler, two groups with a cup, the head
  box(g, 14, 38, 39, 51, 26.4, 29, 1.4);
  box(g, 14, 38, 39, 43.5, 29, 37, 1);
  for (const x of [21, 32]) { cyl(g, x, 47, 1.9, 29, 32, 0.5); line(g, seg(P(x, 48, 34.6), P(x, 54, 33.6)), "nf sil"); cyl(g, x, 47, 2.2, 34.4, 37, 0); }
  box(g, 13, 37, 40, 50.5, 37, 43, 1.8, 1);
  // the grinder and its hopper
  box(g, 45, 40, 52, 48, 26.4, 35, 1.4);
  line(g, poly(hull(ringAt(P, disc(48.5, 44, 2), 35).concat(ringAt(P, disc(48.5, 44, 4), 41)))), "sil");
  line(g, poly(ringAt(P, disc(48.5, 44, 3.2), 41)));
  // the pastry case
  box(g, 60, 37, 94, 51, 26.4, 43, 2);
  line(g, fy(51, 62.4, 28.4, 91.6, 41), "");
  line(g, seg(P(62.4, 51, 34.6), P(91.6, 51, 34.6)));
  for (const z of [28.8, 35]) for (let k = 0; k < 4; k++) line(g, open(Array.from({ length: 11 }, (_, i) => { const a = (i / 10) * Math.PI; return P(66.5 + k * 7 + 2.7 * Math.cos(a), 51, z + 3.8 * Math.sin(a)); })) + "Z");

  // the lamps on their rail
  const lamps = LAMPS.map(([x, z]) => {
    const grp = mk("g", {}, g);
    return { x, z, sx: P(x, LY, z)[0], cord: line(grp, "", "nf sil"), s: solid(grp), h: spring(0), last: NaN };
  });
  box(g, 94, 0, 96.4, LY + 1.2, RAIL, RAIL + 2, 0.8, 0.4);
  box(g, 0, LY - 1.2, 96.4, LY + 1.2, RAIL, RAIL + 2, 0.8, 0.4);

  // the stools, each with a low back that turns
  const turn = (ring, a, cx, cy) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
  };
  const BACK = rings(-8, -6.4, -5.6, 6.4, 1.1, 0.5);
  const stools = STOOLS.map((x, k) => {
    const grp = mk("g", {}, g);
    cyl(grp, x, SY, 5.6, 0, 1.2);
    cyl(grp, x, SY, 1.1, 1.2, 16, 0);
    const back = solid(grp);
    const seat = cyl(grp, x, SY, 7, 16, 18.6, 1);
    const rest = -Math.PI / 2 + SKEW[k];
    return { x, rest, back, seat, a: spring(rest), last: NaN };
  });

  const B = register(stage, (dt) => {
    let m = false;
    for (const l of lamps) {
      if (stepS(l.h, dt)) m = true;
      if (l.h.x === l.last) continue;
      const z = l.z - (l.last = l.h.x);
      l.cord.setAttribute("d", seg(P(l.x, LY, RAIL), P(l.x, LY, z + 9)));
      put(l.s, {
        sil: poly(hull(ringAt(P, disc(l.x, LY, 10), z).concat(ringAt(P, disc(l.x, LY, 9.2), z + 3), ringAt(P, disc(l.x, LY, 2), z + 11)))),
        crease: open(ringAt(P, disc(l.x, LY, 9.3), z + 1.8).filter((_, i) => i >= 0 && i <= 7)),
      });
    }
    for (const s of stools) {
      if (stepS(s.a, dt)) m = true;
      if (s.a.x === s.last) continue;
      const a = (s.last = s.a.x);
      put(s.back, prism(P, front, turn(BACK[0], a, s.x, SY), turn(BACK[1], a, s.x, SY), 19, 31));
      // the back stands before the seat when it is on the near side
      const near = Math.cos(a) + Math.sin(a) < 0;
      if (near !== s.near) { s.near = near; if (near) s.seat.g.after(s.back.g); else s.back.g.after(s.seat.g); }
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = -1;
    if (p) lamps.forEach((l, k) => { if (act < 0 || Math.abs(p[0] - l.sx) < Math.abs(p[0] - lamps[act].sx)) act = k; });
    lamps.forEach((l, k) => {
      const d = p ? Math.abs(p[0] - l.sx) - Math.abs(p[0] - lamps[act].sx) : 0;
      l.h.t = p ? (l.z - LOW) * reach * Math.max(0.25, 1 - d / 130) : 0;
      l.s.sil.classList.toggle("hi", k === (p ? act : FAV));
    });
    const o = p && unproj(C, p[0], p[1], 0);
    for (const s of stools) {
      const to = o && Math.hypot(o[0] - s.x, o[1] - SY) > 4 ? Math.atan2(o[1] - SY, o[0] - s.x) : s.rest;
      s.a.t += to - s.a.t - Math.PI * 2 * Math.round((to - s.a.t) / (Math.PI * 2));
    }
    read.textContent = p ? Math.round(lamps[act].h.t * 4) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "cafecorner",
  means: "A coffee shop cut open: the lamps over the counter drop toward the pointer and the stools swivel to face it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.95, 1],
  tour: [[150, 150], [200, 170], [250, 190], null],
  mount,
});
