/**
 * Bell tuning lathe: a church bell stands mouth down on the lathe's turntable,
 * on a heavy bed, and a cutter on an arm reaches in from a column beside it.
 * The pointer coming near turns the bell after it (its ribs swing round) and
 * runs the cutter in toward the bell's waist, closer the nearer the pointer.
 * At rest the cutter stands off a little, bright. The slider is how far in
 * the cutter may run.
 *
 * The pattern: two continuous values (terrain's spring), an angle and a reach;
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PROF = [[23.5, 0], [21, 2.5], [17.5, 6.5], [14.5, 11], [12.8, 16], [12.2, 21], [11.6, 26], [8.5, 30.5], [5, 32.2]];
const ZL = 32.2, ZT = 15, XC = 60, OFF = 44, REST_E = 0.12, REST_A = 0.6;
const rAt = (z) => { for (let i = 1; i < PROF.length; i++) if (z <= PROF[i][1]) { const [r0, z0] = PROF[i - 1], [r1, z1] = PROF[i]; return lerp(r0, r1, (z - z0) / (z1 - z0)); } return 0; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-30, -28, -14], [72, 28, -14], [72, -28, -14], [-30, 28, -14], [0, 0, ZL + 5], [XC + 5, 0, 40]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // bed, turntable, hub
  let [r, i] = rings(-30, -28, 72, 28, 8, 1.6);
  put(solid(g), prism(P, front, r, i, -14, -5));
  put(solid(g), prism(P, front, circ(25, 64), circ(23.6, 64), -5, -1.5));

  // the bell, mouth down: a true outline, left chain up, back of the crown, right chain down, front of the lip
  const ring = (rr, z) => circ(rr, 64).map((q) => P(q.u, q.v, z));
  const half = (rr, z, keepFront) => circ(rr, 64).filter((q) => front(q) === keepFront).map((q) => P(q.u, q.v, z)).sort((a, b) => a[0] - b[0]);
  const L = [], R = [];
  PROF.forEach(([rr, z]) => { const pts = ring(rr, z).sort((a, b) => a[0] - b[0]); L.push(pts[0]); R.push(pts[pts.length - 1]); });
  const RT = PROF[PROF.length - 1][0];
  const outline = L.concat(half(RT, ZL, false), R.slice().reverse(), half(PROF[0][0], 0, true).reverse());
  const bell = solid(g);
  bell.sil.setAttribute("d", poly(outline));
  bell.cr.setAttribute("d", open(half(21.6, 2.4, true)) + open(half(8.5, 30.5, true)));
  const arch = (rr) => Array.from({ length: 13 }, (_, k) => { const t = (k / 12) * Math.PI; return P(rr * Math.cos(t), 0, ZL - 0.4 + rr * Math.sin(t)); });
  mk("path", { class: "sil", d: poly(arch(4.2).concat(arch(2.3).reverse())) }, g);
  const ribs = mk("path", { class: "nf lo" }, g);

  // the column and the cutter arm, nearer than the bell
  [r, i] = rings(XC - 5, -6, XC + 5, 6, 3, 1);
  put(solid(g), prism(P, front, r, i, -5, 36));
  const arm = solid(g), bit = solid(g);
  bit.sil.classList.add("hi");
  const sa = spring(REST_A), se = spring(REST_E);
  let last = "";
  function draw() {
    const key = sa.x.toFixed(3) + se.x.toFixed(3);
    if (key === last) return;
    last = key;
    let d = "";
    for (let k = 0; k < 3; k++) {
      const a = sa.x + (k * Math.PI * 2) / 3, c = Math.cos(a), s = Math.sin(a);
      if (!front({ u: c, v: s, nu: c, nv: s })) continue;
      d += open(PROF.slice(1, -2).map(([rr, z]) => P(rr * c, rr * s, z)));
    }
    ribs.setAttribute("d", d);
    const xt = lerp(OFF, rAt(ZT) + 0.6, se.x);
    [r, i] = rings(xt + 5, -2.4, XC - 4, 2.4, 1.2, 0.6);
    put(arm, prism(P, front, r, i, ZT - 1.5, ZT + 2.5));
    const tip = [[xt, 0], [xt + 6, -3.2], [xt + 6, 3.2]];
    bit.sil.setAttribute("d", poly(hull([ZT - 1, ZT + 2].flatMap((z) => tip.map(([x, y]) => P(x, y, z))))));
    bit.cr.setAttribute("d", seg(P(xt + 6, -3.2, ZT + 2), P(xt + 6, 3.2, ZT + 2)));
  }

  const B = register(stage, (dt) => { const m1 = stepS(sa, dt), m2 = stepS(se, dt); draw(); return m1 || m2; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground, its bearing and distance from the bell
  let over = false;
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0), d = Math.hypot(x, y);
    over = d < 110;
    if (over) {
      const a = Math.atan2(y, x) * 2, cur = sa.t;
      sa.t = cur + Math.atan2(Math.sin(a - cur), Math.cos(a - cur));
      se.t = Math.max(REST_E, clamp(1 - (d - 12) / 80, 0, 1) * reach);
    } else { sa.t = REST_A; se.t = REST_E; }
    show();
  }
  function show() {
    read.textContent = over ? Math.round(lerp(392, 523, se.t)) + " Hz" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move, leave: () => { over = false; sa.t = REST_A; se.t = REST_E; show(); } }));
  bag.add(() => svg.replaceChildren());
  draw();
  show();
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "belltuninglathe",
  means: "A bell tuning lathe: the bell turns after the pointer and the cutter runs in toward it, closer as it nears.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[165, 215], [216, 177], [250, 225], null],
  mount,
});
