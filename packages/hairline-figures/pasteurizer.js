/**
 * Pasteurizer: a round vat on three legs, open at the top, a bridge across
 * the rim carrying the motor, and the stirrer paddle turning just under it.
 * The pointer is where to stir: the paddle turns to point at it, and the
 * read-out gives the vat's heat as it is stirred. At rest the paddle lies
 * across at a slant, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (officechairs); the hit is on the rim's plane,
 * which never moves.
 */
const {
  Cam, circ, fit, facing, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 26, Z0 = 12, Z1 = 42, REST = 0.4;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * Math.round(a / Math.PI);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.45);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [-R, -R, Z1], [R, R, Z1], [0, 0, Z1 + 13]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (const k of [0, 1, 2]) {
    const a = 0.3 + (k * 2 * Math.PI) / 3, x = 18 * Math.cos(a), y = 18 * Math.sin(a), [o, i] = rings(x - 2, y - 2, x + 2, y + 2, 1.5, 0.6);
    put(solid(g), prism(P, front, o, i, 0, Z0));
  }
  put(solid(g), prism(P, front, circ(R, 64), circ(R - 2, 64), Z0, Z1));
  mk("path", { class: "nf lo", d: poly(circ(R - 2, 64).map((q) => P(q.u, q.v, Z1))) }, g);
  const blade = solid(g);
  blade.sil.classList.add("hi");
  const [bo, bi] = rings(-21, -3.2, 21, 3.2, 2.6, 1);
  const [ro, ri] = rings(-R - 3, -3, R + 3, 3, 1.5, 0.8);
  put(solid(g), prism(P, front, ro, ri, Z1, Z1 + 3));
  put(solid(g), prism(P, front, circ(5.5, 32), circ(4.3, 32), Z1 + 3, Z1 + 12));

  const sp = spring(REST);
  const set = (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); };
  set(value);
  let last = NaN;
  function draw() {
    const a = sp.x;
    if (Math.abs(a - last) < 1e-4) return;
    last = a;
    put(blade, prism(P, front, turn(bo, a), turn(bi, a), Z1 - 2.6, Z1 - 0.8));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { sp.t += wrap(REST - sp.t); read.textContent = "rest"; }
    else {
      sp.t += wrap(Math.atan2(p[1], p[0]) - sp.t);
      const deg = ((((sp.t * 180) / Math.PI) % 180) + 180) % 180;
      read.textContent = 63 + Math.round((deg / 180) * 9) + "°C";
    }
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], Z1), d = Math.hypot(x, y); aim(d > 4 && d < R + 18 ? [x, y] : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return { set, destroy: bag.dispose };
}

hairline({
  name: "pasteurizer",
  means: "A vat pasteurizer on three legs, a motor on a bridge over it: the stirrer paddle turns in the vat towards the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[212, 134], [150, 140], [250, 170], null],
  mount,
});
