/**
 * Paediatric check-up: a baby on the tray of a baby scale on a small table,
 * and beside it a height rule standing on its platform, ticked every ten, with
 * a headpiece that slides along it. The pointer is the height to measure: the
 * headpiece slides to its level on a spring. At rest it sits near the top,
 * bright. The slider is how quickly the headpiece follows.
 *
 * The pattern: a continuous value on one axis; the hit reads the rule's screen
 * line, which never moves.
 */
const { Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const VW = [0.612, 0.612, 0.5];
function tube(P, a, b, r0, r1, n = 22) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const f = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
  const dot = e[0] * VW[0] + e[1] * VW[1] + e[2] * VW[2];
  return { sil: poly(hull(ring(a, r0).concat(ring(b, r1)))), crease: Math.abs(dot) < 0.1 ? "" : poly(dot > 0 ? ring(b, r1 * 0.8) : ring(a, r0 * 0.8)) };
}
const disc = (x, y, r) => circ(r, 28).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const TOP = 118, LO = 10, HI = 108, REST = 84, BX = 24, BY = -37;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-60, -48, -4], [50, 32, -4], [-60, 32, -4], [50, -48, -4], [24, -44, TOP], [37, -8, HI + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const S = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, b ? i : null, z0, z1)); return s; };
  S(-60, -48, 50, 32, 10, 2, -4, 0);
  // the table and the baby scale
  for (const [x, y] of [[-48, -16], [0, -16], [-48, 16], [0, 16]]) put(solid(g), tube(P, [x, y, 0], [x, y, 27], 1.8, 1.8, 12));
  S(-53, -21, 5, 21, 4, 1.4, 26, 30);
  S(-45, -12, -5, 12, 4, 1.3, 30, 35);
  put(solid(g), prism(P, front, disc(-25, 0, 4), null, 35, 37));
  S(-49, -17, -1, 17, 12, 2.4, 37, 41);
  put(solid(g), tube(P, [-30, 0, 46], [-12, 0, 46], 5.4, 4.6));
  put(solid(g), tube(P, [-38, 0, 41], [-38, 0, 50], 6, 6));
  // the height rule
  S(10, -42, 40, -6, 4, 1.3, 0, 2);
  const [bo, bi] = rings(18, -42, 30, -37, 1.5, 0.6), [ho, hi] = rings(11, -47, 37, -8, 3, 1.2);
  const lower = solid(g), ticksLo = mk("path", { class: "nf lo" }, g), head = solid(g), upper = solid(g), ticksHi = mk("path", { class: "nf lo" }, g);
  head.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const h = sp.x;
    if (Math.abs(h - drawn) < 0.02) return;
    drawn = h;
    put(lower, prism(P, front, bo, null, 2, h));
    put(head, prism(P, front, ho, hi, h, h + 6));
    put(upper, prism(P, front, bo, bi, h + 6, TOP));
    let a = "", b = "";
    for (let z = 10; z < TOP; z += 10) {
      const t = seg(P(19.5, BY, z), P(z % 50 ? 23 : 26, BY, z));
      if (z < h) a += t; else if (z > h + 6) b += t;
    }
    ticksLo.setAttribute("d", a); ticksHi.setAttribute("d", b);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const Z0 = P(BX, BY, 0), Z1 = P(BX, BY, 1);
  function retarget(p) {
    const over = p && Math.abs(p[0] - Z0[0]) < 70 && p[1] > P(BX, BY, TOP + 12)[1] && p[1] < Z0[1] + 20;
    sp.t = over ? clamp((p[1] - Z0[1]) / (Z1[1] - Z0[1]), LO, HI) : REST;
    read.textContent = over ? Math.round(sp.t - 2) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "childvaccine",
  means: "A paediatric check-up: a baby on a scale beside a height rule; the rule's headpiece slides to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[280, 181], [280, 120], [280, 70], null],
  mount,
});
