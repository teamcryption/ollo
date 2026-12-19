/**
 * Washtub bass: an upturned tub with a rolled lip and one rib, a broom-handle
 * pole standing on its lip, and one string from the pole's top down to a
 * washer in the middle of the tub. The pointer pulls the pole: the further
 * out it goes past the lip, the further the pole leans back and the tighter
 * the string, on a spring. At rest the pole leans a little and the string is
 * bright. The slider is the furthest lean.
 *
 * The pattern: a continuous lean (spotlights' aim, on one angle); the hit is
 * on the ground plane, which never moves.
 */
const { Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const RF = 34, RT = 26, HT = 28, PL = 104, PR = 2.1, REST = 7;
const O = [-0.707, 0.707], FOOT = [O[0] * (RF + 2), O[1] * (RF + 2), 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.1);
  const tip = (a) => [FOOT[0] + PL * Math.sin(a) * O[0], FOOT[1] + PL * Math.sin(a) * O[1], PL * Math.cos(a)];
  fit(C, [[-RF, -RF, 0], [RF, RF, 0], [RF, -RF, 0], [-RF, RF, 0], tip(0), tip((38 * Math.PI) / 180), [RF, -RF, HT]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the tub: a frustum, its top's crease, the rolled lip and one rib
  mk("path", { class: "sil", d: poly(hull(ringAt(P, circ(RF, 64), 0).concat(ringAt(P, circ(RT, 64), HT)))) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(RT - 2, 64), front), HT)) }, g);
  const band = (z) => open(ringAt(P, run(circ(RF - ((RF - RT) * z) / HT + 0.2, 64), front), z));
  mk("path", { class: "nf lo", d: band(3.5) + band(15) }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, circ(3.2, 20), HT)) }, g);
  // the pole and its string
  const pole = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g), str = mk("path", { class: "nf hi" }, g);

  const lean = spring(REST);
  let last = NaN;
  function draw() {
    const v = Math.round(lean.x * 50) / 50;
    if (v === last) return;
    last = v;
    const a = (v * Math.PI) / 180, t = tip(a), d = [(t[0] - FOOT[0]) / PL, (t[1] - FOOT[1]) / PL, t[2] / PL];
    const u = [O[1], -O[0], 0], w = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
    const ring = (c) => Array.from({ length: 16 }, (_, i) => { const th = (i / 16) * Math.PI * 2, k = (j) => c[j] + PR * (Math.cos(th) * u[j] + Math.sin(th) * w[j]); return P(k(0), k(1), k(2)); });
    pole.setAttribute("d", poly(hull(ring(FOOT).concat(ring(t)))));
    cap.setAttribute("d", poly(ring(t)));
    const s = [t[0] - d[0] * 4 - O[0] * PR, t[1] - d[1] * 4 - O[1] * PR, t[2] - d[2] * 4];
    str.setAttribute("d", seg(P(...s), P(0, 0, HT)));
  }
  const B = register(stage, (dt) => { const m = stepS(lean, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(q) {
    if (!q) { lean.t = REST; read.textContent = "rest"; B.wake(); return; }
    const [x, y] = unproj(C, q[0], q[1], 0);
    if (Math.hypot(x, y) > 150) return aim(null);
    const s = x * O[0] + y * O[1];
    lean.t = clamp((s + 10) * 0.32, 0, 30 * most);
    read.textContent = Math.round(lean.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { most = v; }, destroy: bag.dispose };
}

hairline({
  name: "washtubbass",
  means: "A washtub bass: pull the pointer out past the lip and the pole leans back, drawing its one string tight.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.25],
  tour: [[200, 200], [120, 235], [76, 235], null],
  mount,
});
