/**
 * File upload: a feeder of file sheets at the foot of a roller ramp, and a
 * cloud at its head with a slot in its face. The pointer runs along the ramp:
 * the sheets climb with it and go into the cloud one after another, and the
 * sheet under the pointer lifts off the rollers, its neighbours a little. At
 * rest two sheets are on their way, the leading one bright. The slider is how
 * high the sheet under the pointer lifts.
 *
 * The pattern: a train on a path, driven by one spring; the hit is on the
 * ramp's own resting line, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = 46, Z0 = 14, XF = -36, ZF = 40, RL = Math.hypot(X0 - XF, ZF - Z0), FLAT = 30;
const L = 23, PITCH = 29, HW = 14, N = 6, REST = 50, MAX = 175;
// the cloud's lobes on the y–z plane: [y, z, r]
const LOBES = [[-3, 62, 22], [-31, 47, 14], [31, 46, 13], [19, 57, 15], [0, 50, 17]], FLOOR = 33;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-64, -38, -5], [82, 38, -5], [82, -38, -5], [-64, 38, -5], [-58, 0, 84]], 200, 164);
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
  box(-64, -38, 82, 38, -5, 0, 12, 1.6);
  box(-56, -20, -38, 20, 0, FLOOR, 5, 1.2);

  // the cloud: one outline swept back along x; only the sweep's own edge is drawn
  const cloud = (x, off) => Array.from({ length: 120 }, (_, i) => {
    const t = (i / 120) * Math.PI * 2, uy = Math.cos(t), uz = Math.sin(t);
    let d = 0;
    for (const [y, z, r] of LOBES) {
      const b = y * uy + (z - 50) * uz, disc = b * b - y * y - (z - 50) ** 2 + (r - off) ** 2;
      if (disc > 0) d = Math.max(d, b + Math.sqrt(disc));
    }
    if (uz < 0) d = Math.min(d, (50 - FLOOR - off) / -uz);
    return P(x, d * uy, 50 + d * uz);
  });
  const sweep = (off) => Array.from({ length: 23 }, (_, i) => poly(cloud(XF - 22 + i, off))).join("");
  path("sil", sweep(0));
  path("fo", sweep(0.45));
  path("nf lo", poly(cloud(XF, 1.8)));
  path("nf", poly(rrect(-HW - 4, ZF - 2.5, HW + 4, ZF + 8, 3, 4).map((q) => P(XF, q.u, q.v))));

  // the ramp, its rollers, and the feeder's stack of sheets at its foot
  const wedge = hull([-19, 19].flatMap((y) => [P(X0, y, 0), P(X0, y, Z0), P(XF, y, ZF), P(XF, y, 0)]));
  path("sil", poly(fillet(wedge, wedge.map(() => 3), 4)));
  const on = (s, y, h = 0) => {
    const a = s <= 0 ? [X0 - s, Z0] : [lerp(X0, XF, s / RL), lerp(Z0, ZF, s / RL)];
    return P(a[0], y, a[1] + h);
  };
  path("nf lo", seg(on(1, 17), on(RL - 0.5, 17)) + seg(on(1, -17), on(RL - 0.5, -17)));
  path("nf lo", Array.from({ length: 10 }, (_, i) => seg(on(4 + i * 9, -14), on(4 + i * 9, 14))).join(""));
  for (let i = 0; i < 4; i++) box(X0 + 2 + (i % 2), -HW - (i % 2), X0 + 27 + (i % 2), HW - (i % 2), i * 3.5, i * 3.5 + 3.5, 2, 0.9);

  const sheets = Array.from({ length: N }, (_, i) => ({ i, sil: path("sil"), cr: path("nf lo"), up: spring(0), key: "" })).reverse();
  const go = spring(REST);

  function draw(s) {
    const a = Math.max(go.x - s.i * PITCH, -FLAT + 2), b = Math.min(a + L, RL), key = a.toFixed(2) + "," + s.up.x.toFixed(2);
    if (key === s.key) return;
    s.key = key;
    if (b - a < 1.5) { s.sil.setAttribute("d", ""); s.cr.setAttribute("d", ""); return; }
    const h = 1 + s.up.x * clamp((RL - b) / 12, 0, 1), cut = b < RL ? 7 : 0, mid = a < 0 && b > 0 ? [0] : [];
    const top = [[a, -HW], [b - cut, -HW], [b, -HW + cut], [b, HW], [a, HW], ...mid.flatMap((m) => [[m, HW], [m, -HW]])];
    s.sil.setAttribute("d", poly(hull(top.flatMap(([t, y]) => [on(t, y, h), on(t, y, h + 2)]))));
    const line = (t, y0, y1) => (t > a + 2 && t < b - 2 ? seg(on(t, y0, h + 2), on(t, y1, h + 2)) : "");
    s.cr.setAttribute("d", (cut ? poly([on(b - cut, -HW, h + 2), on(b - cut, -HW + cut, h + 2), on(b, -HW + cut, h + 2)]) : "")
      + line(a + 15, -2, 9) + line(a + 10, -9, 9) + line(a + 5, -9, 5));
  }
  const B = register(stage, (dt) => {
    let m = stepS(go, dt);
    for (const s of sheets) { if (stepS(s.up, dt)) m = true; draw(s); }
    return m;
  });
  bag.add(B.unregister);

  const A0 = on(0, 0), A1 = on(RL, 0);
  let over = null;
  function aim(t) {
    over = t;
    go.t = t === null ? REST : lerp(22, MAX, t);
    const at = t === null ? 0 : t * RL;
    let near = 1, bd = Infinity;
    for (const s of sheets) {
      const c = go.t - s.i * PITCH + L / 2, d = Math.abs(c - at);
      if (c < RL - 4 && d < bd) { bd = d; near = s.i; }
    }
    if (t === null) near = 0;
    for (const s of sheets) {
      s.up.t = t === null ? 0 : lift * Math.max(0, 1 - Math.abs(s.i - near) * 0.6);
      s.sil.classList.toggle("hi", s.i === near);
    }
    const sent = clamp(Math.floor((go.t + L - RL) / PITCH) + 1, 0, N);
    read.textContent = t === null ? "rest" : sent + (sent === 1 ? " file" : " files");
    B.wake();
  }
  // the hit: how far along the ramp's resting line the pointer is, in screen x
  bag.add(pointer(stage, { move: (p) => aim(clamp((p[0] - A0[0]) / (A1[0] - A0[0]), 0, 1)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { lift = v; aim(over); }, destroy: bag.dispose };
}

hairline({
  name: "fileupload",
  means: "Sheets on a ramp up to a cloud: they climb with the pointer and go into its slot one after another.",
  rules: [1, 3, 5, 6],
  range: [3, 9, 15],
  tour: [[272, 229], [216, 187], [136, 109], null],
  mount,
});
