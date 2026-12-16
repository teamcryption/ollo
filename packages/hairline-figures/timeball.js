/**
 * Time ball: a squat tower with a capped roof, a tall mast and a ball riding
 * it, a finial at the top. The pointer's height along the mast hoists the
 * ball on its spring; when the pointer leaves, the ball drops back to half
 * mast, the old signal that the drop is near. At rest the ball hangs at half
 * mast, bright. The slider is how stiff the hoist's spring is.
 *
 * The pattern: a continuous input on a spring; the hit is the mast's rest
 * band on screen, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BR = 9, ZMIN = 52, ZMAX = 106, REST = 79, TOPZ = 120;
const disc = (r, n = 28) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-20, -20, 0], [20, 20, 0], [20, -20, 0], [-20, 20, 0], [0, 0, TOPZ + 4], [BR, BR, ZMAX + BR]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [tr, ti] = rings(-16, -16, 16, 16, 3, 1.2);
  put(solid(g), prism(P, front, tr, ti, 0, 34));
  const [cr, ci] = rings(-20, -20, 20, 20, 4, 1.4);
  put(solid(g), prism(P, front, cr, ci, 34, 39));
  put(solid(g), prism(P, front, ...rings(-8, -8, 8, 8, 3, 1.2), 39, 44));
  put(solid(g), prism(P, front, disc(1.6, 16), null, 44, TOPZ));
  const ball = solid(g);
  put(solid(g), prism(P, front, disc(3.6, 20), disc(2.6, 20), TOPZ, TOPZ + 2.5));
  const zc = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(zc.x - drawn) < 1e-3) return;
    drawn = zc.x;
    const pts = [];
    for (let i = -6; i <= 6; i++) { const f = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(Math.max(0.3, BR * Math.cos(f)), 32), zc.x + BR * Math.sin(f))); }
    put(ball, { sil: poly(hull(pts)), crease: open(ringAt(P, run(disc(BR - 0.4, 32), front), zc.x)) });
  }

  const B = register(stage, (dt) => { const m = stepS(zc, dt); draw(); return m; });
  bag.add(B.unregister);

  const mx = P(0, 0, 0)[0], yLo = P(0, 0, ZMIN)[1], yHi = P(0, 0, ZMAX)[1], yTop = P(0, 0, TOPZ)[1], yFoot = P(0, 0, 0)[1];
  let over = null;
  function retarget() {
    zc.t = over == null ? REST : over;
    ball.sil.classList.add("hi");
    read.textContent = over == null ? "rest" : (over / 10).toFixed(1) + " m";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = Math.abs(sx - mx) > 70 || sy < yTop - 20 || sy > yFoot + 30 ? null : clamp(lerp(ZMIN, ZMAX, (yLo - sy) / (yLo - yHi)), ZMIN, ZMAX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { zc.k = 100 * v; zc.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "timeball",
  means: "A time ball on its mast: the pointer hoists the ball up the mast, and when it leaves the ball drops back to half mast.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 151], [200, 78], [200, 31], null],
  mount,
});
