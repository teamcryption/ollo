/**
 * Cycle street: a length of street cut into its strips, the tram on its
 * rails at the back, a verge with three trees, a row of parked cars, and the
 * bike lane in front behind its own kerb, with three cyclists on it. The
 * pointer's place along the street leads the cyclists: they ride to it one
 * after another while the tram runs the other way. At rest they are strung
 * out, the middle one bright. The slider is how far the tram goes.
 *
 * The pattern: one continuous value from the pointer (spring), followed.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 176, D = 106, LANE = 88, GAP = [-48, 0, 46], LO = 60, HI = 120, REST = [34, 78, 138];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let run = value;
  const C = Cam(45, 0.5, 1.58);
  fit(C, [[0, 0, 34], [0, D, -5], [L, 0, -5], [L, D, -5], [20, 4, 42]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, p = g) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const slide = (el, x) => { const q = P(x, 0, 0); el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`); };
  const wheel = (x, y, z, r, n = 24) => { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; o.push(P(x + r * Math.cos(a), y, z + r * Math.sin(a))); } return poly(o); };
  const ball = (x, y, z, r) => { const p = P(x, y, z); return circ(r, 28).map((c) => [p[0] + c.u, p[1] + c.v]); };

  // the street, its strips: rails, verge, parking bays, kerb, bike lane
  box(0, 0, L, D, -5, 0, 4, 1.6);
  let rails = ""; for (const y of [8, 10, 23, 25]) rails += seg(P(1.5, y, 0), P(L - 1.5, y, 0));
  line(rails, "nf");
  let sl = ""; for (let x = 8; x < L; x += 12) sl += seg(P(x, 11, 0), P(x, 22, 0));
  line(sl);

  // the tram: a long body with a window band, doors, a raked nose and a pantograph
  const tram = mk("g", {}, g), T0 = 48, T1 = 138;
  box(T0 + 3, 8, T1 - 3, 25, 1, 5, 2, 0.8, tram);
  box(T0, 6, T1, 27, 4, 29, 5, 1.2, tram);
  let tw = "";
  for (let k = 0; k < 2; k++) {
    const x = T0 + 6 + k * 43;
    for (const [a, b] of [[0, 13], [25, 38]]) tw += poly([P(x + a, 27, 15), P(x + b, 27, 15), P(x + b, 27, 25), P(x + a, 27, 25)]);
    tw += poly([P(x + 14.5, 27, 6), P(x + 23.5, 27, 6), P(x + 23.5, 27, 25), P(x + 14.5, 27, 25)]) + seg(P(x + 19, 27, 6), P(x + 19, 27, 25));
  }
  line(tw + poly([P(T1, 10.5, 13), P(T1, 22.5, 13), P(T1, 22.5, 25), P(T1, 10.5, 25)]), "nf", tram);
  line(seg(P(T1, 10.5, 8), P(T1, 13, 8)) + seg(P(T1, 20, 8), P(T1, 22.5, 8)), "nf sil", tram);
  box(80, 11, 104, 22, 29, 31.5, 1.5, 0.8, tram);
  line(open([P(86, 16, 31.5), P(96, 16, 37), P(88, 16, 42)]) + seg(P(88, 11, 42), P(88, 21, 42)), "nf sil", tram);

  // the verge and its trees
  box(1, 32, L - 1, 42, 0, 2, 2, 1);
  const tree = (x, y) => {
    box(x - 1.2, y - 1.2, x + 1.2, y + 1.2, 2, 18, 1.2, 0.5);
    line(poly(ball(x, y, 26, 14)), "sil");
    line(open(ball(x, y, 26, 10.5).slice(1, 8)) + open(ball(x, y, 24, 6).slice(12, 19)));
  };
  // a parked car along x
  const car = (x) => {
    box(x, 47, x + 30, 62, 2, 8.6, 3.4, 1);
    box(x + 7, 48.4, x + 23, 60.6, 8.6, 14, 3, 1);
    const f = (a, b) => poly([P(x + a, 60.6, 9.4), P(x + b, 60.6, 9.4), P(x + b, 60.6, 13), P(x + a, 60.6, 13)]);
    line(f(9.4, 14.4) + f(15.6, 20.6) + poly([P(x + 23, 50.8, 9.4), P(x + 23, 58.2, 9.4), P(x + 23, 58.2, 13), P(x + 23, 50.8, 13)]));
    line(wheel(x + 6.5, 62, 3.2, 3.2) + wheel(x + 23.5, 62, 3.2, 3.2), "sil");
  };
  let bays = ""; for (let x = 8; x < L; x += 40) bays += seg(P(x, 44, 0), P(x, 64, 0));
  line(bays, "nf");
  tree(22, 37); tree(102, 37); tree(160, 37);
  car(13); car(93);
  box(1, 66, L - 1, 71, 0, 3, 2, 1);
  let dash = ""; for (let x = 6; x < L; x += 14) dash += seg(P(x, D - 4, 0), P(x + 7, D - 4, 0));
  line(dash, "nf");

  // a cyclist riding along +x: wheels, frame, legs, back, arm, head
  const limb = (p, a, b, ra, rb) => line(poly(hull(ball(a[0], a[1], a[2], ra).concat(ball(b[0], b[1], b[2], rb)))), "sil", p);
  const cyclist = () => {
    const p = mk("g", {}, g), y = LANE, R = 6.2, parts = [];
    limb(p, [0, y - 2, 14], [4, y - 2, 4.5], 2, 1.6);
    parts.push(line(wheel(-9, y, R, R) + wheel(9, y, R, R), "nf sil", p));
    line(wheel(-9, y, R, 1) + wheel(9, y, R, 1), "nf", p);
    line(open([P(-9, y, R), P(-4, y, 13.5), P(6.5, y, 14), P(0, y, 5), P(-9, y, R)]) + seg(P(0, y, 5), P(-4.6, y, 16)) + open([P(9, y, R), P(6, y, 17), P(9, y, 18)]), "nf sil", p);
    parts.push(limb(p, [-4, y, 18], [2.5, y, 29], 3.8, 4.4));
    parts.push(limb(p, [2, y + 1.5, 28], [8, y + 1.5, 19], 1.9, 1.5));
    parts.push(limb(p, [-3.4, y + 2, 17], [3.4, y + 2, 13], 3, 2.4), limb(p, [3.4, y + 2, 13], [-0.4, y + 2, 4], 2.3, 1.6));
    parts.push(line(poly(ball(5.5, y, 36, 5.6)), "sil", p));
    line(open(ball(5.5, y, 36, 5.6).slice(15, 28).map((q, i, a) => [q[0], q[1] + Math.sin((i / (a.length - 1)) * Math.PI) * 4.4])), "nf", p);
    return { p, parts, sp: spring(0), last: NaN };
  };
  const riders = REST.map(() => cyclist());
  const tr = spring(0);
  let tl = NaN;
  const B = register(stage, (dt) => {
    let m = stepS(tr, dt);
    if (tr.x !== tl) { tl = tr.x; slide(tram, tl); }
    for (const r of riders) { m = stepS(r.sp, dt) || m; if (r.sp.x !== r.last) { r.last = r.sp.x; slide(r.p, r.last); } }
    return m;
  });
  bag.add(B.unregister);
  const lit = (k) => riders.forEach((r, i) => r.parts.forEach((q) => q.classList.toggle("hi", i === k)));
  function move([sx, sy]) {
    // the lane's ground never moves: the pointer's x along it leads
    const x = clamp(unproj(C, sx, sy, 8)[0], 0, L), X = clamp(x, LO, HI);
    let best = 0;
    riders.forEach((r, k) => { r.sp.t = X + GAP[k]; if (Math.abs(r.sp.t - x) < Math.abs(X + GAP[best] - x)) best = k; });
    tr.t = clamp((90 - X) / 30, -1, 1) * run;
    lit(best);
    read.textContent = Math.round(riders[best].sp.t / 2) + " m";
    B.wake();
  }
  const leave = () => { riders.forEach((r, k) => { r.sp.t = REST[k]; }); tr.t = 0; lit(1); read.textContent = "rest"; B.wake(); };
  riders.forEach((r, k) => { r.sp.x = REST[k]; });
  bag.add(pointer(stage, { move, leave }));
  leave();
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { run = v; }, destroy: bag.dispose };
}

hairline({
  name: "cyclelanestreet",
  means: "A street in strips: tram, trees, parking and a bike lane. The pointer leads the cyclists along it as the tram runs the other way.",
  rules: [3, 1, 5, 8],
  range: [12, 24, 36],
  tour: [[135, 200], [215, 240], [170, 215], null],
  mount,
});
