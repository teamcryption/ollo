/**
 * Breakfast buffet: a buffet counter with a tray rail along its front,
 * three cereal tubes on a stand at the left, three chafing dishes with domed
 * lids in the middle, and a toaster and two juice jugs at the right. The
 * pointer picks a dish by where it stands: its lid lifts off, the lids beside
 * it rise a little, staggered from it. At rest one lid is raised, bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, FAV = 1, LIFT = 18, TZ = 33, DY0 = 10, DY1 = 36;
const DX = (k) => 50 + k * 30;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-6, -6, -4], [186, -6, -4], [-6, 62, -4], [186, 62, -4], [3, 4, 68], [DX(0), DY0, TZ + 12 + LIFT]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1, par = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const tube = (x, y, r0, r1, z0, z1, cls) => mk("path", { d: poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), class: cls || "" }, g);
  const lo = (d) => mk("path", { d, class: "nf lo" }, g);

  box(-6, -6, 186, 62, -4, 0, 8, 2);
  box(3, 2, 177, 42, 0, 30, 2, 1);
  lo(seg(P(4, 42, 6), P(176, 42, 6)) + seg(P(60, 42, 7), P(60, 42, 29)) + seg(P(120, 42, 7), P(120, 42, 29)));
  box(0, 0, 180, 44, 30, TZ, 2, 1);
  box(0, 46, 180, 52, 25, 26.6, 2, 1);
  lo(seg(P(10, 44, 26), P(10, 46, 26)) + seg(P(170, 44, 26), P(170, 46, 26)));

  // cereal tubes on their stand, each filled to its own level
  box(3, 4, 41, 20, TZ, 40, 2, 1);
  [[10, 52], [22, 46], [34, 56]].forEach(([x, lvl]) => {
    tube(x, 12, 5, 5, 40, 64);
    lo(open(ringAt(P, run(disc(x, 12, 5), front), lvl)));
    tube(x, 12, 5.6, 4.6, 64, 67.5);
    tube(x, 15, 1.6, 1.6, 41, 44, "nf");
  });

  const dishes = [];
  for (let k = 0; k < N; k++) {
    const x0 = DX(k), grp = mk("g", {}, g);
    box(x0, DY0, x0 + 26, DY1, TZ, TZ + 7, 3, 1, grp);
    box(x0 - 2, DY0 + 10, x0, DY0 + 16, TZ + 4, TZ + 6, 0.8, 0.3, grp);
    const lid = solid(grp), knob = mk("path", { class: "nf" }, grp);
    dishes.push({ k, x0, lid, knob, z: tween(k === FAV ? 10 : 0), last: NaN });
  }
  // the toaster, its slots and lever; then the two juice jugs
  box(142, 4, 174, 18, TZ, 46, 4, 1.4);
  lo(poly(ringAt(P, rrect(147, 8, 169, 10, 1, 4), 46)) + poly(ringAt(P, rrect(147, 12, 169, 14, 1, 4), 46)));
  box(174, 9, 176, 13, 40, 43, 0.8, 0.3);
  [[148, 32], [164, 32]].forEach(([x, y]) => {
    tube(x, y, 5.5, 4.2, TZ, TZ + 17);
    lo(open(ringAt(P, run(disc(x, y, 5.2), front), TZ + 10)));
    mk("path", { d: open([P(x + 4.6, y, TZ + 14), P(x + 8.5, y, TZ + 13), P(x + 8.5, y, TZ + 6), P(x + 5.2, y, TZ + 4)]), class: "nf" }, g);
  });

  function draw(dsh, z) {
    if (z === dsh.last) return;
    dsh.last = z;
    const x0 = dsh.x0, b = TZ + 7 + z, yo = -z * 0.15;
    const foot = rrect(x0 + 0.5, DY0 + 0.5 + yo, x0 + 25.5, DY1 - 0.5 + yo, 4, 6), top = rrect(x0 + 5, DY0 + 5 + yo, x0 + 21, DY1 - 5 + yo, 3, 6);
    const inner = rrect(x0 + 6.2, DY0 + 6.2 + yo, x0 + 19.8, DY1 - 6.2 + yo, 2, 6);
    put(dsh.lid, { sil: poly(hull(ringAt(P, foot, b).concat(ringAt(P, top, b + 6)))), crease: open(ringAt(P, run(inner, front), b + 6)) });
    const kr = rrect(x0 + 10, DY0 + 11 + yo, x0 + 16, DY1 - 11 + yo, 1.5, 4);
    dsh.knob.setAttribute("d", poly(hull(ringAt(P, kr, b + 6).concat(ringAt(P, kr, b + 8.5)))));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const d of dishes) { draw(d, tval(d.z, now)); if (!tdone(d.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = dishes.map((d) => P(d.x0 + 13, (DY0 + DY1) / 2, TZ + 10));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 20 && Math.abs(mids[best][1] - sy) < 40 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    dishes.forEach((d, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? (k === FAV ? 10 : 0) : dd === 0 ? LIFT : dd === 1 ? 4 : 0;
      tset(d.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      d.lid.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "dish " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelbreakfast",
  means: "A hotel breakfast buffet with cereal tubes, toaster and jugs: the chafing dish under the pointer lifts its lid.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[173, 121], [210, 140], [247, 158], null],
  mount,
});
