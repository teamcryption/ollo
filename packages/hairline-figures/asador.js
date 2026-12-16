/**
 * Asador cross: the iron cross of an asado, a spiked upright with two
 * crossbars, and a splayed lamb wired across it, ribs showing. The pointer is
 * the fire: the cross leans toward it on a spring, further the further away
 * the fire is, up to a clamp. At rest it leans a little to the right, the
 * meat's outline bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous lean (a pair of springs on a tilt vector); the
 * hit is the pointer on the ground plane, which never moves.
 */
const {
  Cam, clamp, fillet, fit, hull, open, poly, proj, rad, seg, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const U = [Math.SQRT1_2, -Math.SQRT1_2, 0], N = [Math.SQRT1_2, Math.SQRT1_2, 0], MAX = rad(22), REST = [rad(8) * U[0], rad(8) * U[1]];
const MEAT = fillet([[-13, 63], [-5, 59], [5, 59], [13, 63], [17, 57], [10, 49], [9, 37], [18, 31], [15, 24], [7, 27], [0, 21], [-7, 27], [-15, 24], [-18, 31], [-9, 37], [-10, 49], [-17, 57]],
  [2, 3, 3, 2, 2.5, 3, 3, 2.5, 2, 3, 3, 3, 2, 2.5, 3, 3, 2.5], 4);
const cr3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
function disc(P, c, d, r, n = 16) {
  const u = nz(cr3(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cr3(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, k = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return P(k(0), k(1), k(2)); });
}
const rod = (P, a, b, r0, r1 = r0) => { const d = nz(b.map((x, j) => x - a[j])); return poly(hull(disc(P, a, d, r0).concat(disc(P, b, d, r1)))); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.6);
  const ext = [[0, 0, 0]];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, s = Math.sin(MAX) * 72; ext.push([s * Math.cos(a), s * Math.sin(a), Math.cos(MAX) * 72]); }
  fit(C, ext.concat([[0, 0, 74]]), 200, 162);
  const P = proj(C);
  const g = mk("g", {}, svg);
  mk("path", { class: "nf lo", d: poly(disc(P, [0, 0, 0], [0, 0, 1], 6, 24)) }, g);
  const meat = mk("path", { class: "sil hi" }, g), ribs = mk("path", { class: "nf lo" }, g);
  const lower = mk("path", { class: "sil" }, g), upper = mk("path", { class: "sil" }, g), post = mk("path", { class: "sil" }, g), spike = mk("path", { class: "sil" }, g);
  const kv = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const tx = spring(REST[0], kv(value)), ty = spring(REST[1], kv(value));
  let key = "", over = false;

  function draw() {
    const k = tx.x.toFixed(4) + "," + ty.x.toFixed(4);
    if (k === key) return;
    key = k;
    const th = Math.hypot(tx.x, ty.x), d = th > 1e-6 ? [tx.x / th, ty.x / th, 0] : [1, 0, 0];
    const ax = cr3([0, 0, 1], d), c = Math.cos(th), s = Math.sin(th);
    const W = (a, h, n = 0) => {
      const p = [a * U[0] + n * N[0], a * U[1] + n * N[1], h], kp = cr3(ax, p), dot = ax[0] * p[0] + ax[1] * p[1];
      const q = [0, 1, 2].map((j) => p[j] * c + kp[j] * s + ax[j] * dot * (1 - c));
      return q;
    };
    const Pw = (...a) => P(...W(...a));
    meat.setAttribute("d", poly(MEAT.map(([a, h]) => Pw(a, h, -2))));
    let r = "";
    for (const h of [38, 42, 46, 50, 54]) r += seg(Pw(-8, h - 1.5, -2), Pw(-2.5, h, -2)) + seg(Pw(2.5, h, -2), Pw(8, h - 1.5, -2));
    ribs.setAttribute("d", r);
    lower.setAttribute("d", rod(P, W(-21, 30), W(21, 30), 1.3));
    upper.setAttribute("d", rod(P, W(-16, 61), W(16, 61), 1.3));
    post.setAttribute("d", rod(P, W(0, 9), W(0, 72), 1.8, 1.6));
    spike.setAttribute("d", rod(P, W(0, 0.5), W(0, 9), 0.4, 1.8));
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt); draw(); return a || b; });
  bag.add(B.unregister);
  function lean(x, y) {
    tx.t = x; ty.t = y;
    read.textContent = over ? Math.round((Math.hypot(x, y) * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > 3 && r < 150;
      if (!over) return lean(...REST);
      const t = clamp(r / 70, 0, 1) * MAX;
      lean((x / r) * t, (y / r) * t);
    },
    leave: () => { over = false; lean(...REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return { set: (v) => { Object.assign(tx, kv(v)); Object.assign(ty, kv(v)); }, destroy: bag.dispose };
}

hairline({
  name: "asador",
  means: "An asado cross with a splayed lamb: the pointer is the fire, and the cross leans toward it, further as the fire moves off.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[80, 290], [320, 300], [200, 315], null],
  mount,
});
