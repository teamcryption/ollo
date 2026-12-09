/**
 * Longcase clock: a tall standing clock, a plinth, a long trunk with a glazed
 * window, a hood with a round dial and a stepped cap. Behind the window the
 * pendulum hangs; the pointer's x swings it toward the pointer on a spring
 * and leaving lets it settle to a slight lean. The bob is the bright mark.
 * The slider is the largest swing.
 *
 * The pattern: one part answering a continuous input (aim).
 */
const {
  Cam, clamp, fit, facing, fillet, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, run, seg,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const FY = 9.1, PZ = 86, L = 40, BR = 4.2, REST = -4;

function mount({ stage, svg, read }, value) {
  let amp = value;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-17, -12, 0], [17, 12, 0], [-17, 12, 0], [17, -12, 0], [-16, -11, 138], [16, 11, 138], [-16, 11, 138], [16, -11, 138]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const face = (pts, y) => pts.map(([x, z]) => P(x, y, z));
  const vc = (x, y, z, r, n = 32) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x + r * Math.cos(t), y, z + r * Math.sin(t)); });

  let [r, i] = rings(-17, -12, 17, 12, 2.5, 1.2);
  put(solid(g), prism(P, front, r, i, 0, 20));
  [r, i] = rings(-14, -9, 14, 9, 2, 1);
  put(solid(g), prism(P, front, r, i, 20, 96));
  // the trunk window, and the pendulum seen through it
  mk("path", { class: "nf lo", d: poly(face(fillet([[-11, 28], [11, 28], [11, 88], [-11, 88]], [3, 3, 3, 3]), FY - 0.05)) }, g);
  const rod = mk("path", { class: "nf" }, g), bob = mk("path", { class: "sil hi" }, g);
  // the hood, the dial, the cap
  [r, i] = rings(-16, -11, 16, 11, 2.5, 1.2);
  put(solid(g), prism(P, front, r, i, 96, 128));
  mk("path", { class: "nf", d: poly(vc(0, 11.05, 112, 11)) }, g);
  mk("path", { class: "nf lo", d: seg(P(0, 11.1, 112), P(0, 11.1, 119.5)) + seg(P(0, 11.1, 112), P(5.5, 11.1, 109)) }, g);
  const foot = rrect(-16, -11, 16, 11, 2.5, 4), top = rrect(-9, -6, 9, 6, 1.5, 4), inner = rrect(-8, -5, 8, 5, 1, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 128).concat(ringAt(P, top, 138)))), crease: open(ringAt(P, run(inner, front), 138)) });

  const th = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a)), w = 0.6;
    const ex = L * s, ez = PZ - L * c;
    rod.setAttribute("d", poly([P(-w * c, FY, PZ - w * s), P(w * c, FY, PZ + w * s), P(ex + w * c, FY, ez + w * s), P(ex - w * c, FY, ez - w * s)]));
    bob.setAttribute("d", poly(vc((L + 1) * s, FY + 0.05, PZ - (L + 1) * c, BR)));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  const cx = P(0, FY, PZ)[0];
  function aim(t, on) {
    th.t = t;
    read.textContent = on ? (t >= 0 ? "+" : "") + Math.round(t) + "°" : "rest";
    B.wake();
  }
  aim(REST, false);
  bag.add(pointer(stage, {
    move: ([sx]) => aim(clamp((sx - cx) / 40, -1, 1) * amp, true),
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "longcaseclock",
  means: "A longcase clock: behind the trunk window the pendulum swings toward the pointer, then settles to a slight lean.",
  rules: [1, 3, 5, 8],
  range: [4, 8, 10],
  tour: [[230, 200], [170, 200], [200, 120], null],
  mount,
});
