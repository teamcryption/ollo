/**
 * Vicat apparatus: a stand on a base plate, its column carrying a scale and an
 * arm that guides the plunger, and under it a tapered ring of cement on a
 * glass plate. The pointer's height sets where the needle should be: the
 * plunger drops toward it on a spring and the needle sinks into the ring. At
 * rest the needle hangs just above the paste and the ring is bright. The
 * slider is how deep the needle may go.
 *
 * The pattern: a continuous aim (terrain's spring) on one moving part; the
 * target comes from the pointer's screen height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const CT = 15.5, TOP = CT + 10, NL = 14, RL = 58, AZ0 = 62, AZ1 = 70, REST = CT + 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-36, -26, 0], [24, 26, 0], [24, -26, 0], [-36, 26, 0], [0, 0, TOP + NL + RL + 5], [-28, -6, AZ1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const R = (x0, y0, x1, y1, r, b, z0, z1, cls) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, a, i, z0, z1)); if (cls) s.sil.classList.add(cls); return s; };
  R(-36, -26, 24, 26, 6, 1.6, 0, 4);
  R(-17, -17, 17, 17, 1.5, 0.8, 4, 5.5);
  R(-30, -7, -19, 7, 3, 1.2, 4, AZ0);
  // the scale on the column's face toward the plunger
  for (let z = 22; z <= 56; z += 4) mk("path", { d: seg(P(-18.9, -3, z), P(-18.9, z % 8 ? 0 : 2.5, z)), class: "nf lo" }, g);
  // the ring mould: a frustum, wider at its foot, filled level with paste
  const foot = disc(0, 0, 15, 40), top = disc(0, 0, 12.5, 40), inner = disc(0, 0, 11, 40);
  const mould = solid(g);
  put(mould, { sil: poly(hull(ringAt(P, foot, 5.5).concat(ringAt(P, top, CT)))), crease: open(ringAt(P, run(inner, front), CT)) });
  const ind = mk("path", { class: "nf" }, g);
  const lower = solid(g);
  const needle = mk("path", { class: "nf" }, lower.g);
  R(-30, -7, 7, 7, 3.5, 1.2, AZ0, AZ1);
  const upper = solid(g), cap = solid(g);
  const tip = spring(REST);
  let last = NaN, over = null;

  function draw() {
    const t = Math.round(tip.x * 100) / 100;
    if (t === last) return;
    last = t;
    const nz = Math.max(t, CT);
    needle.setAttribute("d", seg(P(0, 0, nz), P(0, 0, t + NL)));
    put(lower, prism(P, front, disc(0, 0, 3, 20), disc(0, 0, 2, 20), t + NL, AZ0));
    put(upper, prism(P, front, disc(0, 0, 3, 20), disc(0, 0, 2, 20), AZ1, t + NL + RL));
    put(cap, prism(P, front, disc(0, 0, 6, 28), disc(0, 0, 4.6, 28), t + NL + RL, t + NL + RL + 4));
    const zi = t + 30;
    ind.setAttribute("d", seg(P(-18.6, 0, zi), P(-3, 0, zi)) + seg(P(-18.6, -3, zi), P(-18.6, 3, zi)));
  }

  const B = register(stage, (dt) => { const m = stepS(tip, dt); draw(); return m; });
  bag.add(B.unregister);

  const p0 = P(0, 0, 0), dz = p0[1] - P(0, 0, 1)[1];
  function retarget() {
    const lo = CT - 10 * reach;
    tip.t = over === null ? REST : clamp(over, lo, TOP);
    const on = over !== null;
    mould.sil.classList.toggle("hi", !on);
    for (const s of [lower, upper, cap]) s.sil.classList.toggle("hi", on);
    needle.classList.toggle("hi", on);
    read.textContent = on ? `${Math.round(Math.max(0, CT - tip.t) * 4)} mm` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { over = Math.abs(sx - p0[0]) < 110 ? (p0[1] - sy) / dz - NL / 2 : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "vicat",
  means: "A Vicat apparatus: the plunger drops toward the pointer's height and its needle sinks into the ring of cement.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1],
  tour: [[209, 150], [209, 215], [209, 185], null],
  mount,
});
