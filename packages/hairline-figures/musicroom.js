/**
 * Music room: a grand piano on a round rug, a drum kit by the far wall with
 * three guitars hung above it, and sound panels on the other wall. The lid of
 * the piano is hinged on its straight side; the pointer's height in the room
 * is how high it stands, from shut to wide open over the strings. At rest it
 * is propped open, bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous angle on a spring, read off the pointer's
 * height in the frame, which nothing in the room can move.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, flatDot, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab with two back walls, and the few builders everything in it is made with. */
function kit(svg, S, W, D, H, cy = 166, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H]], 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, 0.3 * Math.min(x1 - x0, y1 - y0)));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a round that tapers, and a round ended bar between two world points
  const cone = (p, x, y, r0, r1, z0, z1) => line(p, poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), "sil");
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 20).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  // flat shapes on the planes y = y and x = x, and on a top
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const shape = (pts, r = 2) => poly(fillet(pts.map((q) => P(...q)), Array(pts.length).fill(r), 4));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, box, cyl, cone, pill, fy, fx, top, shape };
}

const PX = 15, TOPZ = 25, REST = 64, MAX = 84;
// the case seen from above: a straight bass side, a tail, and the bent side
const BENT = [[0, 70], [0, 17], [2, 11], [9, 7], [19, 8], [26, 13.5], [31, 22], [37, 30], [44, 36], [48, 43], [50, 51], [50, 70]];
const LID = [[0, 61], ...BENT.slice(1, -1), [50, 61]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, cyl, pill, fx, top, shape } = kit(svg, 1.82, 108, 98, 88);
  // turns a hung thing about its peg, flat against the wall y = 0
  const O = P(0, 0, 0), E1 = P(1, 0, 0).map((v, i) => v - O[i]), EZ = P(0, 0, 1)[1] - O[1];
  const swing = (el, x, z, deg) => {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), [a, b] = E1, o = P(x, 0, z);
    const m2 = -s * a / EZ, m3 = c - s * b / EZ, m0 = (c * a - b * m2) / a, m1 = (c * b + s * EZ - b * m3) / a;
    el.setAttribute("transform", `matrix(${[m0, m1, m2, m3, o[0] - m0 * o[0] - m2 * o[1], o[1] - m1 * o[0] - m3 * o[1]].map((v) => v.toFixed(4)).join(" ")})`);
  };
  const ring = (cx, y, cz, r, n = 32) => circ(r, n).map((q) => P(cx + q.u, y, cz + q.v));

  // sound panels, two by three, each a folded square
  for (let i = 0; i < 3; i++) for (let k = 0; k < 2; k++) {
    const y = 20 + i * 24, z = 34 + k * 24;
    line(g, fx(0, y, z, y + 21, z + 21, 1.4), "");
    line(g, seg(P(0, y + 3, z + 3), P(0, y + 18, z + 18)) + seg(P(0, y + 18, z + 3), P(0, y + 3, z + 18)));
  }
  // guitars on the wall: body, waist, sound hole, neck and head
  const guitars = [];
  const guitar = (x, elec) => {
    const g = guitars[guitars.push(mk("g", {}, svg.lastChild)) - 1];
    line(g, shape([[x - 1.3, 0, 60], [x + 1.3, 0, 60], [x + 1.3, 0, 79], [x - 1.3, 0, 79]], 0.6), "");
    line(g, shape([[x - 2.4, 0, 78], [x + 2.4, 0, 78], [x + 2.8, 0, 85], [x - 2.8, 0, 85]], 1), "");
    const b = elec
      ? [[x - 3, 0, 62], [x - 7.5, 0, 66], [x - 7, 0, 56], [x - 9, 0, 42], [x, 0, 40], [x + 9, 0, 42], [x + 6, 0, 54], [x + 7, 0, 62], [x + 2, 0, 59]]
      : [[x, 0, 63], [x + 7.5, 0, 62], [x + 5, 0, 53], [x + 10, 0, 47], [x + 7, 0, 38], [x, 0, 37], [x - 7, 0, 38], [x - 10, 0, 47], [x - 5, 0, 53], [x - 7.5, 0, 62]];
    line(g, shape(b, 9), "");
    line(g, elec ? seg(P(x - 2.6, 0, 55), P(x + 2.6, 0, 55)) + seg(P(x - 2.6, 0, 50), P(x + 2.6, 0, 50)) : poly(ring(x, 0, 53, 2.6, 20)));
    line(g, seg(P(x - 3, 0, 44), P(x + 3, 0, 44)), "nf");
  };
  guitar(50, false); guitar(72, true); guitar(94, false);

  // a round rug under everything
  line(g, poly(disc(PX + 28, 52, 42, 56).map((q) => P(q.u, q.v, 0)))); line(g, poly(disc(PX + 28, 52, 39.6, 56).map((q) => P(q.u, q.v, 0))));

  // the drum kit: cymbals and toms ride over the bass drum
  const tube = (x, y0, y1, z, r) => { line(g, poly(hull(ring(x, y0, z, r).concat(ring(x, y1, z, r)))), "sil"); line(g, poly(ring(x, y1, z, r)), "nf"); line(g, poly(ring(x, y1, z, r - 1.6))); };
  const cymbal = (x, y, z, r) => { line(g, seg(P(x, y, 0), P(x, y, z)), "nf sil"); line(g, poly(disc(x, y, r, 36).map((q) => P(q.u, q.v, z + (q.u - x) * 0.14))), "sil"); line(g, poly(disc(x, y, r * 0.3).map((q) => P(q.u, q.v, z + 0.6)))); };
  cymbal(68, 12, 38, 8.6);
  cyl(g, 99, 16, 6.6, 8, 20, 1);
  tube(85, 16, 30, 11, 11);
  cyl(g, 79.6, 20, 5.4, 24, 31, 1); cyl(g, 91, 20, 5.4, 24, 31, 1);
  cymbal(102, 26, 35, 7.6);
  for (const a of [0.4, 2.5, 4.4]) line(g, seg(P(69, 32, 12), P(69 + 5 * Math.cos(a), 32 + 5 * Math.sin(a), 0)), "nf sil");
  cyl(g, 69, 32, 5.8, 12, 17, 1);

  // the piano: legs, the curved case, keys
  const out = (pts, r, z, x0 = 0) => fillet(pts.map(([u, v]) => P(PX + u, v, z)), Array(pts.length).fill(r), 6);
  for (const [u, v] of [[13, 15], [5, 68], [45, 68]]) cyl(g, PX + u, v, 2, 0, 14, 0);
  line(g, seg(P(PX + 25, 60, 14), P(PX + 25, 60, 3)), "nf sil");
  box(g, PX + 19, 58, PX + 31, 62, 2, 4, 0.6);
  const low = out(BENT, 9, 13), up = out(BENT, 9, TOPZ);
  // the case is a curved wall, so its outline follows the plan, not a hull
  line(g, poly(low), "sil");
  for (let z = 14.5; z < TOPZ; z += 1.5) line(g, poly(out(BENT, 9, z)), "fo");
  const L = low.reduce((a, b) => (b[0] < a[0] ? b : a)), R = low.reduce((a, b) => (b[0] > a[0] ? b : a)), dz = P(0, 0, TOPZ)[1] - P(0, 0, 13)[1];
  // the bent side bulges twice, so it turns away from us twice
  const R2 = low.filter((q) => q[1] > R[1] + 18).reduce((a, b) => (b[0] > a[0] ? b : a));
  line(g, seg(R2, [R2[0], R2[1] + dz]), "nf sil");
  line(g, seg(L, [L[0], L[1] + dz]) + seg(R, [R[0], R[1] + dz]), "nf sil");
  line(g, poly(up), "sil");
  const inner = BENT.slice(0, -1).map(([u, v]) => [u + (24 - u) * 0.08, v + (36 - v) * 0.06]);
  line(g, poly(out([[2, 60], ...inner.slice(1), [48, 60]], 8, TOPZ)), "nf");
  // strings fanning to the tail
  const reach = [12, 10, 10.5, 15, 24, 31, 37];
  line(g, reach.map((v, i) => seg(P(PX + 7 + i * 6, 55, TOPZ), P(PX + 5.6 + i * 5.5, v + 2, TOPZ))).join("") + seg(P(PX + 3, 55, TOPZ), P(PX + 47, 55, TOPZ)));

  const lid = mk("g", {}, g), prop = line(lid, "", "nf sil"), under = line(lid, "", "sil"), face = line(lid, "", "sil"), edge = line(lid, "");
  // key bed in front, and the music desk, both nearer than the lid
  box(g, PX - 1, 63, PX + 51, 79, 13, 20, 1.2);
  line(g, top(20, PX + 2, 66, PX + 48, 78, 0.5), "");
  line(g, Array.from({ length: 14 }, (_, i) => seg(P(PX + 5.1 + i * 3.06, 66, 20), P(PX + 5.1 + i * 3.06, 78, 20))).join(""));
  line(g, [0, 1, 3, 4, 5, 7, 8, 10, 11, 12].map((i) => seg(P(PX + 5.1 + i * 3.06, 66.4, 20), P(PX + 5.1 + i * 3.06, 72.6, 20))).join(""), "nf sil");
  line(g, shape([[PX + 11, 63, 25], [PX + 39, 63, 25], [PX + 39, 61, 36], [PX + 11, 61, 36]], 3), "");
  // the bench
  for (const [x, y] of [[31, 84], [51, 84], [31, 93], [51, 93]]) box(g, x - 1, y - 1, x + 1, y + 1, 0, 11, 0.5);
  box(g, 28.6, 81.8, 53.4, 95.2, 11, 15, 2.4, 1.2);

  const opt = { k: 100 * value, c: 18 * Math.sqrt(value) }, ang = spring(REST, opt);
  let last = NaN, over = null;
  function draw(d) {
    const c = Math.cos(rad(d)), s = Math.sin(rad(d));
    const sheet = (n, pts, r) => fillet(pts.map(([u, v]) => P(PX + u * c - n * s, v, TOPZ + 0.6 + u * s + n * c)), Array(pts.length).fill(r), 6);
    // past the turn the underside looks our way
    const below = s > 0.817 * c;
    under.setAttribute("d", poly(sheet(below ? 1.8 : 0, LID, 8)));
    face.setAttribute("d", poly(sheet(below ? 0 : 1.8, LID, 8)));
    edge.setAttribute("d", Math.abs(s - 0.817 * c) < 0.18 ? "" : poly(sheet(below ? 0 : 1.8, LID.map(([u, v]) => [u + (24 - u) * 0.09, v + (36 - v) * 0.07]), 7)));
    // the guitars sway on their pegs as the lid goes
    guitars.forEach((el, i) => swing(el, [50, 72, 94][i], 82, (REST - d) * [0.17, 0.14, 0.11][i]));
    prop.setAttribute("d", d > 12 ? seg(P(PX + 45, 45, TOPZ), P(PX + 34 * c, 45, TOPZ + 34 * s)) : "");
    if (below !== draw.was) { draw.was = below; if (below) edge.after(prop); else under.before(prop); }
  }
  const B = register(stage, (dt) => {
    const m = stepS(ang, dt);
    if (ang.x !== last) draw(last = ang.x);
    return m;
  });
  bag.add(B.unregister);
  face.classList.add("hi");

  function aim(p) {
    over = p;
    ang.t = p ? clamp((235 - p[1]) * 0.75, 0, MAX) : REST;
    read.textContent = p ? Math.round(ang.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "musicroom",
  means: "A music room: the grand piano's lid lifts with the pointer's height, from shut to wide open, and the guitars sway.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[137, 250], [180, 190], [200, 110], null],
  mount,
});
