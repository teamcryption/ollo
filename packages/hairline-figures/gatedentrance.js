/**
 * Gated entrance: a wide arch on two stone piers over the way into an estate,
 * a guardhouse on the island between the two lanes, and a barrier across each.
 * The nearer the pointer comes to a barrier the higher it lifts, on a spring;
 * the other lane's follows it part of the way. At rest the barriers stand at
 * two low angles, one bright. The slider is how high they may lift.
 *
 * The pattern: a continuous lift (terrain's spring, on an angle per barrier);
 * the hit is on the road's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 156, D = 104, G = 4, YB = 74, AY = 34, REST = [8, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.68);
  fit(C, [[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0], [12, 12, 72], [78, AY, 84]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf", to = g) => mk("path", { class: cls, d }, to);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 1.2, to = g) => { const s = solid(to), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const round = (pts, r) => { const h = hull(pts); return poly(fillet(h, h.map(() => r), 3)); };

  box(0, 0, W, D, 0, G, 9, 2);
  // the lanes' kerbs
  const kerb = (x) => line(seg(P(x, 2, G), P(x, D - 2, G)));
  for (const x of [28, 62, 94, 128]) kerb(x);

  function palm(x, y, h, w, lean) {
    const [cx, b] = P(x, y, G), k = C.S, tx = cx + lean * k, ty = b - h * k;
    const q = (t, s) => [cx + (tx - cx) * t * t + s * (1.7 - t * 0.7) * k, b + (ty - b) * t];
    const up = [0, 0.25, 0.5, 0.75, 1];
    line(poly([...up.map((t) => q(t, -1)), ...up.map((t) => q(1 - t, 1))]), "");
    line([0.2, 0.4, 0.6, 0.8].map((t) => seg(q(t, -1), q(t, 1))).join(""), "nf lo");
    for (const a of [-1, 1, -0.62, 0.62, -0.2, 0.25]) {
      const A = [], Z = [], rise = 0.55 - Math.abs(a) * 0.3, n = 8;
      for (let i = 0; i <= n; i++) {
        const t = i / n, px = tx + a * w * t * k, py = ty - (rise * w * 2.1 * t - w * (0.55 + Math.abs(a) * 0.5) * t * t * 1.35) * k, f = Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.04)) * 3.1 * k;
        A.push([px, py - f * 0.6]); Z.unshift([px, py + f * 0.6]);
      }
      line(poly([...A, ...Z]), Math.abs(a) > 0.5 ? "sil" : "");
    }
  }

  palm(14, 12, 50, 15, 3);
  // estate walls running out from the piers
  box(2, AY - 2, 16, AY + 4, G, G + 17, 1, 1);
  // the far pier, the arch, the near pier
  const pier = (x) => { box(x - 7, AY - 7, x + 7, AY + 7, G, G + 5, 1.5, 1); box(x - 5.5, AY - 5.5, x + 5.5, AY + 5.5, G + 5, G + 40, 1.2, 1); };
  pier(22);
  palm(136, 12, 44, 14, -2);
  const X0 = 18, X1 = 138, M = 78, Z0 = G + 42, N = 40;
  const arc = (rx, rz, y) => Array.from({ length: N + 1 }, (_, i) => { const a = Math.PI * (1 - i / N); return [M + rx * Math.cos(a), y, Z0 + rz * Math.sin(a)]; });
  const ya = AY - 4.5, yb = AY + 4.5, pr = (p) => P(...p);
  // under the arch, then over it: only the parts turned to the viewer
  line(poly([...arc(49, 18, ya).slice(0, N / 2 - 8).map(pr), ...arc(49, 18, yb).slice(0, N / 2 - 8).reverse().map(pr)]), "");
  line(poly([...arc(60, 30, ya).slice(6).map(pr), ...arc(60, 30, yb).slice(6).reverse().map(pr)]), "sil");
  pier(134);
  line(poly([...arc(60, 30, yb).map(pr), ...arc(49, 18, yb).reverse().map(pr)]), "sil");
  line(open(arc(57, 27, yb).slice(1, N).map(pr)), "nf lo");
  for (const x of [22, 134]) box(x - 8, AY - 8, x + 8, AY + 8, G + 40, G + 44, 1.5, 1.2);
  // the keystone
  line(round([[-4, 17], [4, 17], [6, 34], [-6, 34]].flatMap(([u, z]) => [P(M + u, yb + 1.5, Z0 + z), P(M + u, ya, Z0 + z)]), 1), "sil");
  line(poly([[-4, 17], [4, 17], [6, 34], [-6, 34]].map(([u, z]) => P(M + u, yb + 1.5, Z0 + z))), "nf lo");
  box(140, AY - 2, 154, AY + 4, G, G + 17, 1, 1);

  // the island and the guardhouse: windows on three sides under a hipped roof
  box(62, 48, 94, D - 6, G, G + 2, 6, 1.4);
  const hx0 = 67, hx1 = 89, hy0 = 52, hy1 = 76, zb = G + 2, zt = G + 25;
  box(hx0, hy0, hx1, hy1, zb, zt, 1.2, 1);
  const fy = (a, b, c, d) => poly([P(a, hy1, c), P(b, hy1, c), P(b, hy1, d), P(a, hy1, d)]);
  const fx = (a, b, c, d) => poly([P(hx1, a, c), P(hx1, b, c), P(hx1, b, d), P(hx1, a, d)]);
  line(fy(69.5, 77, zb, zb + 18) + fy(79.5, 87, zb + 9, zb + 18) + fx(55, 73, zb + 9, zb + 18) + seg(P(hx1, 64, zb + 9), P(hx1, 64, zb + 18)));
  const e = [[hx0 - 4, hy0 - 4], [hx1 + 4, hy0 - 4], [hx1 + 4, hy1 + 4], [hx0 - 4, hy1 + 4]], r1 = P(M, 62, zt + 13), r2 = P(M, 66, zt + 13);
  line(round([...e.flatMap(([x, y]) => [P(x, y, zt - 1), P(x, y, zt + 1.5)]), r1, r2], 1.2), "sil");
  line(open([P(...e[3], zt + 1.5), P(...e[2], zt + 1.5), P(...e[1], zt + 1.5)]) + seg(r2, P(...e[2], zt + 1.5)) + seg(r2, P(...e[3], zt + 1.5)), "nf lo");

  // the barriers: a post on the island's edge each, its arm reaching out over the lane
  const y = YB + 14;
  const arms = [-1, 1].map((s, k) => {
    const px = s < 0 ? 67 : 89, grp = mk("g", {}, g);
    const post = s < 0 ? null : box(px - 3, y - 3, px + 3, y + 3, zb, zb + 15, 1, 0.9, grp);
    const skirt = line("", "nf", grp), arm = line("", "", grp), bands = line("", "nf lo", grp);
    if (!post) box(px - 3, y - 3, px + 3, y + 3, zb, zb + 15, 1, 0.9, grp);
    return { k, s, px, arm, bands, skirt, sp: spring(REST[k]), last: NaN };
  });
  palm(144, 78, 36, 13, 2);
  palm(13, 84, 34, 12, -2);

  function draw(it) {
    const a = (it.sp.x * Math.PI) / 180, c = Math.cos(a), n = Math.sin(a), zp = zb + 11.5, yy = y + 4;
    const at = (l, w, q) => P(it.px + it.s * (l * c - w * n), q, zp + l * n + w * c);
    const pts = [];
    for (const [l, w] of [[-9, -3.4], [-9, 3.4], [40, -2.1], [40, 2.1]]) pts.push(at(l, w, yy - 1.8), at(l, w, yy + 1.8));
    it.arm.setAttribute("d", round(pts, 1));
    const hang = (l) => { const [x, y0] = at(l, -2, yy); return [[x, y0], [x, y0 + 8 * C.S]]; }, ls = [4, 8, 12, 16, 20, 24, 28, 32, 36, 39].map(hang);
    it.skirt.setAttribute("d", ls.map(([a, b]) => seg(a, b)).join("") + open(ls.map(([, b]) => b)));
    it.bands.setAttribute("d", [4, 10, 16, 22, 28, 34].map((l) => seg(at(l, -2, yy + 1.8), at(l + 2.6, 2, yy + 1.8))).join(""));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const it of arms) { if (stepS(it.sp, dt)) m = true; if (!(Math.abs(it.sp.x - it.last) <= 0.01)) { it.last = it.sp.x; draw(it); } }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let on = 0;
    if (over) {
      on = over[0] < M ? 0 : 1;
      const f = clamp(1 - Math.hypot(over[0] - (on ? 111 : 45), over[1] - y) / 150, 0.3, 1);
      arms[on].sp.t = max * Math.min(1, f * 1.12);
      arms[1 - on].sp.t = max * f * 0.85;
    } else arms.forEach((it, k) => { it.sp.t = REST[k]; });
    for (const it of arms) it.arm.classList.toggle("hi", it.k === on), it.arm.classList.toggle("sil", it.k !== on);
    read.textContent = over ? Math.round(arms[on].sp.t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], G + 12); over = q[0] < -20 || q[1] < -50 || q[0] > W + 20 || q[1] > D + 24 ? null : q; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "gatedentrance",
  means: "An arch, a guardhouse and palms at an estate's entrance: the barrier lifts higher the nearer the pointer comes to it.",
  rules: [1, 3, 5, 8],
  range: [45, 80, 86],
  tour: [[140, 190], [250, 240], [200, 250], null],
  mount,
});
