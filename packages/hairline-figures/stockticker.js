/**
 * Stock ticker: a round wooden plinth, the printing works inside, a type
 * wheel on top of them, all under a glass dome, and the paper tape running
 * out of a slot in the plinth across the table. The pointer's place along the
 * table is how far the tape has run out, on a spring. At rest a short length
 * lies out, bright. The slider is how quickly the tape follows.
 *
 * The pattern: a continuous aim (terrain's spring) on one part; the hit is on
 * the ground plane, which never moves. The dome is glass, so it keeps no fill.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PR = 20, PH = 6, DR = 14.5, DH = 22, TW = 3.2, T0 = PR - 1, LMIN = 6, LMAX = 70, REST = 14;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[-PR, -PR, 0], [PR, PR, 0], [T0 + LMAX, TW, 0], [0, 0, PH + DH + DR], [T0 + LMAX, -TW, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the plinth and the brass ring the dome stands in
  put(solid(g), prism(P, front, circ(PR, 64), circ(PR - 1.6, 64), 0, PH));
  put(solid(g), prism(P, front, circ(DR + 1, 56), null, PH, PH + 1.4));
  // the printing works and the type wheel on top of them
  const [wo, wi] = rings(-8, -6, 8, 6, 2, 1);
  put(solid(g), prism(P, front, wo, wi, PH + 1.4, PH + 13));
  put(solid(g), prism(P, front, circ(3, 24).map((q) => ({ ...q, u: q.u + 4 })), null, PH + 13, PH + 15));
  put(solid(g), prism(P, front, circ(5.5, 32).map((q) => ({ ...q, u: q.u - 2 })), circ(4.5, 32).map((q) => ({ ...q, u: q.u - 2 })), PH + 15, PH + 17));
  // the glass dome: a cylinder with a round top, outline only
  const pts = [], z0 = PH + 1.4;
  pts.push(...ringAt(P, circ(DR, 48), z0));
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2); pts.push(...ringAt(P, circ(Math.max(DR * Math.cos(t), 0.1), 48), z0 + DH + DR * Math.sin(t))); }
  mk("path", { class: "nf", d: poly(hull(pts)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(DR, 48), z0 + DH)) }, g);
  // the tape, run out across the table
  const tape = solid(g);
  tape.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const l = sp.x;
    if (Math.abs(l - drawn) < 1e-3) return;
    drawn = l;
    const [o, i] = rings(T0, -TW, T0 + l, TW, 0.8, 0.9);
    put(tape, prism(P, front, o, i, 0, 0.6));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x < -PR - 6 || x > T0 + LMAX + 12 || Math.abs(y) > 30) { sp.t = REST; read.textContent = "rest"; }
      else { sp.t = clamp(12 + (x - T0) * 2.6, LMIN, LMAX); read.textContent = Math.round(sp.t * 0.5) + " cm"; }
      B.wake();
    },
    leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  read.textContent = "rest";
  draw();
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "stockticker",
  means: "A stock ticker under its glass dome: the paper tape runs out across the table as far as the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 204], [230, 245], [304, 282], null],
  mount,
});
