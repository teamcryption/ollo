/**
 * Radial gate: a curved steel skin plate held on two radial arms between two
 * concrete piers, the arms pinned to trunnions on the piers' inner faces. As
 * the pointer nears, the gate swings up about its trunnions and the opening
 * under it grows. At rest the gate is cracked open a little, its skin bright.
 * The slider is the largest swing, in degrees.
 *
 * The pattern: a continuous nearness (spring) turning one part about a pin;
 * the hit is the distance to the gate's rest centre on screen.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, seg, rad,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const TX = 58, TZ = 30, R = 34, Y0 = 10, Y1 = 60, A0 = -62, SPAN = 68, REST = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let MAX = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, 0], [80, 70, 0], [80, 0, 0], [0, 70, 0], [10, 0, 42], [80, 70, 42], [TX - R, 35, TZ + R]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(0, 0, 80, 70, 6, 2);
  put(solid(g), prism(P, front, fr, fi, -4, 0));
  mk("path", { d: open([P(TX - R * Math.cos(rad(A0)), Y0, 0), P(TX - R * Math.cos(rad(A0)), Y1, 0)]), class: "nf lo" }, g);
  const [ar, ai] = rings(10, 0, 80, Y0, 3, 1.2);
  put(solid(g), prism(P, front, ar, ai, 0, 42));
  const farArm = mk("path", { class: "nf" }, g);
  const skin = solid(g), ribs = mk("path", { class: "nf lo" }, g);
  const nearArm = mk("path", { class: "nf" }, g);
  const [br, bi] = rings(10, Y1, 80, 70, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 42));
  mk("path", { d: poly(Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * Math.PI * 2; return P(TX + 3 * Math.cos(t), Y1, TZ + 3 * Math.sin(t)); })), class: "nf" }, g);
  skin.sil.classList.add("hi");

  const ang = spring(REST);
  let last = NaN;
  const pt = (a, y) => P(TX - R * Math.cos(rad(a)), y, TZ + R * Math.sin(rad(a)));
  function draw(d) {
    if (Math.abs(d - last) < 0.01) return;
    last = d;
    const arc = (y) => Array.from({ length: 17 }, (_, i) => pt(A0 + d + (SPAN * i) / 16, y));
    const a = arc(Y0 + 0.5), b = arc(Y1 - 0.5);
    skin.sil.setAttribute("d", poly(a.concat(b.reverse())));
    skin.cr.setAttribute("d", "");
    ribs.setAttribute("d", [0.33, 0.66].map((s) => seg(pt(A0 + d + SPAN * s, Y0 + 1), pt(A0 + d + SPAN * s, Y1 - 1))).join(""));
    const arms = (y) => seg(P(TX, y, TZ), pt(A0 + d + 4, y)) + seg(P(TX, y, TZ), pt(A0 + d + SPAN - 4, y));
    farArm.setAttribute("d", arms(Y0 + 2));
    nearArm.setAttribute("d", arms(Y1 - 2));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  const mid = P(TX - R * 0.6, 35, TZ);
  function aim(p) {
    let f = -1;
    if (p) {
      const dd = Math.hypot(p[0] - mid[0], (p[1] - mid[1]) * 1.5);
      if (dd < 200) f = 1 - clamp((dd - 20) / 150, 0, 1);
    }
    ang.t = f < 0 ? REST : REST + (MAX - REST) * f;
    const lift = TZ + R * Math.sin(rad(A0 + ang.t));
    read.textContent = f < 0 ? "rest" : (lift / 10).toFixed(1) + " m";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { MAX = v; }, destroy: bag.dispose };
}

hairline({
  name: "radialgate",
  means: "A radial gate between two piers: as the pointer nears, the curved skin swings up on its arms and the opening grows.",
  rules: [1, 3, 5, 8],
  range: [18, 26, 34],
  tour: [[200, 160], [230, 175], [170, 150], null],
  mount,
});
