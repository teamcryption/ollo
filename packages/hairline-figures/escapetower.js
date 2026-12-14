/**
 * Launch escape tower: a conical crew capsule on its heat shield, with the
 * escape tower on its nose, a lattice truss carrying the rocket motor, its
 * flared nozzle skirt and pointed tip. The pointer's height over the figure
 * is the lift: the tower rises off the capsule to it on a spring. At rest it
 * sits seated on the capsule, its motor bright. The slider is how quickly
 * it follows.
 *
 * The pattern: a continuous height (terrain's spring); the hit reads the
 * pointer against fixed screen bands, never the moving tower.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 28, RT = 10, CT = 35, TR = 22, MOT = 26, LMAX = 24;
const lerp = (a, b, t) => a + (b - a) * t;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const top = CT + LMAX + TR + MOT + 9;
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, top]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RB + 0.8, 64), circ(RB - 1, 64), 0, 3));
  const cone = solid(g);
  put(cone, { sil: poly(hull(ringZ(circ(RB, 64), 3).concat(ringZ(circ(RT, 40), CT)))), crease: open(ringZ(run(circ(RT - 1.4, 40), front), CT)) });
  function ringZ(ring, z) { return ring.map((q) => P(q.u, q.v, z)); }
  // a window on the capsule's near face
  const wa = Math.PI / 4, wz = 20, wr = lerp(RB, RT, (wz - 3) / (CT - 3));
  const win = Array.from({ length: 20 }, (_, i) => {
    const t = (i / 20) * Math.PI * 2, u = 3.6 * Math.cos(t), v = 3.2 * Math.sin(t), rr = wr - v * ((RB - RT) / (CT - 3));
    const a = wa + u / wr;
    return P(rr * Math.cos(a), rr * Math.sin(a), wz + v);
  });
  mk("path", { d: poly(win), class: "nf lo" }, g);

  const tg = mk("g", {}, g);
  const truss = mk("path", { class: "nf" }, tg);
  const skirt = solid(tg), motor = solid(tg), nose = solid(tg);
  motor.sil.classList.add("hi");
  skirt.sil.classList.add("hi");
  nose.sil.classList.add("hi");

  let last = NaN;
  function draw(L) {
    if (L === last) return;
    last = L;
    const z0 = CT + L, z1 = z0 + TR;
    const leg = (k, z) => { const t = (z - z0) / TR, r = lerp(8.5, 5, t), a = Math.PI / 4 + (k * Math.PI) / 2; return P(r * Math.cos(a), r * Math.sin(a), z); };
    let d = "";
    for (let k = 0; k < 4; k++) {
      d += seg(leg(k, z0), leg(k, z1));
      for (let j = 0; j < 3; j++) {
        const za = z0 + (j * TR) / 3, zb = z0 + ((j + 1) * TR) / 3;
        d += seg(leg(k, za), leg((k + 1) % 4, zb)) + seg(leg((k + 1) % 4, zb), leg(k, zb));
      }
    }
    truss.setAttribute("d", d);
    put(skirt, { sil: poly(hull(ringZ(circ(7.5, 32), z1).concat(ringZ(circ(5, 32), z1 + 5)))), crease: "" });
    put(motor, prism(P, front, circ(5, 32), circ(3.8, 32), z1 + 5, z1 + 5 + MOT));
    const zt = z1 + 5 + MOT;
    put(nose, { sil: poly(hull(ringZ(circ(5, 32), zt).concat([P(0, 0, zt + 9)]))), crease: "" });
  }

  const s = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(s.x * LMAX); return m; });
  bag.add(B.unregister);

  const y0 = P(0, 0, CT + 30)[1], y1 = P(0, 0, CT + LMAX + 40)[1], cx = P(0, 0, 0)[0];
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > 110) return null;
    return clamp((y0 - sy) / (y0 - y1), 0, 1);
  }
  function setT(t) {
    s.t = t ?? 0;
    read.textContent = t == null ? "rest" : Math.round(t * 30) + " m";
    B.wake();
  }
  setT(null);
  draw(0);
  bag.add(pointer(stage, { move: (p) => setT(hit(p)), leave: () => setT(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "escapetower",
  means: "A crew capsule with its launch escape tower: the tower lifts off the capsule's nose to the pointer's height.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 150], [200, 100], [200, 55], null],
  mount,
});
