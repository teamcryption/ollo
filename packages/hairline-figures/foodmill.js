/**
 * Food mill: a flared bowl on a sieve plate and three short legs, a long
 * handle out the back and a hook ear in front, a bridge across the rim
 * carrying the axle, and a crank with an upright knob. The pointer over the
 * mill sets the speed: the further from the axle, the faster the crank turns
 * the blade inside, spinning up on a spring and coasting to a stop when the
 * pointer leaves. At rest the crank is parked to the right, its knob bright.
 * The slider scales the speed.
 *
 * The pattern: a continuous speed (terrain's spring, on a rate); the hit is on
 * the rim's plane, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RF = 20, RR = 32, FZ = 10, RZ = 40, CZ = 50, CL = 22, TH0 = 0.5;
const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-74, -3, RZ], [-RR, -RR, RZ], [RR, RR, 0], [RR, -RR, 0], [-RR, RR, 0], [0, -34, RZ], [-CL, -CL, CZ + 13], [42, 3, RZ]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // legs, the long handle behind, the sieve plate, the bowl flaring from foot to rim
  let legs = "";
  for (const a of [Math.PI / 2, (7 * Math.PI) / 6, (11 * Math.PI) / 6]) legs += seg(P(18 * Math.cos(a), 18 * Math.sin(a), 6), P(28 * Math.cos(a), 28 * Math.sin(a), 0));
  mk("path", { class: "nf", d: legs }, g);
  box(-74, -3.5, -28, 3.5, 2, 0.7, RZ - 4, RZ - 1);
  put(solid(g), prism(P, front, circ(RF + 2, 48), circ(RF + 1, 48), 5, FZ));
  const foot = circ(RF, 64), top = circ(RR, 80), inner = circ(RR - 2, 80);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, FZ).concat(ringAt(P, top, RZ)))), crease: open(ringAt(P, run(inner, front), RZ)) });
  box(31, -2.5, 42, 2.5, 1.2, 0.5, RZ - 4, RZ - 1);
  // the bridge over the rim and the axle
  box(-3, -34, 3, 34, 1.5, 0.6, RZ, RZ + 3);
  put(solid(g), prism(P, front, circ(3, 24), circ(2.2, 24), RZ + 3, CZ));

  // the crank: an arm from the axle and an upright knob
  const arm = mk("path", { class: "sil" }, g), knob = solid(g);
  knob.sil.classList.add("hi");
  let last = NaN;
  function draw(th) {
    const tr = Math.round(th * 1000) / 1000;
    if (tr === last) return;
    last = tr;
    const kx = CL * Math.cos(tr), ky = CL * Math.sin(tr), ends = [];
    for (const [x, y] of [[0, 0], [kx, ky]]) for (const z of [CZ, CZ + 3]) ends.push(...ringAt(P, at(circ(3, 16), x, y), z));
    arm.setAttribute("d", poly(hull(ends)));
    put(knob, prism(P, front, at(circ(2.8, 20), kx, ky), at(circ(2, 20), kx, ky), CZ + 3, CZ + 13));
  }

  const rpm = spring(0);
  let th = TH0;
  const B = register(stage, (dt) => {
    const m = stepS(rpm, dt);
    th += (rpm.x / 60) * Math.PI * 2 * dt;
    draw(th);
    return m || Math.abs(rpm.x) > 0.05;
  });
  bag.add(B.unregister);
  draw(th);

  let lastR = null;
  function set(r) {
    rpm.t = r == null ? 0 : Math.round((20 + 60 * Math.min(1, r / RR)) * gain);
    read.textContent = r == null ? "rest" : rpm.t + " rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, RZ), r = Math.hypot(x, y);
      lastR = r <= RR + 6 ? r : null;
      set(lastR);
    },
    leave: () => { lastR = null; set(null); },
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { gain = v; set(lastR); }, destroy: bag.dispose };
}

hairline({
  name: "foodmill",
  means: "A food mill: the crank turns the blade over the sieve, faster the further the pointer is from the axle, and coasts to a stop.",
  rules: [1, 3, 5, 7, 8],
  range: [0.5, 1, 1.5],
  tour: [[234, 167], [275, 157], [206, 143], null],
  mount,
});
