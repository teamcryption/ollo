/**
 * Park and ride: a car park of parked cars in painted bays, a bus shelter
 * with its glass back, bench and roof at the kerb, and the road in front with
 * the stop's bay marked on it. The pointer, read on the ground, calls the bus
 * along the road: it drives to the point under the pointer, clamped to the
 * stop, on a spring. At rest the bus waits up the road and the shelter's
 * roof is bright; the bright goes to the bus when it is called.
 *
 * The pattern: a continuous input on a spring; the hit is on the ground plane.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WX = 124, DY = 92, Z = 2, BL = 44, BY0 = 61, BY1 = 73, STOP = 62, REST = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 90;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, 0, 0], [WX, DY, 0], [WX, 0, 0], [0, DY, 0], [0, 0, 14], [96, 46, 26]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const flat = (x0, y0, x1, y1, r, z) => poly(rrect(x0, y0, x1, y1, r, 3).map((q) => P(q.u, q.v, z)));

  // the slab, the bays, the kerb, the stop's bay on the road
  box(0, 0, WX, DY, 5, 1.6, 0, Z);
  let m = "";
  for (let k = 0; k <= 6; k++) m += seg(P(6 + k * 16, 6, Z), P(6 + k * 16, 34, Z));
  m += seg(P(3, 56, Z), P(WX - 3, 56, Z)) + flat(58, 59, 110, 75, 2, Z);
  for (let x = 6; x < WX - 8; x += 14) m += seg(P(x, 82, Z), P(x + 7, 82, Z));
  mk("path", { class: "nf lo", d: m }, g);

  // parked cars: a body and a smaller cabin, nose to the road
  for (const k of [0, 1, 3, 4, 5]) {
    const x = 8 + k * 16;
    box(x, 9, x + 12, 33, 3.5, 1, Z, Z + 6);
    box(x + 1.5, 14, x + 10.5, 26, 3, 1, Z + 6, Z + 11);
  }

  // the shelter: glass back, bench, posts, roof
  box(70, 45, 98, 46.6, 0.8, 0.3, Z, 24);
  mk("path", { class: "nf lo", d: poly(rrect(73, 6, 95, 21, 1.2, 3).map((q) => P(q.u, 46.6, q.v))) }, g);
  box(74, 47, 94, 50.5, 1.2, 0.5, Z + 5, Z + 6.5);
  box(70, 52.5, 71.6, 54.1, 0.6, 0.2, Z, 24);
  box(96.4, 52.5, 98, 54.1, 0.6, 0.2, Z, 24);
  const roof = box(67, 44, 101, 56, 2, 0.8, 24, 26.5);

  // the bus: body, window band, door, windscreen, wheels
  const bus = solid(g), bits = mk("path", { class: "nf lo" }, bus.g), wheels = mk("path", {}, bus.g);
  const ring = (cx, cz, r) => { const p = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; p.push(P(cx + r * Math.cos(a), BY1, cz + r * Math.sin(a))); } return poly(p); };
  let last = NaN;
  function draw(bx) {
    if (bx === last) return;
    last = bx;
    const [o, i] = rings(bx, BY0, bx + BL, BY1, 3, 1.2);
    put(bus, prism(P, front, o, i, Z + 2.5, Z + 17));
    const side = (x0, z0, x1, z1) => poly(rrect(x0, z0, x1, z1, 1.2, 3).map((q) => P(q.u, BY1, q.v)));
    bits.setAttribute("d", side(bx + 3, Z + 9, bx + 33, Z + 14.5) + side(bx + 36, Z + 3.5, bx + 41.5, Z + 15) +
      poly(rrect(BY0 + 1.5, Z + 9, BY1 - 1.5, Z + 15, 1.2, 3).map((q) => P(bx + BL, q.u, q.v))));
    wheels.setAttribute("d", ring(bx + 9, Z + 3.5, 3.4) + ring(bx + 31, Z + 3.5, 3.4));
  }

  const sp = spring(REST);
  const B = register(stage, (dt) => {
    const moving = stepS(sp, dt);
    draw(sp.x);
    return moving;
  });
  bag.add(B.unregister);

  function setAt(bx) {
    const on = bx !== null;
    sp.t = on ? bx : REST;
    bus.sil.classList.toggle("hi", on);
    roof.sil.classList.toggle("hi", !on);
    const min = Math.round((STOP - sp.t) / 9);
    read.textContent = !on ? "rest" : min <= 0 ? "due" : `${min} min`;
    B.wake();
  }
  // the pointer on the ground plane, which never moves; reach scales how far it calls
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < 0 || x > WX || y < 0 || y > DY) return setAt(null);
    setAt(clamp(REST + (x - BL / 2 - REST) * (0.4 + 0.6 * reach), REST, STOP));
  }
  setAt(null);
  bag.add(pointer(stage, { move, leave: () => setAt(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 90; }, destroy: bag.dispose };
}

hairline({
  name: "parkride",
  means: "A park and ride: the bus drives along the road towards the point under the pointer and pulls in at the shelter by the car park.",
  rules: [1, 3, 5, 8],
  range: [0, 60, 90],
  tour: [[178, 170], [208, 211], [240, 240], null],
  mount,
});
