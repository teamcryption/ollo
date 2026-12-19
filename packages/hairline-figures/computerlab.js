/**
 * Computer lab: three long desks facing a projection board, three monitors on
 * each, a keyboard before every one and a stool behind it. The monitors lie
 * back at rest, one of them up and bright; the pointer tilts them up, the
 * nearest upright first and its neighbours less. The slider is how far the
 * tilt spreads through the room.
 *
 * The pattern: a falloff over a field (terrain), one spring per monitor; the
 * pick is by each monitor's foot on the desk, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, register, put, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab, two back walls as one L, and builders for boxes, drums, soft bars and marks on a face. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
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
  // the hull of small balls at world points: a rod, a soft panel, a cushion
  const soft = (pts, r) => poly(hull(pts.flatMap((a) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const holeX = (p, x, y0, z0, y1, z1, d) => {
    line(p, fx(x, y0, z0, y1, z1), "");
    line(p, open([P(x, y0 + d, z1), P(x, y0 + d, z0 + 0.816 * d), P(x, y1, z0 + 0.816 * d)]));
  };
  const holeY = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, box, cyl, soft, fy, fx, top, holeX, holeY };
}
const ROWS = [20, 54, 88], COLS = [27, 59, 91], DY = 17, TOP = 20, L = 19, HW = 11.5, FAV = 4;
const LEAN = [58, 50, 62, 52, 14, 56, 64, 54, 60];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, cyl, soft, fy, top, holeX } = kit(svg, 1.68, 112, 118, 72);
  let reach = value;

  // the board, with a lesson's chart on it, and its projector shelf
  box(g, 16, 0, 98, 2, 25, 66, 1, 0.6);
  line(g, fy(2, 18.5, 27.5, 95.5, 63.5, 1));
  line(g, open([P(26, 2, 56), P(26, 2, 34), P(56, 2, 34)]), "nf");
  line(g, open([[28, 38], [34, 44], [39, 41], [46, 51], [55, 55]].map(([x, z]) => P(x, 2, z))), "nf");
  for (const [z, w] of [[56, 24], [50, 18], [44, 22], [38, 12]]) line(g, seg(P(65, 2, z), P(65 + w, 2, z)));
  // tall windows on the side wall
  for (const y of [14, 48, 82]) { holeX(g, 0, y, 18, y + 26, 60, 3); line(g, seg(P(0, y + 3, 42), P(0, y + 26, 42))); }

  const mons = [];
  ROWS.forEach((y, r) => {
    for (const x of [12, 43, 75, 104]) box(g, x - 1.2, y + 2, x + 1.2, y + DY - 2, 0, TOP - 2.6, 0.8, 0.5);
    box(g, 8, y, 108, y + DY, TOP - 2.6, TOP, 2.2, 1);
    COLS.forEach((x, c) => {
      box(g, x - 5, y + 3, x + 5, y + 9, TOP, TOP + 1, 1.4, 0.5);
      const k = r * 3 + c, at = P(x, y + 6, TOP + 8), rest = LEAN[k];
      mons.push({ x, y: y + 6, at, rest, neck: line(g, "", "sil"), sil: line(g, "", "sil"), face: line(g, ""), code: line(g, ""), a: spring(rest), last: NaN });
      line(g, top(TOP, x - 7, y + 11.5, x + 7, y + 15.5, 0.8), "");
    });
    for (const x of COLS) {
      const sx = x + [3, -4, 2][(r + COLS.indexOf(x)) % 3], sy = y + DY + 5.5;
      cyl(g, sx, sy, 4.2, 0, 1.2, 0);
      cyl(g, sx, sy, 1.1, 1.2, 11, 0);
      cyl(g, sx, sy, 5.2, 11, 13.6, 0.9);
    }
  });

  const B = register(stage, (dt) => {
    let m = false;
    for (const o of mons) {
      if (stepS(o.a, dt)) m = true;
      if (o.a.x === o.last) continue;
      const a = (o.last = o.a.x) * Math.PI / 180, s = Math.sin(a), c = Math.cos(a), z0 = TOP + 4;
      // u across the screen, v up its face, w out of the face
      const at = (u, v, w = 0) => [o.x + u, o.y - v * s + w * c, z0 + v * c + w * s];
      o.neck.setAttribute("d", soft([[o.x, o.y, TOP + 1.4], at(0, 5, -1)], 1.3));
      o.sil.setAttribute("d", soft([at(-HW, 1), at(HW, 1), at(-HW, L), at(HW, L)], 1.5));
      o.face.setAttribute("d", poly(rrect(-HW + 0.6, 1.6, HW - 0.6, L - 0.6, 1, 4).map((q) => P(...at(q.u, q.v, 1)))));
      o.code.setAttribute("d", [[14.5, 11], [11, 15], [7.5, 7]].map(([v, w]) => seg(P(...at(-8, v, 1)), P(...at(-8 + w, v, 1)))).join(""));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV;
    const far = (o) => Math.hypot(p[0] - o.at[0], (p[1] - o.at[1]) * 1.3);
    if (p) mons.forEach((o, k) => { if (far(o) < far(mons[act])) act = k; });
    const near = p && Math.min(far(mons[act]), 30);
    mons.forEach((o, k) => {
      const w = p ? clamp(1 - Math.max(0, far(o) - near) / (190 * reach), 0, 1) : 0;
      o.a.t = p ? lerp(66, 4, w) : o.rest;
      o.sil.classList.toggle("hi", k === act);
      o.code.setAttribute("class", k === act ? "nf" : "nf lo");
    });
    read.textContent = p ? Math.round(90 - mons[act].a.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "computerlab",
  means: "A computer lab: rows of desks face the board, and the monitors tilt up from lying back as the pointer comes near.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 140], [140, 190], [250, 200], null],
  mount,
});
