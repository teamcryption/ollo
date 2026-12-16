/**
 * Precast wall panel: a concrete wall panel with two windows and a doorway,
 * hinged on the edge of its slab beside a wall already up, and held by two
 * telescopic braces. The pointer tilts it: the panel leans to where the
 * pointer is, the braces sliding out to follow. At rest it is half up, its
 * outline bright. The slider is the lowest angle it lies to.
 *
 * The pattern: one continuous spring on an angle; the hit is on the fixed
 * upright plane through the panel's middle.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid, rad,
} = HL;

const W = 92, L = 56, T = 5, Z = 5, HX = 8, REST = 56, FOOT = 78, GRIP = 37, BY = [33, 60];
const HOLES = [[9, 27, 20, 43], [39, 54, 0, 41], [66, 84, 20, 43]]; // y0, y1, s0, s1 up the panel

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let min = value, over = null, drawn = NaN;
  const C = Cam(45, 0.5, 1.98);
  fit(C, [[-4, -10, 0], [94, -10, 0], [94, W + 6, 0], [-4, W + 6, 0], [HX, 0, Z + L + 4], [HX, W, Z + L + 4]], 200, 167);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const el = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };
  const slab = block(-4, -10, 94, W + 6, 2, 1.4, 0, Z);
  mk("path", { class: "nf lo", d: seg(P(50, 0, Z), P(50, W + 4, Z)) + seg(P(HX + 2, 46, Z), P(92, 46, Z)) }, slab.g);

  // the wall already up, along the far edge, with a window cut through it
  const side = block(HX - 4, -7, 88, -2, 0.8, 0.8, Z, Z + L);
  for (const [a, b] of [[20, 40], [56, 76]]) {
    const q = (y, d) => [[a + d, Z + 20 + d], [b, Z + 20 + d], [b, Z + 43], [a + d, Z + 43]].map(([x, z]) => P(x, y, z));
    mk("path", { class: "nf lo", d: poly(q(-2, 0)) + seg(P(a + 4, -2, Z + 23.5), P(b, -2, Z + 23.5)) + seg(P(a + 4, -2, Z + 23.5), P(a + 4, -2, Z + 43)) + seg(P(a, -2, Z + 20), P(a + 4, -2, Z + 23.5)) }, side.g);
  }

  const panel = mk("g", {}, g);
  const sil = mk("path", { class: "sil hi", "fill-rule": "evenodd" }, panel), cr = mk("path", { class: "nf lo" }, panel);
  const braces = BY.map((y) => {
    const grp = mk("g", {}, g);
    return { y, grp, foot: mk("path", {}, grp), thin: mk("path", {}, grp), thick: mk("path", { class: "sil" }, grp) };
  });
  // a bar between two points of one x-z plane, w thick
  const bar = (y, a, b, w) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (-(b[1] - a[1]) / l) * w, nz = ((b[0] - a[0]) / l) * w, pts = [];
    for (const [p, e] of [[a, 1], [b, -1]]) for (const [s, v] of [[1, 0.6], [-1, 0.6], [0.6, 1], [-0.6, 1], [0.6, -1], [-0.6, -1], [1, -0.6], [-1, -0.6]]) pts.push(P(p[0] + nx * s, y + w * v, p[1] + nz * s));
    return poly(hull(pts));
  };
  // the part of convex polygon a inside convex polygon b: what one sees through an opening
  function clip(a, b) {
    const area = b.reduce((s, p, i) => { const q = b[(i + 1) % b.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
    let out = a;
    b.forEach((p, i) => {
      const q = b[(i + 1) % b.length], side = (v) => area * ((q[0] - p[0]) * (v[1] - p[1]) - (q[1] - p[1]) * (v[0] - p[0])), next = [];
      out.forEach((v, j) => {
        const w = out[(j + 1) % out.length], sv = side(v), sw = side(w);
        if (sv >= 0) next.push(v);
        if (sv * sw < 0) { const t = sv / (sv - sw); next.push([v[0] + (w[0] - v[0]) * t, v[1] + (w[1] - v[1]) * t]); }
      });
      out = next;
    });
    return out;
  }

  let low = null;
  function draw(deg) {
    if (deg === drawn) return;
    drawn = deg;
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg));
    // u up the panel, n through it: 0 is the braced face, T the other
    const at = (u, n) => [HX + u * c - n * s, Z + u * s + n * c], Q = (y, u, n) => { const [x, z] = at(u, n); return P(x, y, z); };
    const under = 0.612 * s > 0.5 * c, f = under ? 0 : T, k = T - f;
    const corner = [[0.6, 0], [W - 0.6, 0], [W, 0.6], [W, L - 0.6], [W - 0.6, L], [0.6, L], [0, L - 0.6], [0, 0.6]];
    let d = poly(hull([0, T].flatMap((n) => corner.map(([y, u]) => Q(y, u, n))))), e = "";
    for (const [y0, y1, u0, u1] of HOLES) {
      const box = (n) => [[y0, u0], [y1, u0], [y1, u1], [y0, u1]].map(([y, u]) => Q(y, u, n)), thru = clip(box(f), box(k));
      if (thru.length > 2) { d += poly(thru); e += poly(thru); }
      e += poly(box(f));
    }
    sil.setAttribute("d", d);
    cr.setAttribute("d", e + seg(Q(1, L - 0.2, f), Q(W - 1, L - 0.2, f)) + seg(Q(W, 1, f), Q(W, L - 1, f)));
    for (const b of braces) {
      const a = at(GRIP, -0.5), z = [FOOT, Z + 2], m = [z[0] + (a[0] - z[0]) * 0, z[1]], l = Math.hypot(a[0] - z[0], a[1] - z[1]), t = Math.min(0.8, 26 / l);
      b.foot.setAttribute("d", prism(P, front, rings(FOOT - 4, b.y - 3, FOOT + 4, b.y + 3, 1, 0.5)[0], null, Z, Z + 1.4).sil);
      b.thin.setAttribute("d", bar(b.y, m, a, 0.9));
      b.thick.setAttribute("d", bar(b.y, m, [z[0] + (a[0] - z[0]) * t, z[1] + (a[1] - z[1]) * t], 1.6));
    }
    if (low !== !under) { low = !under; if (low) braces[1].grp.after(panel); else side.g.after(panel); }
  }
  const sp = spring(REST, { eps: 0.03 });
  const B = register(stage, (dt) => { const mv = stepS(sp, dt); draw(sp.x); return mv; });
  bag.add(B.unregister);

  // the pointer on the upright plane y = W / 2, as an angle about the hinge
  const O = P(HX, W / 2, Z), UX = P(HX + 1, W / 2, Z), UZ = P(HX, W / 2, Z + 1);
  function retarget() {
    sp.t = over === null ? REST : clamp(over, min, 90);
    read.textContent = over === null ? "rest" : Math.round(sp.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([px, py]) => {
      const x = (px - O[0]) / (UX[0] - O[0]), z = (py - O[1] - x * (UX[1] - O[1])) / (UZ[1] - O[1]);
      over = px > 20 && px < 380 && py > 12 && py < 312 ? (x <= 0 ? 90 : Math.atan2(Math.max(0, z), x) * (180 / Math.PI)) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { min = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "wallpanel",
  means: "A precast wall panel hinged on its slab: it tilts up to where the pointer is, its two braces sliding to follow.",
  rules: [1, 3, 5, 6],
  range: [10, 16, 40],
  tour: [[145, 88], [218, 210], [200, 130], null],
  mount,
});
