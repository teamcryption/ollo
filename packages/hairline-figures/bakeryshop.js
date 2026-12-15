/**
 * Bakery shop: two walls of a bakery with three slanted bread racks, a deck
 * oven under its flue and a counter in front. The pointer opens the oven: its
 * door swings back and the trays slide out, the one at the pointer's height
 * farthest, the others after it. At rest the door stands just ajar, bright.
 * The slider is the stagger.
 *
 * The pattern: one of many in a stack (riffle); the hit is the resting height
 * of each tray on the oven's face.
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
const OX = 50, OW = 46, OY = 28, HX = OX + 3, DW = OW - 6, Z0 = 8, Z1 = 56;
const TRAYS = [11, 26, 41], AJAR = 0.05, OUT = 45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const { P, front, g, line, box, cyl, pill, fy, top } = kit(svg, 1.9, 106, 100, 76);

  // three slanted racks on the far wall: long loaves, round loaves, baguettes
  const A0 = 8, A1 = 70;
  [10, 31, 52].forEach((z, r) => {
    const edge = [[0, z + 8], [0, z + 10], [17, z + 2], [18, z + 4], [19, z + 4], [19, z]];
    const at = (y) => edge.map(([x, h]) => P(x, y, h));
    line(g, poly(hull(at(A0).concat(at(A1)))), "sil");
    const on = (x, y, h) => [x, y, z + 10 - (x * 8) / 17 + h];
    if (r === 2) for (let y = A0 + 4; y < A1 - 2; y += 7.8) {
      pill(g, on(3, y, 2.2), on(15, y, 2.2), 2.2);
      for (const x of [5, 9, 13]) line(g, seg(P(...on(x - 1, y - 1, 4)), P(...on(x + 1, y + 1, 4))));
    } else if (r === 1) for (let y = A0 + 7; y < A1 - 4; y += 12) {
      pill(g, on(8.4, y - 0.8, 4), on(9.6, y + 0.8, 4), 4.6);
      line(g, seg(P(...on(6, y, 8.4)), P(...on(12, y, 8.4))) + seg(P(...on(9, y - 2.6, 8.4)), P(...on(9, y + 2.6, 8.4))));
    } else for (let y = A0 + 9; y < A1 - 6; y += 15) {
      pill(g, on(9, y - 3.4, 3.4), on(9, y + 3.4, 3.4), 4);
      for (const d of [-3, 0, 3]) line(g, seg(P(...on(7, y + d, 7)), P(...on(11, y + d, 7))));
    }
    line(g, open([P(19, A0, z + 4), P(19, A1, z + 4), P(19, A1, z)]));
  });
  for (const y of [A0 + 1, A1 - 2]) box(g, 19, y, 20.6, y + 1.6, 0, 66, 0.5, 0.3);

  // the oven: its flue, body, mouth and the trays' resting lips
  cyl(g, OX + OW / 2, 12, 5, 60, 75, 1);
  box(g, OX, 0, OX + OW, OY, 0, 62, 2.4, 1.2);
  line(g, fy(OY, HX, Z0, HX + DW, Z1), "");
  line(g, open([P(HX + 6, OY, Z1), P(HX + 6, OY, Z0 + 4.9), P(HX + DW, OY, Z0 + 4.9)]));
  for (const z of TRAYS) line(g, fy(OY, HX + 2, z, HX + DW - 2, z + 2, 0.5), "");
  for (let k = 0; k < 3; k++) line(g, poly(circ(1.1, 14).map((q) => P(OX + 10 + k * 6 + q.u, OY, 4 + q.v))));

  const door = mk("g", {}, g), leaf = line(door, "", "sil"), glass = line(door, ""), grip = line(door, "", "nf sil");
  const trays = TRAYS.map((z) => {
    const grp = mk("g", {}, g);
    return { z, sy: P(HX + DW / 2, OY, z + 1)[1], s: solid(grp), buns: [0, 1, 2, 3, 4, 5].map(() => line(grp, "", "sil")), e: tween(0), last: NaN };
  });

  // the counter: a till, a basket of loaves and a cake under its dome
  box(g, 32, 82, 102, 96, 0, 22, 2);
  for (let k = 0; k < 4; k++) line(g, fy(96, 36 + k * 16, 4, 48 + k * 16, 18, 1.4));
  box(g, 30, 80.5, 104, 97.5, 22, 24.4, 2.4, 1);
  box(g, 36, 84, 50, 94, 24.4, 29, 1.4);
  line(g, poly(hull([[37, 85, 29], [49, 85, 29], [37, 85, 38], [49, 85, 38], [37, 87, 29], [49, 87, 29]].map((p) => P(...p)))), "sil");
  line(g, fy(86.4, 39, 31, 47, 36.4));
  cyl(g, 66, 89, 6.4, 24.4, 26);
  const dome = [];
  for (let i = 0; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); dome.push(...ringAt(P, disc(66, 89, 5.6 * Math.cos(a) + 0.05), 27.6 + 6 * Math.sin(a))); }
  line(g, poly(hull(ringAt(P, disc(66, 89, 5.6), 26).concat(dome))), "sil");
  cyl(g, 66, 89, 1, 33.4, 35.4, 0);
  for (const x of [84, 88.5, 93]) pill(g, [x, 85.5, 28], [x, 92, 28], 2.2);
  box(g, 80, 85, 97, 94, 24.4, 28.4, 2.4);

  function drawDoor(o) {
    const a = o * 1.6, c = Math.cos(a), s = Math.sin(a);
    const at = (u, w, z) => P(HX + u * c - w * s, OY + u * s + w * c, z);
    const pts = [];
    for (const u of [0, DW]) for (const w of [0, 2]) for (const z of [Z0, Z1]) pts.push(at(u, w, z));
    leaf.setAttribute("d", poly(fillet(hull(pts), Array(hull(pts).length).fill(1.2), 3)));
    const w = a < Math.PI / 4 ? 2 : 0;
    glass.setAttribute("d", poly(rrect(6, Z0 + 8, DW - 6, Z1 - 7, 2, 4).map((q) => at(q.u, w, q.v))));
    grip.setAttribute("d", w ? seg(at(DW - 3, 3.6, 22), at(DW - 3, 3.6, 42)) : "");
  }
  function drawTray(t, e) {
    const y1 = OY + e, x0 = HX + 2, x1 = HX + DW - 2, on = e > 0.6;
    if (on) { const [r, i] = rings(x0, OY, x1, y1, 1.2, Math.min(0.9, e / 3)); put(t.s, prism(P, front, r, i, t.z, t.z + 2)); } else put(t.s, { sil: "", crease: "" });
    t.buns.forEach((b, k) => {
      const y = y1 - (k < 3 ? 22 : 8), x = x0 + 6.5 + (k % 3) * 11.5, back = Math.max(OY + 1, y - 2.4), near = y + 2.4;
      if (near < OY + 2) return b.setAttribute("d", "");
      const ring = (yy) => { const p = P(x, yy, t.z + 4.4); return circ(3.6 * 1.9, 20).map((q) => [p[0] + q.u, p[1] + q.v * 0.86]); };
      b.setAttribute("d", poly(hull(ring(back).concat(ring(near)))));
    });
  }

  const D = tween(AJAR);
  let lastD = NaN;
  const B = register(stage, (_dt, now) => {
    const o = tval(D, now);
    let m = !tdone(D, now);
    if (o !== lastD) drawDoor(lastD = o);
    for (const t of trays) {
      // a tray waits behind the door until the door has cleared it
      const e = Math.min(tval(t.e, now), OUT * clamp((o - 0.55) / 0.4, 0, 1));
      if (!tdone(t.e, now)) m = true;
      if (e !== t.last) drawTray(t, t.last = e);
    }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    tset(D, a < 0 ? AJAR : 1, now, a < 0 ? 120 : 0);
    trays.forEach((t, k) => {
      tset(t.e, a < 0 ? 0 : k === a ? OUT : 32 - 5 * Math.abs(k - a), now, a < 0 ? 0 : Math.abs(k - a) * stag);
      t.s.sil.classList.toggle("hi", k === a);
    });
    leaf.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : (a + 1) + " · " + OUT * 2 + " cm";
    B.wake();
  }
  setActive(-1);
  const pick = (p) => trays.reduce((b, t, k) => (Math.abs(p[1] - t.sy) < Math.abs(p[1] - trays[b].sy) ? k : b), 0);
  bag.add(pointer(stage, { move: (p) => setActive(pick(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "bakeryshop",
  means: "A bakery cut open: the oven door swings back and its trays slide out, the one at the pointer's height farthest.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 110],
  tour: [[256, 157], [256, 182], [256, 207], null],
  mount,
});
