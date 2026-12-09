/**
 * Waterjet cutter: a big open water tank with cutting slats standing in it,
 * rails along its two long walls and a heavy bridge riding them, end trucks
 * under a deep beam, with a cutting head that runs along the beam and a
 * nozzle pointing down at the slats. The pointer is where to cut: the bridge
 * rolls to it along the tank and the head slides to it across, both on
 * springs. At rest the nozzle waits near a corner, bright. The slider is how
 * far of the way the machine travels.
 *
 * The pattern: a continuous aim on the tank's rim plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 56, BY = 34, TZ = 20, REST = [-22, 12];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-BX, -BY - 3, 0], [BX, BY + 3, 0], [BX, -BY - 3, 0], [-BX, BY + 3, 0], [-BX + 10, -BY, TZ + 34], [BX - 10, BY, TZ + 34]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the tank: thick walls, an open top, slats standing in the water
  const [tr, ti] = rings(-BX, -BY, BX, BY, 5, 3.2);
  const tank = solid(g);
  put(tank, prism(P, front, tr, ti, 0, TZ));
  let sl = "";
  for (let x = -BX + 9; x <= BX - 9; x += 7.5) sl += seg(P(x, -BY + 6, TZ - 3), P(x, BY - 9, TZ - 3));
  mk("path", { class: "nf lo", d: sl }, tank.g);
  for (const s of [-1, 1]) {
    const [rr, ri] = rings(-BX + 2, s * (BY - 1.6) - 1.4, BX - 2, s * (BY - 1.6) + 1.4, 0.8, 0.4);
    put(solid(g), prism(P, front, rr, ri, TZ, TZ + 2));
  }

  const br = mk("g", {}, g);
  const parts = { far: solid(br), near: solid(br), beam: solid(br), car: solid(br) };
  const jet = mk("path", { class: "nf dash" }, br);
  const noz = solid(br);
  noz.sil.classList.add("hi");
  const gx = spring(REST[0]), gy = spring(REST[1]);
  let lastKey = "", over = null;

  function draw() {
    const x = gx.x, y = gy.x, key = x.toFixed(2) + "," + y.toFixed(2);
    if (key === lastKey) return;
    lastKey = key;
    [[parts.far, -1], [parts.near, 1]].forEach(([p, s]) => {
      const [ur, ui] = rings(x - 6, s * (BY - 1.6) - 5, x + 6, s * (BY - 1.6) + 5, 2, 1);
      put(p, prism(P, front, ur, ui, TZ + 2, TZ + 22));
    });
    const [mr, mi] = rings(x - 6, -BY - 4, x + 6, BY + 4, 2.4, 1.2);
    put(parts.beam, prism(P, front, mr, mi, TZ + 22, TZ + 33));
    const [cr, ci] = rings(x + 6, y - 7, x + 15, y + 7, 2, 1);
    put(parts.car, prism(P, front, cr, ci, TZ + 12, TZ + 36));
    put(noz, prism(P, front, disc(x + 10.5, y, 3), disc(x + 10.5, y, 1.9), TZ + 4, TZ + 12));
    jet.setAttribute("d", seg(P(x + 10.5, y, TZ + 4), P(x + 10.5, y, TZ - 3)));
  }

  const B = register(stage, (dt) => { const a = stepS(gx, dt), b = stepS(gy, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    const [x, y] = over ?? REST;
    gx.t = clamp(REST[0] + (x - REST[0]) * reach, -BX + 8, BX - 24);
    gy.t = clamp(REST[1] + (y - REST[1]) * reach, -BY + 12, BY - 14);
    read.textContent = over ? `${Math.round(gx.t + 10.5)},${Math.round(gy.t)}` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TZ);
      over = Math.abs(x) < BX + 8 && Math.abs(y) < BY + 8 ? [x - 10.5, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  retarget();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = clamp(v, 0.2, 1); retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "waterjet",
  means: "A waterjet cutter: the bridge rolls along its open water tank and the nozzle slides across to stand over the point the pointer picks.",
  rules: [1, 3, 5, 8],
  range: [0.2, 0.9, 1],
  tour: [[180, 150], [236, 181], [214, 212], null],
  mount,
});
