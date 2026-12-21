/**
 * Hotel luggage: an open-top cutaway of a hotel's luggage storage room on one
 * slab, two back walls, a two-tier rack along the back wall holding suitcases
 * of different sizes, each with a handle on top and a tag hanging from it,
 * and a big case standing on the floor with its handle up. The pointer picks
 * the case whose resting middle is nearest: it slides out toward the reader,
 * its neighbours on that shelf ease out a little, staggered. At rest one case
 * is half pulled, bright. The slider is the stagger.
 *
 * The pattern: one of many on stepped rows; the pick is the case whose rest
 * centre on screen is nearest the pointer.
 */
const {
  Cam, fit, facing, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RX = 130, RY = 96, WZ = 62, D = 20, OUT = 16, FAV = 8;
const SH = [[3, 30], [33, 62]];
const CASES = [[0, 12, 14, 20], [0, 30, 10, 16], [0, 44, 16, 20], [0, 64, 12, 18], [0, 80, 14, 20], [1, 12, 12, 22], [1, 28, 16, 25], [1, 48, 10, 19], [1, 62, 14, 24], [1, 80, 13, 21]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[0, 0, -4], [RX, 0, -4], [0, RY, -4], [RX, RY, -4], [0, 0, WZ], [RX, 0, WZ], [0, RY, WZ]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1, par = g) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };

  box(0, 0, RX, RY, -4, 0, 6, 2);
  box(0, 0, RX, 5, 0, WZ, 1.5, 0.7);
  box(0, 0, 5, RY, 0, WZ, 1.5, 0.7);
  // a vent grille on the left wall
  mk("path", { class: "nf lo", d: [0, 1, 2, 3].map((k) => seg(P(5, 40, 46 + k * 3), P(5, 60, 46 + k * 3))).join("") }, g);
  // the rack: uprights and two shelf boards along the back wall
  const shelves = SH.map(([z]) => box(6, 7, 104, 7 + D + 2, z - 3, z, 1.5, 0.7));
  const groups = SH.map(() => mk("g", {}, g));
  for (const x of [6, 102]) box(x, 25, x + 2, 29, 0, 62, 0.8, 0.3);
  const cases = CASES.map(([s, x, w, h], k) => {
    const el = solid(groups[s]), det = mk("path", { class: "nf lo" }, el.g);
    return { k, s, x, w, h, z: SH[s][0], el, det, y: tween(k === FAV ? 8 : 0), last: NaN };
  });
  // the big case on the floor with its handle pulled up
  box(112, 66, 126, 90, 0, 32, 3, 1.2);
  mk("path", { class: "nf lo", d: seg(P(112, 72, 32), P(112, 72, 46)) + seg(P(112, 84, 32), P(112, 84, 46)) + seg(P(112, 72, 46), P(112, 84, 46)) + seg(P(119, 90, 4), P(119, 90, 28)) }, g);

  function draw(c, y) {
    if (y === c.last) return;
    c.last = y;
    const y0 = 8 + y, [a, i] = rings(c.x, y0, c.x + c.w, y0 + D, 2.5, 1);
    put(c.el, prism(P, front, a, i, c.z, c.z + c.h));
    const m = c.x + c.w / 2, top = c.z + c.h, yf = y0 + D;
    c.det.setAttribute("d", seg(P(m - 3, y0 + 7, top), P(m - 3, y0 + 7, top + 3)) + seg(P(m + 3, y0 + 7, top), P(m + 3, y0 + 7, top + 3)) + seg(P(m - 3, y0 + 7, top + 3), P(m + 3, y0 + 7, top + 3))
      + seg(P(m, yf, top), P(m, yf, top - 3)) + poly([P(m - 2, yf, top - 3), P(m + 2, yf, top - 3), P(m + 2, yf, top - 8), P(m - 2, yf, top - 8)]) + seg(P(c.x + 1, yf, c.z + c.h / 2 - 1), P(c.x + c.w - 1, yf, c.z + c.h / 2 - 1)));
  }

  let painted = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cases) { draw(c, tval(c.y, now)); if (!tdone(c.y, now)) moving = true; }
    const order = cases.slice().sort((a, b) => a.x + tval(a.y, now) * 1.2 - (b.x + tval(b.y, now) * 1.2));
    const key = order.map((c) => c.k).join();
    if (key !== painted) { painted = key; for (const c of order) groups[c.s].appendChild(c.el.g); }
    return moving;
  });
  bag.add(B.unregister);
  // the upper shelf's group paints after the lower shelf and its cases
  groups[0].after(shelves[1].g);
  shelves[1].g.after(groups[1]);

  const mids = cases.map((c) => P(c.x + c.w / 2, 8 + D, c.z + c.h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.hypot(m[0] - sx, (m[1] - sy) * 1.2); if (d < bd) { bd = d; best = k; } });
    return bd < 26 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cases.forEach((c, k) => {
      const same = a >= 0 && cases[a].s === c.s, d = Math.abs(k - a);
      const y = a < 0 ? (k === FAV ? 8 : 0) : d === 0 ? OUT : same && d === 1 ? 4 : 0;
      tset(c.y, y, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "bag " + String(a + 1).padStart(2, "0");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelluggage",
  means: "A hotel luggage room with tagged cases on a two-tier rack: the case nearest the pointer slides out, its neighbours ease after.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[160, 148], [218, 160], [236, 126], null],
  mount,
});
