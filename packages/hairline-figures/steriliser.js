/**
 * Baby bottle steriliser: a round heater base with a button, a rack plate
 * holding three bottles with teats, and a tall domed lid with a knob. The
 * pointer's height lifts the lid off the rack on a spring, showing the
 * bottles, and the read-out is the steam cooling as it opens. At rest the lid
 * sits just ajar and the button is bright. The slider is how far the pointer
 * travels for a full lift.
 *
 * The pattern: a continuous input driving one part (airpump).
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 39, RL = 29, BZ = 10, RZ = 13, LH = 36, DH = 12, LIFT = 48, REST = 0.12;
const BOT = [[-11, -9], [11, -6], [-3, 12]];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let span = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, RZ + LIFT + LH + DH + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, RB, 56), disc(0, 0, RB - 2, 56), 0, BZ));
  const btn = solid(g);
  put(btn, prism(P, front, disc(24.5, 24.5, 3, 20), disc(24.5, 24.5, 1.9, 20), BZ, BZ + 2));
  put(solid(g), prism(P, front, disc(0, 0, RL - 3, 48), disc(0, 0, RL - 5, 48), BZ, RZ));
  for (const [x, y] of BOT.slice().sort((a, b) => a[0] + a[1] - b[0] - b[1])) {
    const s = solid(g), pts = [];
    for (const [r, z0, z1] of [[6, RZ, RZ + 26], [4.6, RZ + 26, RZ + 30], [2.4, RZ + 30, RZ + 35]]) pts.push(...ringAt(P, disc(x, y, r, 24), z0), ...ringAt(P, disc(x, y, r, 24), z1));
    s.sil.setAttribute("d", poly(hull(pts)));
    s.cr.setAttribute("d", open(ringAt(P, run(disc(x, y, 4.6, 24), front), RZ + 26)));
  }
  const lid = solid(g), knob = mk("path", { class: "nf" }, g);
  const p = spring(REST);
  let last = NaN;

  function draw() {
    const v = Math.round(p.x * 400) / 400;
    if (v === last) return;
    last = v;
    const z0 = RZ + v * LIFT, pts = [...ringAt(P, disc(0, 0, RL, 56), z0)];
    for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); pts.push(...ringAt(P, disc(0, 0, RL * Math.cos(t) + 0.01, 48), z0 + LH + DH * Math.sin(t))); }
    lid.sil.setAttribute("d", poly(hull(pts)));
    lid.cr.setAttribute("d", open(ringAt(P, run(disc(0, 0, RL - 1.5, 56), front), z0 + 3)));
    const top = z0 + LH + DH;
    knob.setAttribute("d", poly(hull(ringAt(P, disc(0, 0, 5, 20), top - 0.5).concat(ringAt(P, disc(0, 0, 5, 20), top + 4)))));
  }

  const B = register(stage, (dt) => { const m = stepS(p, dt); draw(); return m; });
  bag.add(B.unregister);
  const Y0 = P(0, 0, RZ + LH)[1];

  function aim(on, sy) {
    p.t = on ? clamp((Y0 - sy) / span, 0, 1) : REST;
    lid.sil.classList.toggle("hi", on);
    btn.sil.classList.toggle("hi", !on);
    read.textContent = on ? Math.round(lerp(98, 40, p.t)) + "°C" : "rest";
    B.wake();
  }
  aim(false, 0);
  bag.add(pointer(stage, { move: ([, sy]) => aim(true, sy), leave: () => aim(false, 0) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { span = v; }, destroy: bag.dispose };
}

hairline({
  name: "steriliser",
  means: "A baby bottle steriliser: the pointer's height lifts the domed lid off the rack of bottles, and the steam cools.",
  rules: [1, 3, 5, 8],
  range: [60, 100, 140],
  tour: [[200, 150], [240, 60], [170, 250], null],
  mount,
});
