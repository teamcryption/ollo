/**
 * Flare stack: a tall guyed stack on its foundation, a service platform part
 * way up, four guy wires down to anchor blocks, and the flare tip at the top.
 * As the pointer nears the stack the flame at the tip grows taller and leans
 * with the wind. At rest only a small pilot flame burns and the tip is
 * bright. The slider is the flame's full height.
 *
 * The pattern: one object answering how near the pointer is (spring).
 */
const {
  Cam, circ, clamp, fillet, fit, facing, poly, prism, proj, rings, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const GA = 62, ZP = 72, ZS = 106, ZT = 114, REST = 20;
const disc = (r, n = 32) => circ(r, n);
const ANCH = [[0, -GA], [-GA, 0], [GA, 0], [0, GA]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let H = value;
  const C = Cam(45, 0.5, 1.5);
  fit(C, [[0, -GA - 6, 0], [-GA - 6, 0, 0], [GA + 6, 0, 0], [0, GA + 6, 0], [0, 0, ZT + 62], [16, -16, ZT + 58]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  function anchor([x, y]) {
    const [r, i] = rings(x - 5, y - 5, x + 5, y + 5, 2, 0.8);
    put(solid(g), prism(P, front, r, i, 0, 3));
  }
  const wires = (list) => mk("path", { class: "nf lo", d: list.map(([x, y]) => seg(P(0, 0, ZP), P(x * 0.92, y * 0.92, 3)) + seg(P(0, 0, ZS - 4), P(x * 0.96, y * 0.96, 3))).join("") }, g);
  // the far anchors and their wires, behind the stack
  ANCH.slice(0, 2).forEach(anchor);
  wires(ANCH.slice(0, 2));
  const [fr, fi] = rings(-12, -12, 12, 12, 4, 1.5);
  put(solid(g), prism(P, front, fr, fi, 0, 5));
  put(solid(g), prism(P, front, disc(8), disc(6.6), 5, 8));
  put(solid(g), prism(P, front, disc(4.5), disc(3.6), 8, ZP));
  put(solid(g), prism(P, front, disc(11), disc(9.4), ZP, ZP + 2));
  put(solid(g), prism(P, front, disc(4.5), disc(3.6), ZP + 2, ZS));
  const tip = solid(g);
  put(tip, prism(P, front, disc(6.5), disc(5), ZS, ZT));
  ANCH.slice(2).forEach(anchor);
  wires(ANCH.slice(2));

  // the flame: a teardrop standing on the tip, leaning with the wind
  const flame = mk("path", { class: "sil" }, g), core = mk("path", { class: "nf lo" }, g);
  const h = spring(REST);
  let last = NaN;
  const b = P(0, 0, ZT + 1);
  function shape(hz, s) {
    const hs = hz * 0.866 * C.S * s, w = (6.5 + hz * 0.1) * C.S * s, ln = hz * 0.3 * C.S * s, x = b[0], y = b[1];
    const pts = [[x - w * 0.7, y], [x - w, y - hs * 0.35], [x - w * 0.2 + ln * 0.6, y - hs * 0.8], [x + ln, y - hs], [x + w * 0.6 + ln * 0.5, y - hs * 0.55], [x + w, y - hs * 0.25], [x + w * 0.7, y]];
    return poly(fillet(pts, [1, w * 0.8, w * 0.6, 0.5, w * 0.6, w * 0.8, 1], 4));
  }
  function draw() {
    if (Math.abs(h.x - last) < 0.02) return;
    last = h.x;
    const hz = clamp(h.x, 6, 62);
    flame.setAttribute("d", shape(hz, 1));
    core.setAttribute("d", shape(hz, 0.5));
  }
  draw();

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  const lo = P(0, 0, 8), hi = P(0, 0, ZT);
  let lit = null;
  function aim(pt) {
    let f = -1;
    if (pt) {
      const dy = pt[1] < hi[1] ? hi[1] - pt[1] : pt[1] > lo[1] ? pt[1] - lo[1] : 0;
      const d = Math.hypot(pt[0] - lo[0], dy);
      if (d < 150) f = 1 - clamp((d - 10) / 120, 0, 0.9);
    }
    h.t = f < 0 ? REST : REST + (H - REST) * f;
    const on = f >= 0;
    if (on !== lit) { lit = on; tip.sil.classList.toggle("hi", !on); flame.classList.toggle("hi", on); }
    read.textContent = f < 0 ? "rest" : Math.round(h.t / 2) + " m";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { H = v; }, destroy: bag.dispose };
}

hairline({
  name: "flarestack",
  means: "A guyed flare stack on its foundation: as the pointer nears the stack, the flame at its tip grows taller.",
  rules: [3, 4, 5, 8],
  range: [36, 52, 62],
  tour: [[134, 293], [200, 143], [214, 96], null],
  mount,
});
