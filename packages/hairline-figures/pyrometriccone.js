/**
 * Pyrometric cones: four slender cones set in a clay pad, each leaning a few
 * degrees. The pointer's place along the row is the kiln's heat: every cone
 * whose temperature has passed bends over toward the pad, the next one only
 * starting to droop. At rest the first cone is down and the second bending,
 * bright. The slider is how soft each cone is (how gradually it falls).
 *
 * The pattern: a continuous value (a spring) read out along a single row.
 */
const {
  Cam, clamp, fit, facing, fillet, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const GAP = 17, L = 36, W = 4.4, PZ = 6, LEAN = 0.14, BEND = 2.0, TH = [0.15, 0.35, 0.55, 0.75], REST = 0.42;
const XS = TH.map((_, k) => k * GAP), X1 = XS[3] + 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let soft = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-12, -12, 0], [X1, 34, 0], [X1, -12, 0], [-12, 34, 0], [0, 0, PZ + L], [XS[3], 0, PZ + L]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-12, -12, X1, 34, 5, 1.6);
  put(solid(g), prism(P, front, pr, pi, 0, PZ));
  const cones = XS.map((x, k) => ({ k, x, sil: mk("path", { class: "sil" }, g), edge: mk("path", { class: "nf lo" }, g), last: NaN }));
  const heat = spring(REST);

  /** One cone, bent by b (0 upright, 1 down on the pad), as a projected outline. */
  function draw(c, b) {
    if (b === c.last) return;
    c.last = b;
    let y = -2, z = PZ;
    const lefts = [], rights = [], ridge = [];
    for (let i = 0; i <= 12; i++) {
      const s = i / 12, ph = LEAN + b * BEND * s, w = W * (1 - s) + 0.35;
      if (i > 0) { y += Math.sin(ph) * (L / 12); z += Math.cos(ph) * (L / 12); }
      const ny = Math.cos(ph), nz = -Math.sin(ph);
      const pts = [P(c.x - w, y - ny * w * 0.4, z - nz * w * 0.4), P(c.x + w, y - ny * w * 0.4, z - nz * w * 0.4), P(c.x, y + ny * w * 0.7, z + nz * w * 0.7)];
      const t = P(c.x, y + Math.sin(ph), z + Math.cos(ph)), o = P(c.x, y, z), dx = t[0] - o[0], dy = t[1] - o[1];
      const side = (p) => -dy * (p[0] - o[0]) + dx * (p[1] - o[1]);
      pts.sort((p, q) => side(q) - side(p));
      lefts.push(pts[0]); rights.push(pts[2]); ridge.push(P(c.x, y + ny * w * 0.7, z + nz * w * 0.7));
    }
    const out = lefts.concat(rights.reverse());
    c.sil.setAttribute("d", poly(fillet(out, out.map(() => 0.7), 2)));
    c.edge.setAttribute("d", open(ridge.slice(1, 11)));
  }

  const bends = () => cones.map((c, k) => clamp((heat.x - TH[k]) / soft, 0, 1));
  const B = register(stage, (dt) => {
    const m = stepS(heat, dt), bs = bends();
    cones.forEach((c, k) => draw(c, Math.round(bs[k] * 1000) / 1000));
    return m;
  });
  bag.add(B.unregister);

  const s0 = P(XS[0], 0, PZ), s1 = P(XS[1], 0, PZ), s3 = P(XS[3], 0, PZ), my = (s0[1] + s3[1]) / 2 - 30;
  let over = false;
  function retarget(h) {
    heat.t = h;
    const k = Math.max(0, TH.filter((t) => t < h).length - 1);
    cones.forEach((c, j) => c.sil.classList.toggle("hi", j === k));
    read.textContent = over ? Math.round(1000 + h * 320) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = sx > s0[0] - 50 && sx < s3[0] + 50 && Math.abs(sy - my) < 110;
      retarget(over ? clamp(TH[0] + 0.12 + 0.2 * (sx - s0[0]) / (s1[0] - s0[0]), 0, 1) : REST);
    },
    leave: () => { over = false; retarget(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget(REST);
  return { set: (v) => { soft = v; cones.forEach((c) => { c.last = NaN; }); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "pyrometriccone",
  means: "Four pyrometric cones in a clay pad: the pointer raises the heat along the row and each cone bends over in turn.",
  rules: [1, 3, 5, 8],
  range: [0.1, 0.2, 0.32],
  tour: [[150, 135], [209, 110], [268, 140], null],
  mount,
});
