/**
 * Electric truck: a box lorry parked under a charging gantry, two posts and
 * a beam over the roof, the charger cabinet at the near post and a battery
 * pack slung between the wheels. The pointer's place along the truck slides
 * the gantry's charging head there and drops its cable to the roof; the
 * battery cells light up to that point and the read-out is the charge. At
 * rest the head is parked mid-roof and the cabinet's screen is bright.
 *
 * The pattern: one part following where the pointer stands (spring).
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 74, W = 30, BZ = 52, GZ = 70, NC = 9, REST = 0.55;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-16, -10, 0], [124, W + 12, 0], [124, -10, 0], [-16, W + 12, 0], [-10, W / 2, GZ + 4], [114, W / 2, GZ + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (parent, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(parent), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const wheel = (cx, y, r) => { const pts = []; for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(cx + r * Math.cos(t), y, 8 + r * Math.sin(t))); } return poly(pts); };

  // the bay: a slab with parking lines, the far post
  block(g, -16, -10, 124, W + 12, 6, 2, -3, 0);
  mk("path", { class: "nf lo", d: seg(P(-8, -4, 0), P(112, -4, 0)) + seg(P(-8, W + 5, 0), P(112, W + 5, 0)) }, g);
  block(g, -13, W / 2 - 4, -6, W / 2 + 4, 2, 0.8, 0, GZ);
  for (const cx of [16, 32, 92]) mk("path", { d: wheel(cx, 0, 8), class: "lo" }, g);

  // the truck: chassis, box body with a roller door line, cab with windscreen
  block(g, 2, 2, L + 30, W - 2, 3, 1.2, 6, 11);
  const box = block(g, 0, 0, L, W, 4, 1.6, 11, BZ);
  mk("path", { class: "nf lo", d: seg(P(L, 5, 15), P(L, W - 5, 15)) + seg(P(L, 5, BZ - 4), P(L, W - 5, BZ - 4)) + seg(P(4, W, 16), P(L - 4, W, 16)) }, box.g);
  const cab = block(g, L + 4, 1, L + 30, W - 1, 7, 1.8, 11, 44);
  mk("path", { class: "nf lo", d: poly([P(L + 30, 5, 28), P(L + 30, W - 5, 28), P(L + 30, W - 5, 39), P(L + 30, 5, 39)]) + poly([P(L + 10, W - 1, 27), P(L + 24, W - 1, 27), P(L + 24, W - 1, 38), P(L + 10, W - 1, 38)]) }, cab.g);
  // battery pack between the wheels, its cells as dots
  block(g, 42, 4, 80, W, 2, 0.8, 4, 11);
  const cells = [];
  for (let i = 0; i < NC; i++) { const c = mk("circle", { r: 1.6, class: "dot off" }, g); const [sx, sy] = P(45 + i * 4, W, 7.5); c.setAttribute("cx", sx); c.setAttribute("cy", sy); cells.push(c); }
  for (const cx of [16, 32, 92]) { mk("path", { d: wheel(cx, W, 8), class: "sil" }, g); mk("path", { d: wheel(cx, W, 3), class: "nf lo" }, g); }

  // the head: cable and trolley, redrawn as it travels; then the beam and the near post with its cabinet
  const cable = mk("path", { class: "nf" }, g);
  const head = solid(g);
  block(g, -12, W / 2 - 3, 114, W / 2 + 3, 2, 0.8, GZ, GZ + 4);
  block(g, 106, W / 2 - 4, 113, W / 2 + 4, 2, 0.8, 0, GZ);
  const cabinet = block(g, 104, W / 2 + 4, 120, W + 10, 3, 1.2, 0, 30);
  const screen = mk("path", { class: "nf lo", d: poly([P(106, W + 10, 18), P(118, W + 10, 18), P(118, W + 10, 26), P(106, W + 10, 26)]) }, cabinet.g);

  const pos = spring(REST);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const x = 6 + t * (L - 12);
    const [o, i] = rings(x - 5, W / 2 - 5, x + 5, W / 2 + 5, 2, 0.9);
    put(head, prism(P, front, o, i, GZ - 6, GZ));
    cable.setAttribute("d", open([P(x, W / 2, GZ - 6), P(x - 1, W / 2, BZ + 9), P(x, W / 2, BZ + 2)]) + poly([P(x - 4, W / 2 - 3, BZ), P(x + 4, W / 2 - 3, BZ), P(x + 4, W / 2 + 3, BZ + 2), P(x - 4, W / 2 + 3, BZ + 2)]));
    cells.forEach((c, k) => c.setAttribute("class", (k + 0.5) / NC <= t ? "dot m" : "dot off"));
  }
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(pos.x); return m; });
  bag.add(B.unregister);
  draw(REST);

  let on = null;
  function set(t) {
    const live = t !== null;
    if (live !== on) { on = live; screen.classList.toggle("hi", !live); head.sil.classList.toggle("hi", live); }
    const v = live ? clamp(t * (0.4 + 0.6 * reach), 0, 1) : REST;
    pos.t = v;
    read.textContent = live ? Math.round(v * 100) + "%" : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 30);
    if (x < -6 || x > L + 32 || y < -14 || y > W + 14) return set(null);
    set(clamp((x - 6) / (L - 12), 0, 1));
  }
  set(null);
  bag.add(pointer(stage, { move, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "electrictruck",
  means: "An electric lorry under a charging gantry: the head slides to the pointer, drops its cable and the battery fills.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[150, 135], [182, 120], [230, 150], null],
  mount,
});
