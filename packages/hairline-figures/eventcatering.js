/**
 * Event catering: a marquee cut open at the front, with a hipped canvas roof,
 * a scalloped valance and corner poles, over a draped buffet table holding
 * four chafing trays. The pointer picks a tray by where it stands: its lid
 * lifts to show the food, and the lids beside it lift a little, staggered
 * from it. At rest one lid is raised, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, fit, facing, fillet, hull, open, poly, prism, proj, put, rings, ringAt, rrect, run, solid,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const W = 120, D = 84, H = 44, R = 30, N = 4, FAV = 1, LIFT = 16, TZ = 16;
const TX = [28, 49, 70, 91], TY = 44;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-4, -4, -3], [W + 4, D + 4, -3], [W + 4, -4, -3], [-4, D + 4, -3], [D / 2, D / 2, H + R], [W - D / 2, D / 2, H + R]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (pts, cls = "") => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => 1.2))), class: cls }, g);
  const line = (pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, g);

  box(g, -4, -4, W + 4, D + 4, -3, 0, 4, 1.6);
  // canvas walls, far sides, with panel seams and a window
  face([[0, 0, 0], [W, 0, 0], [W, 0, H], [0, 0, H]]);
  face([[0, 0, 0], [0, D, 0], [0, D, H], [0, 0, H]]);
  for (let x = 24; x < W; x += 24) line([[x, 0, 0], [x, 0, H - 4]]);
  for (let y = 28; y < D; y += 28) line([[0, y, 0], [0, y, H - 4]]);
  face([[0, 34, 14], [0, 56, 14], [0, 56, 32], [0, 34, 32]], "nf lo");
  line([[0, 45, 14], [0, 45, 32]]);
  // hipped roof, far panels, and the valance hanging from the eaves
  const ap = [D / 2, D / 2, H + R], aq = [W - D / 2, D / 2, H + R];
  face([[0, 0, H], [W, 0, H], aq, ap]);
  face([[0, 0, H], ap, [0, D, H]]);
  const scal = (a, b) => { const pts = []; for (let i = 0; i <= 48; i++) { const t = i / 48, s = Math.abs(Math.sin(t * Math.PI * 8)); pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, H - 1 - 4 * s]); } line(pts, "nf"); };
  scal([0, 0], [W, 0]); scal([0, 0], [0, D]);
  // the buffet table, draped to the floor
  box(g, 18, 34, 102, 56, 0, TZ, 2, 1.2);
  line([[18, 56, 3], [102, 56, 3]]);
  const items = TX.map((x, k) => {
    const grp = mk("g", {}, g);
    box(grp, x - 8, TY - 7, x + 8, TY + 7, TZ, TZ + 3, 2, 1);
    const food = [];
    for (const [s, z] of [[6, 0], [4.5, 2], [2, 3.2]]) food.push(...ringAt(P, rrect(x - s, TY - s * 0.8, x + s, TY + s * 0.8, s * 0.6, 4), TZ + 3 + z));
    mk("path", { d: poly(hull(food)), class: "nf lo" }, grp);
    const lid = mk("path", { class: "sil" }, grp), rim = mk("path", { class: "nf lo" }, grp), knob = mk("path", { class: "nf" }, grp);
    return { k, x, lid, rim, knob, z: tween(k === FAV ? LIFT * 0.7 : 0), last: NaN };
  });
  // the front poles and the open front eaves
  box(g, W - 2, -1, W + 1, 2, 0, H, 1, 0.5);
  box(g, -1, D - 2, 2, D + 1, 0, H, 1, 0.5);
  box(g, W - 2, D - 2, W + 1, D + 1, 0, H, 1, 0.5);
  line([[0, D, H], [W, D, H], [W, 0, H]], "nf");
  line([[W, D, H], aq, [W, 0, H]]);
  line([[0, D, H], ap]);

  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    const base = TZ + 3 + lift, x = it.x, pts = [];
    for (let i = 0; i <= 5; i++) {
      const t = (i / 5) * (Math.PI / 2), s = Math.max(0.2, Math.cos(t));
      pts.push(...ringAt(P, rrect(x - 8.5 * s, TY - 7.5 * s, x + 8.5 * s, TY + 7.5 * s, Math.min(3, 7 * s), 5), base + 8 * Math.sin(t)));
    }
    it.lid.setAttribute("d", poly(hull(pts)));
    const ring = rrect(x - 8.5, TY - 7.5, x + 8.5, TY + 7.5, 3, 5);
    it.rim.setAttribute("d", open(ringAt(P, run(ring, front), base + 1.2)));
    const kn = rrect(x - 2.5, TY - 1.5, x + 2.5, TY + 1.5, 1.2, 3);
    it.knob.setAttribute("d", poly(hull(ringAt(P, kn, base + 8).concat(ringAt(P, kn, base + 10.5)))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, TY, TZ + 6));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 13 && Math.abs(mids[best][1] - sy) < 34 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const d = Math.abs(k - a), z = a < 0 ? (k === FAV ? LIFT * 0.7 : 0) : d === 0 ? LIFT : d === 1 ? 5 : 0;
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.lid.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "tray " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "eventcatering",
  means: "A marquee over a buffet table of four chafing trays: the lid under the pointer lifts to show the food, its neighbours a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[158, 135], [210, 161], [235, 174], null],
  mount,
});
