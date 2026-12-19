/**
 * Thermite crucible: a rail joint being welded. Two sleepers carry a rail,
 * a mould box closes round the gap, and over it a conical crucible hangs in
 * a fork between two posts. The pointer near the mould tips the crucible on
 * its pins, the closer the further, and past a point the metal pours from
 * the lip into the mould's sprue. At rest the crucible leans a little and the
 * sprue is the bright mark. The slider is the furthest tilt.
 *
 * The pattern: a continuous answer (terrain's spring, on an angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const H = 46, MX = 14, MZ = 15, REST = 8, POUR = 24, N = 28;
const rad = (d) => (d * Math.PI) / 180;
/** a point of the crucible, in its own frame, tipped by a degrees about the pins (y axis) */
const rot = (lx, ly, lz, a) => [lx * Math.cos(rad(a)) + lz * Math.sin(rad(a)), ly, H - lx * Math.sin(rad(a)) + lz * Math.cos(rad(a))];
/** a ring of the cone at height lz, radius r; the lip pushes the +x side out */
const ring = (lz, r, lip) => Array.from({ length: N }, (_, i) => {
  const t = (i / N) * Math.PI * 2, rr = r + (lip && Math.cos(t) > 0.9 ? 2.5 * (Math.cos(t) - 0.9) * 10 : 0);
  return [rr * Math.cos(t), rr * Math.sin(t), lz];
});
const BOT = ring(-12, 7.5), TOP = ring(9, 12, true), MOUTH = ring(9, 10.5, true);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 2.5);
  const ext = [0, 60].flatMap((a) => BOT.concat(TOP).map((q) => rot(...q, a)));
  fit(C, ext.concat([[-46, -16, 0], [46, 16, 0], [-46, 16, 0], [46, -16, 0]]), 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const post = (y) => { box(-2, y - 2, 2, y + 2, 0, H + 4, 1.2, 0.5); mk("path", { class: "nf lo", d: seg(P(0, y, H), P(0, y - Math.sign(y) * 5, H)) }, g); };

  post(-15);
  box(-44, -15, -34, 15, 0, 3, 2, 0.8);
  box(-60, -2.5, MX - 8, 2.5, 3, 9, 1.2, 0.6);
  const mould = box(MX - 8, -7, MX + 8, 7, 0, MZ, 2.5, 1);
  mk("path", { class: "nf lo", d: seg(P(MX - 8, 0, MZ), P(MX + 8, 0, MZ)) }, mould.g);
  const sprue = flatDot(g, C, 2.4, "dot");
  place(sprue, P(MX, 0, MZ));
  box(34, -15, 44, 15, 0, 3, 2, 0.8);
  box(MX + 8, -2.5, 60, 2.5, 3, 9, 1.2, 0.6);
  const cru = mk("g", {}, g), sil = mk("path", { class: "sil" }, cru), mouth = mk("path", { class: "nf lo" }, cru);
  const band = mk("path", { class: "nf lo" }, cru), stream = mk("path", { class: "nf" }, g);
  post(15);

  const a = spring(REST);
  let over = false, near = 0;
  let last = NaN;
  function draw(ang) {
    const v = Math.round(ang * 20) / 20;
    if (v === last) return;
    last = v;
    const pp = (q) => P(...rot(...q, v));
    sil.setAttribute("d", poly(hull(BOT.concat(TOP).map(pp))));
    mouth.setAttribute("d", poly(MOUTH.map(pp)));
    band.setAttribute("d", poly(ring(-2, 9.3).map(pp)));
    const lip = rot(14.5, 0, 9, v);
    stream.setAttribute("d", v > POUR ? seg(P(...lip), P(MX, 0, MZ)) + seg(P(lip[0] + 1.2, 0, lip[2]), P(MX + 1, 0, MZ)) : "");
    read.textContent = over ? Math.round(v) + "°" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(a.x); return m; });
  bag.add(B.unregister);


  function aim() {
    a.t = over ? REST + (max - REST) * near : REST;
    sil.classList.toggle("hi", over);
    sprue.setAttribute("class", over ? "dot off" : "dot");
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x - MX, y);
      over = d < 95;
      near = clamp(1.2 - d / 55, 0.25, 1);
      aim();
    },
    leave: () => { over = false; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  aim();
  return { set: (v) => { max = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "thermitecrucible",
  means: "A thermite crucible over a rail joint: it tips on its pins as the pointer nears the mould, and pours into it.",
  rules: [1, 3, 5, 8],
  range: [25, 45, 60],
  tour: [[226, 192], [196, 178], [256, 212], null],
  mount,
});
