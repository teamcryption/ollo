/**
 * Strapping machine: a table on its cabinet, an arch standing over it, a
 * carton under the arch. The pointer, read left to right, runs the cycle:
 * the strap feeds up and round the arch, then pulls in tight on the carton.
 * At rest the strap is part way round, bright. The slider is how stiffly it
 * follows.
 *
 * The pattern: one continuous reach (cokepusher); the hit is a fixed screen
 * band taken from the rest pose.
 */
const { Cam, clamp, fillet, fit, lerp, open, prism, proj, facing, rings, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const REST = 0.22, MAXN = 1800, TOP = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-36, -40, 0], [36, 40, 0], [36, -40, 0], [-36, 40, 0], [-8, -40, 78], [-2, 40, 78]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1) => put(solid(g), prism(P, front, ...rings(x0, y0, x1, y1, 1.8, 0.9), z0, z1));
  box(-30, -26, 30, 26, 0, 22);
  box(-8, -40, -2, -34, 0, 78);
  box(-8, -40, -2, 40, 72, 78);
  const back = mk("path", { class: "nf hi" }, g);
  box(-34, -30, 34, 30, 22, TOP);
  const crt = solid(g);
  put(crt, prism(P, front, ...rings(-16, -18, 16, 18, 1.4, 1), TOP, 52));
  mk("path", { class: "nf lo", d: open([P(-16, 0, 52), P(16, 0, 52)]) }, crt.g);
  const fwd = mk("path", { class: "nf hi" }, g);
  box(-8, 34, -2, 40, 0, 78);

  /** The strap's loop in the plane x = 0, fed to f of its length, pulled in by s. */
  function strap(f, s) {
    const w = lerp(30.5, 18.4, s), zb = lerp(25, 27.6, s), zt = lerp(70, 52.4, s);
    const pts = fillet([[w, zb], [w, zt], [-w, zt], [-w, zb]], [3, 3, 3, 3], 4);
    pts.push(pts[0]);
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let left = f * total;
    const keep = [pts[0]];
    for (let i = 1; i < pts.length && left > 0; i++) {
      const a = pts[i - 1], b = pts[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = Math.min(1, left / d);
      keep.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u)]);
      left -= d;
    }
    const near = ([y, z]) => z >= TOP && y > -w + 1.2;
    let fs = "", bs = "";
    for (let i = 1; i < keep.length; i++) {
      const s2 = open([P(0, ...keep[i - 1]), P(0, ...keep[i])]);
      if (near(keep[i - 1]) && near(keep[i])) fs += s2; else bs += s2;
    }
    fwd.setAttribute("d", fs);
    back.setAttribute("d", bs);
  }

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const t = clamp(sp.x, 0, 1);
    strap(clamp(t / 0.5, 0.02, 1), clamp((t - 0.5) / 0.5, 0, 1));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const L0 = P(-36, 40, 0)[0], L1 = P(36, -40, 0)[0], T0 = P(-8, -40, 78)[1], T1 = P(36, 40, 0)[1];
  const set = (t, rest) => { sp.t = t; read.textContent = rest ? "rest" : Math.round(clamp((t - 0.5) / 0.5, 0, 1) * MAXN) + " N"; B.wake(); };
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < L0 - 10 || sx > L1 + 10 || sy < T0 - 10 || sy > T1 + 10) return set(REST, 1);
      set(clamp((sx - L0) / (L1 - L0), 0, 1));
    },
    leave: () => set(REST, 1),
  }));
  bag.add(() => svg.replaceChildren());
  draw(); set(REST, 1);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "strappingmachine",
  means: "A strapping machine: as the pointer crosses it, the strap feeds round the arch and pulls tight on the carton.",
  rules: [1, 3, 4, 5],
  range: [0.5, 1, 1.6],
  tour: [[150, 200], [240, 200], [285, 210], null],
  mount,
});
