/**
 * Earth-sheltered house: a grassy mound with a curved stone front let into
 * it, a round door, two round windows, a chimney and stepping stones. The
 * door follows the pointer's hand round its hinge and the windows swing after
 * it, the nearer one wider. At rest the door, bright, stands ajar. The slider
 * is how wide it may open.
 *
 * The pattern: discs turning on a hinge, aimed on the ground's plane.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, seg, unproj,
  spring, stepS, disposer, mk, place, pointer, put, register, solid,
} = HL;

const F = 20, HW = 52, HT = 43, BACK = 56, RB = 69;
const LEAVES = [{ c: -32, z: 16, r: 8.2, rest: 2 }, { c: 35, z: 16, r: 8.2, rest: 2 }, { c: 2, z: 18.6, r: 17, rest: 10 }];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-49, 49, -5], [49, -49, -5], [49, 49, -5], [-12, -18, 64]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const cyl = (x, y, r, z0, z1, b = 1, n = 28) => put(solid(g), prism(P, front, disc(x, y, r, n), b ? disc(x, y, r - b, n) : null, z0, z1));

  cyl(0, 0, RB, -5, 0, 1.6, 72);
  // the mound: the front's own curve, carried back and closed down
  const skin = (a, t) => { const k = Math.sqrt(Math.max(0, 1 - t * t)); return [HW * k * (1 + 0.12 * Math.sin(Math.PI * t)) * Math.cos(a), F - t * (F + BACK), HT * k * (1 + 0.3 * Math.sin(Math.PI * t)) * Math.sin(a)]; };
  const arc = (t, s = 1, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const q = skin((i / n) * Math.PI, t); return P(q[0] * s, q[1], q[2] * s); });
  const pts = [];
  for (let k = 0; k <= 24; k++) pts.push(...arc(k / 24));
  cyl(-13, -22, 5.4, 34, 60, 0); cyl(-13, -22, 7, 60, 63.4, 1);
  const hill = hull(pts);
  line(poly(hill), "sil");
  // how far inside the mound's outline a screen point lies
  const inside = (q) => Math.min(...hill.map((a, i) => { const b = hill[(i + 1) % hill.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 0.01 ? 99 : Math.abs((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) / l; }));
  // tufts of grass
  for (const [a, t] of [[1.9, 0.16], [1.35, 0.2], [0.85, 0.17], [1.62, 0.36], [1.1, 0.4], [0.5, 0.33], [0.72, 0.52], [0.3, 0.12], [0.26, 0.56], [1.3, 0.58], [2.15, 0.34]]) {
    const q = P(...skin(a, t));
    if (inside(q) > 12) line([[-4, -5], [0, -7.5], [4, -5]].map(([u, v]) => seg([q[0] + u * 0.3, q[1]], [q[0] + u, q[1] + v])).join(""));
  }
  // the stone front: its face, its ring of stones
  line(poly(arc(0)), "sil");
  line(open(arc(0, 0.9)));
  for (let k = 1; k < 16; k++) { const a = (k / 16) * Math.PI, o = skin(a, 0); line(seg(P(o[0], F, o[2]), P(o[0] * 0.9, F, o[2] * 0.9))); }
  // the path and two round shrubs
  for (const [x, y, r] of [[5, 29, 7], [1, 43, 6.4], [8, 56, 6]]) line(poly(ringAt(P, disc(x, y, r), 0.2)), "");
  const shrub = (x, y, r) => { const c = P(x, y, r * 0.75); line(poly(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI, q = r * 2.1 + 0.9 * Math.cos(8 * a); return [c[0] + q * Math.cos(a), c[1] + q * Math.sin(a) * 0.9]; })), "sil"); };
  shrub(52, 24, 7); shrub(-50, 25, 5.4);

  // round openings, and the leaves that close them
  const round = (c, z, r, n = 44) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI; return [c + r * Math.cos(a), z + r * Math.sin(a)]; });
  for (const o of LEAVES) {
    line(poly(round(o.c, o.z, o.r + 2).map(([x, z]) => P(x, F, z))), "");
    line(poly(round(o.c, o.z, o.r).map(([x, z]) => P(x, F, z))), "");
    const d = o.r * 0.42, far = round(o.c + d, o.z + 0.816 * d, o.r), off = far.findIndex(([x, z], i) => Math.hypot(x - o.c, z - o.z) > o.r && Math.hypot(far[(i + 1) % 44][0] - o.c, far[(i + 1) % 44][1] - o.z) <= o.r);
    line(open(far.slice(off + 1).concat(far.slice(0, off + 1)).filter(([x, z]) => Math.hypot(x - o.c, z - o.z) < o.r).map(([x, z]) => P(x, F, z))));
  }
  const leaves = LEAVES.map((o) => {
    const grp = mk("g", {}, g);
    return { ...o, hx: o.c - o.r, sil: line("", "sil", grp), in: line("", "nf lo", grp), knob: mk("circle", { r: o.r > 10 ? 2.4 : 0.01, class: "dot m" }, grp), a: spring(o.rest), last: NaN };
  });
  const door = leaves[2];

  const B = register(stage, (dt) => {
    let m = false;
    for (const o of leaves) {
      if (stepS(o.a, dt)) m = true;
      if (o.a.x === o.last) continue;
      const a = ((o.last = o.a.x) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), th = o.r > 10 ? 2.4 : 1.2;
      // u along the leaf from its hinge, w out of its outer face
      const at = (u, z, w) => P(o.hx + u * c - w * s, F + 0.4 + u * s + w * c, z);
      const ring = (r, w) => round(o.r, o.z, r).map(([u, z]) => at(u, z, w)), w = c - s > 0 ? th : 0;
      o.sil.setAttribute("d", poly(hull(ring(o.r, 0).concat(ring(o.r, th)))));
      const R = o.r * 0.8, bars = o.r > 10 ? [-0.5, 0, 0.5] : [0];
      o.in.setAttribute("d", poly(ring(R, w)) + bars.map((k) => { const h = R * Math.sqrt(1 - k * k); return seg(at(o.r + k * R, o.z - h, w), at(o.r + k * R, o.z + h, w)); }).join("") + (o.r > 10 ? "" : seg(at(o.r - R, o.z, w), at(o.r + R, o.z, w))));
      place(o.knob, at(o.r * 1.62, o.z, w));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { for (const o of leaves) o.a.t = o.rest; read.textContent = "rest"; B.wake(); return; }
    const q = unproj(C, p[0], p[1], door.z), a = (Math.atan2(q[1] - F, q[0] - door.hx) * 180) / Math.PI;
    door.a.t = clamp(a < -90 ? 180 : a, 2, reach);
    for (const o of leaves.slice(0, 2)) o.a.t = (door.a.t / reach) * 115 * clamp(1.15 - Math.abs(p[0] - P(o.c, F, o.z)[0]) / 190, 0.25, 1);
    read.textContent = Math.round(door.a.t) + "°";
    B.wake();
  }
  door.sil.classList.add("hi");
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "earthhouse",
  means: "A house sheltered in a grassy mound: its round door swings on its hinge to follow the pointer, the windows after it.",
  rules: [1, 3, 5, 8],
  range: [60, 112, 120],
  tour: [[160, 225], [112, 188], [90, 180], null],
  mount,
});
