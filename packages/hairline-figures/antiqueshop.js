/**
 * Antique shop: a grandfather clock against the back wall, gilt frames and a
 * fireside chair beside it, a cabinet of china on the other wall, a horn
 * gramophone on its round table and a travelling chest on the floor. The
 * pointer opens what it comes near: the chest's lid rises, the clock's door
 * turns out and the china cabinet parts, each by how near it is. At rest the
 * chest stands ajar, bright. The slider is how far they open.
 *
 * The pattern: three hinges on springs; the distance is measured to their
 * resting middles, which never move.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, lerp, mk, open,
  pointer, poly, prism, proj, put, rad, register, ringAt, rings, rrect, seg,
  solid, spring, stepS,
} = HL;

const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room: a slab and two back walls, and its few builders, all rounded and all opaque. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a soft solid: the hull of balls [x, y, z, r]
  const loaf = (p, balls, cls = "sil") => line(p, poly(hull(balls.flatMap(([x, y, z, r]) => { const c = P(x, y, z); return circ(r * S, 28).map((q) => [c[0] + q.u, c[1] + q.v]); }))), cls);
  // a turned solid: its profile [r, z] from the foot up, smoothed, then its mouth
  const lathe = (p, x, y, prof, mouth = 1) => {
    const c = P(x, y, 0), up = P(x, y, 1)[1] - c[1], R = [];
    prof.forEach(([r, z], i) => { const q = prof[i + 1]; if (!q) R.push([r, z]); else for (let k = 0; k < 6; k++) { const t = k / 6, e = (1 - Math.cos(t * Math.PI)) / 2; R.push([lerp(r, q[0], e), lerp(z, q[1], t)]); } });
    const arc = ([r, z], a) => Array.from({ length: 13 }, (_, i) => { const t = a + (i / 12) * Math.PI; return [c[0] + r * S * Math.cos(t), c[1] + z * up + r * S * 0.5 * Math.sin(t)]; });
    const side = (s) => R.map(([r, z]) => [c[0] + s * r * S, c[1] + z * up]), top = R[R.length - 1];
    const el = line(p, poly([...arc(R[0], 0), ...side(-1), ...arc(top, Math.PI), ...side(1).reverse()]), "sil");
    if (mouth) line(p, poly(ringAt(P, disc(x, y, top[0] * 0.82), top[1])));
    return el;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // circles on the planes y = y and x = x
  const oy = (y, x, z, r, n = 28) => poly(circ(r, n).map((q) => P(x + q.u, y, z + q.v)));
  const ox = (x, y, z, r, n = 28) => poly(circ(r, n).map((q) => P(x, y + q.u, z + q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 5).map((q) => P(q.u, q.v, z)));
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { P, g, line, wire, box, cyl, loaf, lathe, fy, fx, oy, ox, top };
}

const CX = 56, CW = 48, CY = 60, CD = 28, CZ = 17, MAX = 104, REST = [9, 12, 3];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, wire, box, cyl, loaf, lathe, fy, fx, oy, ox, top } = kit(svg, 1.74, 114, 102, 86);
  let reach = value, over = null;

  // frames on the back wall: a landscape, an oval glass, a small one
  const frame = (x0, z0, x1, z1) => { line(g, fy(1, x0, z0, x1, z1, 1.4), "sil"); line(g, fy(1, x0 + 3, z0 + 3, x1 - 3, z1 - 3, 0.8)); };
  frame(52, 46, 84, 72);
  wire(g, [[55, 1, 53], [62, 1, 61], [67, 1, 56], [73, 1, 64], [81, 1, 54]], "nf");
  const oval = (k) => poly(circ(1, 40).map((q) => P(99 + q.u * 9 * k, 1, 58 + q.v * 14 * k)));
  line(g, oval(1), "sil"); line(g, oval(0.74));
  // the grandfather clock: foot, trunk, hood with its arched top, dial
  box(g, 18, 0, 46, 17, 0, 15, 1.4); box(g, 21, 0, 43, 14, 15, 62, 1);
  box(g, 18, 0, 46, 17, 60, 84, 1.4);
  const arch = [[19, 84], ...Array.from({ length: 13 }, (_, i) => [32 - 12 * Math.cos((i / 12) * Math.PI), 86 + 8 * Math.sin((i / 12) * Math.PI)]), [45, 84]];
  line(g, poly(hull([1, 17].flatMap((y) => arch.map(([x, z]) => P(x, y, z))))), "sil"); line(g, open(arch.map(([x, z]) => P(x, 17, z))));
  loaf(g, [[32, 10, 97, 2.2]]);
  line(g, oy(17, 32, 72, 10), "nf sil"); line(g, oy(17, 32, 72, 7.6));
  line(g, seg(P(32, 17, 72), P(32, 17, 78.4)) + seg(P(32, 17, 72), P(35.6, 17, 70)), "nf sil");
  line(g, fy(14, 24, 19, 40, 57, 1), "");
  const bob = mk("g", {}, g);
  line(bob, seg(P(32, 14, 56), P(32, 14, 30)), "nf sil"); line(bob, oy(14, 32, 27, 5), "sil"); line(bob, oy(14, 32, 27, 2.6));
  const door = mk("g", {}, g), doorSil = line(door, "", "sil"), doorIn = line(door, "");

  // the fireside chair under the frames
  for (const [x, y] of [[62, 9], [84, 9], [62, 28], [84, 28]]) loaf(g, [[x, y, 1, 1], [x, y, 10, 1.4]]);
  line(g, poly(hull([6, 9].flatMap((y) => circ(1, 40).map((q) => P(73 + q.u * 11.5, y, 31 + q.v * 14))))), "sil");
  line(g, poly(circ(1, 40).map((q) => P(73 + q.u * 8.6, 9, 31 + q.v * 10.6))));
  for (const [a, b] of [[0, 0], [-4, 5], [4, 5], [-4, -4], [4, -4]]) { const [cx, cy] = P(73 + a, 9, 32 + b); mk("circle", { cx, cy, r: 0.9, class: "dot off" }, g); }
  box(g, 60, 8, 86, 30, 10, 17, 4, 1.6);
  for (const x of [61, 85]) loaf(g, [[x, 11, 25, 1.5], [x, 26, 25, 1.5]]), loaf(g, [[x, 26, 25, 1.3], [x, 27, 16, 1.3]]);

  // the china cabinet
  box(g, 0, 22, 15, 60, 0, 20, 1.4); box(g, 0, 24, 11, 58, 20, 60, 1.2); box(g, 0, 22, 13, 60, 60, 64, 1.2);
  for (const y of [24.5, 42]) { line(g, fx(15, y, 3, y + 15, 17, 1)); const [cx, cy] = P(15, y === 42 ? 44 : 37.5, 11); mk("circle", { cx, cy, r: 1, class: "dot m" }, g); }
  line(g, fx(11, 26.5, 22, 55.5, 57.5, 1), ""); line(g, seg(P(11, 26.5, 39), P(11, 55.5, 39)), "nf");
  for (const y of [32, 41, 50]) { line(g, ox(11, y, 44.4, 4), "nf"); line(g, ox(11, y, 44.4, 2.2)); }
  lathe(g, 11, 32, [[1.6, 23], [3, 28], [1.2, 33], [1.8, 35]], 0); lathe(g, 11, 41, [[1.4, 23], [3.6, 27], [2.6, 31]], 0); lathe(g, 11, 50, [[1.6, 23], [3, 28], [1.2, 33], [1.8, 35]], 0);

  const glass = [0, 1].map(() => line(g, "", "nf sil")), panes = line(g, "");

  // the gramophone on its table; the horn is a widening tube with a scalloped bell
  lathe(g, 20, 80, [[8, 0], [2.4, 4], [2, 14], [4, 22]], 0); cyl(g, 20, 80, 13.5, 22, 25, 1.4);
  box(g, 11, 71, 29, 89, 25, 34, 1.4); line(g, fx(29, 73.5, 27, 86.5, 32, 0.8));
  cyl(g, 20, 80, 7.4, 34, 35.4, 1); line(g, poly(ringAt(P, disc(20, 80, 2.4, 18), 35.4)));
  const [hx, hy] = P(14, 74, 34), tube = Array.from({ length: 15 }, (_, i) => { const t = i / 14; return [hx - 3 + 5 * Math.sin(t * 2.4) + 11 * t * t, hy - 50 * t, 2 + 13 * t ** 3]; });
  line(g, poly([...tube.map(([x, y, r]) => [x - r, y]), ...tube.map(([x, y, r]) => [x + r, y]).reverse()]), "sil");
  const [bx, by] = tube[14], bell = (r, w) => poly(circ(1, 96).map((q, i) => { const k = r + w * Math.abs(Math.sin((i / 96) * Math.PI * 8)), u = q.u * k, v = q.v * k * 0.74; return [bx + 2 + u * 0.94 - v * 0.34, by + 3 + u * 0.34 + v * 0.94]; }));
  line(g, bell(21, 3.4), "sil"); line(g, bell(16.4, 2)); line(g, bell(4.4, 0), "nf");

  // the chest: its body, what it keeps, then the round lid on its back hinge
  box(g, CX, CY, CX + CW, CY + CD, 0, CZ, 1.4, 0.8);
  for (const x of [CX + 8, CX + CW - 13]) line(g, fy(CY + CD, x, 0.6, x + 5, CZ - 0.4, 0.4));
  line(g, fx(CX + CW, CY + 8, 8, CY + 20, 11, 1.4), "nf");
  line(g, top(CZ, CX + 2, CY + 2, CX + CW - 2, CY + CD - 2, 1), "nf");
  const lid = mk("g", {}, g), lidSil = line(lid, "", "sil"), lidUnder = line(lid, ""), lidEnd = line(lid, "", "nf"), straps = line(lid, "");
  const goods = mk("g", {}, g);
  loaf(goods, [[CX + 10, CY + 11, CZ + 1, 2.6], [CX + 34, CY + 8, CZ + 3, 2.6]]); loaf(goods, [[CX + 40, CY + 14, CZ, 5]]);
  lathe(goods, CX + 14, CY + 19, [[2.6, CZ], [4, CZ + 3], [2, CZ + 7], [2.8, CZ + 9]]);
  for (let i = 0; i < 7; i++) { const [cx, cy] = P(CX + 22 + i * 2.7, CY + 20, CZ + 1 + 2 * Math.sin(i * 1.1)); line(goods, poly(circ(2.3, 14).map((q) => [cx + q.u, cy + q.v])), "sil"); }
  line(g, fy(CY + CD, CX + CW / 2 - 3, 8, CX + CW / 2 + 3, 15.6, 1), "");

  const PROF = [[0, 0], ...Array.from({ length: 13 }, (_, i) => [CD / 2 - (CD / 2) * Math.cos((i / 12) * Math.PI), 2.6 + 8.6 * Math.sin((i / 12) * Math.PI)]), [CD, 0]];
  function drawLid(d) {
    const c = Math.cos(rad(d)), s = Math.sin(rad(d)), at = (x, [v, w]) => P(x, CY + v * c - w * s, CZ + v * s + w * c), x1 = CX + CW;
    lidSil.setAttribute("d", poly(hull([CX, x1].flatMap((x) => PROF.map((q) => at(x, q))))));
    lidEnd.setAttribute("d", poly(PROF.map((q) => at(x1, q))));
    const seen = s * 0.612 > c * 0.5;
    lidUnder.setAttribute("d", seen ? poly([at(CX + 2, [1.6, 0]), at(x1 - 2, [1.6, 0]), at(x1 - 2, [CD - 2, 0]), at(CX + 2, [CD - 2, 0])]) : "");
    straps.setAttribute("d", seen ? "" : [8, 13, CW - 13, CW - 8].map((x) => open(PROF.slice(5, -1).map((q) => at(CX + x, q)))).join(""));
    if (d > 30) lid.after(goods); else goods.after(lid);
  }
  function drawDoor(d) {
    const c = Math.cos(rad(d)), s = Math.sin(rad(d)), at = (u, z) => P(24 + u * c, 14.4 + u * s, z);
    const face = (m) => poly([at(m, 19 + m), at(16 - m, 19 + m), at(16 - m, 57 - m), at(m, 57 - m)]);
    doorSil.setAttribute("d", face(0)); doorIn.setAttribute("d", face(2.4));
    const [a, b] = P(32, 14, 57);
    bob.setAttribute("transform", `rotate(${((d - 40) * 0.12).toFixed(2)} ${a.toFixed(2)} ${b.toFixed(2)})`);
  }
  // the cabinet's pair of glass doors, hinged at its two sides
  function drawGlass(d) {
    const c = Math.cos(rad(d)), s = Math.sin(rad(d)), face = (y, k, m) => poly([[m, 22 + m], [14.5 - m, 22 + m], [14.5 - m, 57.5 - m], [m, 57.5 - m]].map(([u, z]) => P(11.4 + u * s, y + k * u * c, z)));
    glass[0].setAttribute("d", face(26.5, 1, 0)); glass[1].setAttribute("d", face(55.5, -1, 0));
    panes.setAttribute("d", face(26.5, 1, 2) + face(55.5, -1, 2));
  }
  const parts = [
    { a: spring(REST[0]), draw: drawLid, sil: lidSil, at: P(CX + CW / 2, CY + CD / 2, CZ), last: NaN },
    { a: spring(REST[1]), draw: drawDoor, sil: doorSil, at: P(32, 14, 38), last: NaN },
    { a: spring(REST[2]), draw: drawGlass, sil: glass, at: P(11, 41, 40), last: NaN },
  ];
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) { if (stepS(q.a, dt)) m = true; if (q.a.x !== q.last) q.draw(q.last = q.a.x); }
    return m;
  });
  bag.add(B.unregister);

  function near(p) {
    over = p;
    const d = parts.map((q) => (p ? Math.hypot(p[0] - q.at[0], p[1] - q.at[1]) : 0)), act = d.indexOf(Math.min(...d));
    parts.forEach((q, i) => {
      q.a.t = p ? MAX * reach * clamp(1.2 - d[i] / 300, 0.12, 1) : REST[i];
      for (const el of [q.sil].flat()) el.classList.toggle("hi", i === act);
    });
    read.textContent = p ? Math.round(parts[act].a.t) + "°" : "rest";
    B.wake();
  }
  near(null);
  bag.add(pointer(stage, { move: near, leave: () => near(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; near(over); }, destroy: bag.dispose };
}

hairline({
  name: "antiqueshop",
  means: "An antique shop cut open: the chest, the tall clock and the china cabinet swing open, the nearer to the pointer the wider.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.95, 1],
  tour: [[200, 233], [215, 135], [156, 136], null],
  mount,
});
