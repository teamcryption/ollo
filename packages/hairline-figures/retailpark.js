/**
 * Retail park: three big-box stores round a car park, each with a glazed
 * entrance and a canopy facing the bays, a blank sign pylon at the kerb and a
 * few cars parked in marked rows. The pointer picks a store by its roof: the
 * roof lifts off to show the shelving aisles inside, and the stores beside it
 * lift a little, staggered from it. At rest the roofs are down, one bright.
 * The slider is the stagger.
 *
 * The pattern: one of a few, picked on each part's own rest top.
 */
const {
  Cam, fillet, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

// left, back, right: x0, y0, x1, y1, height, entrance face ("x" or "y"), entrance span
const ST = [[0, 46, 32, 100, 14, "x", 62], [0, 0, 46, 38, 18, "y", 24], [54, 0, 100, 30, 15, "y", 66]];
const CARS = [[52, 51], [68, 51], [84, 51], [60, 75], [76, 75], [92, 75]];
const LIFT = 24, FAV = 1;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-6, -6, 0], [106, -6, 0], [106, 106, 0], [-6, 106, 0], [23, 19, 18 + LIFT + 4], [77, 15, 15 + LIFT + 4]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg);
  const front = HL.facing(C);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1, b = 0.9) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const flat = (pts, r = 0.7) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));

  box(g, -6, -6, 106, 106, 0, 2, 8, 2);
  let bays = "";
  for (const [y0, y1] of [[48, 62], [72, 86]]) {
    for (let x = 44; x <= 100; x += 8) bays += seg(P(x, y0, 2), P(x, y1, 2));
    bays += seg(P(44, y1, 2), P(100, y1, 2));
  }
  mk("path", { class: "nf lo", d: bays }, g);

  const stores = [];
  for (const k of [1, 0, 2]) {
    const [x0, y0, x1, y1, h, face, e] = ST[k], grp = mk("g", {}, g);
    box(grp, x0, y0, x1, y1, 2, h, 1.2, 1);
    // the entrance: a glazed panel with a door, under a canopy
    const pane = face === "y"
      ? flat([[e, y1, 2], [e + 16, y1, 2], [e + 16, y1, h - 5], [e, y1, h - 5]]) + seg(P(e + 8, y1, 2), P(e + 8, y1, h - 5))
      : flat([[x1, e, 2], [x1, e + 16, 2], [x1, e + 16, h - 5], [x1, e, h - 5]]) + seg(P(x1, e + 8, 2), P(x1, e + 8, h - 5));
    mk("path", { class: "nf", d: pane }, grp);
    if (face === "y") box(grp, e - 3, y1, e + 19, y1 + 6, h - 4.5, h - 3.2, 1, 0.6);
    else box(grp, x1, e - 3, x1 + 6, e + 19, h - 4.5, h - 3.2, 1, 0.6);
    // the aisles, seen once the roof is off
    let ai = "";
    if (x1 - x0 > y1 - y0) for (let x = x0 + 6; x < x1 - 4; x += 6) ai += seg(P(x, y0 + 4, h), P(x, y1 - 6, h));
    else for (let y = y0 + 6; y < y1 - 4; y += 6) ai += seg(P(x0 + 4, y, h), P(x1 - 6, y, h));
    mk("path", { class: "nf lo", d: ai }, grp);
    stores[k] = { k, x0, y0, x1, y1, h, roof: solid(grp), s: tween(0), last: NaN };
  }
  // the pylon at the kerb, then the cars, far to near
  box(g, 101, 38, 104, 46, 2, 34, 1, 0.8);
  mk("path", { class: "nf lo", d: flat([[104, 39.5, 22], [104, 44.5, 22], [104, 44.5, 32], [104, 39.5, 32]]) }, g);
  for (const [x, y] of CARS.sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    box(g, x - 2.6, y, x + 2.6, y + 10, 2, 4.6, 1.2, 0.6);
    box(g, x - 2.1, y + 2.6, x + 2.1, y + 7.2, 4.6, 6.6, 1, 0.5);
  }

  function draw(st, l) {
    const z = st.h + l;
    put(st.roof, prism(P, front, ...rings(st.x0 - 1.5, st.y0 - 1.5, st.x1 + 1.5, st.y1 + 1.5, 1.6, 1.2), z, z + 2.6));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const st of stores) { const l = tval(st.s, now); if (l !== st.last) { draw(st, l); st.last = l; } if (!tdone(st.s, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    let best = -1, bd = 12;
    for (const st of stores) {
      const [wx, wy] = unproj(C, sx, sy, st.h + 1.3);
      const d = Math.hypot(Math.max(st.x0 - wx, 0, wx - st.x1), Math.max(st.y0 - wy, 0, wy - st.y1));
      if (d < bd) { bd = d; best = st.k; }
    }
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const st of stores) {
      const d = Math.abs(st.k - a);
      tset(st.s, a < 0 ? 0 : d === 0 ? LIFT : d === 1 ? 6 : 2, now, from < 0 ? 0 : Math.abs(st.k - from) * stag);
      st.roof.sil.classList.toggle("hi", st.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "store " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "retailpark",
  means: "Three big-box stores round a car park: the roof of the store under the pointer lifts to show its aisles, its neighbours lift less.",
  rules: [1, 2, 3, 6],
  range: [0, 60, 120],
  tour: [[130, 156], [205, 119], [276, 157], null],
  mount,
});
