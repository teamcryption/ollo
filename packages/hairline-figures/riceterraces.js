/**
 * Rice terraces: a hillside cut into five curving steps of flooded paddies,
 * each behind its low bund and planted with tufts of rice, with a thatched
 * hut on stilts and two palms at the top. The paddies near the pointer rise
 * out of the hill, the farther the less, each on its own spring. At rest the
 * steps climb unevenly to the hut and one paddy is bright. The slider is how
 * high a paddy rises.
 *
 * The pattern: a continuous field (terrain), on stepped parts; the hit is on
 * each paddy's resting top.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, proj, ringAt, seg, unproj,
  spring, stepS, disposer, mk, pointer, register,
} = HL;

const BANDS = [[39, 57, 46, 2], [57, 76, 34, 3], [76, 95, 22, 4], [95, 115, 11, 4]], TOP = 58, OUT = 121, FAV = 4, REACH = 66;
const wob = (a, r) => r * (1 + 0.045 * Math.sin(a * 4.2 + r * 0.035) - 0.02 * Math.cos(a * 2));
const at = (r, a) => [wob(a, r) * Math.cos(a), wob(a, r) * Math.sin(a)];
const dot = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[OUT, 0, 0], [0, OUT, 0], [OUT * 0.72, OUT * 0.72, 0], [8, 8, 100]], 200, 168);
  const P = proj(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  // a curved step: r0 to r1 over the angles a0 to a1, drawn in by m, its corners rounded
  const plot = (r0, r1, a0, a1, m = 0) => {
    const N = 12, arc = (r, s, e, sh) => Array.from({ length: N + 1 }, (_, i) => at(r, s + sh / r + ((e - s - (2 * sh) / r) * i) / N));
    const inner = r0 > 0 ? arc(r0 + m, a0, a1, m) : [[m, m]], outer = arc(r1 - m, a0, a1, m).reverse(), pts = [...inner, ...outer];
    const R = pts.map(() => 0.01); for (const i of [0, inner.length - 1, inner.length, pts.length - 1]) R[i] = 2.4;
    return fillet(pts, R, 3);
  };
  // the points wind from the inner arc round the outer one; an edge faces us when it turns toward +x +y
  const step = (pts) => {
    const n = pts.length, fr = pts.map((p, i) => { const q = pts[(i + 1) % n]; return (p[1] - q[1]) - (p[0] - q[0]) > 1e-6; });
    return (z0, z1) => {
      const d = [];
      pts.forEach((p, i) => { const a = fr[(i + n - 1) % n], b = fr[i]; if (a !== b) d.push(P(...p, a ? z0 : z1), P(...p, b ? z0 : z1)); else d.push(P(...p, b ? z0 : z1)); });
      return poly(d);
    };
  };
  const flat = (pts, z) => poly(pts.map((p) => P(...p, z)));

  const H = Math.PI / 2;
  const earth = plot(0, OUT, 0, H), hill = plot(0, 39.5, 0, H);
  line(g, step(earth)(0, 5), "sil"); line(g, flat(plot(0, OUT, 0, H, 1.6), 5));
  line(g, step(hill)(5, TOP), "sil"); line(g, flat(plot(0, 39.5, 0, H, 1.6), TOP));

  // the palms behind, then the hut on its stilts
  const palm = (x, y, h) => {
    line(g, poly(hull([...ringAt(P, dot(x, y, 1.5), TOP), ...ringAt(P, dot(x + 2, y - 2, 1), TOP + h)])), "sil");
    const c = P(x + 2, y - 2, TOP + h);
    for (const [u, v] of [[-17, -2], [-11, -12], [2, -15], [13, -9], [17, 1], [-13, 8], [11, 9]]) {
      const m = [c[0] + u * 0.55, c[1] + v * 0.62 - 5], e = [c[0] + u, c[1] + v + 3];
      line(g, poly(fillet([c, [m[0], m[1] - 2], e, [m[0] - 0.5, m[1] + 3.2]], [0.5, 8, 0.8, 8], 5)), "sil");
    }
  };
  palm(4, 26, 30); palm(28, 4, 24);
  const bx = (x0, y0, x1, y1, z0, z1, cls = "sil") => line(g, poly(hull([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].flatMap(([x, y]) => [...ringAt(P, dot(x, y, 0.5, 8), z0), ...ringAt(P, dot(x, y, 0.5, 8), z1)]))), cls);
  for (const [x, y] of [[9, 25], [25, 9], [25, 25]]) bx(x - 0.6, y - 0.6, x + 0.6, y + 0.6, TOP, TOP + 6);
  bx(6, 6, 28, 28, TOP + 5, TOP + 7.5);
  bx(9, 9, 25, 25, TOP + 7.5, TOP + 18);
  line(g, poly([P(14, 25.5, TOP + 7.5), P(14, 25.5, TOP + 15), P(20, 25.5, TOP + 15), P(20, 25.5, TOP + 7.5)]), "");
  line(g, poly(fillet([[5, 29], [29, 29], [29, 5]].map(([x, y]) => P(x, y, TOP + 15)).concat([P(17, 10, TOP + 36), P(17, 24, TOP + 36)]), [1.5, 1.5, 1.5, 1.5, 1.5], 4)), "sil");
  line(g, seg(P(17, 23, TOP + 35), P(28, 28.4, TOP + 16)) + [0.3, 0.65].map((t) => seg(P(17, 23 - 11 * t, TOP + 35), P(28.5, 28 - 21 * t, TOP + 16))).join(""));

  // the paddies, from the hut down, the outer ends of each step before its middle
  const paddies = [];
  BANDS.forEach(([r0, r1, z, n], b) => {
    const cut = Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? (i / n) * H : ((i + (b % 2 ? 0.16 : -0.14)) / n) * H));
    Array.from({ length: n }, (_, i) => i).sort((i, j) => Math.abs(j - (n - 1) / 2) - Math.abs(i - (n - 1) / 2)).forEach((i) => {
      const a0 = cut[i], a1 = cut[i + 1], mid = at((r0 + r1) / 2, (a0 + a1) / 2), pts = plot(r0, r1 + 0.6, a0, a1), grp = mk("g", {}, g);
      const tufts = [];
      for (const rr of [r0 + 6.5, r1 - 6.5]) { const m = Math.max(2, Math.round((rr * (a1 - a0) - 6) / 7.5)); for (let k = 0; k < m; k++) tufts.push(at(rr, a0 + ((a1 - a0) * (k + 0.5 + (rr > r0 + 7 ? 0.1 : -0.1))) / m)); }
      paddies.push({ z: z + [0, 2.5, -1.5, 1.5][(i * 3 + b) % 4], mid, tufts, draw: step(pts), in: plot(r0, r1, a0, a1, 2.2), sil: line(grp, "", "sil"), bund: line(grp, ""), rice: line(grp, "", "nf"), h: spring(0), last: NaN });
    });
  });
  function draw(p, h) {
    if (h === p.last) return;
    p.last = h;
    const z = p.z + h;
    p.sil.setAttribute("d", p.draw(5, z));
    p.bund.setAttribute("d", flat(p.in, z));
    p.rice.setAttribute("d", p.tufts.map(([x, y]) => { const [u, v] = P(x, y, z); return open([[u - 2.4, v - 4], [u, v], [u + 2.4, v - 4]]) + seg([u, v], [u, v - 5.4]); }).join(""));
  }
  const B = register(stage, (dt) => { let m = false; for (const p of paddies) { if (stepS(p.h, dt)) m = true; draw(p, p.h.x); } return m; });
  bag.add(B.unregister);

  const rest = paddies.map((p) => P(...p.mid, p.z));
  function aim(pt) {
    let a = FAV, w = null;
    if (pt) {
      const far = (c) => Math.hypot(pt[0] - c[0], (pt[1] - c[1]) * 1.8);
      a = rest.reduce((b, c, i) => (far(c) < far(rest[b]) ? i : b), 0);
      w = unproj(C, ...pt, paddies[a].z);
    }
    paddies.forEach((p, i) => {
      const d = w ? Math.hypot(w[0] - p.mid[0], w[1] - p.mid[1]) : 0;
      p.h.t = w ? lift * Math.max(0.1, 1 - (d / REACH) ** 1.4) : 0;
      p.sil.classList.toggle("hi", i === a);
    });
    read.textContent = pt ? Math.round(paddies[a].z + paddies[a].h.t) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; }, destroy: bag.dispose };
}

hairline({
  name: "riceterraces",
  means: "A hillside of rice terraces below a thatched hut: the paddies near the pointer rise, the farther ones less.",
  rules: [1, 3, 5, 6],
  range: [10, 24, 30],
  tour: [[120, 215], [200, 227], [290, 215], null],
  mount,
});
