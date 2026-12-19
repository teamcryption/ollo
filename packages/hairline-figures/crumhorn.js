/**
 * Crumhorn: a renaissance reed pipe lying on two cradles, a capped straight
 * body with finger holes that turns up at its far end into a curved, flared
 * bell. The pointer is where the bell should point: the curve bends further
 * the higher the pointer stands over the figure, on a spring. At rest the
 * bell lifts in a quarter turn and its mouth is bright. The slider is how
 * quickly it follows.
 *
 * The pattern: a continuous aim (spotlights); the input is the pointer's
 * place on the ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -70, X1 = 26, Z = 16, RC = 24, REST = 1.5, LO = 0.6, HI = 2.6;
const BASE = 150, HOLES = [-48, -38, -28, -14, -4, 6];

function tube(pts, rs) {
  const L = [], R = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
    L.push([p[0] - (dy / n) * rs[i], p[1] + (dx / n) * rs[i]]); R.push([p[0] + (dy / n) * rs[i], p[1] - (dx / n) * rs[i]]);
  });
  return L.concat(R.reverse());
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.55;
  const C = Cam(45, 0.5, S);
  fit(C, [[X0 - 6, 0, Z], [X1 + RC + 10, 0, Z + RC + 12], [X1 + 4, 0, Z + RC * 2 + 6], [X1 - 8, 0, Z + 46], [-40, 10, 0], [10, -10, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const cx of [-44, 4]) { const [r, i] = rings(cx - 4, -9, cx + 4, 9, 2.5, 1); put(solid(g), prism(P, front, r, i, 0, Z - 3)); }
  const body = mk("path", { class: "sil" }, g), cap = mk("path", { class: "sil" }, g), holes = mk("path", { class: "nf lo" }, g);
  const mouth = mk("path", { class: "nf hi" }, g);
  { const a = P(X0 - 6, 0, Z), b = P(X0 + 10, 0, Z), r = 6 * S, n = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / n, ny = (b[0] - a[0]) / n;
    const q = [[a[0] + nx * r, a[1] + ny * r], [b[0] + nx * r, b[1] + ny * r], [b[0] - nx * r, b[1] - ny * r], [a[0] - nx * r, a[1] - ny * r]];
    cap.setAttribute("d", poly(fillet(q, [3, 3, 3, 3]))); }
  holes.setAttribute("d", HOLES.map((x) => { const [sx, sy] = P(x, 0, Z + 4); return `M${sx - 1.6},${sy}a1.6,1 0 1 0 3.2,0a1.6,1 0 1 0 -3.2,0`; }).join(""));

  const th = spring(REST);
  let last = "";
  function draw() {
    const key = th.x.toFixed(3);
    if (key === last) return;
    last = key;
    const c3 = [], rr = [];
    for (let i = 0; i <= 12; i++) { c3.push([X0 + 6 + (X1 - X0 - 6) * i / 12, 0, Z]); rr.push(4); }
    const M = 24;
    for (let i = 1; i <= M; i++) {
      const a = th.x * i / M;
      c3.push([X1 + RC * Math.sin(a), 0, Z + RC * (1 - Math.cos(a))]);
      rr.push(4 + 3.5 * Math.pow(i / M, 3));
    }
    const pts = c3.map((p) => P(...p)), shape = tube(pts, rr.map((r) => r * S));
    body.setAttribute("d", poly(fillet(shape, shape.map(() => 1))));
    const a = th.x, c = c3[c3.length - 1], t = [Math.cos(a), 0, Math.sin(a)], n = [-Math.sin(a), 0, Math.cos(a)], R = rr[rr.length - 1];
    const ring = Array.from({ length: 28 }, (_, i) => {
      const u = (i / 28) * Math.PI * 2;
      return P(c[0] + R * (Math.cos(u) * n[0]), R * Math.sin(u), c[2] + R * Math.cos(u) * n[2] + 0 * t[2]);
    });
    mouth.setAttribute("d", poly(ring));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(t) {
    th.t = t;
    read.textContent = t === null ? "rest" : Math.round(BASE + (t - LO) * 60) + " Hz";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (Math.abs(y) > 90 || x < X0 - 30 || x > X1 + 80) { th.t = REST; read.textContent = "rest"; B.wake(); return; }
      aim(clamp(LO + (HI - LO) * (-(x + y) + 40) / 140, LO, HI));
    },
    leave: () => { th.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return {
    set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "crumhorn",
  means: "A crumhorn lying on two cradles: its curved bell lifts toward the pointer, bending further the higher the pointer stands.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[287, 120], [287, 155], [305, 200], null],
  mount,
});
