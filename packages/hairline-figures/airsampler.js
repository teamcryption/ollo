/**
 * Air sampler: a boxy cabinet on a plinth, louvres on its side, a round
 * filter on its top under a peaked roof hinged on its back eave. The pointer
 * near the cabinet lifts the roof on its hinge to show the filter; the
 * nearer the pointer, the wider it opens. At rest the roof sits a little
 * ajar, bright. The slider is how far the roof can open.
 *
 * The pattern: one part answering the pointer's distance on the ground.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rad, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 40, Y1 = 30, ZB = 4, ZT = 34, YH = -3, REST = 9, REACH = 70;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const PROF = fillet([[YH, ZT], [Y1 + 3, ZT], [Y1 + 3, ZT + 2], [15, ZT + 13], [YH, ZT + 2]], [0.6, 0.6, 1.5, 3, 1.5], 4);

function roofPts(deg) {
  const a = rad(deg), c = Math.cos(a), s = Math.sin(a);
  const rot = ([y, z]) => [YH + (y - YH) * c - (z - ZT) * s, ZT + (y - YH) * s + (z - ZT) * c];
  return [X1 + 3, -3].map((x) => PROF.map((q) => { const [y, z] = rot(q); return [x, y, z]; }));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.1);
  const [n80, f80] = roofPts(80);
  fit(C, [[-4, -4, 0], [X1 + 4, Y1 + 4, 0], [X1 + 4, -4, 0], [-4, Y1 + 4, 0], ...n80, ...f80], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(g); const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  block(-4, -4, X1 + 4, Y1 + 4, 4, 1.5, 0, ZB);
  const body = block(0, 0, X1, Y1, 4, 1.5, ZB, ZT);
  // louvres on the side facing left, the filter on the top
  let lv = "";
  for (const z of [12, 16, 20, 24]) lv += seg(P(8, Y1, z), P(X1 - 8, Y1, z));
  mk("path", { class: "nf lo", d: lv }, body.g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(20, 15, 10), ZT)) + poly(ringAt(P, disc(20, 15, 6.5), ZT)) + poly(ringAt(P, disc(20, 15, 2), ZT)) }, body.g);
  const roof = solid(g);
  roof.sil.classList.add("hi");

  const ang = spring(REST, { eps: 0.05 });
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const [near, far] = roofPts(deg);
    const nP = near.map((p) => P(...p));
    roof.sil.setAttribute("d", poly(hull(nP.concat(far.map((p) => P(...p))))));
    roof.cr.setAttribute("d", poly(nP));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground, its distance from the cabinet's footprint
  let near = -1;
  function aim(t) {
    near = t;
    ang.t = t < 0 ? REST : lerp(REST + 6, max, t);
    read.textContent = t < 0 ? "rest" : Math.round(ang.t * 0.4) + " m³/h";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    const d = Math.hypot(Math.max(0, -x, x - X1), Math.max(0, -y, y - Y1));
    aim(d > REACH ? -1 : clamp(1 - d / REACH, 0, 1));
  }
  aim(-1);
  bag.add(pointer(stage, { move, leave: () => aim(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; if (near >= 0) aim(near); }, destroy: bag.dispose };
}

hairline({
  name: "airsampler",
  means: "An air sampler: its peaked roof lifts on the back hinge to show the filter, wider the nearer the pointer comes.",
  rules: [1, 3, 5, 6],
  range: [40, 65, 80],
  tour: [[193, 130], [150, 230], [262, 250], null],
  mount,
});
