/**
 * Electric delivery van: a long box van plugged into a charging post, its
 * side door slid back to show three bays of shelved parcels. The pointer
 * picks a bay by where it stands along the van: that bay's parcels slide out
 * toward the kerb, bright, the others nudging out after it. At rest the
 * charging cable is bright. The read-out is the bay's fill.
 *
 * The pattern: one of many in a single row; the hit is the rest centres'
 * screen x, which never moves.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 30, BAYS = [27, 38, 49], ROWS = [[11, 8, 6], [20, 7, 5], [28.5, 6.5, 7]], FILL = [72, 48, 95];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-8, -8, -3], [100, -8, -3], [-8, W + 22, -3], [100, W + 22, -3], [0, 0, 42], [92, 10, 46]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.6) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const wheels = (y, r) => [15, 63].map((x) => poly(circ(r, 24).map((q) => P(x + q.u, y, 6 + q.v)))).join("");

  box(g, -8, -8, 100, W + 22, -3, 0, 5, 1.4);
  line(wheels(0, 6), "sil");
  // the box body, the cab tapering to its windscreen
  box(g, 0, 0, 58, W, 5, 41, 3, 1.2);
  const cab = solid(g), foot = rrect(57, 0, 76, W, 3), top = rrect(57, 1, 66, W - 1, 3), inn = rrect(58, 2, 65, W - 2, 2);
  put(cab, { sil: poly(hull(ringAt(P, foot, 5).concat(ringAt(P, top, 36)))), crease: open(ringAt(P, run(inn, front), 36)) });
  line(poly([P(67.5, 4, 32), P(67.5, W - 4, 32), P(74, W - 4, 20), P(74, 4, 20)]) + poly([P(59, W, 32), P(65, W, 32), P(70, W, 21), P(59, W, 21)]));
  // the side opening, its two shelves, the door slid back over the rear
  line(poly([P(22, W, 9), P(55, W, 9), P(55, W, 38), P(22, W, 38)]) + seg(P(22, W, 18.5), P(55, W, 18.5)) + seg(P(22, W, 27.5), P(55, W, 27.5)));
  mk("path", { d: poly([P(3, W + 0.8, 8), P(25, W + 0.8, 8), P(25, W + 0.8, 39), P(3, W + 0.8, 39)]) }, g);
  line(seg(P(5, W + 0.8, 23), P(9, W + 0.8, 23)));
  line(wheels(W, 6), "sil");
  line(wheels(W, 2.8));
  // the parcels, one column per bay
  const bays = BAYS.map((x) => ({ x, grp: mk("g", {}, g), boxes: [], t: tween(0), last: NaN }));
  bays.forEach((b) => ROWS.forEach(() => b.boxes.push(solid(b.grp))));
  function draw(b, t) {
    if (t === b.last) return;
    b.last = t;
    ROWS.forEach(([z, w, h], r) => {
      const d = t * (11 + r * 3), [a, i] = rings(b.x - w / 2, W - 6 + d, b.x + w / 2, W + 1 + d, 1, 0.5);
      put(b.boxes[r], prism(P, front, a, i, z - 1.5, z - 1.5 + h));
    });
  }
  // the charging post and its cable to the nose
  box(g, 84, 6, 92, 13, 0, 40, 2, 0.8);
  box(g, 83, 5, 93, 14, 40, 44, 2.5, 0.8);
  line(poly([P(84, 13, 30), P(84, 13, 36), P(84, 13, 33)]) + poly(circ(1.6, 12).map((q) => P(88 + q.u, 13, 34 + q.v))));
  const cable = mk("path", { class: "nf sil", d: open([P(86, 13, 28), P(84, 16, 18), P(80, 18, 12), P(76.5, 18, 14)]) }, g);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    bays.forEach((b) => { draw(b, tval(b.t, now)); if (!tdone(b.t, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -10 || x > 102 || y < -10 || y > W + 26) return -1;
    if (P(18, W, 20)[0] > sx || P(58, W, 20)[0] < sx) return -1;
    let a = 0, best = Infinity;
    bays.forEach((b, k) => { const d = Math.abs(P(b.x, W, 20)[0] - sx); if (d < best) { best = d; a = k; } });
    return a;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bays.forEach((b, k) => {
      tset(b.t, a < 0 ? 0 : k === a ? 1 : 0.15, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.boxes.forEach((s) => s.sil.classList.toggle("hi", k === a));
    });
    cable.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : FILL[a] + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cargocar",
  means: "An electric delivery van on charge, side door open: the parcels in the bay under the pointer slide out of their shelves.",
  rules: [1, 2, 4, 5],
  range: [0, 45, 90],
  tour: [[160, 133], [176, 141], [192, 149], null],
  mount,
});
