/**
 * Brickworks: a vaulted kiln with its arched door and firing holes, a square
 * chimney with a lip, a clay press with its hopper and flywheel, a belt
 * running out of the press, and pallets of stacked bricks. The pointer draws
 * green bricks out of the press along the belt, one after another, and the
 * chimney smokes the more the further they run. At rest three bricks are out,
 * the lead one bright. The slider is the gap between the bricks.
 *
 * The pattern: a run of parts paid out along a line by the pointer (spring).
 */
const {
  Cam, clamp, circ, facing, fit, hull, open, poly, prism, proj, ringAt, rrect, run, seg, spring, stepS,
  unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** A ring turned by a radians and moved to (x, y). */
const turn = (ring, x, y, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The camera and its few builders: a turned box, a round, marks on a top. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const setBar = (s, x, y, a, u0, v0, u1, v1, z0, z1, r = 1, b = 0.7) => put(s, prism(P, front,
    turn(rrect(u0, v0, u1, v1, r, 4), x, y, a), turn(rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(r - b, 0.2), 4), x, y, a), z0, z1));
  const bar = (p, ...q) => { const s = solid(p); setBar(s, ...q); return s; };
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => bar(p, 0, 0, 0, x0, y0, x1, y1, z0, z1, r, b);
  const disc = (x, y, r, n = 40) => turn(circ(r, n), x, y, 0);
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const top = (z, ring) => poly(ringAt(P, ring, z));
  return { C, P, front, g, line, setBar, bar, box, disc, cyl, top };
}
const W = 136, D = 112, N = 7, BL = 8, M0 = 31, M1 = 106, REST = 0.12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gap = value;
  const { C, P, front, g, line, bar, box, disc, cyl, top } = kit(svg, 1.66, [[-2, D, -4], [W, -2, -4], [W, D, -4], [-2, -2, 0], [64, 10, 100], [-2, 60, 40]], 168);
  box(g, -2, -2, W, D, -4, 0, 4, 1.4);

  // the kiln: a vault on low walls, as the hull of its two end profiles
  const arch = (y, i = 0) => {
    const pts = [[6 + i, 0], [56 - i, 0], [56 - i, 14]];
    for (let k = 0; k <= 16; k++) { const a = (k / 16) * Math.PI; pts.push([31 + (25 - i) * Math.cos(a), 14 + (25 - i) * Math.sin(a)]); }
    pts.push([6 + i, 14]);
    return pts.map(([x, z]) => P(x, y, z));
  };
  const kiln = solid(g);
  kiln.sil.setAttribute("d", poly(hull(arch(10).concat(arch(58)))));
  kiln.cr.setAttribute("d", open(arch(58, 1.2).slice(3, 20)));
  const door = (i) => { const p = [[22 + i, 0], [40 - i, 0]]; for (let k = 0; k <= 10; k++) { const a = (k / 10) * Math.PI; p.push([31 + (9 - i) * Math.cos(a), 14 + (9 - i) * Math.sin(a)]); } return p.map(([x, z]) => P(x, 58, z)); };
  line(kiln.g, poly(door(0)) + open(door(-3.5).slice(2)), "nf lo");
  line(kiln.g, [18, 34, 48].map((y) => poly([[y - 3, 0], [y + 3, 0], [y + 3, 6], [y, 9], [y - 3, 6]].map(([v, z]) => P(56, v, z)))).join(""));

  // the chimney, tapering, with its lip
  const ch = solid(g), [cx, cy] = [68, 12];
  ch.sil.setAttribute("d", poly(hull(ringAt(P, turn(rrect(-7, -7, 7, 7, 2, 4), cx, cy, 0), 0).concat(ringAt(P, turn(rrect(-4.6, -4.6, 4.6, 4.6, 1.4, 4), cx, cy, 0), 70)))));
  box(g, cx - 5.8, cy - 5.8, cx + 5.8, cy + 5.8, 68, 74, 1.6, 0.9);
  line(g, top(74, turn(rrect(-3.4, -3.4, 3.4, 3.4, 1, 4), cx, cy, 0)), "");

  // the press: its body, flywheel, the die it pushes clay through, and the hopper on top
  box(g, 100, 8, 128, 30, 0, 20, 2.4, 1.1);
  line(g, poly(rrect(107.5, 3, 120.5, 10, 1, 3).map((q) => P(q.u, 30, q.v))), "");
  const fw = (x, r) => Array.from({ length: 28 }, (_, k) => { const f = (k / 28) * Math.PI * 2; return P(x, 19 + r * Math.cos(f), 11 + r * Math.sin(f)); });
  const wheel = solid(g);
  wheel.sil.setAttribute("d", poly(hull(fw(128.5, 8.5).concat(fw(131, 8.5)))));
  wheel.cr.setAttribute("d", poly(fw(131, 6.4)) + [0, 1, 2].map((k) => { const f = (k / 3) * Math.PI * 2; return seg(P(131, 19 + 6.4 * Math.cos(f), 11 + 6.4 * Math.sin(f)), P(131, 19 - 6.4 * Math.cos(f), 11 - 6.4 * Math.sin(f))); }).join(""));
  const hop = solid(g);
  hop.sil.setAttribute("d", poly(hull(ringAt(P, rrect(106, 12, 122, 26, 2, 4), 20).concat(ringAt(P, rrect(101, 7, 127, 31, 2.4, 4), 34)))));
  hop.cr.setAttribute("d", poly(ringAt(P, rrect(102.2, 8.2, 125.8, 29.8, 1.6, 4), 34)));

  // the pallets of finished bricks: courses on the faces we see
  const stack = (x0, y0, x1, y1, h) => {
    box(g, x0, y0, x1, y1, 0, 2, 0.8, 0.6);
    const s = box(g, x0 + 1, y0 + 1, x1 - 1, y1 - 1, 2, h, 1, 0.8);
    let d = "";
    for (let z = 6, k = 0; z < h - 1; z += 4, k++) {
      d += seg(P(x1 - 1, y0 + 2, z), P(x1 - 1, y1 - 1, z)) + seg(P(x0 + 2, y1 - 1, z), P(x1 - 1, y1 - 1, z));
      for (let v = y0 + 6 + (k % 2) * 5; v < y1 - 3; v += 10) d += seg(P(x1 - 1, v, z - 4), P(x1 - 1, v, z));
      for (let u = x0 + 7 + (k % 2) * 5; u < x1 - 3; u += 10) d += seg(P(u, y1 - 1, z - 4), P(u, y1 - 1, z));
    }
    line(s.g, d);
  };
  stack(6, 76, 22, 100, 12);
  stack(70, 42, 94, 66, 14);
  stack(70, 74, 94, 98, 20);

  // the belt on its legs, the rollers across it, and the bricks it carries
  for (const y of [44, 96]) { box(g, 105, y, 108, y + 3, 0, 4, 0.6, 0.5); box(g, 120, y, 123, y + 3, 0, 4, 0.6, 0.5); }
  const belt = box(g, 103, M0, 125, M1 + 2, 3, 6, 1.2, 0.8);
  let rl = "";
  for (let y = M0 + 6; y < M1; y += 7) rl += seg(P(104, y, 6), P(124, y, 6));
  line(belt.g, rl);
  const bricks = Array.from({ length: N }, () => solid(g));
  const smoke = [0, 1, 2].map(() => line(g, ""));

  const sp = spring(REST, { k: 100, c: 18 });
  let last = "";
  const lead = (t) => M0 + BL + t * (M1 - M0 - BL);
  const out = (t) => bricks.filter((_, k) => lead(t) - k * (BL + 1.5 + gap * 4) - BL >= M0).length;
  function draw() {
    const t = sp.x, key = t.toFixed(4) + gap;
    if (key === last) return;
    last = key;
    bricks.forEach((b, k) => {
      const y = lead(t) - k * (BL + 1.5 + gap * 4);
      if (y - BL < M0) { b.sil.setAttribute("d", ""); b.cr.setAttribute("d", ""); return; }
      put(b, prism(P, front, rrect(106.5, y - BL, 121.5, y, 1, 4), rrect(107.2, y - BL + 0.7, 120.8, y - 0.7, 0.4, 4), 6, 13));
    });
    smoke.forEach((el, i) => {
      const s = clamp(t * 3 - i * 0.8, 0, 1);
      if (s <= 0) return el.setAttribute("d", "");
      const [x, y] = P(cx + i * 3, cy - i * 2, 80 + i * 9 * s), r = (4.5 + i * 3.4) * s * 1.66;
      el.setAttribute("d", poly(Array.from({ length: 22 }, (_, k) => { const f = (k / 22) * Math.PI * 2; return [x + r * Math.cos(f), y + 0.8 * r * Math.sin(f)]; })));
    });
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  bricks[0].sil.classList.add("hi");

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], 6), on = q && q[0] > -10 && q[0] < W + 10 && q[1] > -10 && q[1] < D + 10;
    sp.t = on ? clamp((q[1] - M0) / (M1 - M0 - 6), 0, 1) : REST;
    read.textContent = on ? out(sp.t) + (out(sp.t) === 1 ? " brick" : " bricks") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gap = v; last = ""; draw(); }, destroy: bag.dispose };
}

hairline({
  name: "brickworks",
  means: "A brickworks with a vaulted kiln, chimney and clay press: bricks slide out of the press along the belt as the pointer pulls.",
  rules: [1, 3, 5, 8],
  range: [0, 0.5, 1],
  tour: [[202, 259], [240, 232], [280, 215], null],
  mount,
});
