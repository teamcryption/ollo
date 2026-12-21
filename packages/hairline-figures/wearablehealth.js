/**
 * Wearable health: a big smartwatch standing on a round puck, its band
 * looped round behind it, a crown on its side and three activity rings on
 * its face, each a dim track with a filled arc. The nearer the pointer comes
 * to the face, the further the rings fill, on a spring, and the band bends
 * deeper as the watch takes the strain. At rest the rings are half full and
 * the outer arc is bright. The slider is the day's goal.
 *
 * The pattern: a continuous reach (terrain's spring); the hit is the screen
 * distance to the face's resting centre, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 33, HW = 20, HZ = 25, BW = 11, REST = 0.35, RR = [16, 11.5, 7];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let goal = value;
  const C = Cam(45, 0.5, 3.3);
  fit(C, [[-44, -30, 0], [16, 30, 0], [-44, 30, 0], [16, -30, 0], [6, -HW, ZC + HZ], [6, HW, ZC + HZ], [-34, 0, ZC + HZ]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (ring, x) => ring.map((q) => P(x, q.u, q.v));
  put(solid(g), prism(P, front, circ(30, 64).map((q) => ({ ...q, u: q.u - 12 })), circ(28, 64).map((q) => ({ ...q, u: q.u - 12 })), 0, 8));
  const band = mk("path", { class: "sil" }, g), bandLine = mk("path", { class: "nf lo" }, g);
  const body = rrect(-HW, ZC - HZ + 1, HW, ZC + HZ - 1, 12, 6);
  mk("path", { d: poly(hull(at(body, 0).concat(at(body, 6)))), class: "sil" }, g);
  mk("path", { d: poly(at(rrect(-HW + 2.5, ZC - HZ + 3.5, HW - 2.5, ZC + HZ - 3.5, 10, 6), 6)), class: "nf lo" }, g);
  { const [r, i] = rings(1.5, HW, 4.5, HW + 3.5, 1.2, 0.4); put(solid(g), prism(P, front, r, i, ZC + 4, ZC + 11)); }
  // the rings: a point on a face circle, clockwise from the top as seen from the front
  const pt = (r, t) => P(6.2, -r * Math.sin(t), ZC + r * Math.cos(t));
  for (const r of RR) mk("path", { d: poly(Array.from({ length: 48 }, (_, i) => pt(r, (i / 48) * 2 * Math.PI))), class: "nf lo" }, g);
  const arcs = RR.map((r, k) => ({ r, el: mk("path", { class: k === 0 ? "nf hi" : "nf" }, g) }));

  const f = spring(REST);
  let last = NaN;
  function draw() {
    if (f.x === last) return;
    last = f.x;
    const v = clamp(f.x, 0, 1), fr = [v, clamp(0.12 + v * 0.7, 0, 1), clamp(v * 1.3, 0, 1)];
    arcs.forEach((a, k) => {
      const n = Math.max(2, Math.ceil(56 * fr[k])), pts = [];
      for (let i = 0; i <= n; i++) pts.push(pt(a.r, (i / n) * fr[k] * 2 * Math.PI * 0.999));
      a.el.setAttribute("d", open(pts));
    });
    const D = 18 + 12 * v, edge = (y) => Array.from({ length: 25 }, (_, i) => {
      const t = Math.PI / 2 + (i / 24) * Math.PI;
      return P(3 + D * Math.cos(t), y, ZC + HZ * Math.sin(t));
    });
    const a = edge(-BW), b = edge(BW);
    band.setAttribute("d", poly(hull(a.concat(b))));
    bandLine.setAttribute("d", open(a));
  }
  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  const fc = P(6, 0, ZC);
  function aim(p) {
    f.t = p ? clamp((1.2 - Math.hypot(p[0] - fc[0], p[1] - fc[1]) / 140) * goal, 0.05, 1) : REST;
    read.textContent = p ? Math.round(f.t * 100) + "%" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { goal = v; }, destroy: bag.dispose };
}

hairline({
  name: "wearablehealth",
  means: "A smartwatch on a stand: its activity rings fill and its band bends deeper as the pointer nears the face.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[330, 260], [290, 210], [247, 157], null],
  mount,
});
