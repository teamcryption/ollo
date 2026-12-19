/**
 * Drying pistol: a horizontal glass barrel with a lipped open mouth, a heating
 * jacket around its middle fed from a round boiling flask below, a reflux
 * condenser standing on the jacket, and a desiccant bulb with its stopper at
 * the far end. A sample boat on a pull rod waits at the mouth. The pointer
 * says where the boat should be: it slides along the barrel toward it, on a
 * spring, in as far as the pointer goes, and the read-out is the heat it
 * reaches. At rest the boat sits just outside, bright. The slider is the
 * jacket's temperature.
 *
 * The pattern: a continuous slide (a spring on x); the hit is on the barrel's
 * horizontal plane, which never moves. The barrel is drawn after the boat, so
 * glass hides what has gone inside.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const Z = 40, OUT = -60, IN = -36, REST = -55;
const at = (ring, x, y) => ring.map((s) => ({ ...s, u: s.u + x, v: s.v + y }));
function cylX(P, x0, x1, z, r) {
  const ring = (x) => Array.from({ length: 28 }, (_, i) => { const t = (i / 28) * Math.PI * 2; return P(x, r * Math.cos(t), z + r * Math.sin(t)); });
  const A = ring(x0), B = ring(x1);
  return { sil: poly(hull(A.concat(B))), crease: poly(B) };
}
function ball(P, c, R) {
  const pts = [];
  for (let i = 0; i < 12; i++) for (let j = 0; j < 24; j++) {
    const a = (i / 11) * Math.PI - Math.PI / 2, b = (j / 24) * Math.PI * 2;
    pts.push(P(c[0] + R * Math.cos(a) * Math.cos(b), c[1] + R * Math.cos(a) * Math.sin(b), c[2] + R * Math.sin(a)));
  }
  return { sil: poly(hull(pts)), crease: "" };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let heat = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-86, 0, Z], [57, 0, Z], [8, 0, 0], [14, 0, 84], [-46, 7, Z - 7], [44, -8, Z + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // far to near: the boat and its pull rod, the mouth and barrel, the flask
  const boat = solid(g), rod = solid(g), knob = solid(g);
  for (const s of [boat, rod, knob]) s.sil.classList.add("hi");
  put(solid(g), cylX(P, -46, -44, Z, 6.6));
  put(solid(g), cylX(P, -44, -22, Z, 5.4));
  put(solid(g), ball(P, [8, 0, 12], 12));
  put(solid(g), prism(P, front, at(circ(3.4, 24), 8, 0), at(circ(2.4, 24), 8, 0), 22, 32));
  // the jacket, the neck to the bulb, the bulb and its stopper, the condenser
  put(solid(g), cylX(P, -24, 30, Z, 10));
  put(solid(g), cylX(P, 30, 37, Z, 3.6));
  put(solid(g), ball(P, [44, 0, Z], 8));
  put(solid(g), cylX(P, 51, 57, Z, 3));
  put(solid(g), prism(P, front, at(circ(2.6, 24), 14, 0), at(circ(1.8, 24), 14, 0), 49, 84));
  put(solid(g), prism(P, front, at(circ(5.4, 32), 14, 0), at(circ(4.2, 32), 14, 0), 56, 76));

  const bx = spring(REST);
  let last = NaN;
  function draw() {
    const x = bx.x;
    if (Math.abs(x - last) < 0.01) return;
    last = x;
    const [r, i] = rings(x - 7, -3.2, x + 7, 3.2, 2.4, 1);
    put(boat, prism(P, front, r, i, Z - 3.6, Z - 0.4));
    put(rod, cylX(P, x - 22, x - 7, Z - 2, 0.9));
    put(knob, cylX(P, x - 26, x - 22, Z - 2, 2.4));
  }

  const B = register(stage, (dt) => { const m = stepS(bx, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    bx.t = over == null ? REST : over;
    const f = over == null ? 0 : (over - OUT) / (IN - OUT);
    read.textContent = over == null ? "rest" : Math.round(22 + f * (heat - 22)) + "°C";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], Z);
      over = Math.abs(y) > 34 || x < -92 || x > 64 ? null : Math.round(clamp(x, OUT, IN));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  draw();
  return { set: (v) => { heat = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "dryingpistol",
  means: "A drying pistol: the sample boat on its pull rod slides into the barrel toward the pointer, and reads the heat it reaches.",
  rules: [1, 3, 5, 6],
  range: [60, 110, 140],
  tour: [[95, 100], [153, 124], [220, 160], null],
  mount,
});
