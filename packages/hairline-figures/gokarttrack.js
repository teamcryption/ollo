/**
 * Go-kart track: a kidney-shaped circuit lined with tyres, a start gantry and
 * four karts. The leading kart drives round to the pointer and the others
 * chase it. At rest the karts are strung out round the lap, the leader
 * bright. The slider is how far apart they run.
 *
 * The pattern: a position on a closed line, one spring per kart; the hit is
 * on the ground, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put, register, rings, rrect, solid, spring, stepS, unproj, disposer,
} = HL;

const S = 2.12, N = 260, HW = 10.5, LAP_M = 420;
const CTRL = [[40, 35], [58, 12], [50, -28], [24, -36], [0, -24], [-24, -36], [-50, -28], [-58, 12], [-40, 35], [0, 36]];
const REST = [0.06, -0.15, -0.4, -0.7], GAP = [0, 0.085, 0.17, 0.255];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-76, -56, 0], [76, 56, -6], [76, -56, 0], [-76, 56, 0], [-40, -36, 20]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, c] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, c, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0, n = 24) => { const at = (R) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p); put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1)); return s; };
  const face = (p, pts, cls = "") => mk("path", { class: cls, d: poly(pts.map((q) => P(...q))) }, p);
  const line = (p, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, p);
  // a limb: the hull of round joints [x, y, z, r]
  const limb = (js) => poly(hull(js.flatMap(([x, y, z, r]) => { const [a, b] = P(x, y, z); return Array.from({ length: 14 }, (_, i) => [a + r * S * Math.cos(i * 0.4488), b + r * S * Math.sin(i * 0.4488)]); })));
  // the centre line, a closed spline walked at even steps
  const raw = [], M = CTRL.length;
  for (let i = 0; i < M; i++) for (let s = 0; s < 40; s++) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => CTRL[(i + k + M) % M]), t = s / 40;
    raw.push([0, 1].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)));
  }
  const even = (pts, n) => {
    const L = [0];
    for (let i = 0; i < pts.length; i++) { const q = pts[(i + 1) % pts.length]; L.push(L[i] + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1])); }
    const out = [];
    for (let k = 0, i = 0; k < n; k++) {
      const s = (k / n) * L[pts.length];
      while (L[i + 1] < s) i++;
      const f = (s - L[i]) / (L[i + 1] - L[i] || 1), q = pts[(i + 1) % pts.length];
      out.push([lerp(pts[i][0], q[0], f), lerp(pts[i][1], q[1], f)]);
    }
    return { pts: out, len: L[pts.length] };
  };
  const mid = even(raw, N).pts;
  const dir = (i) => { const a = mid[(i - 2 + N) % N], b = mid[(i + 2) % N], n = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / n, (b[1] - a[1]) / n]; };
  const off = (o) => mid.map((q, i) => { const d = dir(i); return [q[0] + d[1] * o, q[1] - d[0] * o]; });
  const side = off(1).reduce((a, q) => a + Math.hypot(...q), 0) > mid.reduce((a, q) => a + Math.hypot(...q), 0) ? 1 : -1;

  put(solid(g), prism(P, front, rrect(-75, -56, 75, 56, 28, 16), rrect(-73.2, -54.2, 73.2, 54.2, 26.2, 16), -6, 0));
  for (const o of [HW, -HW]) face(g, off(o * side).map((q) => [...q, 0]), "nf");
  for (let i = 0; i < N; i += 13) line(g, [[...mid[i], 0], [...mid[(i + 5) % N], 0]]);
  // everything that stands, far to near
  const items = [];
  for (const o of [HW + 3.6, -HW - 3.6]) {
    const ln = even(off(o * side), 200).len, n = Math.round(ln / 8.2);
    for (const [x, y] of even(off(o * side), n).pts) {
      const el = mk("g", {}, g);
      cyl(el, x, y, 3.5, 0, 4.2);
      mk("path", { class: "lo", d: poly(circ(1.7, 14).map((q) => P(x + q.u, y + q.v, 4.2))) }, el);
      items.push({ d: x + y, el });
    }
  }
  const gx = -6, gy0 = 36 - HW - 8, gy1 = 36 + HW + 8, gan = mk("g", {}, g);
  for (const y of [gy0, gy1]) box(gan, gx - 1.5, y - 1.5, gx + 1.5, y + 1.5, 0, 25, 0.7, 0.4);
  box(gan, gx - 2, gy0 - 3, gx + 2, gy1 + 3, 23, 33, 1, 0.7);
  for (let i = 0; i < 5; i++) { const y = gy0 + 5 + i * 6.8; mk("path", { class: "", d: poly(Array.from({ length: 16 }, (_, k) => P(gx + 2, y + 2.2 * Math.cos(k * 0.3927), 28 + 2.2 * Math.sin(k * 0.3927)))) }, gan); }
  items.push({ d: gx + 36, el: gan });
  items.sort((a, b) => a.d - b.d).forEach((it) => g.append(it.el));

  const karts = REST.map((t, k) => ({ k, sp: spring(t), g: mk("g", {}, g), drawn: NaN, slot: undefined, el: null }));
  for (const c of karts) c.el = Array.from({ length: 9 }, () => solid(c.g));
  function draw(c) {
    const t = c.sp.x;
    if (Math.abs(t - c.drawn) < 1e-5) return;
    c.drawn = t;
    const f = (((t % 1) + 1) % 1) * N, i = Math.floor(f) % N, q = mid[(i + 1) % N], w = f - Math.floor(f), x = lerp(mid[i][0], q[0], w), y = lerp(mid[i][1], q[1], w);
    const d0 = dir(i), d1 = dir((i + 1) % N), dx = lerp(d0[0], d1[0], w), dy = lerp(d0[1], d1[1], w);
    const at = (u, v) => [x + u * dx - v * dy, y + u * dy + v * dx];
    const blk = (u0, v0, u1, v1, z0, z1, r, b) => {
      const [a, n] = rings(u0, v0, u1, v1, r, b), T = (e) => e.map((s) => { const [X, Y] = at(s.u, s.v); return { u: X, v: Y, nu: s.nu * dx - s.nv * dy, nv: s.nu * dy + s.nv * dx }; });
      return prism(P, front, T(a), T(n), z0, z1);
    };
    const wheels = [[-5.5, -5], [-5.5, 5], [6, -5], [6, 5]].map(([u, v]) => ({ d: at(u, v)[0] + at(u, v)[1], p: blk(u - 2.4, v - 1.4, u + 2.4, v + 1.4, 0, 4.6, 1.2, 0.5) })).sort((a, b) => a.d - b.d);
    const [bx, by] = at(-2.5, 0), nose = blk(7.5, -4.6, 10.5, 4.6, 0.8, 3.6, 1.2, 0.6), away = dx + dy < 0, hull0 = blk(-8, -3.6, 9, 3.6, 1.2, 4.4, 1.4, 0.8);
    const man = { sil: limb([[bx, by, 5, 2.5], [bx, by, 9.5, 2]]), crease: "" }, head = { sil: limb([[bx, by, 13.2, 2.7]]), crease: "" };
    const seat = blk(-6.8, -3, -5, 3, 4, 10, 0.8, 0.4);
    const list = away ? [nose, wheels[0].p, wheels[1].p, hull0, man, head, seat, wheels[2].p, wheels[3].p] : [wheels[0].p, wheels[1].p, hull0, seat, man, head, wheels[2].p, wheels[3].p, nose];
    list.forEach((p, k) => { put(c.el[k], p); c.el[k].main = p === hull0 || p === nose || p === head; });
    const dep = x + y, at0 = items.find((it) => it.d > dep) ?? null;
    if (at0 !== c.slot) { c.slot = at0; g.insertBefore(c.g, at0 ? at0.el : null); }
  }
  const tint = () => { for (const c of karts) for (const s of c.el) s.sil.classList.toggle("hi", c.k === 0 && !!s.main); };

  let over = null, amt = value;
  const B = register(stage, (dt) => { let m = false; for (const c of karts) { if (stepS(c.sp, dt)) m = true; draw(c); } tint(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const lead = karts[0].sp, go = over ?? REST[0];
    const base = go + Math.round(lead.t - go);
    for (const c of karts) c.sp.t = base + (over === null ? REST[c.k] - REST[0] : -GAP[c.k] * amt);
    read.textContent = over === null ? "rest" : Math.round(over * LAP_M) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      let bd = Infinity, bi = 0;
      mid.forEach((q, i) => { const d = Math.hypot(q[0] - x, q[1] - y); if (d < bd) { bd = d; bi = i; } });
      over = bd > 46 ? null : bi / N;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amt = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "gokarttrack",
  means: "A go-kart circuit lined with tyres: the leading kart drives round to the pointer and the other three chase it.",
  rules: [1, 3, 5, 8],
  range: [0.8, 1, 1.5],
  tour: [[236, 143], [95, 126], [125, 198], null],
  mount,
});
