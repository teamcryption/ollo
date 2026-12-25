/**
 * Sorting robot: a delta robot hung from a portal frame over a conveyor belt
 * of parcels, three arms from its motor plate down to a small suction head,
 * and three sorting bins in front of the belt. The pointer picks a bin by
 * where it is along the line: the head swings over it with a parcel. At rest
 * the head has just lifted a parcel off the belt, bright. The slider is how
 * fast the arms follow.
 *
 * The pattern: one of a few along a row (riffle), shown by a continuous aim;
 * the hit is on the bins' top plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = [-30, 0, 30], BELT = 14, BIN = 12, TOP = 84, PZ = 66, REST = [-8, 8, 30], COUNT = [12, 7, 9];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-62, -2, 0], [62, 44, 0], [62, -2, 0], [-62, 44, 0], [-58, 20, TOP], [58, 20, TOP]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const s = solid(parent), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  // the conveyor and its slats, then the parcels riding on it
  box(g, -62, 0, 62, 16, 0, BELT, 4, 1.4);
  mk("path", { class: "nf lo", d: Array.from({ length: 11 }, (_, i) => seg(P(-50 + i * 10, 2, BELT), P(-50 + i * 10, 14, BELT))).join("") }, g);
  [-48, -30, 12, 32, 50].forEach((x, i) => box(g, x - 4, 4, x + 4, 12, BELT, BELT + 5 + (i % 2) * 2, 1, 0.6));
  // left post, the bins, right post, then the beam last
  box(g, -60, 17, -54, 23, 0, TOP, 2, 0.8);
  const bins = BX.map((x) => {
    const s = box(g, x - 10, 24, x + 10, 42, 0, BIN, 3, 1.2);
    mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(x - 7, 27, x + 7, 39, 2, 4), BIN)) }, s.g);
    return s;
  });
  box(g, 54, 17, 60, 23, 0, TOP, 2, 0.8);
  // the moving robot: carried parcel, head, arms, motor plate
  const mg = mk("g", {}, g);
  const parcel = solid(mg), rod = mk("path", { class: "nf" }, mg), head = solid(mg), arms = mk("path", { class: "nf" }, mg);
  box(mg, -16, 12, 16, 28, PZ, PZ + 6, 6, 1.4);
  box(g, -60, 17, 60, 23, TOP - 6, TOP, 2, 0.8);
  mk("path", { class: "nf", d: seg(P(0, 20, PZ + 6), P(0, 20, TOP - 6)) }, g);
  const sk = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const ex = spring(REST[0], sk), ey = spring(REST[1], sk), ez = spring(REST[2], sk);
  let last = "", act = -2;

  function draw() {
    const key = [ex.x, ey.x, ez.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const x = ex.x, y = ey.x, z = ez.x;
    const [pr, pi] = rings(x - 4.5, y - 4.5, x + 4.5, y + 4.5, 1, 0.6);
    put(parcel, prism(P, front, pr, pi, z - 10, z - 4));
    rod.setAttribute("d", seg(P(x, y, z - 4), P(x, y, z)));
    const [hr, hi] = rings(x - 4, y - 4, x + 4, y + 4, 2.5, 1);
    put(head, prism(P, front, hr, hi, z, z + 3));
    let d = "";
    [90, 210, 330].forEach((deg) => {
      const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      const sh = [12 * c, 20 + 12 * s, PZ], ef = [x + 4 * c, y + 4 * s, z + 3];
      const el = [(sh[0] + ef[0]) / 2 + 9 * c, (sh[1] + ef[1]) / 2 + 9 * s, (sh[2] + ef[2]) / 2 + 6];
      d += open([P(...sh), P(...el), P(...ef)]);
    });
    arms.setAttribute("d", d);
  }

  const B = register(stage, (dt) => { const a = stepS(ex, dt), b = stepS(ey, dt), c = stepS(ez, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function setActive(a) {
    if (a === act) return;
    act = a;
    const t = a < 0 ? REST : [BX[a], 33, BIN + 14];
    ex.t = t[0]; ey.t = t[1]; ez.t = t[2];
    parcel.sil.classList.toggle("hi", a < 0);
    bins.forEach((s, k) => s.sil.classList.toggle("hi", k === a));
    read.textContent = a < 0 ? "rest" : "picks " + COUNT[a];
    B.wake();
  }
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BIN);
    if (x < -62 || x > 62 || y < -6 || y > 48) return -1;
    return clamp(Math.round(x / 30) + 1, 0, 2);
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { ex.k = ey.k = ez.k = 100 * v; ex.c = ey.c = ez.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "sortingrobot",
  means: "A delta robot over a parcel belt: its head swings a parcel over the sorting bin under the pointer.",
  rules: [1, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[136, 198], [181, 221], [227, 244], null],
  mount,
});
