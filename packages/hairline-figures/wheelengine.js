/**
 * Wheel cutting engine: a clockmaker's engine, a square bed with a round
 * division plate pricked with a ring of holes, a wheel blank on the arbor in
 * its middle, an index arm with a detent knob reaching to the holes, and a
 * cutter hung from a column over the blank's edge. The pointer's angle round
 * the plate picks a hole: the arm indexes round to it and the blank shows
 * the teeth cut so far. At rest the arm stands a third of the way round,
 * bright. The slider is how deep the teeth are cut.
 *
 * The pattern: one of many round a ring; the hit is the angle on the plate's
 * fixed plane, the arm on the discrete clock.
 */
const {
  Cam, fillet, fit, facing, hull, open, poly, prism, proj, rings, rrect, ringAt, seg, tdone, tset, tval, tween, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 30, RP = 48, RH = 42, ZP = 14, RG = 17, ST = (Math.PI * 2) / N, REST = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let depth = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-56, -56, 0], [56, 56, 0], [56, -56, 0], [-56, 56, 0], [48, -48, 66]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const flat = (pts, z0, z1) => ({ sil: poly(hull(pts.map(([x, y]) => P(x, y, z0)).concat(pts.map(([x, y]) => P(x, y, z1))))), crease: poly(pts.map(([x, y]) => P(x, y, z1))) });
  const bar = (ax, ay, bx, by, w) => { const L = Math.hypot(bx - ax, by - ay), ux = (bx - ax) / L, uy = (by - ay) / L, nx = -uy * w, ny = ux * w; return fillet([[ax - ux * w + nx, ay - uy * w + ny], [bx + ux * w + nx, by + uy * w + ny], [bx + ux * w - nx, by + uy * w - ny], [ax - ux * w - nx, ay - uy * w - ny]], [w * 0.9, w * 0.9, w * 0.9, w * 0.9], 3); };

  const [b0, b1] = rings(-56, -56, 56, 56, 12, 2);
  put(solid(g), prism(P, front, b0, b1, 0, 10));
  const [k0, k1] = rings(42, -54, 54, -42, 6, 1);
  put(solid(g), prism(P, front, k0, k1, 10, 66));
  put(solid(g), prism(P, front, rrect(-RP, -RP, RP, RP, RP, 14), rrect(-RP + 2, -RP + 2, RP - 2, RP - 2, RP - 2, 14), 10, ZP));
  const holes = [];
  for (let i = 0; i < N; i++) { const a = i * ST, el = flatDot(g, C, 1.1, "dot off"); place(el, P(RH * Math.cos(a), RH * Math.sin(a), ZP)); holes.push(el); }
  let d = "";
  for (let i = 0; i < 20; i++) { const a = (i + 0.5) * (Math.PI / 10); d += poly(Array.from({ length: 8 }, (_, j) => P(33 * Math.cos(a) + 0.9 * Math.cos(j * 0.785), 33 * Math.sin(a) + 0.9 * Math.sin(j * 0.785), ZP))); }
  mk("path", { class: "nf lo", d }, g);
  const arm = solid(g), knob = solid(g);
  const gear = mk("path", { class: "sil" }, g), gearTop = mk("path", { class: "sil" }, g);
  // the cutter: a bracket off the column, a motor and a thin disc over the blank's far edge
  const cut = mk("g", {}, g);
  const br = flat(bar(44, -44, 13, -13, 3.5), 58, 63);
  put(solid(cut), br);
  const [m0, m1] = rings(9, -17, 17, -9, 4, 1);
  put(solid(cut), prism(P, front, m0, m1, 36, 58));
  const disc = Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2, r = 7; return [13 + r * Math.cos(a) * 0.707, -13 - r * Math.cos(a) * 0.707, 29 + r * Math.sin(a)]; });
  mk("path", { class: "", d: poly(hull(disc.map(([x, y, z]) => P(x + 1.2, y + 1.2, z)).concat(disc.map(([x, y, z]) => P(x - 1.2, y - 1.2, z))))) }, cut);
  const ang = tween(REST * ST);
  let last = NaN;

  function draw(a) {
    if (a === last) return;
    last = a;
    const ex = RH * Math.cos(a), ey = RH * Math.sin(a);
    put(arm, flat(bar(0, 0, ex * 1.1, ey * 1.1, 4.2), ZP, ZP + 3));
    const [q0, q1] = rings(ex - 5, ey - 5, ex + 5, ey + 5, 5, 1.2);
    put(knob, prism(P, front, q0, q1, ZP + 3, ZP + 16));
    knob.g.parentNode.insertBefore(knob.g, (ex + ey) > 0 ? cut : gear);
    const k = ((Math.round(a / ST) % N) + N) % N, pts = [];
    for (let i = 0; i < N; i++) {
      const b = i * ST, cut = i < k;
      const sp = cut ? [[RG, 0.05], [RG - depth, 0.3], [RG - depth, 0.7], [RG, 0.95]] : [[RG, 0], [RG, 0.5]];
      for (const [r, f] of sp) pts.push([r * Math.cos(b + f * ST), r * Math.sin(b + f * ST)]);
    }
    gear.setAttribute("d", poly(pts.map(([x, y]) => P(x, y, ZP + 4))));
    gearTop.setAttribute("d", poly(pts.map(([x, y]) => P(x, y, ZP + 7))));
  }

  const B = register(stage, (_dt, now) => { draw(tval(ang, now)); return !tdone(ang, now); });
  bag.add(B.unregister);

  let act = -2;
  function pick(i) {
    if (i === act) return;
    act = i;
    const k = i < 0 ? REST : i, cur = ang.to;
    let tgt = k * ST;
    while (tgt - cur > Math.PI) tgt -= Math.PI * 2;
    while (cur - tgt > Math.PI) tgt += Math.PI * 2;
    tset(ang, tgt, performance.now(), 0);
    holes.forEach((h, j) => h.setAttribute("class", j === k ? "dot" : "dot off"));
    arm.sil.classList.add("hi");
    read.textContent = i < 0 ? "rest" : (k || N) + " teeth";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, ZP), r = Math.hypot(x, y);
      pick(r < RG + 2 || r > RP + 16 ? -1 : ((Math.round(Math.atan2(y, x) / ST) % N) + N) % N);
    },
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  pick(-1);
  return { set: (v) => { depth = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "wheelengine",
  means: "A wheel cutting engine: the index arm moves round the division plate to the pointer's hole, and the blank shows the teeth cut.",
  rules: [1, 4, 5, 8],
  range: [2, 4, 5],
  tour: [[177, 205], [135, 128], [282, 140], null],
  mount,
});
