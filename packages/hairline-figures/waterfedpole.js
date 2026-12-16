/**
 * Water-fed pole: a telescopic pole standing on a foot, three sections, a
 * brush head on top and a hose climbing from a coil on the ground. The
 * pointer's height is where the brush should reach: the sections slide out on
 * a spring until the head meets it. At rest the pole is part way out, the
 * head bright. The slider is how quickly the pole follows.
 *
 * The pattern: a continuous reach, read from the pointer's screen height
 * against a fixed scale, never against the moving pole.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const MIN = 50, MAX = 128, REST = 84, COIL = [46, -12], RC = 17;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-14, -22, 0], [COIL[0] + RC, COIL[1] + RC, 0], [COIL[0] + RC, COIL[1] - RC, 0], [0, -22, MAX + 8], [0, 22, MAX + 8]], 200, 162);
  const P = proj(C), front = facing(C);
  const ppu = P(0, 0, 0)[1] - P(0, 0, 1)[1], base = P(0, 0, 0);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, 9, 32), disc(0, 0, 7.5, 32), 0, 3));
  const secs = [4.2, 3.3, 2.4].map(() => mk("path", { class: "sil" }, g));
  const collars = mk("path", { class: "nf lo" }, g);
  const hose = mk("path", { class: "nf sil" }, g);
  const head = solid(g), bristle = mk("path", { class: "nf lo" }, g);
  for (const z of [0, 4, 8]) put(solid(g), prism(P, front, disc(COIL[0], COIL[1], RC, 32), disc(COIL[0], COIL[1], RC - 6, 32), z, z + 4));
  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw() {
    if (h.x === last) return;
    last = h.x;
    const H = h.x, ends = [3, 3 + 0.42 * H, 3 + 0.74 * H, H], R = [4.2, 3.3, 2.4], cl = [];
    for (let i = 0; i < 3; i++) {
      const z0 = i ? ends[i] - 6 : ends[0];
      secs[i].setAttribute("d", poly(hull(ringAt(P, disc(0, 0, R[i]), z0).concat(ringAt(P, disc(0, 0, R[i]), ends[i + 1])))));
      if (i) cl.push(poly(ringAt(P, disc(0, 0, R[i - 1] + 0.6, 20), ends[i])));
    }
    collars.setAttribute("d", cl.join(" "));
    const [hr, hi] = rings(-4, -22, 4, 22, 3, 1.2);
    put(head, prism(P, front, hr, hi, H + 2, H + 8));
    bristle.setAttribute("d", open([P(1, -20, H + 2), P(1, 20, H + 2)]));
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16, f = 1 - (1 - t) ** 4, S0 = [COIL[0] - RC + 3, COIL[1], 12];
      pts.push(P(S0[0] + (5 - S0[0]) * f, S0[1] + (2 - S0[1]) * f, S0[2] + (H - 6 - S0[2]) * t + 6 * Math.sin(t * Math.PI)));
    }
    hose.setAttribute("d", open(pts));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    h.t = over ?? REST;
    head.sil.classList.toggle("hi", true);
    read.textContent = over === null ? "rest" : `${(h.t / 20).toFixed(1)} m`;
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      over = Math.abs(p[0] - base[0]) > 90 || p[1] > base[1] + 20 ? null : clamp((base[1] - p[1]) / ppu, MIN, MAX);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "waterfedpole",
  means: "A telescopic water-fed pole with a brush head and a hose: the sections slide out until the brush reaches the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[153, 150], [153, 61], [153, 110], null],
  mount,
});
