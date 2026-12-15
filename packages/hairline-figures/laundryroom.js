/**
 * Laundry room: two walls of a room with a washer and a dryer side by side
 * under a shelf of towels, a basin by the other wall with shirts drying over
 * it, and a basket on the floor. The round doors swing open as the pointer
 * comes near: the one under it wide, the other a little. At rest the washer's
 * door stands open, bright. The shirts slide a little along their rail with it. The slider is how quickly they swing.
 *
 * The pattern: a falloff along a row, one spring per door; the hit is on the
 * machines' front plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's camera and its few builders: boxes, marks on a wall, round things. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const W3 = (pts) => pts.map((q) => P(...q));
  const pane = (pts, r = 1.4) => poly(soft(W3(pts), r));
  const rod = (p, pts, cls = "nf") => line(p, open(W3(pts)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => {
    const at = (R) => circ(R, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p);
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const ball = (p, x, y, z, r, cls = "") => {
    const c = P(x, y, z);
    return line(p, poly(circ(r * S, 40).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
  };
  // the point under the pointer on the wall plane y = y, as [x, z]
  const O = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const onY = (p, y) => {
    const x = (p[0] - O[0]) / (ax[0] - O[0]) + y;
    return [x, (p[1] - O[1] - (ax[1] - O[1]) * (x + y)) / (az[1] - O[1])];
  };
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const s = solid(g), b = 0.9, i = T - b;
  put(s, {
    sil: poly(soft(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), 2.4)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  return { C, P, g, soft, line, pane, rod, box, fy, fx, top, cyl, ball, onY, shift };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const W = 106, D = 94, H = 70, F = 32, HM = 40, R = 13.4, ZC = 18, MAX = 112, REST = [64, 0, 0];
const MX = [[28, 64], [67, 103]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, soft, line, rod, box, fy, fx, top, cyl, ball, onY, shift } = kit(svg, 1.98, W, D, H);

  // the shelf over the machines: towels, a bottle, a box of powder
  box(g, 30, 0, 102, 12, 50, 52, 0.8, 0.5);
  for (let i = 0; i < 3; i++) box(g, 33, 1, 50, 11, 52 + i * 4, 56 + i * 4, 2, 0.8);
  for (let i = 0; i < 2; i++) box(g, 54, 1, 70, 11, 52 + i * 4, 56 + i * 4, 2, 0.8);
  cyl(g, 78, 6, 4, 52, 62, 0.8);
  cyl(g, 78, 6, 2, 62, 65, 0.5);
  box(g, 86, 2, 98, 10, 52, 65, 0.8, 0.5);

  // the machines: a body, a control strip, the drum's mouth
  const ringY = (cx, y, r) => poly(circ(r, 44).map((q) => P(cx + q.u, y, ZC + q.v)));
  MX.forEach(([x0, x1], i) => {
    const cx = (x0 + x1) / 2;
    box(g, x0, 2, x1, F, 0, HM, 2, 1.1);
    rod(g, [[x0 + 1, F, HM - 6.4], [x1 - 1, F, HM - 6.4]], "nf lo");
    if (i) line(g, fy(F, x1 - 14, HM - 5, x1 - 4, HM - 2, 0.6));
    else line(g, fy(F, x0 + 3, HM - 5, x0 + 15, HM - 1.6, 0.6));
    line(g, poly(circ(1.9, 20).map((q) => P(cx + (i ? -10 : 8) + q.u, F, HM - 3.4 + q.v))), "");
    line(g, ringY(cx, F, R - 1), "");
    line(g, ringY(cx, F, R - 3.4), "");
    // the drum going back, and what is in it
    const c = [];
    for (let k = -8; k <= 8; k++) c.push([cx + k * 1.2, F, ZC - 4 + 2.4 * Math.sin(k * 0.9 + i * 2)]);
    rod(g, c);
    for (const a of i ? [40, 90, 140] : [60, 120]) rod(g, [[cx + 6 * Math.cos(rad(a)), F, ZC + 6 * Math.sin(rad(a))], [cx + 8.6 * Math.cos(rad(a)), F, ZC + 8.6 * Math.sin(rad(a))]], "nf lo");
  });

  // the rail on the left wall, two shirts on it, and the basin under them
  rod(g, [[0, 38, 62], [9, 38, 62], [9, 86, 62], [0, 86, 62]], "nf sil");
  const shirts = [50, 70].map((y) => {
    const el = mk("g", {}, g);
    rod(el, [[9, y, 62], [9, y, 59]]);
    const s = [[-3, 59], [-10, 55.6], [-11.4, 48], [-7.4, 47.4], [-6.8, 50], [-7, 36], [7, 36], [6.8, 50], [7.4, 47.4], [11.4, 48], [10, 55.6], [3, 59], [0, 57]];
    line(el, poly(soft(s.map(([u, z]) => P(9, y + u, z)), 1.8)), "");
    return el;
  });
  box(g, 0, 42, 24, 80, 0, 22, 1.2, 0);
  for (const y of [44, 62]) { line(g, fx(24, y, 2, y + 16, 19.6), ""); rod(g, [[24, y === 44 ? 57.6 : 64.4, 9], [24, y === 44 ? 57.6 : 64.4, 14]]); }
  box(g, 0, 40, 27, 82, 22, 27, 2, 1);
  line(g, top(27, 6, 45, 23, 77, 5), "");
  line(g, top(26, 8, 47.4, 21.6, 75, 4));
  rod(g, [[3.4, 61, 27], [3.4, 61, 34], [5, 61, 36], [10, 61, 36], [11.4, 61, 33.6]], "nf sil");

  // the doors, hinged on the left of each mouth
  const doors = MX.map(([x0, x1]) => {
    const s = solid(g), glass = line(g, "", "nf");
    return { s, glass, hx: (x0 + x1) / 2 - R, cx: (x0 + x1) / 2 };
  });
  function draw(d, deg) {
    const a = rad(deg), c = Math.cos(a), n = Math.sin(a);
    const ring = (r, t) => circ(r, 44).map((q) => P(d.hx + (R + q.u) * c - t * n, F + 0.4 + (R + q.u) * n + t * c, ZC + q.v));
    // seen from outside while nearly shut, from inside past the line of sight
    const t = c > n ? 2.4 : 0;
    put(d.s, { sil: poly(hull(ring(R, 0).concat(ring(R, 2.4)))), crease: poly(ring(R - 1.2, t)) });
    d.glass.setAttribute("d", poly(ring(R - 4.6, t)));
  }

  // the laundry basket, heaped
  const bk = (r, z) => circ(r, 44).map((q) => P(50 + q.u, 79 + q.v, z));
  line(g, poly(hull(bk(9.4, 0).concat(bk(13, 15)))), "sil");
  for (const z of [5, 9.6]) line(g, open(circ(9.4 + z * 0.24, 44).filter((q) => q.nu + q.nv > -0.02).sort((p, q) => p.u - p.v - q.u + q.v).map((q) => P(50 + q.u, 79 + q.v, z))));
  line(g, poly(bk(13, 15)), "");
  ball(g, 45, 76, 17, 6);
  ball(g, 54, 76, 17.4, 5.4);
  ball(g, 50, 83, 16.6, 6.4);
  const lip = circ(13, 44).filter((q) => q.nu + q.nv > -0.02).sort((p, q) => p.u - p.v - q.u + q.v);
  line(g, poly(lip.map((q) => P(50 + q.u, 79 + q.v, 15)).concat(lip.slice().reverse().map((q) => P(50 + q.u * 0.94, 79 + q.v * 0.94, 10.6)))), "fo");
  line(g, open(lip.map((q) => P(50 + q.u, 79 + q.v, 15))), "nf sil");

  const sp = REST.map((v) => spring(v, opt(value))), last = REST.map(() => NaN);
  const B = register(stage, (dt) => {
    let m = false;
    sp.forEach((s, i) => {
      if (stepS(s, dt)) m = true;
      if (s.x === last[i]) return;
      last[i] = s.x;
      // the shirts slide on their rail, the far one half as far
      if (i === 2) shirts.forEach((el, k) => shift(el, 0, s.x * (k ? 1 : 0.2), 0)); else draw(doors[i], s.x);
    });
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const x = p ? onY(p, F)[0] : 0, on = p && x > 65.5 ? 1 : 0;
    doors.forEach((d, i) => {
      const far = Math.max(0, Math.abs(x - d.cx) - 8);
      sp[i].t = p ? clamp(MAX - far * 1.7, 12, MAX) : REST[i];
      d.s.sil.classList.toggle("hi", i === on);
    });
    sp[2].t = p ? clamp((p[0] - 160) * 0.06, -3, 7) : 0;
    read.textContent = p ? Math.round(sp[on].t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => sp.forEach((s) => Object.assign(s, opt(v))), destroy: bag.dispose };
}

hairline({
  name: "laundryroom",
  means: "A laundry room cut open: the round doors of the washer and the dryer swing open as the pointer comes near.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[266, 206], [212, 180], [160, 190], null],
  mount,
});
