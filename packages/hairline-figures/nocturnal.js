/**
 * Nocturnal: the night clock of the old navigators, laid flat. A round plate
 * with a handle, an hour volvelle on it, and a long index arm on the centre
 * rivet. The pointer is the star: the arm swings round to it on a spring and
 * the read-out gives the hour it marks on the dial. At rest the arm lies at
 * the lower left, bright. The slider is how quickly the arm follows.
 *
 * The pattern: a continuous aim round one pivot; the hit is the plate's own
 * top plane, which never moves.
 */
const {
  Cam, circ, fit, facing, prism, proj, rings, rrect, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 46, RV = 32, L = 74, REST = 2.05, TOP = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-L, -L, 0], [L, L, 0], [L, -L, 0], [-L, L, 0], [0, 0, 8]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [hr, hi] = rings(-74, -11, -30, 11, 11, 1.4);
  put(solid(g), prism(P, front, hr, hi, 0, 3));
  put(solid(g), prism(P, front, circ(R, 64), circ(R - 1.6, 64), 0, 3));
  let ticks = "";
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2, r0 = i % 6 ? 39 : 35;
    ticks += seg(P(r0 * Math.cos(a), r0 * Math.sin(a), 3), P(43 * Math.cos(a), 43 * Math.sin(a), 3));
  }
  mk("path", { class: "nf lo", d: ticks }, g);
  put(solid(g), prism(P, front, circ(RV, 56), circ(RV - 1.4, 56), 3, TOP));
  // the volvelle's tooth: one notch pointing at the hour line
  mk("path", { class: "nf lo", d: seg(P(RV - 6, 0, TOP), P(RV, 0, TOP)) }, g);
  const arm = solid(g);
  arm.sil.classList.add("hi");
  const rivet = flatDot(g, C, 2.2, "dot m");
  place(rivet, P(0, 0, TOP + 2));
  const base = rrect(-12, -4, L, 4, 4, 4), inner = rrect(-11, -3, L - 1, 3, 3, 4);
  const ang = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "", over = false;

  const rot = (ring, a) => {
    const c = Math.cos(a), s = Math.sin(a);
    return ring.map((q) => ({ u: c * q.u - s * q.v, v: s * q.u + c * q.v, nu: c * q.nu - s * q.nv, nv: s * q.nu + c * q.nv }));
  };

  function draw() {
    const key = ang.x.toFixed(3);
    if (key === last) return;
    last = key;
    put(arm, prism(P, front, rot(base, ang.x), rot(inner, ang.x), TOP, TOP + 2));
  }

  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    ang.t = ang.x + ((((t - ang.x + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
    const h = Math.round(((((ang.t * 12) / Math.PI) % 24) + 24) % 24) % 24;
    read.textContent = over ? `${String(h).padStart(2, "0")}h` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP), r = Math.hypot(x, y);
      over = r < 110;
      if (!over) return aim(REST);
      if (r > 6) aim(Math.atan2(y, x));
    },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  draw();
  return {
    set: (v) => { ang.k = 100 * v; ang.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "nocturnal",
  means: "A nocturnal, the navigator's star clock: its index arm swings round to the pointer and the read-out names the hour.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[319, 162], [200, 105], [100, 190], null],
  mount,
});
