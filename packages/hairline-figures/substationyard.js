/**
 * Substation yard: a fenced yard with a steel gantry at the back, three lines
 * of disconnect switches on ribbed insulator posts and a transformer with its
 * fins, bushings and oil drum in front. The blade nearest the pointer swings
 * up off its contact, further the further along it the pointer is, and its
 * neighbours follow less. At rest one blade stands a little open, bright. The
 * slider is how wide a blade may open.
 *
 * The pattern: a row picked on one fixed plane, a spring on each blade.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, ringAt, rings, run, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: boxes, drums, round bars and face lines, all opaque. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const path = (to, d, cls = "nf lo") => mk("path", { class: cls, d }, to);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 0.8) => {
    const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, b, z0, z1));
    return s;
  };
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (to, x, y, R, z0, z1, R1 = R) => {
    const s = solid(to), foot = at(circ(R, 32), x, y), top = at(circ(R1, 32), x, y), b = Math.min(1, R1 * 0.3);
    put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(at(circ(R1 - b, 32), x, y), front), z1)) });
    return s;
  };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 24 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 12), b + r * S * Math.sin(i * Math.PI / 12)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (pts) => open(pts.map((p) => P(...p)));
  return { P, front, path, box, at, drum, bar, line };
}

const S = 1.5, X = 150, Y = 124, G = 5, ROWS = [30, 62, 94], XH = 46, XC = 86, ZB = 43, REST = [0.1, 0.42, 0.04];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  let wide = value, over = null;
  fit(C, [[0, 0, 84], [X, 0, 0], [0, Y, 0], [X, Y, 0]], 200, 164);
  const { path, box, drum, bar, line } = kit(C, S);
  const g = mk("g", {}, svg);
  const ribbed = (to, x, y, z0, z1, R, n) => {
    const h = (z1 - z0) / n;
    for (let i = 0; i < n; i++) drum(to, x, y, R, z0 + i * h, z0 + (i + 1) * h, R * 0.55);
  };
  const fence = (pts, h) => {
    for (const z of [0.45, 1]) path(g, line(pts.map(([x, y]) => [x, y, G + h * z])), z === 1 ? "nf" : "nf lo");
    for (let i = 1; i < pts.length; i++) {
      const [a, b] = [pts[i - 1], pts[i]], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 18);
      for (let k = i > 1 ? 1 : 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; path(g, bar([[x, y, G], [x, y, G + h + 1]], 0.8), ""); }
    }
  };
  box(g, 0, 0, X, Y, 0, G, 4);
  fence([[5, Y - 5], [5, 5], [X - 5, 5]], 17);
  // the gantry: two braced towers and a trussed beam
  const tower = (y) => {
    for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) path(g, bar([[16 + u * 5, y + v * 5, G], [16 + u * 2.5, y + v * 2.5, 73]], 0.9), "");
    const zig = Array.from({ length: 6 }, (_, i) => { const k = 5 - i * 0.5, z = G + i * 14; return [16 + k, y + (i % 2 ? k : -k), z]; });
    path(g, line(zig), "nf");
  };
  tower(12);
  box(g, 13, 8, 19, 116, 74, 81);
  path(g, line(Array.from({ length: 19 }, (_, i) => [19, 10 + i * 5.8, i % 2 ? 80 : 75])));
  tower(112);
  for (const y of ROWS) {
    path(g, line([0, 1, 2, 3, 4, 5].map((i) => { const t = i / 5; return [19 + (XH - 19) * t, y, 58 + (ZB + 2 - 58) * t - 12 * t * (1 - t)]; })), "nf");
    ribbed(g, 19, y, 56, 74, 3.6, 3);
  }
  // the switches: a stand, two ribbed posts and a blade from hinge to contact
  const blades = ROWS.map((y) => {
    box(g, XH - 5, y - 5, XC + 5, y + 5, G, G + 8);
    ribbed(g, XH, y, G + 8, ZB - 3, 4.6, 4);
    ribbed(g, XC, y, G + 8, ZB - 3, 4.6, 4);
    box(g, XC - 4, y - 4, XC + 4, y + 4, ZB - 3, ZB, 1.5);
    box(g, XH - 4, y - 4, XH + 4, y + 4, ZB - 3, ZB, 1.5);
    const arm = path(g, "", "sil"), tip = path(g, "", "sil"), cap = path(g, bar([[XH, y - 4, ZB + 2], [XH, y + 4, ZB + 2]], 2.6), "sil");
    path(g, line([0, 1, 2, 3, 4, 5].map((i) => { const t = i / 5; return [XC + 4 + (111 - XC - 4) * t, y + (62 + (y - 62) * 0.56 - y) * t, ZB - 1 + (62 - ZB) * t - 14 * t * (1 - t)]; })), "nf");
    return { y, arm, tip, cap, sp: spring(0), last: NaN };
  });
  // the transformer: tank, fins, three bushings and the oil drum on its legs
  box(g, 98, 36, 128, 88, G, 34, 2);
  for (const y of ROWS) { const v = 62 + (y - 62) * 0.56; ribbed(g, 111, v, 34, 58, 4.4, 4); path(g, bar([[111, v, 58], [111, v, 62]], 1.2), ""); }
  for (const y of [46, 78]) box(g, 121, y - 2, 125, y + 2, 34, 42);
  path(g, bar([[123, 42, 46], [123, 82, 46]], 5.5), "sil");
  for (const y of [52, 72]) path(g, line([[123, y, 51.5], [127, y, 49.5], [128.4, y, 46], [127, y, 42]]));
  for (let i = 0; i < 7; i++) box(g, 128, 38 + i * 7, 138, 41.5 + i * 7, G + 4, 30);
  fence([[X - 5, 5], [X - 5, Y - 5], [5, Y - 5]], 11);

  const B = register(stage, (dt) => {
    let more = false;
    for (const b of blades) {
      more = stepS(b.sp, dt) || more;
      if (b.sp.x === b.last) continue;
      b.last = b.sp.x;
      const a = rad(b.sp.x * wide), L = XC - XH + 3, p = (k) => [XH + k * L * Math.cos(a), b.y, ZB + 2 + k * L * Math.sin(a)];
      b.arm.setAttribute("d", bar([p(0), p(0.94)], 2.3));
      b.tip.setAttribute("d", bar([p(0.84), p(1)], 3.5));
    }
    return more;
  });
  bag.add(B.unregister);
  function retarget() {
    const near = over ? ROWS.reduce((m, y, i) => (Math.abs(y - over[1]) < Math.abs(ROWS[m] - over[1]) ? i : m), 0) : 1;
    const k = over ? clamp((over[0] - 5) / 60, 0.4, 1) : 0;
    blades.forEach((b, i) => {
      b.sp.t = over ? k * [1, 0.72, 0.45][Math.abs(i - near)] : REST[i];
      for (const el of [b.arm, b.tip, b.cap]) el.classList.toggle("hi", i === near);
    });
    read.textContent = over ? Math.round(132 * (1 - k)) + " kV" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], ZB); over = q[0] > -30 && q[0] < 180 && q[1] > -30 && q[1] < 150 ? q : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { wide = v; for (const b of blades) b.last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "substationyard",
  means: "An electrical substation: the switch blade nearest the pointer swings up off its contact and cuts the line.",
  rules: [1, 3, 4, 6],
  range: [50, 78, 88],
  tour: [[200, 130], [150, 150], [240, 110], null],
  mount,
});
