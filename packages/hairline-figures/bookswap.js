/**
 * Book swap box: a little house-shaped box with a gable roof on a post, set
 * in a round paving pad; two shelves of books behind a hinged glass door. The
 * pointer over the box swings the door wide and pulls out the book nearest
 * it, bright. At rest the door stands ajar, its frame bright. The slider is
 * how far a book comes out.
 *
 * The pattern: one of many on a face plane; the pick is the book whose
 * resting middle is nearest the pointer on screen.
 */
const { Cam, facing, fit, hull, open, poly, prism, proj, rings, tdone, tset, tval, tween, disposer, mk, place, pointer, put, register, solid } = HL;

const X0 = -24, X1 = 24, Y0 = -14, Y1 = 14, ZB = 34, ZT = 70, ZR = 84, HW = 44;
const SH = [[38, [[-20, 4, 12], [-15, 5, 10], [-9, 3, 13], [-5, 6, 11], [2, 4, 12], [7, 5, 9], [13, 6, 12]]],
            [54, [[-20, 6, 11], [-13, 4, 13], [-8, 5, 10], [-2, 3, 12], [2, 6, 13], [9, 4, 10], [14, 5, 12]]]];
const BOOKS = SH.flatMap(([z, row]) => row.map(([x, w, h]) => ({ x, w, h, z })));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let out = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-22, -22, -3], [22, 22, -3], [X0 - 4, Y0 - 4, ZR], [X1 + 4, Y1 + HW, ZT], [X0 - 4, Y1 + HW, ZT]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };

  box(solid(g), -22, -22, 22, 22, -3, 0, 20, 1.6);
  box(solid(g), -3, -3, 3, 3, 0, ZB, 2, 0.8);
  box(solid(g), X0, Y0, X1, Y1, ZB, ZT, 2, 1);
  // the opening on the front face and its shelf edge
  const F = (x, z) => P(x, Y1, z);
  mk("path", { class: "lo", d: poly([F(-21, 37), F(21, 37), F(21, 68), F(-21, 68)]) }, g);
  mk("path", { class: "nf lo", d: open([F(-21, 53), F(21, 53)]) }, g);
  // the roof: a gable along x
  const rf = [[-28, Y0 - 4, ZT], [28, Y0 - 4, ZT], [-28, 0, ZR], [28, 0, ZR], [-28, Y1 + 4, ZT], [28, Y1 + 4, ZT]].map((p) => P(...p));
  const roof = solid(g);
  roof.sil.setAttribute("d", poly(hull(rf)));
  roof.cr.setAttribute("d", open([rf[2], rf[3], rf[5]]) + open([rf[4], rf[5]]));

  const books = BOOKS.map((b) => ({ ...b, el: solid(g), tw: tween(0), last: NaN }));
  const door = mk("g", {}, g), dSil = mk("path", { class: "nf sil" }, door), dIn = mk("path", { class: "nf lo" }, door), knob = mk("circle", { class: "dot m", r: 1.6 }, door);
  const ang = tween(28);
  let lastA = NaN;

  function drawBook(b, v) {
    if (v === b.last) return;
    b.last = v;
    box(b.el, b.x, Y1 - 7 + v * out, b.x + b.w, Y1 + v * out, b.z, b.z + b.h, 0.8, 0.4);
  }
  function drawDoor(a) {
    if (a === lastA) return;
    lastA = a;
    const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180);
    const Q = (u, z) => P(X0 + 1 + u * c, Y1 + u * s, z);
    dSil.setAttribute("d", poly([Q(0, 36), Q(HW, 36), Q(HW, 69), Q(0, 69)]));
    dIn.setAttribute("d", poly([Q(3, 39), Q(HW - 3, 39), Q(HW - 3, 66), Q(3, 66)]) + open([Q(10, 46), Q(20, 60)]));
    place(knob, Q(HW - 5, 52));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(ang, now);
    drawDoor(tval(ang, now));
    for (const b of books) { drawBook(b, tval(b.tw, now)); if (!tdone(b.tw, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = books.map((b) => P(b.x + b.w / 2, Y1, b.z + b.h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, m[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd < 26 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    tset(ang, a < 0 ? 28 : 112, now, 0);
    books.forEach((b, k) => { tset(b.tw, k === a ? 1 : 0, now, 0); b.el.sil.classList.toggle("hi", k === a); });
    dSil.classList.toggle("hi", a < 0);
    if (a >= 0) g.insertBefore(books[a].el.g, door);
    read.textContent = a < 0 ? "rest" : "book " + String(a + 1).padStart(2, "0");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { out = v; books.forEach((b) => { b.last = NaN; }); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "bookswap",
  means: "A little book swap box on a post: the glass door swings wide and the book nearest the pointer slides out.",
  rules: [1, 4, 5, 8],
  range: [3, 8, 12],
  tour: [[248, 120], [260, 136], [276, 150], null],
  mount,
});
