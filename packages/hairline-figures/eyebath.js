/**
 * Eye bath: a small oval cup with a saddle-shaped rim, on a stem with a knop
 * and a round foot. The pointer is where the cup should lean: everything above
 * the foot tilts toward it on a spring, further the further out it is, up to
 * a clamp. At rest it leans a little to the left, its rim bright.
 * The slider is the largest tilt.
 *
 * The pattern: a continuous aim on a spring; the hit is on the ground plane.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, unproj, spring, stepS, clamp, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PIV = 4, REST = [-34, 22], TOP = 34;
const VW = [0.6124, 0.6124, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const BOWL = [[0.22, 16], [0.45, 19], [0.7, 23.5], [0.88, 28], [0.97, 31.5]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 4.0);
  fit(C, [[-22, -22, 0], [22, 22, 0], [22, -22, 0], [-22, 22, 0], [0, 0, TOP + 6]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(15, 48), circ(13.4, 48), 0, PIV));
  const stem = solid(g), knop = solid(g), bowl = mk("path", { class: "sil" }, g);
  const rim = mk("path", { class: "nf sil hi" }, g), wall = mk("path", { class: "nf lo" }, g);
  const tx = spring(REST[0]), ty = spring(REST[1]);
  let lastKey = "";

  function frame() {
    const r = Math.hypot(tx.x, ty.x) || 1, a = rad(Math.min(max, r * 0.4)), dx = tx.x / r, dy = ty.x / r;
    const k = [-dy, dx, 0], c = Math.cos(a), s = Math.sin(a);
    const rot = (v) => { const kv = dot3(k, v), x = [k[1] * v[2] - k[2] * v[1], k[2] * v[0] - k[0] * v[2], k[0] * v[1] - k[1] * v[0]]; return [0, 1, 2].map((j) => v[j] * c + x[j] * s + k[j] * kv * (1 - c)); };
    return { a, at: (x, y, z) => { const q = rot([x, y, z]); return P(q[0], q[1], q[2] + PIV); }, W: rot([0, 0, 1]) };
  }
  /** a rotated round tube along local z, from w0 to w1, radius r */
  function tube(F, el, r, w0, w1) {
    const ring = (w, rr) => Array.from({ length: 28 }, (_, i) => { const q = (i / 28) * Math.PI * 2; return { p: F.at(rr * Math.cos(q), rr * Math.sin(q), w), f: Math.cos(q) * VW[0] + Math.sin(q) * VW[1] > 0 }; });
    const A = ring(w0, r), Bn = ring(w1, r), top = dot3(F.W, VW) >= 0 ? w1 : w0, inn = ring(top, r - 0.9);
    put(el, { sil: poly(hull(A.concat(Bn).map((q) => q.p))), crease: open(inn.filter((q) => q.f).map((q) => q.p)) });
  }

  function draw() {
    const key = tx.x.toFixed(2) + "," + ty.x.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    const F = frame();
    tube(F, stem, 2.6, 0, 16);
    tube(F, knop, 4.2, 6, 9);
    const oval = (sc, w, saddle, n = 40) => Array.from({ length: n }, (_, i) => { const q = (i / n) * Math.PI * 2; return F.at(17 * sc * Math.cos(q), 11 * sc * Math.sin(q), w + saddle * Math.cos(2 * q)); });
    const pts = [];
    for (const [sc, w] of BOWL) pts.push(...oval(sc, w, 0, 28));
    pts.push(...oval(1, TOP, 2.5));
    bowl.setAttribute("d", poly(hull(pts)));
    rim.setAttribute("d", poly(oval(1, TOP, 2.5, 56)));
    wall.setAttribute("d", poly(oval(0.88, TOP - 1.2, 2.2, 56)));
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, on = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < 110) { on = true; const k = r < 8 ? 8 / (r || 1) : 1; t = [x * k, y * k]; }
    }
    tx.t = t[0]; ty.t = t[1];
    read.textContent = on ? `${Math.round(Math.min(max, Math.hypot(t[0], t[1]) * 0.4))}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { max = v; lastKey = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "eyebath",
  means: "An eye bath: the oval cup on its stem tilts toward the pointer, further the further out it is.",
  rules: [1, 3, 5, 8],
  range: [10, 22, 26],
  tour: [[155, 101], [324, 210], [76, 210], null],
  mount,
});
