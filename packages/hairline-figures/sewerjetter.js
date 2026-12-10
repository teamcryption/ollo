/**
 * Sewer jetter: a two-wheeled trailer carrying a pump and a hose reel. The
 * pointer is where the nozzle should go: the hose pays out across the ground
 * to it on a spring, and the spray fans back from the nozzle. At rest the
 * nozzle lies a short way out, front right. The slider is how quickly the
 * hose follows.
 *
 * The pattern: a continuous aim (spotlights); the hit is on the ground plane.
 */
const {
  Cam, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS, clamp,
  disposer, mk, pointer, put, register, solid,
} = HL;

const REST = [74, 26], X0 = 44, X1 = 118, Y0 = -34, Y1 = 46, REEL = [8, 0, 34], RR = 12;

function tube(P, a, b, r, n = 22) {
  const d = [0, 1, 2].map((j) => b[j] - a[j]), L = Math.hypot(...d) || 1, e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]))); });
  const A = ring(a), B = ring(b);
  return { sil: poly(hull(A.concat(B))), end: poly(B) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-34, -30, 0], [X1, Y1, 0], [X1, Y0, 0], [-34, 30, 0], [8, -14, 48], [8, 14, 48]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (y0, y1) => {
    const w = tube(P, [-4, y0, 9], [-4, y1, 9], 9);
    mk("path", { d: w.sil, class: "sil" }, g); mk("path", { d: w.end, class: "nf lo" }, g);
  };
  wheel(-26, -21);
  const [br, bi] = rings(-32, -20, 26, 20, 4, 1.5);
  put(solid(g), prism(P, front, br, bi, 12, 18));
  mk("path", { d: seg(P(26, 0, 14), P(44, 0, 6)), class: "nf sil" }, g);
  const [pr, pi] = rings(-28, -14, -8, 14, 4, 1.5);
  put(solid(g), prism(P, front, pr, pi, 18, 34));
  for (const y of [-12, 12]) mk("path", { d: seg(P(8, y, 18), P(8, y, 30)), class: "nf sil" }, g);
  const reel = tube(P, [8, -15, 34], [8, 15, 34], RR, 32);
  mk("path", { d: reel.sil, class: "sil" }, g); mk("path", { d: reel.end, class: "nf lo" }, g);
  for (const y of [-5, 5]) mk("path", { d: open(Array.from({ length: 9 }, (_, i) => { const t = -Math.PI / 2 + (i / 8) * Math.PI; return P(8 + RR * Math.cos(t), y, 34 + RR * Math.sin(t)); })), class: "nf lo" }, g);
  wheel(21, 26);
  const hose = mk("path", { class: "nf sil" }, g);
  const spray = mk("path", { class: "nf lo" }, g);
  const noz = mk("path", { class: "sil" }, g);
  const tx = spring(REST[0], { k: 100 * value, c: 18 * Math.sqrt(value) }), ty = spring(REST[1], { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", over = null;

  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === last) return;
    last = key;
    const x = tx.x, y = ty.x, a = [REEL[0] + RR, REEL[1], REEL[2]];
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, drop = Math.min(1, t * 2.2);
      pts.push(P(lerp(a[0], x - 8, t), lerp(a[1], y, t * t), a[2] * (1 - drop) * (1 - drop) + 1.5));
    }
    hose.setAttribute("d", open(pts));
    const n = tube(P, [x - 8, y, 2], [x, y, 2], 2.4, 14);
    noz.setAttribute("d", n.sil);
    const d = [];
    for (const s of [-0.5, 0, 0.5]) d.push(seg(P(x - 9, y, 2), P(x - 9 - 13 * Math.cos(s), y - 13 * Math.sin(s), 2 + 3 * Math.abs(s))));
    spray.setAttribute("d", d.join(" "));
  }
  const lerp = (p, q, t) => p + (q - p) * t;

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    tx.t = x; ty.t = y;
    hose.classList.toggle("hi", true); noz.classList.toggle("hi", true);
    read.textContent = over ? `${Math.round(Math.hypot(x - REEL[0], y) / 6)} m` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < X0 - 50 || x > X1 + 30 || y < Y0 - 30 || y > Y1 + 30 ? null : [clamp(x, X0, X1), clamp(y, Y0, Y1)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { tx.k = ty.k = 100 * v; tx.c = ty.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sewerjetter",
  means: "A trailer with a pump and a hose reel: the hose pays out to where the pointer is, and the spray fans back from the nozzle.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[248, 280], [329, 217], [360, 230], null],
  mount,
});
