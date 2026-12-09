/**
 * Bagel kettle: a long kettle of water, and in it a paddle board hinged at
 * one end, a long handle on the other, six bagels on the board. The pointer
 * is how far the hand lifts: along the figure the board tilts up out of the
 * water on a spring, the bagels riding it, the board bright. At rest the
 * board lies just tipped up, one bagel bright. The slider is how quickly the
 * board follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim (a spring on one angle); the hit is a fixed
 * band across the rest pose's screen box.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HX = 34, HZ = 29, BL = 50, BW = 16, REST = 14, A0 = 4, A1 = 58, FAV = 3;
const SPOTS = [[40, -8], [40, 8], [26, -8], [26, 8], [12, -8], [12, 8]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const tip = [HX - 66 * Math.cos(rad(A1)), 0, HZ + 66 * Math.sin(rad(A1))];
  const ext = [[-40, -26, 0], [40, 26, 0], [40, -26, 0], [-40, 26, 0], [tip[0], -BW, tip[2]], [tip[0], BW, tip[2]], [-40, -26, 30]];
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const sc = ext.map((q) => P(...q)), xs = sc.map((q) => q[0]), ys = sc.map((q) => q[1]);
  const L = Math.min(...xs), R = Math.max(...xs), T = Math.min(...ys), Bm = Math.max(...ys);
  const g = mk("g", {}, svg);

  const [ko, ki] = rings(-40, -26, 40, 26, 9, 2.2);
  const kettle = solid(g);
  put(kettle, prism(P, front, ko, ki, 0, 30));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(-36, -22, 36, 22, 6, 12), 28.6)) }, kettle.g);

  const board = solid(g);
  const handle = mk("path", { class: "sil" }, g);
  const bagels = SPOTS.map(([s, w], k) => ({ s, w, k, sil: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g) }));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  const plank = rrect(0, -BW, BL, BW, 3, 4), plankIn = rrect(1.4, -BW + 1.4, BL - 1.4, BW - 1.4, 2, 4);
  const torus = (R, n = 24) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [R * Math.cos(t), R * Math.sin(t)]; });
  function draw() {
    const a = rad(sp.x);
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    const ca = Math.cos(a), sa = Math.sin(a);
    // board coordinates (s along the board from the hinge, w across, h off its face) to screen
    const W = (s, w, h) => P(HX - s * ca + h * sa, w, HZ + s * sa + h * ca);
    board.sil.setAttribute("d", poly(hull(plank.map((q) => W(q.u, q.v, 0)).concat(plank.map((q) => W(q.u, q.v, 2))))));
    board.cr.setAttribute("d", poly(plankIn.map((q) => W(q.u, q.v, 2))));
    const hr = (s) => Array.from({ length: 12 }, (_, i) => { const t = (i / 12) * Math.PI * 2; return W(s, 1.6 * Math.cos(t), 1 + 1.6 * Math.sin(t)); });
    handle.setAttribute("d", poly(hull(hr(BL - 2).concat(hr(BL + 18)))));
    for (const b of bagels) {
      const out = torus(6).map(([u, v]) => [b.s + u, b.w + v]);
      b.sil.setAttribute("d", poly(hull(out.map(([s, w]) => W(s, w, 2)).concat(out.map(([s, w]) => W(s, w, 5))))));
      b.cr.setAttribute("d", poly(torus(2.2, 16).map(([u, v]) => W(b.s + u, b.w + v, 5))) + poly(torus(4.2).map(([u, v]) => W(b.s + u, b.w + v, 5))));
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t === null ? REST : lerp(A0, A1, t);
    board.sil.classList.toggle("hi", t !== null);
    bagels.forEach((b) => b.sil.classList.toggle("hi", t === null && b.k === FAV));
    read.textContent = t === null ? "rest" : Math.round(lerp(A0, A1, t)) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => aim(sx >= L && sx <= R && sy >= T && sy <= Bm ? clamp((sx - L) / (R - L), 0, 1) : null),
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "bagelkettle",
  means: "A bagel kettle: the pointer tilts the hinged paddle board up out of the water, the bagels riding on it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[130, 160], [210, 170], [280, 190], null],
  mount,
});
