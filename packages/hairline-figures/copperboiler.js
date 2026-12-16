/**
 * Copper boiler: a round copper set in a brick plinth with a fire door, the
 * washing heaped inside, and a lid with a knob. The pointer near the copper
 * lifts the lid, tipping it back, and steam rolls up behind it; nearer the
 * middle, higher and more steam. The read-out is the water's heat. At rest
 * the lid sits just ajar, bright. The slider is how quickly the lid follows.
 *
 * The pattern: a continuous lift (spring), hit on the rim's plane.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 32, BASE = 14, TOP = 50, REST = 0.12, LIFT = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-R - 6, -R - 6, 0], [R + 6, R + 6, 0], [R + 6, -R - 6, 0], [-R - 6, R + 6, 0], [-R, -R, TOP + 30], [30, 30, TOP + 46]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-R - 6, -R - 6, R + 6, R + 6, 6, 1.5);
  put(solid(g), prism(P, front, pr, pi, 0, BASE));
  const F = R + 6, door = [[-8, F, 2.5], [8, F, 2.5], [8, F, 10], [-8, F, 10]].map((q) => P(...q));
  mk("path", { d: poly(fillet(door, [1.5, 1.5, 1.5, 1.5])), class: "nf lo" }, g);
  put(solid(g), prism(P, front, circ(R, 48), circ(R - 2, 48), BASE, TOP));
  mk("path", { d: poly(ringAt(P, circ(R - 2, 48), TOP)), class: "lo" }, g);
  const heap = [];
  for (const [r, z] of [[24, 0], [18, 4], [9, 6.5]]) heap.push(...ringAt(P, circ(r, 24).map((q) => ({ ...q, u: q.u + 2 })), TOP + z));
  mk("path", { d: poly(hull(heap)), class: "nf" }, g);
  const steam = [0, 1, 2].map(() => mk("path", { class: "nf lo" }, g));
  const lid = mk("path", { class: "sil hi" }, g), lcr = mk("path", { class: "nf lo" }, g), knob = mk("path", { class: "nf" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const U = Math.SQRT1_2;
  let last = NaN;
  function draw() {
    const a = Math.round(sp.x * 1000) / 1000;
    if (a === last) return;
    last = a;
    const h = 2 + LIFT * a, t = -0.2 * a, c = Math.cos(t), s = Math.sin(t);
    const T = (x, y, z) => { const d = U * x - U * y; return P(x * c - U * z * s + U * d * (1 - c), y * c - U * z * s - U * d * (1 - c), z * c + U * (y + x) * s + TOP + h); };
    const at = (ring, z) => ring.map((q) => T(q.u, q.v, z));
    const o = circ(R + 2, 48), i = circ(R, 48), k = circ(3.5, 16);
    lid.setAttribute("d", poly(hull(at(o, 0).concat(at(o, 3)))));
    lcr.setAttribute("d", open(at(run(i, front), 3)));
    knob.setAttribute("d", poly(hull(at(k, 3).concat(at(k, 8)))));
    steam.forEach((el, j) => {
      const th = ((200 + 25 * j) * Math.PI) / 180, n = 10, len = 6 + 40 * a, pts = [];
      for (let q = 0; q <= n; q++) {
        const f = q / n, rr = R - 4 + f * 10 * a;
        pts.push(P(rr * Math.cos(th) + Math.sin(f * 7 + j) * 2.5, rr * Math.sin(th) - Math.sin(f * 7 + j) * 2.5, TOP + 2 + h * 0.5 + f * len));
      }
      el.setAttribute("d", open(pts));
    });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(v) {
    sp.t = v ?? REST;
    read.textContent = v == null ? "rest" : Math.round(60 + 40 * v) + "°C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP), r = Math.hypot(x, y);
      aim(r < R + 34 ? clamp((R + 30 - r) / 40, 0.2, 1) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "copperboiler",
  means: "A copper wash boiler in its brick plinth: the pointer lifts the lid and steam rolls off the washing inside.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[278, 146], [200, 146], [187, 146], null],
  mount,
});
