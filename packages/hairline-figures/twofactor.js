/**
 * Two-factor login: a gate between two pillars, a laptop on one side and a
 * phone on the other, each pillar with its own key; behind it waits the
 * account, a pawn on a step. Each key lowers its own leaf of the gate, and a
 * key turns as the pointer nears it: between the two, both are down and the
 * way is clear. At rest the laptop's key is done and the phone's, bright, is
 * still to turn. The slider is how far the leaves go down.
 *
 * The pattern: two springs, each on nearness to its own key.
 * The hit is the pointer's screen x against the pillars' resting places.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rad, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PW = 13, GAP = 34, HP = 60, LH = 52, KZ = 27, REST = [0.95, 0.08];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-97, -38, -5], [83, 26, -5], [83, -38, -5], [-97, 26, -5], [-41, -5, HP + 8], [64, 0, 68]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const path = (cls, d, par = g) => mk("path", { class: cls, d: d || "" }, par);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.9, par = g) => {
    const s = solid(par);
    put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1));
    return s;
  };
  /** A rounded plate w × h × t in any frame M(a, b, c); its face is at c = t. */
  const slab = (M, w, h, t, r = 2, b = 1.2) => ({
    sil: poly(hull([0, t].flatMap((c) => rrect(0, 0, w, h, r, 4).map((q) => M(q.u, q.v, c))))),
    crease: poly(rrect(b, b, w - b, h - b, Math.max(r - b, 0.4), 4).map((q) => M(q.u, q.v, t))),
  });
  /** A round bar of radius r along a line of world points. */
  const K1 = Math.hypot(P(1, -1, 0)[0] - P(0, 0, 0)[0], 0) / Math.SQRT2;
  const tube = (w, r) => {
    const p = w.map((q) => P(...q)), L = [], R = [];
    p.forEach((c, i) => {
      const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / n) * r * K1, ny = ((b[0] - a[0]) / n) * r * K1;
      L.push([c[0] + nx, c[1] + ny]);
      R.push([c[0] - nx, c[1] - ny]);
    });
    return poly(L.concat(R.reverse()));
  };
  box(-97, -38, 83, 26, -5, 0, 10, 1.6);
  const face = (x, y, z) => (a, b, c) => P(x + a, y + c, z + b);

  // the laptop, open towards us
  put(solid(g), slab(face(-92, -10, 4), 42, 38, 4, 3, 1.6));
  path("nf", poly(rrect(-85, 12, -57, 34, 2, 4).map((q) => P(q.u, -6, q.v))));
  path("nf lo", seg(P(-80, -6, 27), P(-62, -6, 27)) + seg(P(-80, -6, 21), P(-68, -6, 21)));
  box(-92, -6, -50, 21, 0, 4, 3, 1.2);
  path("nf lo", [0, 1, 2].map((r) => poly(rrect(-87, -1 + r * 5, -55, 2 + r * 5, 1, 3).map((q) => P(q.u, q.v, 4)))).join("")
    + poly(rrect(-78, 14, -64, 19, 1, 3).map((q) => P(q.u, q.v, 4))));

  // the account behind the gate: a pawn on a step
  const at = (r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u - 17, v: q.v - 22 }));
  put(solid(g), prism(P, front, at(13), at(11.5), 0, 5));
  path("sil", poly(hull(at(8.5).map((q) => P(q.u, q.v, 5)).concat(at(4).map((q) => P(q.u, q.v, 25))))));
  const head = P(-17, -22, 31);
  path("sil", poly(circ(12, 36).map((q) => [head[0] + q.u, head[1] + q.v])));

  const leaves = [-1, 1].map((sd) => ({ sd, s: solid(g), bars: path("nf lo") }));
  // pillars, capped, each with a round lock plate and its key
  const sides = [-1, 1].map((sd) => {
    const x = sd * (GAP + PW / 2);
    box(x - PW / 2, -7, x + PW / 2, 7, 0, HP, 2.5, 1.2);
    box(x - PW / 2 - 1.5, -8.5, x + PW / 2 + 1.5, 8.5, HP, HP + 5, 2.5, 1.2);
    path("nf", poly(circ(6, 28).map((q) => P(x + q.u, 7, KZ + q.v))));
    return { x, shaft: path("", tube([[x, 7, KZ], [x, 15, KZ]], 1.5)), bow: path("sil"), eye: path("") };
  });

  // the phone, upright on its foot
  box(51, -10, 79, 10, 0, 4, 3, 1.2);
  put(solid(g), slab(face(52, -4, 4), 26, 56, 6, 5, 1.6));
  path("nf", poly(rrect(55.5, 13, 74.5, 54, 2, 4).map((q) => P(q.u, 2, q.v))));
  path("nf lo", [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => poly(circ(1.9, 12).map((q) => P(59 + c * 6 + q.u, 2, 22 + r * 7 + q.v))))).join("")
    + seg(P(60, 2, 47), P(70, 2, 47)) + seg(P(62, 2, 8.5), P(68, 2, 8.5)));

  const keys = REST.map((v) => spring(v));
  let last = "";
  function draw() {
    const key = keys.map((k) => k.x.toFixed(4)).join() + "," + deep;
    if (key === last) return;
    last = key;
    sides.forEach((o, i) => {
      const th = rad(120 * keys[i].x), K = (y, r, n) => P(o.x + r * Math.sin(th) + n * Math.cos(th), y, KZ + r * Math.cos(th) - n * Math.sin(th));
      o.bow.setAttribute("d", poly(hull([-1.3, 1.3].flatMap((n) => circ(8.5, 36).map((q) => K(22 + q.u, q.v, n))))));
      const n = K(22, 0, 1.3)[1] >= K(22, 0, -1.3)[1] ? 1.3 : -1.3;
      o.eye.setAttribute("d", poly(circ(3.8, 24).map((q) => K(24 + q.u, q.v, n))));
    });
    // each leaf sinks into the slab: its top comes down, and its bars are cut at the ground
    leaves.forEach((l, i) => {
      const top = LH * (1 - deep * clamp((keys[i].x - 0.1) / 0.85, 0, 1)), F = (u, z, t) => P(l.sd * (GAP - u), t - 2, z);
      put(l.s, slab(F, GAP - 0.6, top, 4, 2, 1));
      l.bars.setAttribute("d", [8, 17, 26].map((u) => (top > 12 ? seg(F(u, 0, 4), F(u, top - 5, 4)) : "")).join(""));
    });
  }
  const B = register(stage, (dt) => { const m = keys.map((k) => stepS(k, dt)); draw(); return m[0] || m[1]; });
  bag.add(B.unregister);

  const sx = sides.map((o) => P(o.x, 7, KZ)[0]);
  let over = null;
  function aim(p) {
    over = p;
    let lead = 1;
    if (p) {
      const d = sx.map((x) => Math.abs(p[0] - x));
      lead = d[0] <= d[1] ? 0 : 1;
      keys.forEach((k, i) => { k.t = clamp(1.9 - d[i] / 58, 0.08, 1); });
    } else keys.forEach((k, i) => { k.t = REST[i]; });
    sides.forEach((o, i) => o.bow.classList.toggle("hi", i === lead));
    read.textContent = p ? Math.round(120 * keys[lead].t) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { deep = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "twofactor",
  means: "A gate with two keys, one by a laptop and one by a phone: each turns down its own half, and both clear the way.",
  rules: [1, 3, 5, 8],
  range: [0.7, 0.92, 0.96],
  tour: [[106, 120], [195, 150], [279, 180], null],
  mount,
});
