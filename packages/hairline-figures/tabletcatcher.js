/**
 * Tablet catcher: a lineside token exchanger, a stout column on a plinth with
 * a pivot cap, a swinging catcher arm with a counterweight on its tail and a
 * fork jaw at its tip holding a tablet hoop. The pointer is where the train
 * comes by: the arm swings out on its pivot toward it, on a spring. At rest
 * the arm stands a little out, its hoop bright. The slider is the arm's swing.
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, poly, prism, proj, facing, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CAM = [0.612, 0.612, 0.5], ZP = 62, LEN = 50, REST = 15;
const add = (a, b, s) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
function obox(P, o, U, V, W, a, b, h, r, ins) {
  const at = (q, w) => P(...add(add(add(o, U, q.u), V, q.v), W, w));
  const ring = rrect(-a, -b, a, b, r, 4), inn = rrect(-a + ins, -b + ins, a - ins, b - ins, Math.max(0.3, r - ins), 4);
  const end = dot(W, CAM) >= 0 ? h : 0;
  return { sil: poly(hull(ring.map((q) => at(q, 0)).concat(ring.map((q) => at(q, h))))), crease: poly(inn.map((q) => at(q, end))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lim = value;
  const C = Cam(45, 0.5, 2.7);
  const ext = [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0]];
  for (let d = -70; d <= 140; d += 15) { const a = (d * Math.PI) / 180; ext.push([(LEN + 12) * Math.cos(a), (LEN + 12) * Math.sin(a), ZP + 8], [(LEN + 6) * Math.cos(a), (LEN + 6) * Math.sin(a), ZP - 26]); }
  fit(C, ext, 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the plinth, the column with its door panel, the pivot cap
  const [br, bi] = rings(-18, -18, 18, 18, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 7));
  const [cr, ci] = rings(-7, -7, 7, 7, 3, 1);
  const col = solid(g);
  put(col, prism(P, front, cr, ci, 7, ZP - 4));
  mk("path", { class: "nf lo", d: poly(rrect(-4, -4.5, 4, 4.5, 1, 2).map((q) => P(7, q.u, 26 + q.v * 1.6))) }, col.g);
  put(solid(g), prism(P, front, circ(9, 32), circ(7.6, 32), ZP - 4, ZP));

  // the swinging parts: counterweight, arm, jaw prongs, the hoop
  const cw = solid(g), arm = solid(g), j1 = solid(g), j2 = solid(g);
  const hoop = mk("path", { class: "nf sil hi" }, g), pouch = solid(g);
  pouch.sil.classList.add("hi");
  const ph = spring(REST);
  let last = NaN;
  function draw() {
    const t = Math.round(ph.x * 10) / 10;
    if (t === last) return;
    last = t;
    const a = (t * Math.PI) / 180, U = [Math.cos(a), Math.sin(a), 0], V = [-Math.sin(a), Math.cos(a), 0], W = [0, 0, 1];
    const o = [0, 0, ZP];
    put(cw, obox(P, add(o, U, -14), U, V, W, 6, 6, 9, 2.5, 1));
    put(arm, obox(P, add(o, U, LEN / 2 - 6), U, V, W, LEN / 2 + 4, 3.2, 4.5, 1.6, 0.8));
    const tip = add(o, U, LEN - 2);
    for (const [s, el] of [[1, j1], [-1, j2]]) {
      const b = a + s * 0.42, Ub = [Math.cos(b), Math.sin(b), 0], Vb = [-Math.sin(b), Math.cos(b), 0];
      put(el, obox(P, add(tip, Ub, 6), Ub, Vb, W, 7, 1.6, 4.5, 1, 0.5));
    }
    // the hoop hangs in the arm's vertical plane from the jaw
    const hc = add(add(tip, U, 6), W, -11), pts = [];
    for (let k = 0; k < 36; k++) { const q = (k / 36) * Math.PI * 2; pts.push(P(...add(add(hc, U, 9 * Math.cos(q)), W, 11 * Math.sin(q)))); }
    hoop.setAttribute("d", poly(pts));
    put(pouch, obox(P, add(hc, W, -16), U, V, W, 5.5, 2.4, 8, 1.6, 0.7));
  }
  const B = register(stage, (dt) => { const m = stepS(ph, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(deg) {
    ph.t = deg === null ? REST : clamp(deg, REST - lim * 0.45, REST + lim);
    read.textContent = deg === null ? "rest" : `${Math.round(ph.t - REST)}°`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < 10 || r > 120) return aim(null);
      let d = (Math.atan2(y, x) * 180) / Math.PI;
      if (d < -100) d += 360;
      aim(d);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { lim = v; }, destroy: bag.dispose };
}

hairline({
  name: "tabletcatcher",
  means: "A lineside tablet catcher: the arm with its fork jaw and hoop swings out on its pivot toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [60, 110, 125],
  tour: [[105, 288], [330, 265], [250, 290], null],
  mount,
});
