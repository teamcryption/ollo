/**
 * Fine dining: a clothed table laid for two, a chair at either end, three
 * plates down its length under silver cloches, a glass by each place. The
 * pointer picks a course by where it stands along the table: that cloche lifts
 * off its plate to show the dish, and its neighbours lift a little, later. At
 * rest the middle course is half raised, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the nearest
 * cloche's rest centre on screen, which never moves.
 */
const {
  Cam, circ, fillet, fit, facing, hull, poly, prism, proj, rings, ringAt, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, TX = 84, TY = 44, ZT = 26, DR = 9, PR = 11, LIFT = 28, FAV = 1, XS = [20, 42, 64];
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-30, -8, 0], [TX + 30, TY + 8, 0], [-30, TY + 8, 0], [TX + 30, -8, 0], [XS[0], TY / 2, ZT + DR + LIFT + 6], [XS[2], TY / 2, ZT + DR + LIFT + 6]], 200, 170);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const flat = (pts, r = 1) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  box(g, -30, -8, TX + 30, TY + 8, 0, 1.5, 8, 2);
  // a chair: legs, seat, and its back on the side away from the table
  const chair = (cx, side) => {
    const cg = mk("g", {}, g), bx = cx + side * 9;
    const back = () => { mk("path", { class: "sil", d: flat([[bx, TY / 2 - 9, 16], [bx, TY / 2 + 9, 16], [bx + side * 1.5, TY / 2 + 8, 38], [bx + side * 1.5, TY / 2 - 8, 38]], 2.5) }, cg); };
    if (side < 0) back();
    let legs = "";
    for (const [dx, dy] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) legs += seg(P(cx + dx, TY / 2 + dy, 1.5), P(cx + dx, TY / 2 + dy, 14));
    mk("path", { class: "nf sil", d: legs }, cg);
    box(cg, cx - 9, TY / 2 - 9, cx + 9, TY / 2 + 9, 14, 17, 3, 1.2);
    if (side > 0) back();
  };
  chair(-16, -1);
  let legs = "";
  for (const [x, y] of [[4, 4], [TX - 4, 4], [4, TY - 4], [TX - 4, TY - 4]]) legs += seg(P(x, y, 1.5), P(x, y, ZT - 9));
  mk("path", { class: "nf sil", d: legs }, g);
  box(g, -1.5, -1.5, TX + 1.5, TY + 1.5, ZT - 9, ZT, 2.5, 1.6);
  // glasses: a foot, a stem and a bowl, one by each place
  const glass = (x, y) => {
    const pts = ringAt(P, disc(x, y, 3.2, 20), ZT + 9).concat(ringAt(P, disc(x, y, 2.6, 20), ZT + 15), ringAt(P, disc(x, y, 1.6, 12), ZT + 6.5));
    mk("path", { d: poly(ringAt(P, disc(x, y, 2.6, 20), ZT)) + seg(P(x, y, ZT), P(x, y, ZT + 6.5)), class: "nf lo" }, g);
    mk("path", { d: poly(hull(pts)) }, g);
  };
  glass(XS[0] + 2, 7);

  const items = [];
  for (let k = 0; k < N; k++) {
    const x = XS[k], y = TY / 2, grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, disc(x, y, PR), disc(x, y, PR - 3), ZT, ZT + 1.4));
    const mound = [];
    for (const [r, z] of [[6.5, 0], [5, 2.5], [2.5, 4]]) mound.push(...ringAt(P, disc(x + 1, y - 1, r, 18), ZT + 1.4 + z));
    mk("path", { d: poly(hull(mound)), class: "nf" }, grp);
    const dome = mk("path", { class: "sil" }, grp), rim = mk("path", { class: "nf lo" }, grp), knob = mk("path", { class: "nf" }, grp);
    items.push({ k, x, y, dome, rim, knob, z: tween(k === FAV ? LIFT * 0.6 : 0), last: NaN });
  }
  glass(XS[2] - 2, TY - 7);
  chair(TX + 16, 1);

  function draw(it, lift) {
    if (lift === it.last) return;
    it.last = lift;
    const base = ZT + 1.6 + lift, pts = [];
    for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(it.x, it.y, DR * Math.cos(t), 28), base + DR * 0.95 * Math.sin(t))); }
    it.dome.setAttribute("d", poly(hull(pts)));
    it.rim.setAttribute("d", poly(ringAt(P, disc(it.x, it.y, DR, 36), base + 1.2)));
    const top = base + DR * 0.95;
    it.knob.setAttribute("d", poly(hull(ringAt(P, disc(it.x, it.y, 1.8, 14), top).concat(ringAt(P, disc(it.x, it.y, 2.4, 14), top + 3)))));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.z, now)); if (!tdone(it.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = items.map((it) => P(it.x, it.y, ZT + DR / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 32 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), z = a < 0 ? (k === FAV ? LIFT * 0.6 : 0) : dd === 0 ? LIFT : dd === 1 ? 9 : 0;
      tset(it.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      it.dome.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "course " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "finedining",
  means: "A table laid for two with three cloches: the cloche under the pointer lifts to show its course, its neighbours a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[168, 122], [200, 138], [232, 154], null],
  mount,
});
