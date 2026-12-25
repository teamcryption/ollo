/**
 * Desert oasis: a pool among dunes, with palms leaning over it, a nomad's
 * tent on one bank and two camels walking past on the other. The nearer the
 * pointer comes to the water, the wider the pool spreads, and the palms sway
 * towards the pointer. At rest the pool is small, its bank bright. The slider
 * is how far the pool may spread.
 *
 * The pattern: a continuous field on two springs; the hit is on the ground
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, lerp, open, poly, prism, proj, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 164, PX = 103, PY = 101, R0 = 19, LEAN0 = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let far = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[16, 16, -8], [W - 16, W - 16, -8], [W - 16, 16, -8], [16, W - 16, -8], [40, 40, 58]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  put(solid(g), prism(P, front, rrect(0, 0, W, W, 58, 20), rrect(2, 2, W - 2, W - 2, 56, 20), -8, 0));

  // a dune: a long windward back, a crest, and the curl of its lee face
  function dune(x, y, w, h) {
    const [a, b] = P(x, y, 0), q = (u, v) => `${a + u * w} ${b - v * h}`;
    path(`M${q(-1, 0)}C${q(-0.6, 0.1)} ${q(-0.4, 0.95)} ${q(-0.05, 1)}C${q(0.3, 0.95)} ${q(0.6, 0.15)} ${q(1, 0)}C${q(0.6, -0.22)} ${q(-0.5, -0.24)} ${q(-1, 0)}Z`, "sil");
    path(`M${q(-0.05, 1)}C${q(0.25, 0.62)} ${q(-0.3, 0.5)} ${q(0.02, 0.1)}Q${q(0.12, -0.05)} ${q(0.05, -0.17)}`, "nf");
    path(`M${q(-0.22, 0.72)}C${q(-0.12, 0.5)} ${q(-0.42, 0.35)} ${q(-0.28, 0)}M${q(-0.42, 0.42)}C${q(-0.4, 0.3)} ${q(-0.58, 0.2)} ${q(-0.52, -0.02)}`, "nf lo");
  }
  dune(56, 20, 58, 30);
  dune(27, 53, 54, 44);
  dune(48, 44, 52, 24);

  // a camel along x, from its side: far legs, body, near legs, saddle cloth
  const smooth = (p) => { let d = `M${p[0]}`; const n = p.length; for (let i = 0; i < n; i++) { const [a, b, c, e] = [-1, 0, 1, 2].map((k) => p[(i + k + n) % n]); d += `C${b[0] + (c[0] - a[0]) / 6} ${b[1] + (c[1] - a[1]) / 6} ${c[0] - (e[0] - b[0]) / 6} ${c[1] - (e[1] - b[1]) / 6} ${c}`; } return d + "Z"; };
  function camel(x, y, k) {
    const q = (u, z, v = 0) => P(x + u * k, y + v, z * k), leg = (u, v, f) => path(poly([q(u - 1.6, 14, v), q(u - 0.9 + f, 7, v), q(u - 1.2 + f, 0, v), q(u + 1.7 + f, 0, v), q(u + 1 + f, 7, v), q(u + 2, 14, v)]), "");
    leg(5, -3, 2);
    leg(21, -3, -2);
    path(smooth([[0, 14], [0.5, 20], [5, 23.5], [8, 29], [11, 32], [14, 28.5], [17, 23.5], [21, 21], [24, 23], [26, 29], [27, 35], [29.5, 38], [33, 37], [36, 34.5], [35, 32.5], [31, 32.5], [30.5, 27], [28.5, 18.5], [23, 13.5], [14, 12.5], [5, 12.5]].map(([u, z]) => q(u, z))), "sil");
    path(open([[5.4, 24], [6, 17], [16, 17], [16.5, 24]].map(([u, z]) => q(u, z))), "nf");
    path(open([[0.2, 18], [-1.6, 15], [-1.4, 10]].map(([u, z]) => q(u, z))), "nf");
    leg(3, 0, -1.4);
    leg(22, 0, 1.6);
  }
  camel(70, 22, 1);
  camel(112, 34, 1);

  // palms: rewritten as they sway
  const palms = [];
  function palm(x, y, h, k, r) {
    const [bx, by] = P(x, y, 0), trunk = path("", ""), fr = [-95, -50, -140, -12, -168, 22, 158].map((a) => [(a * Math.PI) / 180, path("", "sil")]);
    palms.push((lean0) => {
      const lean = lean0 * k + (k > 1 ? 4 : -6), tx = bx + lean, ty = by - h, mx = bx + lean * 0.15, my = by - h * 0.55;
      trunk.setAttribute("d", `M${bx - 2.8} ${by}Q${mx - 2} ${my} ${tx - 1.5} ${ty}L${tx + 1.5} ${ty}Q${mx + 2.6} ${my} ${bx + 2.8} ${by}Z`);
      for (const [t, el] of fr) {
        const ex = tx + Math.cos(t) * r + lean0 * 0.35, ey = ty + Math.sin(t) * r * 0.62 + r * 0.3, ux = tx + Math.cos(t) * r * 0.55, uy = ty + Math.sin(t) * r * 0.75 - r * 0.22;
        el.setAttribute("d", `M${tx} ${ty}Q${ux} ${uy - 3} ${ex} ${ey}Q${ux} ${uy + r * 0.36} ${tx} ${ty}Z`);
      }
    });
  }
  palm(58, 70, 78, 1, 30);
  palm(72, 60, 56, 1.25, 25);

  // the tent: a sagging roof over low walls, its gable open to the water
  const T = (x, y, z) => P(9 + x, 86 + y, z);
  path(poly([T(40, 0, 0), T(40, 0, 7), T(40, 15, 25), T(40, 30, 7), T(40, 30, 0)]), "sil");
  path(poly([T(40, 8, 0), T(40, 15, 19), T(40, 22, 0)]), "nf");
  path(poly([T(0, 30, 0), T(0, 30, 7), T(40, 30, 7), T(40, 30, 0)]), "sil");
  path(poly([T(0, 15, 23), T(20, 15, 21.5), T(40, 15, 25), T(43, 33, 6), T(20, 32.5, 7), T(-3, 33, 6)]), "sil");
  path([8, 16, 24, 32].map((x) => seg(T(x, 15, 22), T(x, 32.5, 6.8))).join(""), "nf lo");
  path(seg(T(43, 33, 6), T(54, 35, 0)) + seg(T(40, 15, 25), T(40, 15, 30)), "nf");

  // the pool: its bank, the water's edge inside it, and two ripples
  const bank = path("", "sil hi"), edge = path("", "nf lo"), rip = path("", "nf lo");
  const blob = (r) => Array.from({ length: 56 }, (_, i) => { const a = (i / 56) * Math.PI * 2, k = r * (1 + 0.1 * Math.cos(2 * a + 0.8) + 0.05 * Math.sin(3 * a)); return P(PX + Math.cos(a) * k, PY + Math.sin(a) * k, 0); });
  const R = spring(R0), L = spring(LEAN0);
  let last = "";
  function draw() {
    const key = R.x.toFixed(2) + L.x.toFixed(2);
    if (key === last) return;
    last = key;
    bank.setAttribute("d", poly(blob(R.x)));
    edge.setAttribute("d", poly(blob(R.x - 3)));
    rip.setAttribute("d", [[-0.3, 0.1], [0.25, -0.3], [0.2, 0.4]].map(([u, v]) => { const [a, b] = P(PX + u * R.x, PY + v * R.x, 0); return `M${a - 8} ${b}q4 -3.4 8 0t8 0`; }).join(""));
    for (const f of palms) f(L.x);
  }
  // reeds on the near bank, clear of the widest pool
  for (const [x, y] of [[82, 150], [150, 80]]) { const [a, b] = P(x, y, 0); path(`M${a} ${b}q-1 -9 -5 -13M${a} ${b}q0 -10 1 -17M${a} ${b}q2 -8 6 -11`, "nf"); }

  const B = register(stage, (dt) => { const a = stepS(R, dt), b = stepS(L, dt); draw(); return a || b; });
  bag.add(B.unregister);
  let over = null;
  function aim() {
    if (!over) { R.t = R0; L.t = LEAN0; read.textContent = "rest"; }
    else {
      const [x, y] = unproj(C, over[0], over[1], 0), d = Math.hypot(x - PX, y - PY);
      R.t = lerp(far, 25, clamp((d - 12) / 80, 0, 1));
      L.t = clamp((over[0] - P(60, 66, 0)[0]) * 0.28, -20, 24);
      read.textContent = `${Math.round(R.t)} m`;
    }
    B.wake();
  }
  aim();
  bag.add(pointer(stage, { move: (p) => { over = p; aim(); }, leave: () => { over = null; aim(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { far = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "desertoasis",
  means: "A desert oasis: the pool spreads as the pointer nears it, and the palms sway the pointer's way past tent, dunes and camels.",
  rules: [1, 3, 5, 8],
  range: [30, 36, 40],
  tour: [[202, 209], [295, 205], [120, 190], null],
  mount,
});
