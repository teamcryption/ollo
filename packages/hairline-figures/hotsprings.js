/**
 * Hot spring: a rock pool steaming before a bath house with a wide tiled roof,
 * a vent on its ridge and a split curtain at the door, a stone lantern by the
 * step, and a bamboo screen on a rail that hides the cedar tub. The pointer is
 * the hand on the screen: its four panels slide one behind another to where it
 * is along the rail, each trailing the one before, and the steam climbs as it
 * opens. At rest the screen is drawn most of the way, its leading panel bright.
 * The slider is how far the screen can open.
 *
 * The pattern: a continuous value (terrain's spring) shared by a row of panels;
 * the hit is on the ground's plane, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 119, PW = 17, SY = 37, SH = 37, REST = 0.1, N = 4;
const PX = 76, PY = 75;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value, over = null;
  const C = Cam(45, 0.5, 1.84);
  fit(C, [[0, 0, -5], [124, 110, -5], [124, 0, -5], [0, 110, -5], [8, 8, 52]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const path = (d, cls, at = g) => mk("path", { d, class: cls }, at);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const two = (a, z0, b, z1) => poly(hull(ringAt(P, a, z0).concat(ringAt(P, b, z1))));
  const onY = (y, x0, x1, z0, z1, r = 1) => poly(fillet([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(([x, z]) => P(x, y, z)), [r, r, r, r]));
  box(0, 0, 124, 110, 12, 2, -5, 0);

  // the bath house: walls, curtain, lattice, then the roof and its steam vent
  box(8, 10, 44, 46, 1.5, 1, 0, 3);
  box(10, 12, 42, 43, 1, 0.8, 3, 22);
  path(onY(43, 24, 38, 3, 19), "nf");
  path(onY(43, 12.5, 21, 8, 18), "nf");
  path([14.6, 16.7, 18.8].map((x) => seg(P(x, 43, 8), P(x, 43, 18))).join(""), "nf lo");
  for (let i = 0; i < 3; i++) path(onY(43.4, 24 + i * 4.67, 28.4 + i * 4.67, 10.5, 19, 0.8), "");
  path(poly(fillet([[17, 8], [38, 8], [38, 18], [17, 18]].map(([y, z]) => P(42, y, z)), [1, 1, 1, 1])) + [22.2, 27.5, 32.8].map((y) => seg(P(42, y, 8), P(42, y, 18))).join(""), "nf lo");
  box(22, 46, 40, 52, 1, 0.8, 0, 1.6);
  const eave = rrect(3, 5, 49, 50, 2, 4), ridge = rrect(18, 26, 34, 29, 0.8, 4);
  path(two(eave, 21, eave, 23), "sil");
  path(two(eave, 23, ridge, 37), "sil");
  let tiles = seg(P(48.4, 49.4, 23), P(34, 29, 37));
  for (let i = 1; i < 9; i++) tiles += seg(P(3 + i * 5.1, 50, 23), P(18 + i * 1.78, 29, 37));
  for (let i = 1; i < 8; i++) tiles += seg(P(49, 5 + i * 5.6, 23), P(34, 26 + i * 0.37, 37));
  path(tiles, "nf lo");
  box(19, 23.5, 33, 31.5, 0.6, 0.5, 33.5, 41);
  path([21, 24, 27, 30].map((x) => seg(P(x + 0.5, 31.5, 36), P(x + 0.5, 31.5, 40))).join(""), "nf lo");
  path(two(rrect(15.5, 20, 36.5, 35, 1, 4), 41, rrect(18, 26.7, 34, 28.3, 0.5, 4), 47), "sil");

  // behind the screen: the cedar tub on its boards, with a bucket beside it
  box(56, 6, 117, 31, 2, 1, 0, 1.5);
  for (const [x, y, r, h] of [[74, 18, 12, 19], [101, 19, 7, 11]]) {
    put(solid(g), prism(P, front, disc(x, y, r, 40), null, 1.5, 1.5 + h));
    path(poly(ringAt(P, disc(x, y, r - 1.4, 40), 1.5 + h)), "nf");
    path([0.3, 0.72].map((q) => open(ringAt(P, run(disc(x, y, r, 40), front), 1.5 + h * q))).join(""), "nf lo");
  }

  // the rail, then the screen: four panels of cane, the farthest track first
  const x0 = X1 - N * PW;
  box(x0 - 2, SY - 5, X1 + 1, SY + 4, 1, 0.8, 0, 1.2);
  const panels = Array.from({ length: N }, (_, k) => {
    const grp = mk("g", {}, g);
    return { k, y: SY - 3.5 + (N - 1 - k) * 2, cane: mk("path", { class: "sil" }, grp), gaps: mk("path", { class: "nf" }, grp), tie: mk("path", { class: "nf" }, grp), sp: spring(REST, { k: 100 * (1 - k * 0.13), c: 18 * Math.sqrt(1 - k * 0.13) }), last: NaN };
  });
  panels.sort((a, b) => a.y - b.y);
  function draw(p) {
    const q = p.sp.x;
    if (Math.abs(q - p.last) < 1e-4) return;
    p.last = q;
    // panel 0 leads, farthest along the rail; panel 3 stays at the far end
    const x = x0 + p.k * PW + (N - 1 - p.k) * PW * q, w = PW + 0.6, pts = [], M = 5;
    for (let i = 0; i < M; i++) { const a = x + (w * i) / M, z = SH + (i % 2 ? -1 : 0.8); pts.push(P(a + 0.4, p.y, z), P(a + w / M - 0.4, p.y, z)); }
    p.cane.setAttribute("d", poly([P(x, p.y, 1.2), ...pts, P(x + w, p.y, 1.2)]));
    let d = "";
    for (let i = 1; i < M; i++) { const a = x + (w * i) / M; d += seg(P(a, p.y, 1.2), P(a, p.y, SH - 0.6)); }
    p.gaps.setAttribute("d", d);
    p.tie.setAttribute("d", [8, 28].map((z) => seg(P(x, p.y, z), P(x + w, p.y, z)) + seg(P(x, p.y, z + 1.7), P(x + w, p.y, z + 1.7))).join(""));
  }

  // the pool in its ring of boulders, the far ones first
  const oval = (k) => circ(1, 72).map((q) => ({ ...q, u: PX + q.u * 35 * k, v: PY + q.v * 22 * k }));
  path(poly(ringAt(P, oval(1), 0.1)), "");
  for (const k of [0.3, 0.52]) path(poly(ringAt(P, oval(k), 0.1)), "nf lo");
  function rock(x, y, r, h, sd) {
    const lump = (k) => circ(r * k, 12).map((q, i) => ({ ...q, u: x + q.u * (1 + 0.1 * Math.sin(i * 2.3 + sd)), v: y + q.v * (1 + 0.1 * Math.cos(i * 1.7 + sd)) }));
    path(poly(hull(ringAt(P, lump(1), 0).concat(ringAt(P, lump(0.88), h * 0.6), ringAt(P, lump(0.5), h)))), "sil");
    path(open(ringAt(P, run(lump(0.5), front), h)), "nf lo");
  }
  const rim = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 17) * Math.PI * 2 + 0.2;
    return [PX + 37 * Math.cos(a), PY + 24 * Math.sin(a), 6.6 + 1.3 * Math.sin(i * 2.1), 6 + 3 * Math.sin(i * 3.7 + 1), i];
  }).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  const far = (r) => r[0] + r[1] <= PX + PY;
  rim.filter(far).forEach((r) => rock(...r));
  const steam = [[-3, -11, 1], [-17, 1, 0], [14, -3, 2], [1, 7, 3]].map(([a, b, k]) => ({ x: PX + a, y: PY + b, k, el: path("", "") }));
  rim.filter((r) => !far(r)).forEach((r) => rock(...r));

  // the lantern by the step
  const LX = 19, LY = 80, sq = (a, r, b, z0, z1) => box(LX - a, LY - a, LX + a, LY + a, r, b, z0, z1);
  sq(7, 1.5, 1, 0, 3);
  put(solid(g), prism(P, front, disc(LX, LY, 3), null, 3, 14));
  sq(6, 1.4, 1, 14, 16.5);
  sq(4.8, 0.8, 0.6, 16.5, 25);
  path(onY(LY + 4.8, LX - 2.6, LX + 2.6, 18.4, 23.4) + poly(fillet([[-2.6, 18.4], [2.6, 18.4], [2.6, 23.4], [-2.6, 23.4]].map(([y, z]) => P(LX + 4.8, LY + y, z)), [1, 1, 1, 1])), "nf");
  path(two(rrect(LX - 10, LY - 10, LX + 10, LY + 10, 2, 4), 25, rrect(LX - 1.8, LY - 1.8, LX + 1.8, LY + 1.8, 0.8, 4), 32), "sil");
  path(two(disc(LX, LY, 2), 32.5, disc(LX, LY, 0.5), 36.5), "sil");

  const heat = spring(REST);
  let lastH = NaN;
  function drawSteam() {
    if (Math.abs(heat.x - lastH) < 1e-3) return;
    lastH = heat.x;
    for (const s of steam) {
      // a plume: a ribbon swaying wider as it climbs, closed to a point at both ends
      const top = 12 + 40 * heat.x + (s.k % 2 ? 8 * heat.x : 0), [bx, by] = P(s.x, s.y, 0.5), one = [], back = [];
      for (let i = 0; i <= 24; i++) {
        const t = i / 24, x = bx + (2 + 6 * t) * Math.sin(t * 8 + s.k * 1.7), y = by - top * 1.59 * t, w = (1.4 + 3.2 * heat.x) * Math.sin(Math.PI * Math.min(1, t * 0.97 + 0.02)) + 0.2;
        one.push([x - w, y]); back.unshift([x + w, y]);
      }
      s.el.setAttribute("d", poly(one.concat(back)));
    }
  }
  const B = register(stage, (dt) => {
    let m = stepS(heat, dt);
    drawSteam();
    for (const p of panels) { if (stepS(p.sp, dt)) m = true; draw(p); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    const q = over === null ? REST : over * amp;
    for (const p of panels) { p.sp.t = q; p.cane.classList.toggle("hi", p.k === 0); }
    heat.t = q;
    read.textContent = over === null ? "rest" : Math.round(q * (N - 1) * PW * 4) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -8 || x > 132 || y < -30 || y > 118 ? null : clamp((x - x0) / ((N - 1) * PW), 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amp = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "hotsprings",
  means: "A hot spring by a bath house: the bamboo screen slides open to the pointer, showing the cedar tub, and the steam climbs.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.97, 1],
  tour: [[262, 221], [215, 190], [266, 236], null],
  mount,
});
