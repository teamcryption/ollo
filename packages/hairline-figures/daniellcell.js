/**
 * Daniell cell: a round glass jar with a lipped rim, a porous pot standing up
 * out of it, the zinc rod in the pot with its binding terminal, and the copper
 * strap bent over the rim with its own terminal. The pointer is the load: the
 * nearer it comes, the higher the charge line rises round the jar, on a
 * spring. At rest the line sits low, bright.
 *
 * The pattern: one continuous level on a spring; the hit is the ground plane.
 */
const {
  Cam, circ, fit, open, prism, proj, ringAt, run, unproj, clamp, spring, stepS,
  disposer, mk, pointer, put, register, solid, facing, seg,
} = HL;

const R = 22, JH = 44, LOW = 12, HIGH = 40, REST = 20;
const at = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-R - 2, -R - 2, 0], [R + 2, R + 2, 0], [-R - 2, R + 2, 0], [R + 2, -R - 2, 0], [0, 0, 72], [-19, 10, 60]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the jar, its foot and its lipped rim
  put(solid(g), prism(P, front, at(0, 0, R + 1), at(0, 0, R), 0, 2.5));
  put(solid(g), prism(P, front, at(0, 0, R), null, 2.5, JH - 4));
  put(solid(g), prism(P, front, at(0, 0, R + 1.6), at(0, 0, R - 1.2), JH - 4, JH));
  // the copper strap over the far rim, and its terminal
  const cu = [-19, 10];
  mk("path", { class: "sil", d: seg(P(cu[0] - 2.5, cu[1] - 2.5, JH), P(cu[0] - 2.5, cu[1] - 2.5, JH + 6)) + seg(P(cu[0] + 2.5, cu[1] + 2.5, JH), P(cu[0] + 2.5, cu[1] + 2.5, JH + 6)) }, g);
  put(solid(g), prism(P, front, at(cu[0], cu[1], 4, 20), at(cu[0], cu[1], 3, 20), JH + 4, JH + 8));
  put(solid(g), prism(P, front, at(cu[0], cu[1], 1.8, 16), null, JH + 8, JH + 13));
  put(solid(g), prism(P, front, at(cu[0], cu[1], 3, 16), at(cu[0], cu[1], 2, 16), JH + 13, JH + 15));
  // the porous pot, the zinc rod and its binding terminal
  put(solid(g), prism(P, front, at(3, 3, 10), at(3, 3, 8.6), JH - 2, JH + 10));
  put(solid(g), prism(P, front, at(3, 3, 3), null, JH + 10, JH + 22));
  put(solid(g), prism(P, front, at(3, 3, 5), at(3, 3, 3.8), JH + 22, JH + 25));
  put(solid(g), prism(P, front, at(3, 3, 2), null, JH + 25, JH + 29));
  // the charge line round the jar's face, with dim marks for empty and full
  const face = run(at(0, 0, R, 48), front);
  mk("path", { class: "lo nf", d: open(ringAt(P, face, LOW)) + open(ringAt(P, face, HIGH)) }, g);
  const line = mk("path", { class: "nf hi" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 0.01) return;
    drawn = sp.x;
    line.setAttribute("d", open(ringAt(P, face, sp.x)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  function level(h, on) {
    sp.t = h;
    read.textContent = !on ? "rest" : `${(1.1 * (h - LOW + 2) / (HIGH - LOW + 2)).toFixed(2)}V`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
      if (d > 130) return level(REST); level(HIGH - (HIGH - LOW) * clamp((d - R) / 90, 0, 1), true);
    },
    leave: () => level(REST),
  }));
  bag.add(() => svg.replaceChildren());
  level(REST);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "daniellcell",
  means: "A Daniell cell, jar, porous pot, zinc and copper terminals: the charge line rises round the jar as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 258], [200, 184], [200, 289], null],
  mount,
});
