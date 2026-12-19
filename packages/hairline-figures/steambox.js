/**
 * Steam box: a long wooden steam box on two trestles, fed through a hose by a
 * kettle at its back end. A steamed lath slides out of the open end and bends
 * round a drum-shaped form. The pointer is where the lath should reach: it
 * wraps round the form toward it, on a spring. At rest it is bent a third of
 * the way, bright. The slider is the deepest bend.
 *
 * The pattern: a continuous aim (spotlights), the angle read round the form's
 * centre on a fixed plane.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XB = 18, XF = 40, R = 14, QY = -R, L = 70, Z0 = 33, Z1 = 41, REST = 32;
const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-90, -10, 0], [-90, 10, 0], [-62, -14, 46], [18, 14, 0], [XF + 16, QY - 16, 46], [XF, 2, 0],
    [XB + L, 0, Z0], [XF + 15, -50, Z1], [XF - 2, -44, Z1]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // kettle and its hose, at the far end
  put(solid(g), prism(P, front, at(circ(9, 40), -80, 0), at(circ(7.5, 40), -80, 0), 0, 18));
  put(solid(g), prism(P, front, at(circ(3, 20), -80, 0), null, 18, 22));
  const hose = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    hose.push(P(lerp3(-80, -70, -56, t), 4 * Math.sin(t * Math.PI), lerp3(22, 6, 30, t)));
  }
  mk("path", { d: open(hose), class: "nf sil" }, g);

  // trestles: splayed legs, then the beam
  for (const x of [-48, 4]) {
    mk("path", { d: seg(P(x, -11, 26), P(x, -18, 0)) + seg(P(x, 11, 26), P(x, 18, 0)), class: "nf sil" }, g);
    const [r, i] = rings(x - 3, -14, x + 3, 14, 1, 0.6);
    put(solid(g), prism(P, front, r, i, 26, 30));
  }
  // the box, with its battens
  const [br, bi] = rings(-62, -9, XB, 9, 2, 1);
  put(solid(g), prism(P, front, br, bi, 30, 46));
  const batt = mk("path", { class: "nf lo" }, g);
  batt.setAttribute("d", [-40, -16, 6].map((x) => seg(P(x, 9, 30.5), P(x, 9, 45.5))).join(""));
  mk("path", { d: poly([P(XB, -6, 33), P(XB, 6, 33), P(XB, 6, 43), P(XB, -6, 43)]), class: "nf lo" }, g);

  // the form: a drum on a post
  put(solid(g), prism(P, front, at(circ(3, 24), XF, QY), null, 0, 26));
  put(solid(g), prism(P, front, at(circ(R, 56), XF, QY), at(circ(R - 1.6, 56), XF, QY), 26, 46));

  const lath = mk("path", { class: "sil hi" }, g), edge = mk("path", { class: "nf lo" }, g);
  const th = spring(REST);
  let last = NaN;
  function draw(a) {
    const v = Math.round(a * 20) / 20;
    if (v === last) return;
    last = v;
    const t = (v * Math.PI) / 180, rr = R + 0.8, pts = [[XB, 0], [XF, 0]];
    const n = Math.max(2, Math.ceil(v / 6));
    for (let i = 1; i <= n; i++) { const s = (t * i) / n; pts.push([XF + rr * Math.sin(s), QY + rr * Math.cos(s)]); }
    const tail = L - (XF - XB) - rr * t, e = pts[pts.length - 1];
    pts.push([e[0] + tail * Math.cos(t), e[1] - tail * Math.sin(t)]);
    const top = pts.map((p) => P(p[0], p[1], Z1)), bot = pts.map((p) => P(p[0], p[1], Z0));
    lath.setAttribute("d", poly(top.concat(bot.reverse())));
    edge.setAttribute("d", open(pts.map((p) => P(p[0], p[1], Z1 - 1.2))));
  }
  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, (Z0 + Z1) / 2);
    if (x < XB - 34 || x > XF + 64 || y < -72 || y > 44) return -1;
    return clamp((Math.atan2(x - XF, y - QY) * 180) / Math.PI, 0, max);
  }
  let cur = -1;
  function set(a) {
    cur = a;
    th.t = a < 0 ? Math.min(REST, max) : a;
    read.textContent = a < 0 ? "rest" : Math.round(a) + "°";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; set(cur < 0 ? -1 : Math.min(cur, max)); }, destroy: bag.dispose };
}

function lerp3(a, b, c, t) { return (1 - t) * (1 - t) * a + 2 * (1 - t) * t * b + t * t * c; }

hairline({
  name: "steambox",
  means: "A steam box on trestles fed by a kettle: a steamed lath slides out and bends round a form toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [60, 100, 120],
  tour: [[248, 183], [296, 177], [330, 148], null],
  mount,
});
