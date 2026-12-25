/**
 * Automated parking: a glass tower of car shelves, five levels on either side
 * of a lift shaft, a motor house on its roof and a turntable on the apron in
 * front. The pointer picks a level: the lift carries its car up to it and the
 * trays on that level roll out, those beside it a little, staggered from it.
 * At rest the lift waits at the second level, its car bright. The slider is
 * the stagger.
 *
 * The pattern: one of many in a stack, on tweens; the hit is the level's
 * place on the tower's front, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, fillet, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, H = 15, B0 = 4, BAY = 30, D = 15, W = BAY * 3, AP = 30, OUT = 15, FAV = 1;
const TOP = B0 + N * H, EMPTY = ["1,3", "0,1"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.06);
  fit(C, [[-5, -5, 0], [W + 5, -5, 0], [-5, D + AP, 0], [W + 5, D + AP, 0], [BAY * 1.5, 2, TOP + 17], [0, 0, TOP + 3]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const post = (x, y) => block(x - 0.8, y - 0.8, x + 0.8, y + 0.8, B0, TOP, 0.7, 0.4);
  const sol = (pts, r = 1.4) => { const h = hull(pts.map((p) => P(...p))); return poly(fillet(h, h.map(() => r), 3)); };

  /** A car seen from its side: body, cabin, glass and two wheels. */
  function car(par) {
    const grp = mk("g", {}, par), body = mk("path", { class: "sil" }, grp), cab = mk("path", { class: "sil" }, grp);
    const glass = mk("path", { class: "nf lo" }, grp), wheels = mk("path", {}, grp);
    const draw = (x, y, z) => {
      const b = [], c = [];
      for (const v of [0, 10]) {
        for (const [u, w] of [[0, 2], [0, 5], [1, 6], [23, 5.4], [24, 4.5], [24, 2]]) b.push([x + u, y + v, z + w]);
        for (const [u, w] of [[3, 5.8], [6, 10], [14, 10], [18.5, 5.6]]) c.push([x + u, y + (v ? 9.3 : 0.7), z + w]);
      }
      body.setAttribute("d", sol(b)); cab.setAttribute("d", sol(c));
      const q = (u, w) => P(x + u, y + 9.4, z + w);
      glass.setAttribute("d", poly([q(5.2, 6.4), q(6.9, 9), q(9.6, 9), q(9.6, 6.4)]) + poly([q(11, 6.4), q(11, 9), q(13.6, 9), q(16.4, 6.4)]));
      wheels.setAttribute("d", [5.4, 18.6].map((u) => poly(circ(2.4, 18).map((s) => q(u + s.u, 2.4 + s.v)))).join(""));
    };
    return { grp, body, cab, draw };
  }

  block(-5, -5, W + 5, D + AP, 0, B0, 6, 1.6);
  const disc = (r) => circ(r, 48).map((s) => ({ ...s, u: BAY * 1.5 + s.u, v: D + AP / 2 - 1 + s.v }));
  mk("path", { class: "nf", d: poly(ringAt(P, disc(11.5), B0)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(9.6), B0)) }, g);
  // the glass back of the tower and its mullions
  mk("path", { class: "sil", d: poly([P(0, 0, B0), P(W, 0, B0), P(W, 0, TOP), P(0, 0, TOP)]) }, g);
  post(W, 0); post(BAY, 0); post(BAY * 2, 0);
  post(0, D);

  const slots = [];
  function bay(s) {
    const x = s * BAY * 2;
    for (let k = 0; k < N; k++) {
      const z = B0 + k * H;
      if (k) block(x, 0, x + BAY, D, z - 1.6, z, 0.8, 0.6);
      if (EMPTY.includes(s + "," + k)) continue;
      const tray = solid(g);
      slots.push({ k, x, z, tray, car: car(g), o: tween(0), last: NaN });
    }
  }
  bay(0);
  post(BAY, D);
  const cable = mk("path", { class: "nf lo" }, g), deck = solid(g), cargo = car(g), lz = tween(B0 + FAV * H);
  let liftLast = NaN;
  post(BAY * 2, D);
  bay(1);
  post(W, D);
  // the roof and the lift's motor house
  block(-2, -2, W + 2, D + 2, TOP, TOP + 3, 1.6, 1.2);
  block(BAY + 3, 2, BAY * 2 - 3, D - 2, TOP + 3, TOP + 14, 1.4, 1.1);
  mk("path", { class: "nf lo", d: [0, 1, 2, 3].map((i) => seg(P(BAY + 8, D - 2, TOP + 5.6 + i * 2), P(BAY * 2 - 8, D - 2, TOP + 5.6 + i * 2))).join("") }, g);

  function drawSlot(s, o) {
    if (o === s.last) return;
    s.last = o;
    const [a, i] = rings(s.x + 2, 1.5 + o, s.x + BAY - 2, D - 0.5 + o, 1, 0.7);
    put(s.tray, prism(P, front, a, i, s.z, s.z + 1));
    s.car.draw(s.x + 3, 2.8 + o, s.z + 0.8);
  }
  function drawLift(z) {
    if (z === liftLast) return;
    liftLast = z;
    const [a, i] = rings(BAY + 1.6, 1, BAY * 2 - 1.6, D, 1, 0.7);
    put(deck, prism(P, front, a, i, z - 1, z + 1));
    cargo.draw(BAY + 3, 2.8, z + 1);
    cable.setAttribute("d", [BAY + 4, BAY * 2 - 4].map((x) => seg(P(x, 2, z), P(x, 2, TOP))).join(""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(lz, now);
    drawLift(tval(lz, now));
    for (const s of slots) { drawSlot(s, tval(s.o, now)); if (!tdone(s.o, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the level at the pointer, read on the tower's resting front
  const o = P(0, D, B0), ux = P(1, D, B0)[0] - o[0], uy = P(1, D, B0)[1] - o[1], uz = o[1] - P(0, D, B0 + 1)[1];
  function hit([sx, sy]) {
    const x = (sx - o[0]) / ux, z = (o[1] + x * uy - sy) / uz;
    if (x < -8 || x > W + 14 || z < -20 || z > N * H + 18) return -1;
    return Math.max(0, Math.min(N - 1, Math.floor(z / H)));
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const s of slots) {
      const d = Math.abs(s.k - a), to = a < 0 ? (s.k === 3 && s.x === 0 ? 7 : 0) : d === 0 ? OUT : d === 1 ? 5 : 0;
      tset(s.o, to, now, from < 0 ? 0 : Math.abs(s.k - from) * stag);
    }
    tset(lz, B0 + (a < 0 ? FAV : a) * H, now, 0);
    read.textContent = a < 0 ? "rest" : "level " + (a + 1);
    B.wake();
  }
  cargo.body.classList.add("hi"); cargo.cab.classList.add("hi");
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "robotparking",
  means: "An automated car park: the lift carries a car to the level under the pointer, and the trays on that level roll out.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[200, 60], [200, 120], [200, 190], null],
  mount,
});
