/**
 * Lavatory cart: an airport service cart, a tank on a low chassis on four
 * wheels, with a service hose boom hinged at its nose. The pointer is how high
 * the fuselage port is: the boom raises toward it on a spring. At rest the
 * boom hangs low and slightly lifted, its nozzle bright. The slider is how
 * quickly the boom follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value on a spring; the hit is the pointer's
 * screen height inside a fixed box, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 18, HZ = 32, LEN = 52, LO = 8, HI = 62, REST = 20;

function tube(P, c, d, a, b, ra, rb, n = 20) {
  const z = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * z[2] - d[2] * z[1], d[2] * z[0] - d[0] * z[2], d[0] * z[1] - d[1] * z[0]];
  const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  const ring = (off, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const B = ring(b, rb);
  return { sil: poly(hull(ring(a, ra).concat(B))), end: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.9);
  const tip = (e) => [HX + LEN * Math.cos(rad(e)), 0, HZ + LEN * Math.sin(rad(e))];
  fit(C, [[-32, -18, 0], [32, 18, 0], [-32, 18, 30], [32, -18, 0], tip(HI), tip(LO), [-28, -14, 34]], 200, 166);
  const P = proj(C), front = facing(C), yLo = P(...tip(LO))[1] + 10, yHi = P(...tip(HI))[1] - 10;
  const g = mk("g", {}, svg);
  const wheel = (x, y) => { const w = tube(P, [x, y, 6], [0, 1, 0], -2, 2, 6, 6); mk("path", { class: "sil", d: w.sil }, g); mk("path", { class: "nf lo", d: w.end }, g); };
  wheel(-20, -15); wheel(20, -15);
  const [cr, ci] = rings(-32, -14, 32, 14, 3, 1.2);
  put(solid(g), prism(P, front, cr, ci, 7, 11));
  const [tr, ti] = rings(-28, -12, 6, 12, 7, 1.6);
  put(solid(g), prism(P, front, tr, ti, 11, 34));
  const [hr, hi] = rings(-26, -6, -14, 6, 2, 0.8);
  put(solid(g), prism(P, front, hr, hi, 34, 37));
  const [pr, pi] = rings(HX - 4, -4, HX + 4, 4, 2, 0.8);
  put(solid(g), prism(P, front, pr, pi, 11, HZ));
  wheel(-20, 15); wheel(20, 15);
  const boom = mk("path", { class: "sil" }, g), nozzle = mk("path", { class: "nf" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const d = [Math.cos(rad(sp.x)), 0, Math.sin(rad(sp.x))];
    const b = tube(P, [HX, 0, HZ], d, -3, LEN - 6, 3, 2.4), n = tube(P, [HX, 0, HZ], d, LEN - 6, LEN, 2.6, 4.2);
    boom.setAttribute("d", b.sil);
    nozzle.setAttribute("d", n.sil);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(sy) {
    sp.t = over ? clamp(lerp(LO, HI, (yLo - sy) / (yLo - yHi)), LO, HI) : REST;
    boom.classList.toggle("hi", over);
    nozzle.classList.toggle("hi", true);
    read.textContent = over ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), ax = P(...tip(HI));
      over = (Math.abs(x) < 90 && Math.abs(y) < 70) || Math.hypot(p[0] - ax[0], p[1] - ax[1]) < 90;
      retarget(p[1]);
    },
    leave: () => { over = false; retarget(0); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(0);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "lavatorycart",
  means: "A lavatory service cart: the hose boom raises toward the height of the pointer, as if reaching a fuselage port.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[299, 113], [300, 200], [250, 150], null],
  mount,
});
