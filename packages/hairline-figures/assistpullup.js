/**
 * Assisted pull-up: a tall station with a weight stack at its back, two
 * uprights, a crossbar with forward grips, and a knee pad on a lever arm.
 * The pointer's height is where the knee pad should be: the pad rises or
 * sinks toward it on a spring, and the read-out gives the assist in kg. At
 * rest the pad waits a little above its low stop, bright.
 * The slider is how quickly the pad follows (a stiffer or softer spring).
 *
 * The pattern: a continuous height (a spring on one number); the hit reads
 * the pointer against the frame, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HMIN = 26, HMAX = 80, REST = 32, PIV = [-18, 0, 20];
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-40, -30, 0], [24, 30, 0], [24, -30, 0], [-40, 30, 0], [-23, -30, 118], [2, 30, 118]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); return a; };

  box(-42, -30, 24, 30, 6, 2, 0, 4);
  // the weight stack: a tall housing with its plates as dim lines on the faces you see
  const st = box(-38, -11, -26, 11, 2, 1, 4, 76);
  const vis = run(st, front);
  for (let z = 10; z <= 46; z += 4) mk("path", { d: "M" + ringAt(P, vis, z).map((p) => p.join(",")).join("L"), class: "nf lo" }, g);
  box(-21, -19, -15, -13, 2, 0.8, 4, 112);
  box(-21, 13, -15, 19, 2, 0.8, 4, 112);
  box(-20, -13, -16, 13, 1.5, 0.6, 18, 22);
  box(-23, -31, -13, 31, 2.5, 1, 112, 118);
  box(-13, -31, 3, -25, 2, 0.8, 113, 117);
  box(-13, 25, 3, 31, 2, 0.8, 113, 117);

  const rod = mk("path", { class: "sil" }, g);
  const pad = solid(g);
  const [pr, pi] = rings(-14, -14, 10, 14, 5, 1.6);
  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const z = Math.round(h.x * 20) / 20;
    if (z === last) return;
    last = z;
    rod.setAttribute("d", poly(hull(ringAt(P, disc(PIV[0], PIV[1], 2.2), PIV[2]).concat(ringAt(P, disc(-2, 0, 2.2), z)))));
    put(pad, prism(P, front, pr, pi, z, z + 7));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  const o = P(-8, 0, 0), dz = o[1] - P(-8, 0, 1)[1];
  let over = false;
  function aim(t) {
    over = t !== null;
    h.t = over ? t : REST;
    pad.sil.classList.add("hi");
    read.textContent = over ? Math.round(10 + ((h.t - HMIN) / (HMAX - HMIN)) * 50) + " kg" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const z = (o[1] - sy) / dz;
      aim(Math.abs(sx - o[0]) < 75 && z > -10 && z < 128 ? Math.min(HMAX, Math.max(HMIN, z - 4)) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "assistpullup",
  means: "An assisted pull-up station: the knee pad on its lever rises toward the pointer's height, and the read-out gives the assist.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[207, 148], [207, 100], [207, 205], null],
  mount,
});
