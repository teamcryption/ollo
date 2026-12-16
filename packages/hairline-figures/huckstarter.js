/**
 * Hucks starter: a starter truck with a gantry over its bonnet carrying an
 * overhead drive shaft in a sleeve, a claw at its end. The pointer is where
 * the propeller hub stands: the shaft slides forward toward it on a spring,
 * and the read-out gives the drive's rpm. At rest the shaft is half drawn in,
 * its claw bright. The slider is how quickly the shaft follows.
 *
 * The pattern: one continuous value on a spring; the hit is the pointer's
 * screen x inside a fixed box, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SZ = 46, S0 = 26, LO = 4, HI = 54, REST = 12;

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
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-44, -16, 0], [30, 16, 0], [-44, 16, 0], [30, -16, 0], [-36, 0, SZ + 4], [S0 + HI + 4, 0, SZ + 4]], 200, 166);
  const P = proj(C), front = facing(C), xa = P(S0 - 6, 0, SZ)[0], xb = P(S0 + HI + 6, 0, SZ)[0];
  const g = mk("g", {}, svg);
  const wheel = (x, y) => { const w = tube(P, [x, y, 7], [0, 1, 0], -2.5, 2.5, 7, 7); mk("path", { class: "sil", d: w.sil }, g); mk("path", { class: "nf lo", d: w.end }, g); };
  const post = (y) => { const [r, i] = rings(18, y - 2, 22, y + 2, 1.5, 0.6); put(solid(g), prism(P, front, r, i, 12, SZ - 2)); };
  wheel(-30, -14); wheel(12, -14);
  post(-11);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-44, -12, 28, 12, 3, 1.2, 8, 12);
  box(-42, -11, -16, 11, 2.5, 1.2, 12, 18);
  box(-16, -11, 4, 11, 4, 1.4, 12, 34);
  box(4, -9, 26, 9, 5, 1.4, 12, 23);
  post(11);
  wheel(-30, 14); wheel(12, 14);
  const bar = tube(P, [20, 0, SZ - 2], [0, 1, 0], -13, 13, 2, 2);
  mk("path", { class: "sil", d: bar.sil }, g);
  const sl = tube(P, [0, 0, SZ], [1, 0, 0], -36, S0, 3.2, 3.2);
  mk("path", { class: "sil", d: sl.sil }, g); mk("path", { class: "nf lo", d: sl.end }, g);
  const shaft = mk("path", { class: "sil" }, g), claw = mk("path", { class: "sil" }, g), face = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const s = tube(P, [0, 0, SZ], [1, 0, 0], S0 - 4, S0 + sp.x, 1.8, 1.8), c = tube(P, [0, 0, SZ], [1, 0, 0], S0 + sp.x, S0 + sp.x + 5, 5.6, 5.6);
    shaft.setAttribute("d", s.sil); claw.setAttribute("d", c.sil); face.setAttribute("d", c.end);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(sx) {
    sp.t = over ? clamp(lerp(LO, HI, (sx - xa) / (xb - xa)), LO, HI) : REST;
    shaft.classList.toggle("hi", over);
    claw.classList.toggle("hi", true);
    read.textContent = over ? Math.round(sp.t * 22) + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = (x > -90 && x < 110 && Math.abs(y) < 70) || (p[0] > xa - 160 && p[0] < xb + 30 && p[1] > 20 && p[1] < 300);
      retarget(p[0]);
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
  name: "huckstarter",
  means: "A Hucks starter truck: the overhead drive shaft slides forward toward the pointer to engage a propeller hub.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[284, 166], [220, 170], [340, 180], null],
  mount,
});
