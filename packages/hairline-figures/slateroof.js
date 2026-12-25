/**
 * Slate roofing: a gabled house, two windows and a door on its end, its
 * front roof slope stripped to the battens. Slates are laid in overlapping
 * courses from the eave up, each course a band of slates whose joints break
 * on the one below. The pointer picks a course up the slope: every course
 * to it slides down into place, the ones above lift away, staggered from it.
 * At rest four courses are on, the top one bright. The slider is the stagger.
 */
const {
  Cam, clamp, fillet, fit, poly, prism, proj, rings, facing, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 56, Lh = 78, WZ = 26, RZ = 56, RX = W / 2, EX = W + 5, EZ = WZ - 4.4, Y0 = -3, Y1 = Lh + 3;
const NC = 7, GAUGE = 0.13, LEN = 0.21, SW = 9.6, REST = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-5, Y0, 0], [EX, Y1, 0], [EX, Y0, 0], [-5, Y1, 0], [RX, Y0, RZ], [RX, Y1, RZ]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const pl = (pts, r = 1.2) => poly(fillet(pts.map((p) => P(...p)), pts.map(() => r)));
  // a point on the front slope: s from eave (0) to ridge (1), lifted off it by h
  const S = (s, y, h = 0) => [EX + (RX - EX) * s + h * 0.67, y, EZ + (RZ - EZ) * s + h * 0.74];

  // walls, the back slope, the gable end with its windows and door, the front slope's deck
  { const [r, i] = rings(0, 0, W, Lh, 1.5, 0.8); put(solid(g), prism(P, front, r, i, 0, WZ)); }
  mk("path", { class: "sil", d: pl([[RX, Y0, RZ], [RX, Y1, RZ], [-5, Y1, EZ], [-5, Y0, EZ]]) }, g);
  mk("path", { class: "sil", d: pl([[0, Lh, WZ - 0.6], [W, Lh, WZ - 0.6], [RX, Lh, RZ - 3]], 1.5) }, g);
  const win = (x0, x1, z0, z1) => pl([[x0, Lh, z0], [x1, Lh, z0], [x1, Lh, z1], [x0, Lh, z1]], 1);
  mk("path", { class: "nf lo", d: win(6, 16, 12, 21) + win(40, 50, 12, 21) + win(23, 33, 0.2, 18) + win(21, 35, WZ + 4, WZ + 11) }, g);
  mk("path", { class: "sil", d: pl([S(0, Y0), S(1, Y0), S(1, Y1), S(0, Y1)]) }, g);
  // the battens, one for each course
  const bat = [];
  for (let k = 0; k <= NC; k++) bat.push(seg(P(...S(k * GAUGE + 0.04, Y0 + 1, 0.4)), P(...S(k * GAUGE + 0.04, Y1 - 1, 0.4))));
  mk("path", { class: "nf lo", d: bat.join("") }, g);
  mk("path", { class: "nf lo", d: seg(P(...S(0, Y1, -1.6)), P(...S(1, Y1, -1.6))) }, g);

  const courses = [];
  for (let k = 0; k < NC; k++) {
    const grp = mk("g", {}, g);
    courses.push({ k, top: k * GAUGE + LEN, sil: mk("path", { class: "sil" }, grp), jn: mk("path", { class: "nf lo" }, grp), t: tween(k < REST ? 1 : 0), last: NaN });
  }
  function draw(c, t) {
    if (t === c.last) return;
    c.last = t;
    if (t < 0.03) { c.sil.setAttribute("d", ""); c.jn.setAttribute("d", ""); return; }
    const s1 = Math.min(c.top, 1), s0 = s1 - (s1 - c.k * GAUGE) * t, h = 0.8 + c.k * 0.05;
    c.sil.setAttribute("d", pl([S(s0, Y0, h), S(s1, Y0, h), S(s1, Y1, h), S(s0, Y1, h)], 1));
    const j = [];
    for (let y = Y0 + (c.k % 2 ? SW / 2 : SW); y < Y1 - 1; y += SW) j.push(seg(P(...S(s0, y, h)), P(...S(s1, y, h))));
    c.jn.setAttribute("d", j.join(""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    courses.forEach((c) => { draw(c, tval(c.t, now)); if (!tdone(c.t, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer against each course's resting middle line on the slope
  const lines = courses.map((c) => [P(...S(c.k * GAUGE + GAUGE / 2, Y0)), P(...S(c.k * GAUGE + GAUGE / 2, Y1))]);
  function hit([sx, sy]) {
    let best = -1, bd = 12;
    lines.forEach(([a, b], k) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], u = clamp(((sx - a[0]) * dx + (sy - a[1]) * dy) / (dx * dx + dy * dy), -0.05, 1.05);
      const d = Math.hypot(sx - a[0] - u * dx, sy - a[1] - u * dy);
      if (u > -0.04 && u < 1.04 && d < bd) { bd = d; best = k; }
    });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), top = a < 0 ? REST - 1 : a;
    act = a;
    courses.forEach((c, k) => {
      tset(c.t, k <= top ? 1 : 0, now, Math.abs(k - top) * stag);
      c.sil.classList.toggle("hi", k === top);
    });
    read.textContent = a < 0 ? "rest" : (a + 1) + " of " + NC;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "slateroof",
  means: "A roof being slated: overlapping courses slide down into place up to the course under the pointer.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[248, 187], [233, 163], [214, 126], null],
  mount,
});
