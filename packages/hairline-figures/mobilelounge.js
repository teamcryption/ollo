/**
 * Mobile lounge: an airport people-mover, a long passenger cabin with a row
 * of windows and a docking door at its front, riding on a wheeled chassis
 * with a driver's cab, lifted by two-stage scissor legs. The pointer's height
 * over the figure is the lift: the cabin rises to it on a spring and the
 * scissors open under it. At rest it stands part-raised, its cabin bright.
 * The slider is how quickly it follows.
 *
 * The pattern: a continuous height (terrain's spring); the hit reads the
 * pointer against fixed screen bands, never the moving cabin.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HMAX = 40, REST = 0.35, CZ = 11, LEG = 44, CH = 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-46, -16, 0], [58, -16, 0], [-46, 16, 0], [58, 16, 0], [-44, -15, CZ + 2 + HMAX + CH], [44, 15, CZ + 2 + HMAX + CH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r = 3, b = 1.4) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); };
  // chassis and its wheels, far side first
  for (const x of [-30, 34]) mk("path", { d: poly(circ(5, 20).map((q) => P(x + q.u, -14.5, 5 + q.v))) }, g);
  box(solid(g), -46, -14, 58, 14, 3, CZ);
  const legs = [-11, 11].map(() => [0, 1, 2, 3].map(() => mk("path", {}, g)));
  const cab = solid(g), wins = mk("path", { class: "nf lo" }, g), door = mk("path", { class: "nf lo" }, g);
  const dcab = solid(g);
  box(dcab, 46, -12, 58, 12, CZ, CZ + 17);
  mk("path", { d: poly(fillet([P(58.2, -9, CZ + 9), P(58.2, 9, CZ + 9), P(58.2, 9, CZ + 15), P(58.2, -9, CZ + 15)], [1.5, 1.5, 1.5, 1.5], 3)), class: "nf lo" }, g);
  for (const x of [-30, 34]) mk("path", { d: poly(circ(5, 20).map((q) => P(x + q.u, 14.5, 5 + q.v))) }, g);
  cab.sil.classList.add("hi");

  /** One flat bar between two side points [x, z], at depth y. */
  const bar = (y, [xa, za], [xb, zb], w = 1.6) => {
    const dx = xb - xa, dz = zb - za, n = Math.hypot(dx, dz), ox = (-dz / n) * w, oz = (dx / n) * w;
    return poly(fillet([P(xa + ox, y, za + oz), P(xb + ox, y, zb + oz), P(xb - ox, y, zb - oz), P(xa - ox, y, za - oz)], [1, 1, 1, 1], 2));
  };
  const rect = (x0, x1, z0, z1, y) => [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)];

  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    const zb = CZ, zt = CZ + 2 + h, zm = (zb + zt) / 2, half = (zt - zb) / 2;
    const a = Math.sqrt(LEG * LEG - half * half) / 2;
    legs.forEach((side, k) => {
      const y = k ? 11 : -11;
      side[0].setAttribute("d", bar(y, [-a, zb], [a, zm]));
      side[1].setAttribute("d", bar(y, [a, zb], [-a, zm]));
      side[2].setAttribute("d", bar(y, [-a, zm], [a, zt]));
      side[3].setAttribute("d", bar(y, [a, zm], [-a, zt]));
    });
    box(cab, -44, -15, 44, 15, zt, zt + CH);
    let d = "";
    for (let i = 0; i < 6; i++) { const x0 = -38 + i * 12.5; d += poly(fillet(rect(x0, x0 + 8, zt + 13, zt + 21, 15.2), [1.5, 1.5, 1.5, 1.5], 3)); }
    wins.setAttribute("d", d);
    door.setAttribute("d", poly(fillet([P(44.2, -6, zt + 2), P(44.2, 6, zt + 2), P(44.2, 6, zt + 22), P(44.2, -6, zt + 22)], [2, 2, 2, 2], 3)));
  }

  const s = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(s.x * HMAX); return m; });
  bag.add(B.unregister);

  const y0 = P(0, 0, CZ + 20)[1], y1 = P(0, 0, CZ + HMAX + 20)[1], cx = P(0, 0, 0)[0];
  function hit([sx, sy]) {
    if (Math.abs(sx - cx) > 150) return null;
    return clamp((y0 - sy) / (y0 - y1), 0, 1);
  }
  function setT(t) {
    s.t = t ?? REST;
    read.textContent = t == null ? "rest" : (t * 5).toFixed(1) + " m";
    B.wake();
  }
  setT(null);
  draw(REST * HMAX);
  bag.add(pointer(stage, { move: (p) => setT(hit(p)), leave: () => setT(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { s.k = 100 * v; s.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "mobilelounge",
  means: "An airport mobile lounge: the passenger cabin rises on scissor legs to the pointer's height above the chassis.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[191, 205], [191, 121], [191, 70], null],
  mount,
});
