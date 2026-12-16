/**
 * Loading gauge: a railway loading gauge, two posts on footings under a cross
 * beam, and the arched gauge bar hung from the beam on two hangers. The
 * pointer's place across the gantry is how far a passing load pushes the bar:
 * the bar swings back on its hangers, further the further right. At rest it
 * hangs a touch off plumb, bright.
 *
 * The pattern: a continuous swing (one spring); the hit is the gantry's fixed
 * screen box, read by x, which never moves.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const sub = (a, b) => a.map((x, i) => x - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
const disc = (r, n = 24) => Array.from({ length: n }, (_, i) => [r * Math.cos((i / n) * 2 * Math.PI), r * Math.sin((i / n) * 2 * Math.PI)]);
function rodOf(P) {
  return (a, b, r) => {
    const d = sub(b, a), n = unit(d), U = unit(Math.abs(n[2]) > 0.9 ? cross(n, [1, 0, 0]) : cross(n, [0, 0, 1])), V = cross(n, U);
    const at = (q, k) => P(...a.map((x, i) => x + U[i] * q[0] + V[i] * q[1] + d[i] * k));
    const c = disc(r, 16);
    return { sil: poly(hull(c.map((q) => at(q, 0)).concat(c.map((q) => at(q, 1))))), crease: "" };
  };
}

const HZ = 80, PY = 30, REST = 0.08;
// the gauge profile as a closed band: outer arch, then inner arch back
const BAND = fillet(
  [[-22, -46], [-22, -24], [-12, -11], [12, -11], [22, -24], [22, -46], [19, -46], [19, -25], [11, -14], [-11, -14], [-19, -25], [-19, -46]],
  [0.4, 4, 3, 3, 4, 0.4, 0.4, 2.5, 1.5, 1.5, 2.5, 0.4], 3);
const swing = (t) => ((4 + 56 * t) * Math.PI) / 180;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.45);
  const ext = [[-7, -PY - 7, 0], [7, PY + 7, 0], [7, -PY - 7, 0], [-7, PY + 7, 0], [-3, -PY - 4, HZ + 6], [3, PY + 4, HZ + 6], [-40, 0, HZ - 25], [0, 0, HZ - 46]];
  fit(C, ext, 200, 170);
  const P = proj(C), front = facing(C), rod = rodOf(P);
  const sx = ext.map((p) => P(...p)), bx0 = Math.min(...sx.map((q) => q[0])), bx1 = Math.max(...sx.map((q) => q[0]));
  const by0 = Math.min(...sx.map((q) => q[1])), by1 = Math.max(...sx.map((q) => q[1]));
  const g = mk("g", {}, svg);
  const post = (y) => {
    const [fr, fi] = rings(-6, y - 6, 6, y + 6, 2, 1), [pr, pi] = rings(-3, y - 3, 3, y + 3, 1.2, 0.7);
    put(solid(g), prism(P, front, fr, fi, 0, 3));
    put(solid(g), prism(P, front, pr, pi, 3, HZ));
  };
  post(-PY);
  const hang = [solid(g), solid(g)];
  const back = mk("path", { class: "lo" }, g), face = mk("path", { class: "sil hi" }, g);
  const [br, bi] = rings(-3, -PY - 4, 3, PY + 4, 1.5, 0.7);
  put(solid(g), prism(P, front, br, bi, HZ, HZ + 6));
  post(PY);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const a = swing(t), c = Math.cos(a), s = Math.sin(a);
    const W = (xl, y, dz) => [xl * c + dz * s, y, HZ + dz * c - xl * s];
    back.setAttribute("d", poly(BAND.map(([y, dz]) => P(...W(-0.9, y, dz)))));
    face.setAttribute("d", poly(BAND.map(([y, dz]) => P(...W(0.9, y, dz)))));
    put(hang[0], rod([0, -12, HZ], W(0, -12, -12), 0.9));
    put(hang[1], rod([0, 12, HZ], W(0, 12, -12), 0.9));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t ?? REST;
    read.textContent = t == null ? "rest" : `${Math.round(46 * Math.sin(swing(t)))} cm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const inside = p[0] > bx0 - 20 && p[0] < bx1 + 20 && p[1] > by0 - 20 && p[1] < by1 + 20;
      aim(inside ? clamp((p[0] - bx0) / (bx1 - bx0), 0, 1) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "loadinggauge",
  means: "A railway loading gauge: the arched gauge bar hanging from the beam swings back as the pointer, a passing load, crosses it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 195], [250, 150], [200, 165], null],
  mount,
});
