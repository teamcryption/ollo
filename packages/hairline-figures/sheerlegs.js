/**
 * Sheer legs: two spars lashed at the head and splayed on the ground, leaning
 * forward, held back by a guy rope, with a block and load hook hanging from
 * the apex on a fall. The pointer's height is the hoist: up the stage the
 * hook climbs toward the apex, down it it lowers. At rest the hook hangs low,
 * bright. The slider is how close under the apex it may go.
 *
 * The pattern: one continuous height on a spring, read from the pointer's
 * screen height against fixed rest points, never the moving hook.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const APEX = [26, 0, 112], FEET = [[0, -40, 0], [0, 40, 0]], ANCH = [-70, 0, 0], ZLO = 14, ZHI = 92, REST = 20, V = [0.612, 0.612, 0.5];

function tube(P, a, b, sec, s) {
  const d = b.map((x, i) => x - a[i]), n = Math.hypot(...d), w = d.map((x) => x / n);
  const ref = Math.abs(w[2]) < 0.97 ? [0, 0, 1] : [1, 0, 0];
  let u = [w[1] * ref[2] - w[2] * ref[1], w[2] * ref[0] - w[0] * ref[2], w[0] * ref[1] - w[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [w[1] * u[2] - w[2] * u[1], w[2] * u[0] - w[0] * u[2], w[0] * u[1] - w[1] * u[0]];
  const ring = (o) => sec.map((q) => P(...[0, 1, 2].map((j) => o[j] + q.u * u[j] + q.v * v[j])));
  const A = ring(a), Bq = ring(b);
  s.sil.setAttribute("d", poly(hull(A.concat(Bq))));
  s.cr.setAttribute("d", poly(w[0] * V[0] + w[1] * V[1] + w[2] * V[2] > 0 ? Bq : A));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = ZLO + (ZHI - ZLO) * value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-74, -46, 0], [34, 46, 0], [34, -46, 0], [-74, 46, 0], [APEX[0], 0, APEX[2] + 8], [APEX[0], 0, ZLO - 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the guy rope back to its stake, then the far leg, the fall, the near leg
  mk("path", { d: seg(P(...ANCH), P(...APEX)), class: "nf lo" }, g);
  const [sr, si] = rings(ANCH[0] - 3, -3, ANCH[0] + 3, 3, 1.5, 0.6);
  put(solid(g), prism(P, front, sr, si, 0, 6));
  const legEnd = (f) => f.map((x, j) => APEX[j] + (x - APEX[j]) * -0.08);
  for (const f of [FEET[0]]) {
    const [pr, pi] = rings(f[0] - 6, f[1] - 5, f[0] + 6, f[1] + 5, 2, 1);
    put(solid(g), prism(P, front, pr, pi, 0, 3));
    tube(P, [f[0], f[1], 3], legEnd(f), circ(3.4, 18), solid(g));
  }
  const fall = mk("path", { class: "nf lo" }, g), block = solid(g), hook = mk("path", { class: "nf" }, g);
  const near = FEET[1];
  const [pr, pi] = rings(near[0] - 6, near[1] - 5, near[0] + 6, near[1] + 5, 2, 1);
  put(solid(g), prism(P, front, pr, pi, 0, 3));
  tube(P, [near[0], near[1], 3], legEnd(near), circ(3.4, 18), solid(g));
  put(solid(g), lash());
  function lash() {
    const r = circ(5, 20).map((q) => ({ ...q, u: q.u + APEX[0], v: q.v }));
    return prism(P, front, r, circ(4, 20).map((q) => ({ ...q, u: q.u + APEX[0], v: q.v })), APEX[2] - 3, APEX[2] + 3);
  }
  const h = spring(REST);
  const y0 = P(APEX[0], 0, ZLO)[1], y1 = P(APEX[0], 0, ZHI)[1];
  let lastH = NaN, lastP = null;

  function draw() {
    if (Math.abs(h.x - lastH) < 0.02) return;
    lastH = h.x;
    const x = APEX[0], z = h.x;
    fall.setAttribute("d", seg(P(x, 0, APEX[2] - 3), P(x, 0, z + 6)));
    tube(P, [x, 0, z + 6], [x, 0, z + 15], circ(4.5, 20), block);
    const pts = [];
    for (let i = 0; i <= 10; i++) { const a = (i / 10) * Math.PI * 1.35 - Math.PI * 0.1; pts.push(P(x + 4.5 * Math.sin(a), 0, z - 4.5 + 4.5 * Math.cos(a))); }
    hook.setAttribute("d", open([P(x, 0, z + 6)].concat(pts.slice().reverse()).reverse()));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    lastP = p;
    h.t = p ? clamp(ZLO + ((y0 - p[1]) / (y0 - y1)) * (ZHI - ZLO), ZLO, top) : Math.min(REST, top);
    hook.setAttribute("class", "nf hi");
    read.textContent = p ? (h.t / 10).toFixed(1) + " m" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return {
    set: (v) => { top = ZLO + (ZHI - ZLO) * v; retarget(lastP); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sheerlegs",
  means: "Sheer legs with a guy rope and a hook on a fall: the pointer's height hoists the hook up under the apex, or lowers it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[200, 230], [200, 90], [200, 160], null],
  mount,
});
