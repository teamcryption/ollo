/**
 * South-pointing chariot: a two-wheeled cart with a pole, and on a post above
 * it a small figure with one arm held out. The pointer is where south lies:
 * the figure swivels on a spring to keep its arm pointing at it, whatever way
 * the cart faces. At rest it points off to the right, its arm bright. The
 * slider is how quickly the figure follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit is
 * the pointer on the ground plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WR = 13, WY = 16, ARM = 14, SH = 45, REST = -0.5;
const cr3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nz = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
function disc(P, c, d, r, n = 20) {
  const u = nz(cr3(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cr3(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2, k = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]); return P(k(0), k(1), k(2)); });
}
const rod = (P, a, b, r0, r1 = r0) => { const d = nz(b.map((x, j) => x - a[j])); return poly(hull(disc(P, a, d, r0).concat(disc(P, b, d, r1)))); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.35);
  fit(C, [[-14, -WY - 2, 0], [-14, WY + 2, 0], [44, 0, 6], [14, 0, 0], [0, 0, 56], [-ARM, 0, SH], [0, ARM, SH], [ARM, 0, SH], [0, -ARM, SH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  function wheel(y) {
    const w = mk("g", {}, g), c = [0, y, WR];
    mk("path", { class: "sil", d: rod(P, [0, y - 1.2, WR], [0, y + 1.2, WR], WR) }, w);
    let sp = "";
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; sp += seg(P(0, y + 1.2, WR), P(WR * 0.82 * Math.cos(a), y + 1.2, WR + WR * 0.82 * Math.sin(a))); }
    mk("path", { class: "nf lo", d: poly(disc(P, [0, y + 1.2, WR], [0, 1, 0], WR * 0.82, 28)) + sp }, w);
    mk("path", { d: poly(disc(P, [0, y + 1.8, WR], [0, 1, 0], 2.2)) }, w);
    return c;
  }
  wheel(-WY);
  // the cart: a rounded box on the axle, with its rail, and the pole forward
  const [br, bi] = rings(-14, -11, 14, 11, 3.5, 1.2);
  put(solid(g), prism(P, front, br, bi, 10, 22));
  mk("path", { class: "nf lo", d: open([P(-14, 11, 16), P(14, 11, 16), P(14, -11, 16)]) }, g);
  mk("path", { class: "sil", d: rod(P, [12, 0, 15], [44, 0, 7], 1.6, 1.2) }, g);
  mk("path", { class: "sil", d: rod(P, [40, -6, 7.5], [40, 6, 7.5], 1.1) }, g);
  wheel(WY);
  // the post and the figure on it
  put(solid(g), prism(P, front, circ(5, 32), circ(4, 32), 22, 25));
  mk("path", { class: "sil", d: rod(P, [0, 0, 25], [0, 0, 36], 1.8) }, g);
  const fig = mk("g", {}, g);
  const armG = mk("g", {}, fig);
  const arm = mk("path", { class: "sil hi" }, armG), hand = mk("path", { class: "sil hi" }, armG);
  const torso = mk("path", { class: "sil", d: rod(P, [0, 0, 36], [0, 0, 47], 4, 2.8) }, fig);
  const hc = P(0, 0, 51.5), head = [];
  for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; head.push([hc[0] + 3.6 * C.S * Math.cos(a), hc[1] + 3.6 * C.S * Math.sin(a)]); }
  mk("path", { class: "sil", d: poly(head) }, fig);
  const kv = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const th = spring(REST, kv(value));
  let last = NaN, inFront = null, over = false;

  function draw() {
    if (th.x === last) return;
    last = th.x;
    const c = Math.cos(th.x), s = Math.sin(th.x), tip = [ARM * c, ARM * s, SH - 1];
    arm.setAttribute("d", rod(P, [0, 0, SH], tip, 1.5, 1.2));
    hand.setAttribute("d", rod(P, tip, [tip[0] + 3 * c, tip[1] + 3 * s, tip[2]], 1.9, 0.7));
    const f = c + s > 0;
    if (f !== inFront) { inFront = f; if (f) fig.appendChild(armG); else fig.insertBefore(armG, fig.firstChild); }
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(a) {
    const d = Math.atan2(Math.sin(a - th.t), Math.cos(a - th.t));
    th.t += d;
    const deg = Math.round((((a * 180) / Math.PI) % 360 + 360) % 360);
    read.textContent = over ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > 4 && r < 120;
      aim(over ? Math.atan2(y, x) : REST);
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  read.textContent = "rest";
  return { set: (v) => { Object.assign(th, kv(v)); }, destroy: bag.dispose };
}

hairline({
  name: "southpointing",
  means: "A south-pointing chariot: the figure on top swivels to keep its arm pointing at the pointer, wherever it goes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[328, 230], [90, 200], [200, 300], null],
  mount,
});
