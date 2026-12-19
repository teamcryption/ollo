/**
 * Coworking space: two walls of an open floor, three work pods along one
 * wall, a long shared table with laptops and stools across the middle, and
 * a lounge chair by a round table in front. The pointer picks a pod by where
 * it stands: its shell lifts to show the desk inside, and the pods beside it
 * lift a little, staggered from it. At rest all are closed, one bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, facing, fit, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 108, D = 104, H = 46, N = 3, PW = 29, PD = 27, PH = 40, LIFT = 34, FAV = 1, X0 = 6, STEP = 34;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.82);
  fit(C, [[-4, D, -4], [W, -4, -4], [W, D, -4], [X0, 4, PH + LIFT], [X0, 4, PH + LIFT]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 1) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const fy = (y, x0, z0, x1, z1, r = 1, dz = 0) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v + dz)));
  const fx = (x, y0, z0, y1, z1, r = 1, dz = 0) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v + dz)));

  box(g, -4, -4, W, D, -4, 0, 3, 1.4);
  box(g, -4, -4, W, 0, 0, H, 1);
  box(g, -4, -4, 0, D, 0, H, 1);
  // the street wall: three tall windows
  for (const y of [38, 60, 82]) {
    line(g, fx(0, y, 12, y + 17, 40, 1), "");
    line(g, seg(P(0, y + 8.5, 12), P(0, y + 8.5, 40)) + seg(P(0, y, 31), P(0, y + 17, 31)));
  }

  const pods = [];
  for (let k = 0; k < N; k++) {
    const x = X0 + k * STEP, y = 3, grp = mk("g", {}, g);
    box(grp, x, y, x + PW, y + PD, 0, 2, 5, 1.2);
    // the desk inside, its screen, and the stool in front
    box(grp, x + 4, y + 4, x + PW - 4, y + 13, 2, 14, 1);
    box(grp, x + 8, y + 6, x + PW - 8, y + 7.5, 14, 24, 0.6, 0.5);
    cyl(grp, x + PW / 2, y + 20, 4, 2, 9);
    const el = solid(grp), door = line(grp, "", "nf"), lo = line(grp, "");
    pods.push({ k, x, y, el, door, lo, z: tween(0), last: NaN });
  }
  function draw(p, z) {
    if (z === p.last) return;
    p.last = z;
    const { x, y } = p, [r, i] = rings(x, y, x + PW, y + PD, 5, 1.8), f = y + PD, s = x + PW;
    put(p.el, prism(P, front, r, i, 2 + z, PH + z));
    p.door.setAttribute("d", fy(f, x + 6, 4, x + PW - 6, PH - 5, 2, z) + fx(s, y + 6, 16, f - 6, PH - 5, 2, z));
    p.lo.setAttribute("d", fy(f, x + 8.5, 14, x + PW - 8.5, PH - 8, 1, z) + seg(P(x + 9, f, 8 + z), P(x + 9, f, 12 + z)));
  }

  // a tall plant by the windows
  cyl(g, 10, 92, 5, 0, 9);
  line(g, [-9, -4.5, 0, 4.5, 9].map((d, i) => poly([P(10, 92, 9), P(10 - d * 0.5 - 1.5, 92 + d * 0.5 + 1.5, 18), P(10 - d, 92 + d, 27 - Math.abs(i - 2) * 4), P(10 - d * 0.5 + 1.5, 92 + d * 0.5 - 1.5, 18)])).join(""), "");
  // the long table, its laptops and stools
  for (const x of [32, 54, 76, 98]) cyl(g, x, 44, 4, 0, 9);
  box(g, 26, 52, 29, 66, 0, 13, 0.8); box(g, 99, 52, 102, 66, 0, 13, 0.8);
  box(g, 22, 50, 106, 68, 13, 15.5, 2, 1.2);
  for (const x of [30, 52, 74]) { box(g, x, 60, x + 12, 66, 15.5, 16.3, 0.6, 0.6); box(g, x, 59, x + 12, 60, 15.5, 23, 0.4, 0.3); }
  for (const x of [36, 58, 80]) cyl(g, x, 75, 4.2, 0, 9);
  // the lounge: a tub chair and a round table on its rug
  line(g, poly(disc(36, 88, 15, 40).map((q) => P(q.u, q.v, 0))), "nf lo");
  box(g, 22, 80, 27, 100, 0, 15, 2.2); box(g, 27, 80, 42, 84, 0, 11, 1.8); box(g, 27, 84, 42, 96, 0, 7, 1.6); box(g, 27, 96, 42, 100, 0, 11, 1.8);
  cyl(g, 58, 93, 2, 0, 7, 0.8); cyl(g, 58, 93, 8, 7, 8.6, 1.2);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of pods) { draw(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);
  const mids = pods.map((p) => P(p.x + PW / 2, p.y + PD, PH / 2));
  /** The pod whose resting middle is nearest the pointer's x on screen; -1 off the floor. */
  function hit([sx, sy]) {
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return Math.abs(mids[best][0] - sx) < 60 && Math.abs(mids[best][1] - sy) < 90 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    pods.forEach((p, k) => {
      const d = Math.abs(k - a);
      tset(p.z, a < 0 ? 0 : [LIFT, 12, 5][d], now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "desk " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "coworkspace",
  means: "A coworking floor with a long table, a lounge and three pods: the pod under the pointer opens to show its desk.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[185, 135], [228, 157], [275, 180], null],
  mount,
});
