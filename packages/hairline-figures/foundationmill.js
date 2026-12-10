/**
 * Wax foundation mill: two embossing rollers stacked between side frames on a
 * base, a wax sheet coming out of the nip, and a crank on the near frame. The
 * pointer is where the hand pulls: the crank turns on a spring to point at
 * it, and the rollers turn with it. At rest the crank stands up and to the
 * right, bright. The slider is how quickly the crank follows.
 *
 * The pattern: a continuous aim (one spring on an angle); the angle is picked
 * from the crank's fixed hub on screen, which never moves.
 */
const {
  Cam, fit, hull, poly, proj, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ad = (a, b) => a.map((x, i) => x + b[i]), sc = (a, s) => a.map((x) => x * s);
const ln = (a) => Math.hypot(...a), nz = (a) => sc(a, 1 / ln(a));
const cx3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dep = (p) => p[0] + p[1] + 0.8 * p[2];
function blk(P, o, U, V, W, r, b) {
  const lu = ln(U), lv = ln(V), u = nz(U), v = nz(V);
  const ring = (i) => rrect(i, i, lu - i, lv - i, Math.max(0.4, r - i)).map((q) => ad(ad(o, sc(u, q.u)), sc(v, q.v)));
  const A = ring(0), top = dep(W) > 0 ? W : [0, 0, 0];
  return { sil: poly(hull(A.concat(A.map((p) => ad(p, W))).map((p) => P(...p)))), crease: poly(ring(b).map((p) => P(...ad(p, top)))) };
}
function cyl(P, a, b, R, n = 24) {
  const d = ad(b, sc(a, -1)), w = nz(d), e1 = nz(cx3(w, Math.abs(w[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), e2 = cx3(w, e1);
  const ring = (c, r) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return ad(c, ad(sc(e1, r * Math.cos(t)), sc(e2, r * Math.sin(t)))); });
  const end = dep(d) > 0 ? b : a;
  return { sil: poly(hull(ring(a, R).concat(ring(b, R)).map((p) => P(...p)))), crease: poly(ring(end, R * 0.72).map((p) => P(...p))) };
}
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

const HX = 30, HZ = 24.8, RR = 4.6, L = 15, REST = 0.9;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.05);
  const ext = [[-2, -2, 0], [62, -2, 0], [-2, 48, 0], [62, 48, 0], [8, 2, 35], [52, 42, 35], [62, 9, 20]];
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; ext.push([HX + (L + 2) * Math.cos(a), 57, HZ + (L + 2) * Math.sin(a)]); }
  fit(C, ext, 200, 166);
  const P = proj(C), g = mk("g", {}, svg);

  put(solid(g), blk(P, [0, 0, 0], [60, 0, 0], [0, 46, 0], [0, 0, 3], 5, 1.6));
  put(solid(g), blk(P, [19, 2, 3], [22, 0, 0], [0, 0, 30], [0, 4, 0], 7, 1.2));
  const rolls = [];
  for (const [z, sgn] of [[HZ - 2 * RR - 0.4, -1], [HZ, 1]]) {
    if (sgn > 0) put(solid(g), blk(P, [33, 9, 19.8], [29, 0, 0], [0, 26, 0], [0, 0, 0.6], 1, 0.3));
    put(solid(g), cyl(P, [HX, 6, z], [HX, 38, z], RR));
    rolls.push({ z, sgn, el: mk("path", { class: "nf lo" }, g) });
  }
  put(solid(g), blk(P, [19, 38, 3], [22, 0, 0], [0, 0, 30], [0, 4, 0], 7, 1.2));
  put(solid(g), cyl(P, [HX, 42, HZ], [HX, 47.5, HZ], 1.8));
  const arm = solid(g), knob = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const f = sp.x;
    if (Math.abs(f - drawn) < 1e-4) return;
    drawn = f;
    for (const r of rolls) {
      const segs = [];
      for (let k = 0; k < 8; k++) {
        const a = r.sgn * f * 1.4 + (k * Math.PI) / 4, c = Math.cos(a), s = Math.sin(a);
        if (c + 0.8 * s < 0.2) continue;
        segs.push(seg(P(HX + RR * c, 8, r.z + RR * s), P(HX + RR * c, 36, r.z + RR * s)));
      }
      r.el.setAttribute("d", segs.join(""));
    }
    const d = [Math.cos(f), 0, Math.sin(f)], n = [-Math.sin(f), 0, Math.cos(f)];
    put(arm, blk(P, ad(ad([HX, 47.5, HZ], sc(n, -2.2)), sc(d, -2.2)), sc(d, L + 4.4), sc(n, 4.4), [0, 2.4, 0], 2.2, 0.7));
    const tip = ad([HX, 49.9, HZ], sc(d, L));
    put(knob, cyl(P, tip, ad(tip, [0, 7, 0]), 2));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const H = P(HX, 49, HZ), dirs = [];
  for (let i = 0; i < 96; i++) { const f = (i / 96) * Math.PI * 2, T = P(HX + L * Math.cos(f), 49, HZ + L * Math.sin(f)); dirs.push([f, Math.atan2(T[1] - H[1], T[0] - H[0])]); }
  function aim(p) {
    const dd = p ? Math.hypot(p[0] - H[0], p[1] - H[1]) : 0, over = dd > 6 && dd < 200;
    let goal = REST;
    if (over) {
      const a = Math.atan2(p[1] - H[1], p[0] - H[0]);
      let bd = Infinity;
      for (const [f, s] of dirs) { const e = Math.abs(wrap(s - a)); if (e < bd) { bd = e; goal = f; } }
    }
    sp.t = sp.t + wrap(goal - sp.t);
    arm.sil.classList.add("hi");
    knob.sil.classList.add("hi");
    read.textContent = over ? Math.max(1, Math.round((Math.abs(wrap(goal - REST)) / Math.PI) * 60)) + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "foundationmill",
  means: "A wax foundation mill: its crank turns to point at the pointer, and the embossing rollers turn with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[189, 205], [110, 200], [240, 120], null],
  mount,
});
