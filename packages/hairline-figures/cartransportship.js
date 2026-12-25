/**
 * Car carrier ship: a hull cut open along its near side to show two car
 * decks, the bridge tower at the bow and a side ramp let down to the water's
 * edge. Four cars stand on the lower deck, five on the upper. The pointer
 * picks a car: it and the cars ahead drive forward along the deck, those behind inch up
 * after it, staggered from it; the read-out counts the cars loaded up to it.
 * At rest the ramp is bright, ready.
 *
 * The pattern: one of many in two rows (riffle); the pick is the car whose
 * resting middle is nearest the pointer on screen.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HZ = 10, UZ = 25, OUT = 12;
const LOW = [0, 1, 2, 3].map((k) => ({ x: 26 + k * 19, y: 25, z: HZ })), UP = [0, 1, 2, 3, 4].map((k) => ({ x: 6 + k * 20, y: 7, z: UZ }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.7);
  fit(C, [[-8, -8, -3], [156, -8, -3], [156, 66, -3], [-8, 66, -3], [127, 20, 50]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // water slab, hull with a pointed bow, far wall, upper deck
  block(g, -8, -8, 156, 66, 6, 2, -3, 0);
  const foot = fillet([[0, 0], [118, 0], [150, 20], [118, 40], [0, 40]], [3, 14, 6, 14, 3], 4);
  const ring = foot.map(([u, v]) => ({ u, v })), top = ringAt(P, ring, HZ);
  const hs = solid(g);
  hs.sil.setAttribute("d", poly(hull(ringAt(P, ring, 0).concat(top))));
  hs.cr.setAttribute("d", poly(ringAt(P, fillet([[1.5, 1.5], [117, 1.5], [147, 20], [117, 38.5], [1.5, 38.5]], [2, 12, 5, 12, 2], 4).map(([u, v]) => ({ u, v })), HZ)));
  mk("path", { class: "nf lo", d: open([P(2, 40, 4), P(116, 40, 4)]) }, hs.g);
  block(g, 2, 0, 116, 3, 1.2, 0.5, HZ, UZ + 12);
  block(g, 2, 3, 114, 21, 1.5, 0.7, UZ - 3, UZ);

  const car = (s) => ({ ...s, grp: mk("g", {}, g), x0: s.x, dx: tween(0), last: NaN });
  const cars = UP.map(car);
  // the ramp, let down from the lower deck's near edge to the water
  const ramp = mk("path", { class: "sil" }, g);
  ramp.setAttribute("d", poly([P(4, 40, HZ), P(20, 40, HZ), P(20, 62, 0), P(4, 62, 0)]));
  mk("path", { class: "nf lo", d: open([P(4, 62, -1.5), P(20, 62, -1.5)]) + open([P(12, 41, HZ - 0.4), P(12, 61, 0.4)]) }, g);
  LOW.forEach((s) => cars.push(car(s)));
  for (const c of cars) { c.body = solid(c.grp); c.cab = solid(c.grp); }
  // bridge tower with windows, a funnel
  const br = block(g, 118, 12, 136, 28, 3, 1.2, HZ, 44);
  mk("path", { class: "nf lo", d: poly([P(136, 15, 36), P(136, 25, 36), P(136, 25, 41), P(136, 15, 41)]) }, br.g);
  block(g, 122, 16, 128, 24, 2, 0.8, 44, 50);

  function draw(c, dx) {
    if (dx === c.last) return;
    c.last = dx;
    const x = c.x0 + dx;
    let [o, i] = rings(x, c.y, x + 16, c.y + 10, 3, 1);
    put(c.body, prism(P, front, o, i, c.z, c.z + 4.5));
    [o, i] = rings(x + 3, c.y + 1, x + 11, c.y + 9, 2.4, 0.8);
    put(c.cab, prism(P, front, o, i, c.z + 4.5, c.z + 8.5));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cars) { draw(c, tval(c.dx, now)); if (!tdone(c.dx, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = cars.map((c) => P(c.x0 + 8, c.y + 5, c.z + 6));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, (m[1] - sy) * 1.4); if (d < bd) { bd = d; best = k; } });
    return bd < 24 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const row = a < 0 ? null : cars[a].z;
    cars.forEach((c, k) => {
      const d = Math.abs(k - a), same = c.z === row;
      tset(c.dx, !same ? 0 : k >= a ? OUT : d === 1 ? 5 : d === 2 ? 2 : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.body.sil.classList.toggle("hi", k === a); c.cab.sil.classList.toggle("hi", k === a);
    });
    ramp.classList.toggle("hi", a < 0);
    const count = a < 0 ? 0 : a < UP.length ? a + 1 : UP.length + (a - UP.length) + 1;
    read.textContent = a < 0 ? "rest" : count + " cars";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cartransportship",
  means: "A car carrier ship cut open to its two decks: the car under the pointer drives forward with those ahead; the ones behind inch after.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[187, 132], [215, 165], [160, 120], null],
  mount,
});
