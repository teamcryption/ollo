/**
 * Customer survey: a clipboard with five face dials on its sheet, from a frown
 * to a grin, and a rating slider under them. The pointer picks a face: its
 * dial pops up tallest, the ones beside it rise less, staggered from it, and
 * the slider's knob runs along to match. At rest the fourth face stands up a
 * little, bright. The slider is the stagger.
 *
 * The pattern: one of a row (riffle); the hit is on the sheet's plane, by x.
 */
const {
  Cam, circ, clamp, fit, facing, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, STEP = 23.5, R = 10, FY = -2, SY = 33, REST = [3, 5, 8, 15, 7], FAV = 3;
const cx = (i) => (i - 2) * STEP, LIFT = [34, 17, 8, 4, 3];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-66, -50, -5], [66, 54, -5], [-66, 54, -5], [66, -50, -5], [0, -50, 18], [-47, -10, 36]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the board, its sheet, the question's two lines and the slider's groove
  const [br, bi] = rings(-66, -50, 66, 54, 8, 1.6);
  put(solid(g), prism(P, front, br, bi, -5, 0));
  mk("path", { class: "", d: poly(ringAt(P, rrect(-60, -42, 60, 48, 2, 4), 0.6)) }, g);
  mk("path", { class: "nf lo", d: seg(P(-50, -24, 0.6), P(26, -24, 0.6)) + seg(P(-50, -30, 0.6), P(48, -30, 0.6)) }, g);
  mk("path", { class: "nf", d: poly(ringAt(P, rrect(-54, SY - 2.5, 54, SY + 2.5, 2.5, 6), 0.6)) }, g);
  let ticks = "";
  for (let i = 0; i < N; i++) ticks += seg(P(cx(i), SY + 6, 0.6), P(cx(i), SY + 10, 0.6));
  mk("path", { class: "nf lo", d: ticks }, g);
  // the clip: a wide jaw, then the raised lever with its hanging hole
  const [jr, ji] = rings(-24, -53, 24, -40, 3, 1);
  put(solid(g), prism(P, front, jr, ji, -2, 6));
  const [lr, li] = rings(-13, -53, 13, -46, 3, 1);
  const lev = solid(g);
  put(lev, prism(P, front, lr, li, 6, 17));
  const hole = Array.from({ length: 24 }, (_, i) => { const t = (i / 24) * Math.PI * 2; return P(3 * Math.cos(t), -46, 11.5 + 3 * Math.sin(t)); });
  mk("path", { class: "nf lo", d: poly(hole) }, lev.g);

  // a dial: a round column with a face on its top; the mouth bends from frown to grin
  const ring = circ(R, 48), inner = circ(R - 1.2, 48);
  const dials = REST.map((z, i) => {
    const s = solid(g), face = mk("path", { class: "nf" }, s.g);
    return { i, s, face, z: tween(z), last: NaN };
  });
  function draw(d, z) {
    if (z === d.last) return;
    d.last = z;
    const x = cx(d.i), Q = (u, v, w) => P(x + u, FY + v, w), bend = (d.i - 2) * 1.9;
    put(d.s, prism(Q, front, ring, inner, 0.6, z));
    const eye = (u) => poly(circ(1.1, 10).map((q) => Q(u + q.u, -2.8 + q.v * 1.5, z)));
    const mouth = Array.from({ length: 13 }, (_, k) => { const t = k / 6 - 1; return Q(t * 5, 3.2 + bend * (0.5 - t * t), z); });
    d.face.setAttribute("d", eye(-3.4) + eye(3.4) + open(mouth));
  }
  // the knob on its groove, nearer than the dials
  const knob = solid(g), kr = circ(6, 36), ki = circ(4.9, 36), kx = spring(cx(FAV));
  let klast = NaN;

  const B = register(stage, (dt, now) => {
    let m = stepS(kx, dt);
    for (const d of dials) { draw(d, tval(d.z, now)); if (!tdone(d.z, now)) m = true; }
    if (kx.x !== klast) { klast = kx.x; put(knob, prism((u, v, w) => P(u + kx.x, v + SY, w), front, kr, ki, 0.6, 8)); }
    return m;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    dials.forEach((d, i) => {
      tset(d.z, a < 0 ? REST[i] : LIFT[Math.abs(i - a)], now, from < 0 ? 0 : Math.abs(i - from) * stag);
      const on = i === (a < 0 ? FAV : a);
      d.s.sil.classList.toggle("hi", on); d.face.classList.toggle("hi", on);
    });
    kx.t = cx(a < 0 ? FAV : a);
    read.textContent = a < 0 ? "rest" : a + 1 + " / 5";
    B.wake();
  }
  setActive(-1);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 6);
    return Math.abs(x) > 72 || y < -54 || y > 60 ? -1 : clamp(Math.round(x / STEP) + 2, 0, N - 1);
  }
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "customersurvey",
  means: "A survey on a clipboard: the face under the pointer pops up, its neighbours rise after it, and the rating knob runs to match.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[134, 124], [277, 196], [205, 160], null],
  mount,
});
