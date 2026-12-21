/**
 * Hotel robot: a hotel corridor, a floor with a carpet runner, a back wall
 * with four room doors in their frames, an end wall, and a tall round
 * delivery robot with a lidded compartment on top. The pointer picks a door:
 * the robot glides to stop in front of it and its lid swings open, and that
 * door's frame is bright. At rest it waits between doors, lid shut, its head
 * band bright. The slider is how far the lid opens.
 *
 * The pattern: one of many in a row (pick by nearest door along x, on the
 * floor's fixed plane); the move is a discrete choice, so it is tweened.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, unproj, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const X0 = -80, X1 = 80, Y0 = -26, Y1 = 26, WH = 58, DX = [-52, -18, 16, 50], RY = 4, RR = 9, RH = 36, REST = -1;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let open1 = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[X0, Y0, 0], [X1, Y1, -4], [X0, Y1, -4], [X1, Y0, WH], [X0, Y0, WH], [X0, Y1, WH]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  block(X0, Y0, X1, Y1, 3, 1.2, -4, 0);
  block(X0, Y0, X1, Y0 + 4, 1.5, 0.6, 0, WH);
  block(X0, Y0 + 4, X0 + 4, Y1, 1.5, 0.6, 0, WH);
  const runner = [P(X0 + 10, -8, 0.1), P(X1 - 4, -8, 0.1), P(X1 - 4, 14, 0.1), P(X0 + 10, 14, 0.1)];
  mk("path", { class: "nf lo", d: poly(runner) }, g);
  // the doors on the wall's face, each a frame, a leaf and a handle dot; a dot per room number above
  const yw = Y0 + 4.1, doors = DX.map((x, k) => {
    const f = [P(x - 10, yw, 0), P(x - 10, yw, 42), P(x + 10, yw, 42), P(x + 10, yw, 0)];
    const leaf = [P(x - 8, yw, 0), P(x - 8, yw, 40), P(x + 8, yw, 40), P(x + 8, yw, 0)];
    const fr = mk("path", { class: "nf", d: open(f) }, g);
    mk("path", { class: "nf lo", d: open(leaf) }, g);
    place(flatDot(g, C, 1, "dot m"), P(x + 5, yw, 20));
    for (let i = 0; i <= k; i++) place(flatDot(g, C, 0.7, "dot off"), P(x - 3 + i * 2, yw, 47));
    return fr;
  });
  // the robot: body, head band, compartment rim, lid
  const body = solid(g), band = mk("path", { class: "nf" }, g), rim = mk("path", { class: "nf lo" }, g), lid = mk("path", { class: "sil" }, g);
  const pos = tween(-1), ang = tween(0);
  let last = "";

  function draw(x, a) {
    const key = x.toFixed(2) + "," + a.toFixed(3);
    if (key === last) return;
    last = key;
    put(body, prism(P, front, disc(x, RY, RR), disc(x, RY, RR - 1.6), 1, RH));
    band.setAttribute("d", open(Array.from({ length: 21 }, (_, i) => { const t = (-45 + i * 9) * Math.PI / 180; return P(x + RR * Math.cos(t), RY + RR * Math.sin(t), RH - 9); })));
    rim.setAttribute("d", poly(disc(x, RY, RR - 2.5).map((q) => P(q.u, q.v, RH))));
    // the lid: a disc hinged on the robot's back edge (−x), turned up about the y axis by a
    const hx = x - RR, ca = Math.cos(a), sa = Math.sin(a);
    const lp = (z) => disc(0, 0, RR, 28).map((q) => { const dx = q.u + RR; return P(hx + dx * ca - z * sa, RY + q.v, RH + dx * sa + z * ca); });
    lid.setAttribute("d", poly(hull(lp(0).concat(lp(2.4)))));
  }

  const B = register(stage, (_dt, now) => {
    draw(tval(pos, now), tval(ang, now));
    return !tdone(pos, now) || !tdone(ang, now);
  });
  bag.add(B.unregister);
  let act = -2;
  function setActive(k) {
    if (k === act) return;
    act = k;
    const now = performance.now();
    tset(pos, k < 0 ? REST : DX[k], now, 0);
    tset(ang, k < 0 ? 0 : 1.75 * open1, now, k < 0 ? 0 : 450);
    doors.forEach((d, i) => d.classList.toggle("hi", i === k));
    band.classList.toggle("hi", k < 0);
    read.textContent = k < 0 ? "rest" : "rm " + (201 + k);
    B.wake();
  }
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < X0 || x > X1 + 6 || y < Y0 - 30 || y > Y1 + 4) return -1;
    let best = 0;
    DX.forEach((d, i) => { if (Math.abs(d - x) < Math.abs(DX[best] - x)) best = i; });
    return best;
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { open1 = v; if (act >= 0) { tset(ang, 1.75 * v, performance.now(), 0); B.wake(); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "hotelrobot",
  means: "A delivery robot in a hotel corridor: it glides to the door under the pointer and stops there, its lid swinging open.",
  rules: [1, 5, 6, 8],
  range: [0.3, 0.8, 1],
  tour: [[123, 177], [217, 223], [263, 247], null],
  mount,
});
