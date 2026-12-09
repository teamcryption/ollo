/**
 * Smocking pleater: two long rollers between cast cheeks on a base, a crank on
 * the near cheek, flat fabric going in at the front and coming out the back in
 * pleats. The pointer is how far the crank is turned: across the machine the
 * crank goes round on a spring, the flat cloth shortens and the pleated run
 * grows fold by fold. At rest a few pleats stand out and the crank handle is
 * bright. The slider is how quickly the rollers follow (a stiffer or softer spring).
 *
 * The pattern: a continuous feed (one spring); the hit is a fixed screen band
 * taken from the rest pose, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.6124, 0.6124, 0.5], REST = 0.15, MAXF = 13, ZN = 16.2;
function cyl(P, c, d, r, L, r1 = r, n = 28) {
  const ref = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const ring = (off, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + rr * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const dv = d[0] * V[0] + d[1] * V[1] + d[2] * V[2];
  return { sil: poly(hull(ring(-L / 2, r).concat(ring(L / 2, r1)))), crease: poly(dv > 0 ? ring(L / 2, r1 - 0.7) : ring(-L / 2, r - 0.7)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  const ext = [[-40, -16, 0], [40, 16, 0], [40, -16, 0], [-40, 16, 0], [-36, -9, 30], [36, 9, 30], [47, 11, 32], [47, -11, 9], [-26, -46, 13], [26, 36, 4]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-40, -16, 40, 16, 3, 1);
  put(solid(g), prism(P, front, br, bi, 0, 3));
  // the pleated run, far panels first
  const panels = Array.from({ length: MAXF }, () => mk("path", {}, g));
  const cheek = (x0, x1) => { const [r, i] = rings(x0, -9, x1, 9, 1.5, 0.6); put(solid(g), prism(P, front, r, i, 3, 30)); };
  cheek(-36, -31);
  put(solid(g), cyl(P, [0, 0, 12], [1, 0, 0], 4.2, 62));
  put(solid(g), cyl(P, [0, 0, 20.4], [1, 0, 0], 4.2, 62));
  const cloth = mk("path", {}, g);
  cheek(31, 36);
  put(solid(g), cyl(P, [37.5, 0, 20.4], [1, 0, 0], 1.6, 3));
  const arm = mk("path", { class: "nf sil" }, g);
  const knob = solid(g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  const folds = (s) => Math.floor((6 + 30 * s) / 3);
  function draw() {
    const s = sp.x;
    if (Math.abs(s - drawn) < 1e-4) return;
    drawn = s;
    const n = folds(s), pts = [];
    for (let k = 0; k <= n; k++) pts.push([-4.6 - 3 * k, ZN - 0.25 * k + (k % 2 ? 2.6 : -2.6)]);
    pts[0] = [-4.6, ZN];
    for (let k = 0; k < MAXF; k++) {
      const el = panels[MAXF - 1 - k];
      if (k >= n) { el.setAttribute("d", ""); continue; }
      const [y0, z0] = pts[k], [y1, z1] = pts[k + 1];
      el.setAttribute("d", poly([P(-26, y0, z0), P(26, y0, z0), P(26, y1, z1), P(-26, y1, z1)]));
    }
    const Lin = 30 - 22 * s;
    cloth.setAttribute("d", poly([P(-26, 4.4, ZN), P(26, 4.4, ZN), P(26, 4.4 + Lin, 4), P(-26, 4.4 + Lin, 4)]));
    const th = 0.9 + s * Math.PI * 4, ey = 11 * Math.cos(th), ez = 20.4 + 11 * Math.sin(th);
    arm.setAttribute("d", seg(P(39, 0, 20.4), P(40, ey, ez)));
    put(knob, cyl(P, [43.5, ey, ez], [1, 0, 0], 1.8, 7));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const box = ext.map((q) => P(...q)), xs = box.map((q) => q[0]), ys = box.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    const on = over !== null;
    knob.sil.classList.toggle("hi", !on);
    for (const el of panels) el.classList.toggle("hi", on);
    read.textContent = on ? `${folds(over)} pl` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > X0 - 10 && p[0] < X1 + 10 && p[1] > Y0 - 10 && p[1] < Y1 + 10;
      over = inside ? clamp((p[0] - X0) / (X1 - X0), 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "pleater",
  means: "A smocking pleater: across it the crank turns and the rollers feed flat cloth through into a growing run of pleats.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[198, 139], [130, 170], [290, 200], null],
  mount,
});
