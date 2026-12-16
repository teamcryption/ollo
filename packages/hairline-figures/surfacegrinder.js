/**
 * Surface grinder: a long base with a column at its back, a ram reaching out
 * from the column with the grinding wheel hung under it, and a table on the
 * base carrying one workpiece. The pointer is where the table goes: it slides
 * along its ways on a spring so the part under the pointer passes beneath the
 * wheel. At rest the table sits off to one side, the wheel bright. The slider
 * is how stiffly the table follows.
 *
 * The pattern: a continuous position (one spring); the hit is on the table's
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TL = 66, TMIN = -6, TMAX = 40, TREST = 4, ZT = 30, WX = 52, WZ = 52, WR = 10;

function rod(P, a, b, r, n = 32) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), w = d.map((v) => v / L);
  const cr = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  let u = cr(w, Math.abs(w[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1]);
  const lu = Math.hypot(...u); u = u.map((v) => v / lu);
  const v = cr(w, u);
  const ring = (c, rr) => {
    const o = [];
    for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, cs = Math.cos(t) * rr, sn = Math.sin(t) * rr; o.push(P(c[0] + u[0] * cs + v[0] * sn, c[1] + u[1] * cs + v[1] * sn, c[2] + u[2] * cs + v[2] * sn)); }
    return o;
  };
  const near = (p) => 0.612 * (p[0] + p[1]) + 0.5 * p[2], cap = near(b) >= near(a) ? b : a;
  return { sil: poly(hull(ring(a, r).concat(ring(b, r)))), crease: poly(ring(cap, r - Math.min(1.2, r * 0.25))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[TMIN, 0, 0], [TMAX + TL, 40, 0], [TMAX + TL, 6, ZT + 6], [TMIN, 34, ZT + 6], [40, -26, 84], [62, -26, 0], [0, 40, 0], [100, 40, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(g, 40, -26, 64, -2, 3, 1.2, 0, 84);
  box(g, 0, 0, 100, 40, 4, 1.4, 0, ZT);
  // the handwheel on the base's front
  put(solid(g), rod(P, [24, 40, 16], [24, 44, 16], 5, 24));
  const tg = mk("g", {}, g);
  const table = solid(tg), work = solid(tg), slots = mk("path", { class: "nf lo" }, tg);
  const wheel = solid(g);
  put(wheel, rod(P, [WX, 10, WZ], [WX, 19, WZ], WR, 40));
  put(solid(g), rod(P, [WX, 19, WZ], [WX, 22, WZ], 2.6, 16));
  box(g, 40, -14, 64, 24, 3, 1.2, WZ + WR + 1, WZ + WR + 13);

  const tx = spring(TREST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw(x) {
    if (Math.abs(x - drawn) < 1e-3) return;
    drawn = x;
    const [o, i] = rings(x, 6, x + TL, 34, 2.5, 1);
    put(table, prism(P, front, o, i, ZT, ZT + 6));
    const [wo, wi] = rings(x + 24, 12, x + 44, 28, 1.5, 0.7);
    put(work, prism(P, front, wo, wi, ZT + 6, ZT + 12));
    let d = "";
    for (const y of [10, 30]) d += "M" + P(x + 3, y, ZT + 6).join(",") + "L" + P(x + 20, y, ZT + 6).join(",") + "M" + P(x + 48, y, ZT + 6).join(",") + "L" + P(x + TL - 3, y, ZT + 6).join(",");
    slots.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(tx, dt); draw(tx.x); return m; });
  bag.add(B.unregister);

  function retarget(px) {
    const on = px !== null;
    tx.t = on ? clamp(WX - 34 + (px - WX) * 0.9, TMIN, TMAX) : TREST;
    wheel.sil.classList.toggle("hi", !on);
    work.sil.classList.toggle("hi", on);
    table.sil.classList.toggle("hi", on);
    read.textContent = on ? Math.round((tx.t - TMIN) * 5) + " mm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZT + 6);
      retarget(x < -20 || x > 130 || y < -10 || y > 50 ? null : x);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw(TREST);
  retarget(null);
  return { set: (v) => { tx.k = 100 * v; tx.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "surfacegrinder",
  means: "A surface grinder: the table slides along its ways so the spot under the pointer passes beneath the wheel.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 140], [214, 166], [270, 200], null],
  mount,
});
