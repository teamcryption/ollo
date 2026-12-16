/**
 * Ab coaster: a curved rail that climbs toward a tall handlebar, on a low
 * base with two posts under it, and a knee seat riding the rail. The pointer
 * picks a place along the rail by where it stands: the seat slides up or down
 * the curve toward it on a spring, tilting with the rail, and the read-out
 * gives its travel in cm. At rest the seat sits partway up, bright.
 * The slider is how quickly the seat follows (a stiffer or softer spring).
 *
 * The pattern: a continuous position along a fixed path; the hit reads the
 * pointer's screen x against the rail, which never moves.
 */
const {
  Cam, circ, fit, facing, fillet, hull, open, poly, prism, proj, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -50, X1 = 50, XMIN = -34, XMAX = 38, REST = 18, W = 4, T = 2.2;
const zr = (x) => 14 + 34 * ((X1 - x) / (X1 - X0)) ** 2;
const slope = (x) => Math.atan(-68 * (X1 - x) / (X1 - X0) ** 2);
const len = (x) => { let s = 0; for (let u = x; u < X1; u += 1) s += Math.hypot(1, zr(u + 1) - zr(u)); return s; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-62, -26, 0], [56, 26, 0], [56, -26, 0], [-62, 26, 0], [-60, -24, 86], [-54, 24, 86]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };

  box(-62, -24, 56, 24, 8, 2, 0, 4);
  // the handlebar: a post, a bar across, and two grips turned toward the rider
  box(-61, -3, -55, 3, 2, 0.8, 4, 82);
  box(-62, -24, -56, 24, 2.5, 1, 80, 85);
  box(-56, -24, -46, -19, 2, 0.8, 80.5, 84.5);
  box(-56, 19, -46, 24, 2, 0.8, 80.5, 84.5);
  box(-43, -3, -37, 3, 1.5, 0.6, 4, zr(-40) - T);
  box(37, -3, 43, 3, 1.5, 0.6, 4, zr(40) - T);

  // the rail: a curved bar, outlined by its far top and near bottom edges
  const xs = []; for (let x = X0; x <= X1; x += 4) xs.push(x);
  const top = (x, y) => P(x, y, zr(x) + T), bot = (x, y) => P(x, y, zr(x) - T);
  const out = xs.map((x) => top(x, -W)).concat([bot(X1, -W)], xs.slice().reverse().map((x) => bot(x, W)), [top(X0, W)]);
  mk("path", { d: poly(fillet(out, out.map(() => 1.2), 2)), class: "sil" }, g);
  mk("path", { d: open(xs.slice(1).map((x) => P(x, W - 1, zr(x) + T))), class: "nf lo" }, g);

  const seat = solid(g);
  const outer = rrect(-11, -15, 11, 15, 5, 4), inner = rrect(-9.5, -13.5, 9.5, 13.5, 3.5, 4);
  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const x = Math.round(s.x * 20) / 20;
    if (x === last) return;
    last = x;
    const a = slope(x), ca = Math.cos(a), sa = Math.sin(a), c = [x, 0, zr(x) + T + 0.6];
    const at = (ring, w) => ring.map((q) => P(c[0] + q.u * ca - w * sa, c[1] + q.v, c[2] + q.u * sa + w * ca));
    put(seat, {
      sil: poly(hull(at(outer, 0).concat(at(outer, 8)))),
      crease: open(at(run(inner, front), 8)),
    });
  }

  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  const marks = [];
  for (let x = XMIN; x <= XMAX; x += 1) marks.push([x, P(x, 0, zr(x))]);
  function aim(t) {
    s.t = t === null ? REST : t;
    seat.sil.classList.add("hi");
    read.textContent = t === null ? "rest" : Math.round(len(t)) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      let best = null, bd = Infinity;
      for (const [x, p] of marks) { const d = Math.abs(p[0] - sx); if (d < bd) { bd = d; best = [x, p]; } }
      aim(bd < 20 && Math.abs(best[1][1] - sy) < 90 ? best[0] : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "abcoaster",
  means: "An ab coaster: the knee seat slides along the curved rail toward the pointer, tilting with it; the read-out gives its travel.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[167, 156], [261, 244], [214, 200], null],
  mount,
});
