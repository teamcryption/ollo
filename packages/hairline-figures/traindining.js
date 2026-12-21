/**
 * Dining car: a railway carriage cut open along its length, on two bogies
 * over the rails. A window wall runs behind four bays, each a table against
 * the window between two high-backed benches, with a table lamp. The pointer
 * picks a table by where it is along the car: its leaf slides out and its lamp rises, the
 * lamps beside it rise a little, staggered from it. At rest one lamp is lit.
 * The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is on a fixed plane
 * through the table tops, nearest bay along x.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, X1 = 132, Y1 = 40, TZ = 18, BAY = 31, XC0 = 19;
const REST = [3, 5, 4, 3], FAV = 1, LIFT = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, -8], [X1, Y1, -8], [X1, 0, 44], [0, Y1, -8], [0, 0, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => {
    const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };

  // rails, then the wheels, then the floor over them
  mk("path", { class: "nf lo", d: seg(P(-10, 8, -7), P(X1 + 10, 8, -7)) + seg(P(-10, 32, -7), P(X1 + 10, 32, -7)) }, g);
  const wheel = (x) => { const pts = []; for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2; pts.push(P(x + 4.5 * Math.cos(a), Y1 - 2, -2 + 4.5 * Math.sin(a))); } return poly(pts); };
  mk("path", { d: [18, 31, 101, 114].map(wheel).join("") }, g);
  box(0, 0, X1, Y1, 0, 4, 3, 1.2);

  // the window wall and the far end wall
  const wall = box(0, 0, X1, 3, 4, 42, 1.5, 0.7);
  let wins = "";
  for (let k = 0; k < N; k++) {
    const xc = XC0 + k * BAY;
    wins += poly(rrect(xc - 9, 20, xc + 9, 34, 3, 4).map((s) => P(s.u, 3, s.v)));
  }
  mk("path", { class: "nf lo", d: wins }, wall.g);
  box(0, 0, 3, Y1, 4, 42, 1.5, 0.7);

  // the bays: bench, table, lamp, bench
  const lamps = [];
  for (let k = 0; k < N; k++) {
    const xc = XC0 + k * BAY;
    box(xc - 13, 4, xc - 7, 26, 4, 11); box(xc - 13, 4, xc - 11, 26, 11, 24, 1, 0.5);
    box(xc - 1.2, 12, xc + 1.2, 15, 4, TZ - 1, 0.8, 0.3);
    const top = solid(g);
    box(xc - 2, 5, xc + 2, 9, TZ, TZ + 0.8, 2, 0.6);
    const grp = mk("g", {}, g);
    lamps.push({ k, xc, top, stem: mk("path", { class: "nf" }, grp), sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), z: tween(REST[k]), last: NaN });
    box(xc + 7, 4, xc + 13, 26, 4, 11); box(xc + 11, 4, xc + 13, 26, 11, 24, 1, 0.5);
  }
  // the low side wall nearest us
  box(3, Y1 - 3, X1, Y1, 4, 10, 1.5, 0.6);

  function draw(l, h) {
    if (h === l.last) return;
    l.last = h;
    const [tr, ti] = rings(l.xc - 5.5, 3, l.xc + 5.5, 24 + ((h - 3) * 10) / (LIFT - 3), 1.5, 0.6);
    put(l.top, prism(P, front, tr, ti, TZ - 1, TZ));
    const zb = TZ + 0.8 + h, foot = rrect(l.xc - 3.4, 3.6, l.xc + 3.4, 10.4, 3.4, 8), top = rrect(l.xc - 1.4, 5.6, l.xc + 1.4, 8.4, 1.4, 6);
    l.stem.setAttribute("d", seg(P(l.xc, 7, TZ + 0.8), P(l.xc, 7, zb)));
    l.sil.setAttribute("d", poly(hull(ringAt(P, foot, zb).concat(ringAt(P, top, zb + 4.5)))));
    l.cr.setAttribute("d", open(ringAt(P, foot, zb + 0.6).filter((_, i, a) => front(foot[i]))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    lamps.forEach((l) => { draw(l, tval(l.z, now)); if (!tdone(l.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TZ);
    if (x < -2 || x > X1 + 2 || y < -2 || y > Y1 + 2) return -1;
    return clamp(Math.round((x - XC0) / BAY), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    lamps.forEach((l, k) => {
      const h = a < 0 ? REST[k] : k === a ? LIFT : clamp(7 - 2 * Math.abs(k - a), 3, 7);
      tset(l.z, h, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      l.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "table " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "traindining",
  means: "A dining car cut open: the table under the pointer slides out and its lamp rises and lights; tables beside it follow a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 120], [200, 140], [250, 160], null],
  mount,
});
