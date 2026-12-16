/**
 * Tailor's ham: the egg-shaped pressing cushion, fat at one end and narrow at
 * the other, with its seam running round its middle, held on a wooden stand
 * (a foot, a post and a saddle). The pointer is where the tailor wants the
 * curve: the ham tilts on its pin toward it, further the further out it is.
 * At rest it leans a little toward its narrow end, the seam bright. The
 * slider is how quickly the ham follows (a stiffer or softer spring).
 *
 * The pattern: a continuous lean (terrain's spring, on two tilt components);
 * the hit is on the floor's plane, which never moves.
 */
const {
  Cam, clamp, circ, facing, fit, hull, open, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 36, R = 20, FLAT = 0.82, ZC = 51, MAX = 24, REACH = 110, REST = [-9, 4];
const V = [0.612, 0.612, 0.5];
const prof = (t) => R * Math.sqrt(Math.max(0, 1 - t * t)) * (1 + 0.22 * t);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-32, -22, 0], [32, 22, 0], [32, -22, 0], [-32, 22, 0], [-L - 4, 0, ZC + 22], [L + 4, 0, ZC + 22], [0, -L, ZC + 20], [0, L, ZC + 20]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-32, -22, 32, 22, 7, 1.6), 0, 6));
  put(solid(g), prism(P, front, circ(5, 24), null, 6, 28));
  put(solid(g), prism(P, front, ...rings(-14, -10, 14, 10, 5, 1.2), 28, 32));
  const ham = mk("path", { class: "sil" }, g), seam = mk("path", { class: "nf hi" }, g);
  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const sx = spring(REST[0], opts), sy = spring(REST[1], opts);
  let last = "", over = false;

  function rot(ax, ay) {
    const th = (Math.hypot(ax, ay) * Math.PI) / 180;
    if (th < 1e-6) return (p) => p;
    const n = Math.hypot(ax, ay), k = [-ay / n, ax / n, 0], c = Math.cos(th), s = Math.sin(th);
    return ([x, y, z]) => {
      const kd = k[0] * x + k[1] * y, cr = [k[1] * z, -k[0] * z, k[0] * y - k[1] * x];
      return [x * c + cr[0] * s + k[0] * kd * (1 - c), y * c + cr[1] * s + k[1] * kd * (1 - c), z * c + cr[2] * s];
    };
  }
  function draw() {
    const key = sx.x.toFixed(2) + "," + sy.x.toFixed(2);
    if (key === last) return;
    last = key;
    const T = rot(sx.x, sy.x), W = (p) => { const q = T(p); return P(q[0], q[1], q[2] + ZC); };
    const pts = [];
    for (let i = 0; i <= 20; i++) {
      const t = -1 + (2 * i) / 20, r = prof(t);
      for (let j = 0; j < 20; j++) { const a = (j / 20) * Math.PI * 2; pts.push(W([L * t, r * Math.cos(a), FLAT * r * Math.sin(a)])); }
    }
    ham.setAttribute("d", poly(hull(pts)));
    // the seam round its middle: only the run that faces the viewer
    const runs = [];
    let cur = [];
    for (let i = 0; i <= 64; i++) {
      const a = (i / 64) * Math.PI * 2, t = Math.cos(a), r = prof(t) * 0.995, p = [L * t, r * Math.sin(a), 0];
      const nl = T([t / L, Math.sin(a) / Math.max(r, 1), 0]), vis = nl[0] * V[0] + nl[1] * V[1] + nl[2] * V[2] > 0;
      if (vis) cur.push(W(p)); else if (cur.length) { runs.push(cur); cur = []; }
    }
    if (cur.length) runs.push(cur);
    seam.setAttribute("d", runs.filter((r) => r.length > 1).map(open).join(""));
  }

  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function aim(p) {
    let tx = REST[0], ty = REST[1];
    over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      if (d < REACH && d > 1) { over = true; const th = MAX * clamp(d / 70, 0, 1); tx = (x / d) * th; ty = (y / d) * th; }
    }
    sx.t = tx; sy.t = ty;
    ham.classList.toggle("hi", over);
    seam.classList.toggle("hi", !over); seam.classList.toggle("lo", over);
    read.textContent = over ? Math.round(Math.hypot(tx, ty)) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sx.k = sy.k = 100 * v; sx.c = sy.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "tailorsham",
  means: "A tailor's ham on its stand: the egg-shaped cushion tilts on its pin toward the pointer, further the further out it is.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 250], [200, 295], [95, 240], null],
  mount,
});
