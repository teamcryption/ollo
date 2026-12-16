/**
 * Brownstone row: three narrow houses under one heavy bracketed cornice, each
 * with a raised basement, a stone stoop climbing to the parlour floor and a
 * full-height bay beside the door. The pointer picks a house: it steps out of
 * the row toward the street as its front door swings wide over the stoop, and
 * the neighbours follow less, staggered from it. At rest the middle house
 * stands a little proud with its door open, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is the nearest resting
 * door by screen x, which never moves.
 */
const {
  Cam, facing, fillet, fit, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, W = 37, L = N * W, D = 32, BASE = 15, TOP = 86, FAV = 1, REST = [0, 0.72, 0.1], OPEN = 104, OUT = 17, STEPS = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.87);
  fit(C, [[-4, D + 45, -3], [L + 5, -3, -3], [L + 5, D + 45, -3], [0, 0, TOP + 6], [L, 0, TOP + 6]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1, b = 0.7) => {
    const s = solid(to), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const face = (to, pts, cls = "", r = 0.8) => mk("path", { class: cls, d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => r * 2), 3)) }, to);
  const onY = (to, y, x0, z0, x1, z1, cls) => face(to, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls);
  const onX = (to, x, y0, z0, y1, z1, cls) => face(to, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((p) => P(...p))) }, to);
  // a sash window: the opening, its meeting rail and a sill
  const sash = (to, y, x0, z0, x1, z1) => {
    onY(to, y, x0, z0, x1, z1);
    line(to, [[x0, y, (z0 + z1) / 2], [x1, y, (z0 + z1) / 2]]);
    box(to, x0 - 1, y, x1 + 1, y + 1.4, z0 - 1.6, z0, 0.4, 0.3);
  };

  box(g, -4, -3, L + 5, D + 45, -3, 0, 3, 1.4);
  const doors = [];

  for (let k = 0; k < N; k++) {
    const x0 = k * W, h = mk("g", {}, g), bx = x0 + 2.5, bw = 16, by = D + 6, dx = x0 + 21, dw = 11;
    // the house itself; the string courses run round its side, over a few sashes
    box(h, x0, 0, x0 + W, D, 0, TOP - 8, 0.8);
    for (const z of [BASE, 40, 60]) line(h, [[x0 + W, D, z], [x0 + W, 1, z]]);
    if (k === N - 1) for (const [a, b] of [[22, 35], [45, 56], [64, 74]]) for (const y of [5, 17]) onX(h, L, y, a, y + 7, b, "");
    // windows over the door, then the door's surround, hood and dark hall
    for (const [a, b] of [[47, 57], [64, 74]]) sash(h, D, dx + 1, a, dx + dw - 1, b);
    onY(h, D, dx - 1.6, BASE, dx + dw + 1.6, 38.5);
    onY(h, D, dx, BASE, dx + dw, 36);
    line(h, [[dx + 3, D, 36], [dx + 3, D, BASE + 1.6], [dx + dw, D, BASE + 1.6]]);
    box(h, dx - 2.6, D, dx + dw + 2.6, D + 4, 38.5, 41.5, 0.8, 0.6);
    // the bay, from the area to the cornice
    box(h, bx, D - 1, bx + bw, by, 0, TOP - 9, 2.2, 1);
    for (const z of [BASE, 40, 60]) line(h, [[bx + 1, by, z], [bx + bw - 1, by, z]]);
    for (const [a, b] of [[3.5, 11], [21, 35], [45, 56], [64.5, 74]]) {
      sash(h, by, bx + 3, a, bx + bw - 3, b);
      onX(h, bx + bw, D + 1, a, by - 1.6, b, "");
    }
    // the stoop: a landing and steps, cheeks and rails either side
    const y1 = D + 10, run = 3.4, rise = BASE / (STEPS + 1), sx0 = dx - 2, sx1 = dx + dw + 2;
    for (let i = 0; i <= STEPS; i++) box(h, sx0, D, sx1, y1 + (STEPS - i) * run, i * rise, (i + 1) * rise, 0.5, 0.5);
    const door = mk("g", {}, h), leaf = mk("path", { class: "sil" }, door), panes = mk("path", { class: "nf lo" }, door), knob = mk("path", { class: "nf" }, door);
    const yE = y1 + STEPS * run - 1;
    for (const x of [sx0 + 0.8, sx1 - 0.8]) {
      line(h, [[x, y1, BASE + 9], [x, yE, 11.5]], "nf sil");
      if (x > dx) line(h, [[x, D + 1, BASE + 9], [x, y1, BASE + 9]], "nf sil");
      for (let i = 0; i < 3; i++) line(h, [[x, y1 + (i + 0.5) * run * 1.6, BASE + 9 - (i + 0.5) * 3.9], [x, y1 + (i + 0.5) * run * 1.6, BASE - (i + 0.5) * 4]]);
      box(h, x - 1.2, yE - 1.2, x + 1.2, yE + 1.2, 1, 13, 0.6, 0.4);
    }
    // the cornice on its brackets
    box(h, x0, 0, x0 + W, D + 1.4, TOP - 9, TOP - 6, 0.6, 0.5);
    for (const u of [2, 8.6, 15.2, 21.8, 28.4, 35]) box(h, x0 + u - 1.1, D, x0 + u + 1.1, D + 6, TOP - 6, TOP, 0.5, 0.4);
    box(h, x0, -1, x0 + W, D + 8.5, TOP, TOP + 3.4, 0.8, 0.8);
    box(h, x0 + 1, 1, x0 + W - 1, D + 4, TOP + 3.4, TOP + 5.4, 0.8, 1.8);
    doors.push({ k, h, hx: dx, dw, sx: P(dx + dw / 2, D, 26)[0], leaf, panes, knob, t: tween(REST[k]), last: NaN });
  }

  function draw(d, a) {
    if (a === d.last) return;
    d.last = a;
    const t = OPEN * Math.min(1, a), c = Math.cos(rad(t)), s = Math.sin(rad(t)), o = P(0, 0, 0), e = P(0, OUT * a * a, 0), q = (u, z) => P(d.hx + u * d.dw * c, D + u * d.dw * s + 0.2, z);
    const pane = (u0, z0, u1, z1) => poly(fillet([q(u0, z0), q(u1, z0), q(u1, z1), q(u0, z1)], [1, 1, 1, 1], 2));
    d.h.setAttribute("transform", `translate(${(e[0] - o[0]).toFixed(2)} ${(e[1] - o[1]).toFixed(2)})`);
    d.leaf.setAttribute("d", pane(0, BASE + 0.4, 1, 35.6));
    d.panes.setAttribute("d", pane(0.18, 26, 0.82, 33.5) + pane(0.18, 18, 0.82, 23.6));
    d.knob.setAttribute("d", seg(q(0.88, 23.6), q(0.88, 26)));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const d of doors) { draw(d, tval(d.t, now)); if (!tdone(d.t, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function pick(a) {
    if (a === act) return;
    const now = performance.now(), from = a < 0 ? act : a;
    act = a;
    for (const d of doors) {
      tset(d.t, a < 0 ? REST[d.k] : [1, 0.55, 0.2][Math.abs(d.k - a)], now, from < 0 ? 0 : Math.abs(d.k - from) * stag);
      d.leaf.classList.toggle("hi", d.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : OPEN + "°";
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: (p) => pick(doors.reduce((b, d) => (Math.abs(d.sx - p[0]) < Math.abs(doors[b].sx - p[0]) ? d.k : b), 0)),
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "brownstone",
  means: "A row of three brownstones: the house under the pointer steps out to the street as its front door swings open over the stoop.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[130, 150], [205, 185], [280, 220], null],
  mount,
});
