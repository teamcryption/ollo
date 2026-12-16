/**
 * Leg vice: the end of a workbench, its top on two legs, with a tall wooden
 * chop in front of the near leg, a screw through the chop, a T-handle on the
 * screw's end and a parallel guide below. The pointer is where the work is:
 * the further out it is, the wider the chop stands off the leg, and the handle
 * turns with the screw. At rest the jaw is just open, the handle bright.
 * The slider is how quickly the vice follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value (terrain's spring) read from a fixed plane
 * through the screw's height, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const G0 = 4, G1 = 28, SY = 20, SZ = 60, HL2 = 15;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-28, -44, 88], [6, 36, 88], [-6, -34, 0], [6, 26, 0], [12 + G1, 13, 4], [12 + G1, 27, 4], [12 + G1 + 14, SY, SZ],
    [12 + G1 + 10, SY - HL2, SZ - HL2], [12 + G1 + 10, SY + HL2, SZ + HL2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.6, b = 1) => {
    const s = solid(par), [ri, ii] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, ri, ii, z0, z1));
    return s;
  };
  const setBox = (s, x0, y0, x1, y1, z0, z1, r = 1.6, b = 1) => { const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); };
  /** A round rod from a to b, radius r: the hull of its two end rings. */
  const rod = (a, b, r) => {
    let d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const L = Math.hypot(...d); d = d.map((v) => v / L);
    const ref = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    let u = [d[1] * ref[2] - d[2] * ref[1], d[2] * ref[0] - d[0] * ref[2], d[0] * ref[1] - d[1] * ref[0]];
    const un = Math.hypot(...u); u = u.map((v) => v / un);
    const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const pts = [];
    for (const c of [a, b]) for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
      pts.push(P(q(0), q(1), q(2)));
    }
    return poly(hull(pts));
  };

  box(g, -6, -34, 6, -22, 0, 80, 2, 1.2);
  box(g, -6, 14, 6, 26, 0, 80, 2, 1.2);
  const guide = solid(g);
  box(g, -28, -44, 6, 36, 80, 88, 2.5, 1.6);
  const chop = solid(g);
  const screw = mk("path", { class: "sil" }, g);
  const nut = mk("path", { class: "sil" }, g);
  const handle = mk("path", { class: "sil" }, g);
  const holes = mk("path", { class: "nf lo" }, g);

  const sp = spring(G0 + 2, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const gp = sp.x;
    if (Math.abs(gp - drawn) < 1e-3) return;
    drawn = gp;
    const xc = 6 + gp, xf = xc + 7;
    setBox(guide, 4, SY - 2.5, xc + 1, SY + 2.5, 9, 14, 1, 0.6);
    const hs = [];
    for (let k = 1; k < 6; k++) { const hx = xc - k * 5; if (hx > 7) hs.push(poly([[0, -1.1], [1.1, 0], [0, 1.1], [-1.1, 0]].map(([a, b]) => P(hx + a, SY + b, 14)))); }
    holes.setAttribute("d", hs.join(""));
    setBox(chop, xc, 13, xf, 27, 4, 88, 2.4, 1.2);
    const xh = xf + 12;
    screw.setAttribute("d", rod([xf, SY, SZ], [xh + 2, SY, SZ], 2.6));
    nut.setAttribute("d", rod([xh - 2, SY, SZ], [xh + 2, SY, SZ], 4.4));
    const a = rad(35 + (gp - G0) * 30), dy = HL2 * Math.cos(a), dz = HL2 * Math.sin(a);
    handle.setAttribute("d", rod([xh, SY - dy, SZ - dz], [xh, SY + dy, SZ + dz], 1.5) + rod([xh - 0.1, SY - dy * 1.08, SZ - dz * 1.08], [xh + 0.1, SY - dy, SZ - dz], 2.6) + rod([xh - 0.1, SY + dy, SZ + dz], [xh + 0.1, SY + dy * 1.08, SZ + dz * 1.08], 2.6));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over == null ? G0 + 2 : over;
    chop.sil.classList.toggle("hi", over != null);
    handle.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : Math.round(over * 5) + " mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], SZ);
      over = x < -30 || x > 110 || Math.abs(y - SY) > 70 ? null : Math.round(clamp(G0 + (x + 6) * 0.5, G0, G1));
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
  name: "legvice",
  means: "A workbench leg vice: the chop opens further from the leg the further out the pointer is, and the handle turns.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[170, 150], [204, 180], [226, 182], null],
  mount,
});
