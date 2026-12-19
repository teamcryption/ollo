/**
 * Motor starter: a faceplate starter laid on its slate, a quarter arc of brass
 * studs round a hub, two terminals in the far corner, and the starter arm on
 * the hub with a knob at its tip. The pointer is where the arm should rest:
 * it sweeps across the studs to face it on a spring. At rest the arm sits on
 * the second stud, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous aim (a spring on an angle); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = 25, PY = 25, RS = 44, NS = 9, A0 = Math.PI, A1 = Math.PI * 1.5, REST = Math.PI + 0.2;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: PX + q.u * c - q.v * s, v: PY + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-36, -36, 0], [40, 40, 0], [-36, 40, 0], [40, -36, 0], [-36, -36, 22]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-36, -36, 40, 40, 9, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, 5));
  // terminals, then the studs from far to near
  for (const [x, y] of [[-26, -14], [-14, -26]]) {
    put(solid(g), prism(P, front, disc(x, y, 3.6), disc(x, y, 2.6), 5, 9));
    put(solid(g), prism(P, front, disc(x, y, 1.6, 16), null, 9, 13));
  }
  const studs = [];
  for (let i = 0; i < NS; i++) {
    const a = A0 + ((A1 - A0) * i) / (NS - 1);
    studs.push({ x: PX + RS * Math.cos(a), y: PY + RS * Math.sin(a) });
  }
  studs.sort((p, q) => p.x + p.y - (q.x + q.y));
  for (const s of studs) put(solid(g), prism(P, front, disc(s.x, s.y, 3.4), disc(s.x, s.y, 2.4), 5, 8));
  put(solid(g), prism(P, front, disc(PX, PY, 8, 32), disc(PX, PY, 6.6, 32), 5, 10));
  const arm = solid(g), knob = solid(g), cap = solid(g);
  const ARM = rrect(-5, -3.2, RS + 4, 3.2, 3, 4), ARMI = rrect(-4, -2.2, RS + 3, 2.2, 2, 4);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(arm, prism(P, front, turn(ARM, a), turn(ARMI, a), 10, 12.5));
    const kx = PX + (RS - 2) * Math.cos(a), ky = PY + (RS - 2) * Math.sin(a);
    put(knob, prism(P, front, disc(kx, ky, 3.6), disc(kx, ky, 2.6), 12.5, 21));
    put(cap, prism(P, front, disc(PX, PY, 3.2), disc(PX, PY, 2.2), 12.5, 15));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    arm.sil.classList.add("hi");
    knob.sil.classList.add("hi");
    read.textContent = over === null ? "rest" : Math.round(((over - A0) / (A1 - A0)) * 90) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 8), dx = x - PX, dy = y - PY;
      let a = Math.atan2(dy, dx);
      if (a < 0) a += Math.PI * 2;
      if (a < Math.PI / 2) a = A1;
      over = Math.hypot(dx, dy) > RS + 46 ? null : Math.max(A0, Math.min(A1, a));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "motorstarter",
  means: "A faceplate motor starter: the starter arm sweeps across the brass studs to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[110, 170], [200, 150], [290, 170], null],
  mount,
});
