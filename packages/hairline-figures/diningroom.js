/**
 * Dining room: a long table laid for six under a big branched chandelier, with
 * a sideboard and a pair of arched windows behind. The chair nearest the
 * pointer pulls out from the table, its neighbours less, and the chandelier
 * comes down over the cloth. At rest the chandelier hangs high and bright and
 * two chairs stand a little out. The slider is how far the chairs pull.
 *
 * The pattern: a falloff round a table, one spring per part; chairs are picked
 * by their resting seats, never by where they have slid to.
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

// each chair: its tucked centre and the way it pulls
const CHAIRS = [[40, 35, 0, -1], [66, 35, 0, -1], [19, 50, -1, 0], [87, 50, 1, 0], [40, 65, 0, 1], [66, 65, 0, 1]];
const REST = [1, 2, 0.5, 2, 1, 5], MAX = 13, LX = 53, LY = 50, HIGH = 55, LOW = 34;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, box, cyl, cone, pill, fy, fx, top } = kit(svg, 1.82, 108, 98, 88);
  let pull = value, over = null;

  // two arched windows on one wall; a sideboard under a round mirror on the other
  for (const y of [18, 56]) for (const [o, cls] of [[0, ""], [2.4, "nf lo"]]) {
    const arch = Array.from({ length: 17 }, (_, i) => { const a = i * Math.PI / 16; return P(0, y + 13 + (13 - o) * Math.cos(a), 56 + (13 - o) * Math.sin(a)); });
    line(g, poly([P(0, y + o, 18 + o), ...arch.reverse(), P(0, y + 26 - o, 18 + o)]), cls);
    if (o) line(g, seg(P(0, y + 13, 18 + o), P(0, y + 13, 69 - o)) + seg(P(0, y + o, 54), P(0, y + 26 - o, 54)));
  }
  for (const r of [13, 10.6]) line(g, poly(circ(r, 40).map((q) => P(53 + q.u, 0, 55 + q.v))), r > 12 ? "" : "nf lo");
  box(g, 28, 1, 78, 12, 3, 25);
  for (const x of [30, 46.4, 62.8]) { line(g, fy(12, x, 5, x + 13.4, 22)); line(g, seg(P(x + 5, 12, 18), P(x + 8.4, 12, 18)), "nf"); }
  cyl(g, 35, 6, 3, 25, 34); cyl(g, 71, 6, 3, 25, 34);
  line(g, top(0, 10, 22, 98, 80, 5));
  line(g, top(0, 13, 25, 95, 77, 3));

  const chairs = CHAIRS.map(([x, y, dx, dy], i) => ({ x, y, dx, dy, at: P(x, y, 16), g: mk("g", {}, g), s: spring(REST[i]), last: NaN }));
  for (const c of chairs) {
    for (const [a, b] of [[-5, -5], [5, -5], [-5, 5], [5, 5]]) box(c.g, c.x + a - 0.9, c.y + b - 0.9, c.x + a + 0.9, c.y + b + 0.9, 0, 13, 0.5);
    box(c.g, c.x - 6.5, c.y - 6.5, c.x + 6.5, c.y + 6.5, 13, 16, 2);
    // the back, on the side away from the table
    const bx = c.x + c.dx * 5.3, by = c.y + c.dy * 5.3;
    c.back = c.dx ? box(c.g, bx - 1.2, by - 6.5, bx + 1.2, by + 6.5, 16, 36, 1) : box(c.g, bx - 6.5, by - 1.2, bx + 6.5, by + 1.2, 16, 36, 1);
    line(c.g, c.dx ? fx(bx + 1.2, by - 4.4, 19, by + 4.4, 33) : fy(by + 1.2, bx - 4.4, 19, bx + 4.4, 33));
  }
  // the table stands between the far chairs and the near ones
  const table = mk("g", {}, g);
  for (const [a, b] of [[30, 43], [76, 43], [30, 57], [76, 57]]) box(table, a - 1.6, b - 1.6, a + 1.6, b + 1.6, 0, 22, 0.8);
  box(table, 25, 38, 81, 62, 22, 25, 3, 1.2);
  for (const [a, b] of [[40, 42.5], [66, 42.5], [30, 50], [76, 50], [40, 57.5], [66, 57.5]]) { line(table, poly(disc(a, b, 3.6).map((q) => P(q.u, q.v, 25))), ""); line(table, poly(disc(a, b, 2).map((q) => P(q.u, q.v, 25)))); }
  cone(table, 53, 50, 2, 3.6, 25, 29);
  chairs.slice(3).forEach((c) => g.append(c.g));

  // the chandelier: one group, hung from a beam, that only rides up and down
  const cord = line(g, "", "nf sil"), lamp = mk("g", {}, g);
  box(g, LX - 2, 0, LX + 2, LY + 2, 83, 87, 0.8);
  const tip = (a) => [LX + 19 * Math.cos(a), LY + 19 * Math.sin(a)];
  const arms = Array.from({ length: 8 }, (_, i) => i * Math.PI / 4 + 0.39).sort((a, b) => Math.cos(a) + Math.sin(a) - Math.cos(b) - Math.sin(b));
  const lit = [];
  const arm = (a) => {
    const [x, y] = tip(a);
    lit.push(line(lamp, open(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return P(lerp(LX, x, t), lerp(LY, y, t), 3 - 9 * Math.sin(t * Math.PI * 0.95) + 4 * t * t); })), "nf sil"));
    cyl(lamp, x, y, 2.4, 6, 7.4, 0); cyl(lamp, x, y, 0.9, 7.4, 10, 0);
    lit.push(cone(lamp, x, y, 4, 2.2, 9.5, 15));
  };
  arms.slice(0, 4).forEach(arm);
  lit.push(pill(lamp, [LX, LY, -5], [LX, LY, -5], 2), pill(lamp, [LX, LY, 1], [LX, LY, 5], 3.4), pill(lamp, [LX, LY, 9], [LX, LY, 18], 1.5));
  arms.slice(4).forEach(arm);
  const hang = spring(HIGH), y0 = P(0, 0, 0)[1];
  let lastZ = NaN;

  const B = register(stage, (dt) => {
    let m = stepS(hang, dt);
    for (const c of chairs) {
      if (stepS(c.s, dt)) m = true;
      if (c.s.x === c.last) continue;
      c.last = c.s.x;
      const a = P(0, 0, 0), b = P(c.dx * c.last, c.dy * c.last, 0);
      c.g.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`);
    }
    if (hang.x !== lastZ) {
      lastZ = hang.x;
      lamp.setAttribute("transform", `translate(0 ${(P(0, 0, lastZ)[1] - y0).toFixed(2)})`);
      cord.setAttribute("d", seg(P(LX, LY, 83), P(LX, LY, lastZ + 18)));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    over = p;
    let k = -1;
    const far = (c) => Math.hypot(p[0] - c.at[0], p[1] - c.at[1]);
    if (p) chairs.forEach((c, i) => { if (k < 0 || far(c) < far(chairs[k])) k = i; });
    chairs.forEach((c, i) => {
      c.s.t = p ? MAX * pull * Math.max(0.2, 1 - Math.hypot(c.x - chairs[k].x, c.y - chairs[k].y) / 62) : REST[i];
      c.back.sil.classList.toggle("hi", i === k);
    });
    lit.forEach((e) => e.classList.toggle("hi", !p));
    hang.t = p ? LOW : HIGH;
    read.textContent = p ? Math.round(chairs[k].s.t * 4) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { pull = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "diningroom",
  means: "A dining room: the chair nearest the pointer pulls out from the long table and the chandelier comes down.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1.15],
  tour: [[140, 220], [195, 228], [262, 214], null],
  mount,
});
