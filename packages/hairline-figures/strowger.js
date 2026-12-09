/**
 * Strowger switch: a curved bank of contacts, ten rows deep, standing round
 * the back of a base, and a shaft in the middle whose carriage carries the
 * wiper. The pointer picks a contact on the bank's face: the wiper steps up
 * to its row, then turns round to it, and the read-out gives the count
 * dialled. At rest the wiper waits on a middle row, bright. The slider is
 * the pause between the vertical step and the rotary one.
 *
 * The pattern: one of many on a fixed face (depositboxes); the hit is the
 * contacts' rest points, which never move.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R1 = 20, R2 = 25, Z0 = 8, ROW = 4, A0 = Math.PI * 0.82, A1 = Math.PI * 1.68, REST = [4, 3];
const zOf = (lv) => Z0 + 2 + lv * ROW, aOf = (c) => A0 + ((c + 0.5) / 10) * (A1 - A0);
const disc = (r, n = 24) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 3.1);
  const ZT = Z0 + 10 * ROW + 2;
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [-R2 * 0.7, -R2 * 0.7, ZT + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-30, -30, 30, 30, 8, 2);
  put(solid(g), prism(P, front, bo, bi, 0, Z0));
  // the bank: a curved slab round the back, its rows as dim arcs on the inner face
  const arc = (r, z, a, b, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const t = a + ((b - a) * i) / n; return P(r * Math.cos(t), r * Math.sin(t), z); });
  const shape = arc(R2, ZT, A0, A1).concat([P(R2 * Math.cos(A1), R2 * Math.sin(A1), Z0)], arc(R1, Z0, A1, A0), [P(R2 * Math.cos(A0), R2 * Math.sin(A0), Z0)]);
  const radii = shape.map((_, i) => (i === 0 || i === 40 || i === 41 || i === 42 || i === 82 || i === 83 ? 3 : 0));
  const bank = solid(g);
  bank.sil.setAttribute("d", poly(fillet(shape, radii, 3)));
  let rows = open(arc(R1, ZT, A0 + 0.04, A1 - 0.04));
  for (let lv = 0; lv < 10; lv++) rows += open(arc(R1, zOf(lv), A0 + 0.04, A1 - 0.04, 30));
  bank.cr.setAttribute("d", rows);
  // the shaft, the wiper arm, the carriage, the shaft above it
  const low = solid(g), arm = mk("path", { class: "sil hi" }, g), car = solid(g), high = solid(g);
  const z = tween(zOf(REST[0])), a = tween(aOf(REST[1]));
  let last = "";
  function draw(zz, aa) {
    const key = zz.toFixed(2) + "," + aa.toFixed(3);
    if (key === last) return;
    last = key;
    put(low, prism(P, front, disc(2.4), disc(1.7), Z0, zz - 1.5));
    const c = Math.cos(aa), s = Math.sin(aa), bar = rrect(0, -1.4, R1 - 0.8, 1.4, 1, 3).map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c }));
    arm.setAttribute("d", poly(hull(ringAt(P, bar, zz - 0.8).concat(ringAt(P, bar, zz + 0.8)))));
    put(car, prism(P, front, disc(5), disc(4.2), zz - 1.5, zz + 1.5));
    put(high, prism(P, front, disc(2.4), disc(1.7), zz + 1.5, ZT + 6));
  }
  const B = register(stage, (_dt, now) => { draw(tval(z, now), tval(a, now)); return !tdone(z, now) || !tdone(a, now); });
  bag.add(B.unregister);

  // the hit: every contact's rest point on the bank's face; take the nearest
  const pts = [];
  for (let lv = 0; lv < 10; lv++) for (let k = 0; k < 10; k++) pts.push([lv, k, P(R1 * Math.cos(aOf(k)), R1 * Math.sin(aOf(k)), zOf(lv))]);
  function hit([sx, sy]) {
    let best = null, bd = 12;
    for (const q of pts) { const d = Math.hypot(q[2][0] - sx, q[2][1] - sy); if (d < bd) { bd = d; best = q; } }
    return best;
  }
  let act = "";
  function setActive(q) {
    const key = q ? q[0] + "," + q[1] : "rest";
    if (key === act) return;
    act = key;
    const [lv, k] = q ?? REST, now = performance.now();
    tset(z, zOf(lv), now, 0);
    tset(a, aOf(k), now, stag);
    read.textContent = q ? `${lv}${k}` : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "strowger",
  means: "A Strowger switch: the wiper steps up to the row of the contact under the pointer, then turns round to it on the curved bank.",
  rules: [1, 2, 5, 8],
  range: [0, 150, 300],
  tour: [[142, 190], [208, 116], [258, 93], null],
  mount,
});
