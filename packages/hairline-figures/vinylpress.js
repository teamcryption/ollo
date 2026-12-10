/**
 * Record press: a base, two columns, a crosshead with a ram, an upper
 * stamper over a lower platen, and a vinyl puck between them. The nearer the
 * pointer, the further the stamper comes down on its spring, and the puck
 * squashes flat and wide under it. At rest the stamper hangs a little open
 * and the puck is bright. The slider is the press's full travel.
 *
 * The pattern: a continuous answer to distance (a spring), measured from a
 * fixed screen point.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PL = 18, TOP = 74, GAP = 26;
const puckR = (p) => 7 + 10.5 * p, puckH = (p) => 6 - 4.6 * p;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let travel = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-30, -28, 0], [30, 28, 0], [-30, 28, 0], [30, -28, 0], [-8, -28, TOP + 10], [8, 28, TOP + 10]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [br, bi] = rings(-30, -28, 30, 28, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 8));
  put(solid(g), prism(P, front, circ(3, 20).map((q) => ({ ...q, v: q.v - 22 })), null, 8, TOP));
  put(solid(g), prism(P, front, circ(PL, 48), circ(PL - 1.6, 48), 8, 16));
  const puck = solid(g), stamp = solid(g), ram = solid(g);
  put(solid(g), prism(P, front, circ(3, 20).map((q) => ({ ...q, v: q.v + 22 })), null, 8, TOP));
  const [hr, hi] = rings(-8, -27, 8, 27, 4, 1.4);
  put(solid(g), prism(P, front, hr, hi, TOP, TOP + 9));

  const REST = 0.12;
  const sp = spring(REST);
  let last = NaN;
  function draw() {
    const p = clamp(sp.x, 0, 1);
    if (Math.abs(p - last) < 1e-4) return;
    last = p;
    const h = puckH(p), r = puckR(p), z0 = 16 + h + GAP * (1 - p);
    put(puck, prism(P, front, circ(r, 40), circ(Math.max(1, r - 2.2), 40), 16, 16 + h));
    put(stamp, prism(P, front, circ(PL - 2, 48), circ(PL - 3.6, 48), z0, z0 + 7));
    put(ram, prism(P, front, circ(3.6, 24), null, z0 + 7, TOP));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = P(0, 0, 30);
  let over = false, tgt = REST;
  function aim(pt) {
    const d = pt ? Math.hypot(pt[0] - mid[0], pt[1] - mid[1]) : Infinity;
    over = d < 150;
    tgt = over ? clamp(1 - (d - 20) / 120, 0, 1) * travel : REST;
    sp.t = Math.max(tgt, over ? 0 : REST);
    puck.sil.classList.toggle("hi", !over);
    stamp.sil.classList.toggle("hi", over);
    read.textContent = over ? Math.round(sp.t * 100) + " t" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { travel = clamp(v, 0, 1); }, destroy: bag.dispose };
}

hairline({
  name: "vinylpress",
  means: "A record press: the nearer the pointer, the further the upper stamper presses down and flattens the vinyl puck.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[200, 161], [262, 118], [150, 222], null],
  mount,
});
