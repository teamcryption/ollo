/**
 * Button machine: a snap-button hand press on a bench board, a tall back
 * column with a head reaching over a die, a plunger under the head carrying a
 * button, and a long lever on top ending in a ball knob. A strip of cloth
 * runs across the board with three buttons already set in a row. The
 * pointer's height pulls the lever down: the plunger drives the new button
 * onto the cloth at the die. At rest the lever is up, bright. The slider is
 * how quickly the press answers.
 *
 * The pattern: one lever on a spring; the hit is a fixed screen band between
 * the knob's rest and pressed places, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 2.5, BZ = 4, DY = 8, PIV = [0, -14, 56], LEN = 44, UP = 38, DOWN = -6, REST = 0.12;
const dot = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  const tip = (a) => [0, PIV[1] + LEN * Math.cos(a * Math.PI / 180), PIV[2] + LEN * Math.sin(a * Math.PI / 180)];
  fit(C, [[-44, -22, 0], [44, 22, 0], [44, -22, 0], [-44, 22, 0], tip(UP), tip(DOWN), [0, -18, PIV[2]]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const kUp = P(...tip(UP)), kDown = P(...tip(DOWN));

  // the bench board and the cloth strip, with three buttons already set
  const [br, bi] = rings(-44, -22, 44, 22, 4, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  const [cr, ci] = rings(-40, 1, 40, 15, 1.5, 0.6);
  put(solid(g), prism(P, front, cr, ci, BZ, BZ + 0.8));
  for (const x of [-33, -23, -13]) put(solid(g), prism(P, front, dot(x, DY, 3.2), dot(x, DY, 2), BZ + 0.8, BZ + 2.2));
  // the press: foot, back column, die, plunger with its button, head
  const [fr, fi] = rings(-9, -20, 9, 14, 3, 1.2);
  put(solid(g), prism(P, front, fr, fi, BZ + 0.8, BZ + 3));
  const [kr, ki] = rings(-5, -19, 5, -9, 2.5, 1);
  put(solid(g), prism(P, front, kr, ki, BZ + 3, PIV[2] - 6));
  put(solid(g), prism(P, front, dot(0, DY, 4.5), dot(0, DY, 3.2), BZ + 3, BZ + 6));
  const plunger = solid(g), carried = solid(g);
  const [hr, hi] = rings(-6.5, -19, 6.5, 13, 3, 1.2);
  put(solid(g), prism(P, front, hr, hi, PIV[2] - 8, PIV[2] - 2));
  put(solid(g), prism(P, front, dot(0, PIV[1], 3), null, PIV[2] - 2, PIV[2]));
  // the lever and its knob
  const lever = mk("g", {}, g);
  const bar = mk("path", { class: "sil hi" }, lever), ridge = mk("path", { class: "nf lo" }, lever), knob = mk("path", { class: "sil hi" }, lever);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(p) {
    if (p === last) return;
    last = p;
    const a = (UP + (DOWN - UP) * p) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
    const end = tip(UP + (DOWN - UP) * p), pts = [];
    for (const [y, z] of [[PIV[1], PIV[2]], [end[1], end[2]]])
      for (const sx of [-1.6, 1.6]) for (const t of [-1.4, 1.4]) pts.push(P(sx, y - s * t, z + c * t));
    bar.setAttribute("d", poly(hull(pts)));
    ridge.setAttribute("d", open([P(0, PIV[1] - s * 1.4 + 3 * c, PIV[2] + c * 1.4 + 3 * s), P(0, end[1] - s * 1.4 - 3 * c, end[2] + c * 1.4 - 3 * s)]));
    const k = P(...end), ring = [];
    for (let i = 0; i < 28; i++) { const b = (i / 28) * Math.PI * 2; ring.push([k[0] + 4.6 * S * Math.cos(b), k[1] + 4.6 * S * Math.sin(b)]); }
    knob.setAttribute("d", poly(ring));
    const zb = BZ + 6 + 12 * (1 - p);
    put(plunger, prism(P, front, dot(0, DY, 2.2), null, zb + 1.4, PIV[2] - 8));
    put(carried, prism(P, front, dot(0, DY, 3.2), dot(0, DY, 2), zb, zb + 1.4));
  }
  draw(REST);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p == null ? REST : p;
    read.textContent = p == null ? "rest" : (sp.t > 0.85 ? 4 : 3) + " btn";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < 70 || sx > 330 || sy < kUp[1] - 30 || sy > kDown[1] + 60) return aim(null);
      aim(clamp((sy - kUp[1]) / (kDown[1] - kUp[1]), 0, 1));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "buttonmachine",
  means: "A snap-button hand press: pull the lever down and the plunger sets a new button onto the cloth strip at the die.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[163, 62], [155, 98], [147, 133], null],
  mount,
});
