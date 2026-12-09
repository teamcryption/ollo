/**
 * Bigolaro press: a bench-top pasta press, a bronze barrel standing on a
 * plank over two slab legs, a screw rising from the barrel with a T-handle.
 * The pointer is the turn: across the press from left to right the handle
 * winds round, the screw sinks into the barrel, and fresh strands push out
 * of the die under the plank and hang longer. At rest a few short strands
 * hang, the handle bright. The slider is how long the strands may grow.
 *
 * The pattern: one continuous value (a spring on the turn); the hit is by
 * screen x over the press's rest box, which never moves.
 */
const {
  Cam, circ, facing, fit, prism, proj, rings, open, spring, stepS, clamp,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PT = 34, BT = PT + 4, BH = 24, RB = 9, BAR = 15, REST = 0.12, D = Math.PI / 180;
const STR = [[-3.5, -2], [-1, -3.6], [2, -2.8], [3.6, 0], [1.5, 2.8], [-1.6, 3.2], [-3.6, 1], [0.2, 0]];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-30, -13, 0], [30, 13, 0], [30, -13, 0], [-30, 13, 0], [0, 0, BT + BH + 26], [BAR, BAR, BT + BH + 26], [-BAR, -BAR, BT + BH + 26]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [lr, li] = rings(-27, -12, -22, 12, 1.5, 0.7);
  put(solid(g), prism(P, front, lr, li, 0, PT));
  const strands = mk("path", { class: "nf sil" }, g);
  const ends = STR.map(() => flatDot(g, C, 0.9, "dot off"));
  const [nr, ni] = rings(22, -12, 27, 12, 1.5, 0.7);
  put(solid(g), prism(P, front, nr, ni, 0, PT));
  const [pr, pi] = rings(-31, -14, 31, 14, 3, 1.4);
  put(solid(g), prism(P, front, pr, pi, PT, BT));
  put(solid(g), prism(P, front, circ(RB + 1.5, 40), circ(RB, 40), BT, BT + 3));
  put(solid(g), prism(P, front, circ(RB, 40), circ(RB - 1.4, 40), BT + 3, BT + BH));
  const screw = solid(g), bar = solid(g);
  const knobs = [flatDot(g, C, 1.4, "dot m"), flatDot(g, C, 1.4, "dot m")];
  const BR = rings(-BAR, -1.3, BAR, 1.3, 1.2, 0.5);
  const sp = spring(REST);
  let last = NaN;

  const turn = (ring, a) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };
  function draw() {
    const s = sp.x;
    if (Math.abs(s - last) < 1e-4) return;
    last = s;
    const a = (30 + s * 330) * D, top = BT + BH + 22 - 12 * s, len = 3 + 29 * s;
    put(screw, prism(P, front, circ(1.8, 20), null, BT + BH, top));
    put(bar, prism(P, front, turn(BR[0], a), turn(BR[1], a), top, top + 2.4));
    knobs.forEach((k, i) => { const r = i ? BAR - 1.5 : -BAR + 1.5; place(k, P(r * Math.cos(a), r * Math.sin(a), top + 2.4)); });
    let d = "";
    STR.forEach(([x, y], i) => {
      const l = len * (0.8 + 0.2 * ((i * 7) % 5) / 4), pts = [];
      for (let j = 0; j <= 6; j++) { const f = j / 6; pts.push(P(x + 0.6 * Math.sin(f * 3 + i), y, PT - l * f)); }
      d += open(pts);
      place(ends[i], pts[6]);
    });
    strands.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const x0 = P(-31, 14, 0)[0], x1 = P(31, -14, 0)[0];
  function set(t) {
    sp.t = t == null ? REST : t * reach;
    bar.sil.classList.toggle("hi", t == null);
    strands.classList.toggle("hi", t != null);
    read.textContent = t == null ? "rest" : Math.round((3 + 29 * sp.t) * 0.5) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => set(p[0] < x0 - 20 || p[0] > x1 + 20 || p[1] < 40 || p[1] > 300 ? null : clamp((p[0] - x0) / (x1 - x0), 0, 1)),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "torchio",
  means: "A bigolaro pasta press: the T-handle winds round as the pointer crosses it, and fresh strands hang longer from the die.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[150, 205], [205, 185], [268, 205], null],
  mount,
});
