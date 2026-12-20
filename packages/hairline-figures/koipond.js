/**
 * Koi pond: a round pool in a ring of boulders, stepping stones crossing it,
 * lily pads with a lotus, irises on the far bank, and six koi. The pointer is
 * a hand with food: every koi within reach swims to it and noses in, and the
 * ones too far only turn to look. At rest the koi drift in a loose round, the
 * lead one bright. The slider is how far off a koi will come from.
 *
 * The pattern: a continuous aim (terrain's spring, on a place and a heading per
 * koi); reach is measured from each koi's rest place, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, open, poly, prism, proj, ringAt, run, seg, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const RP = 58, L = 1.34, FAV = 2;
/** Rest place and heading of each koi, [x, y, degrees]. */
const KOI = [[-34, 2, 255], [-18, 25, 205], [13, 21, 150], [37, 5, 70], [-4, -36, 20], [-34, -22, 300]];
const STONES = [[46, -30, 8], [27, -21, 9], [7, -13, 8], [-13, -9, 9.5], [-30, 4, 0], [-47, 22, 0]].filter((s) => s[2]);
const PADS = [[18, 45, 7.5, 40], [33, 41, 5.5, 160], [-44, 12, 7, 300], [-37, 25, 5, 80], [-2, -49, 6, 200]];
/** Half of a koi's outline, nose to tail, [along, across]; the other half mirrors it. */
const HALF = [[11, 0.6], [9, 2.4], [5, 3.7], [0, 3.6], [-5, 2], [-8, 1.1], [-14, 4.2]];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [0, 45, 90, 135, 180, 225, 270, 315].map((a) => [68 * Math.cos((a * Math.PI) / 180), 68 * Math.sin((a * Math.PI) / 180), -5]).concat([[-46, -46, 36]]), 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const path = (d, cls, at = g) => mk("path", { d, class: cls }, at);
  put(solid(g), prism(P, front, circ(68, 96), circ(66, 96), -5, 0));
  path(poly(ringAt(P, circ(RP, 96), 0.1)), "");
  const ripples = [path("", "nf lo"), path("", "nf lo")];

  /** A boulder: a lumpy foot, a narrower shoulder, a small top. */
  function rock(x, y, r, h, sd) {
    const lump = (k) => circ(r * k, 12).map((q, i) => ({ ...q, u: x + q.u * (1 + 0.1 * Math.sin(i * 2.3 + sd)), v: y + q.v * (1 + 0.1 * Math.cos(i * 1.7 + sd)) }));
    path(poly(hull(ringAt(P, lump(1), 0).concat(ringAt(P, lump(0.88), h * 0.6), ringAt(P, lump(0.5), h)))), "sil");
    path(open(ringAt(P, run(lump(0.5), front), h)), "nf lo");
  }
  const N = 23, rim = Array.from({ length: N }, (_, i) => {
    const a = (i / N) * Math.PI * 2 + 0.1, r = 8.6 + 1.5 * Math.sin(i * 2.1);
    return [60 * Math.cos(a), 60 * Math.sin(a), r, 6.5 + 3.2 * Math.sin(i * 3.7 + 1), i];
  }).sort((a, b) => a[0] + a[1] - b[0] - b[1]);
  // the irises behind the far boulders: blades and three flowers
  const blades = [[-50, -44, -5, 22], [-48, -46, 0, 30], [-46, -48, 5, 25], [-44, -50, 9, 18], [-52, -42, -10, 16]];
  for (const [x, y, lean, h] of blades) {
    const [bx, by] = P(x, y, 0), tip = [bx + lean * 2.05, by - h * 1.78], mid = (w) => [bx + lean * 0.6 + w, by - h * 0.9];
    path(poly(fillet([[bx - 2, by], mid(-3.2), tip, mid(3.2), [bx + 2, by]], [1, 6, 0.6, 6, 1])), "sil");
  }
  for (const [x, y, lean, h] of [[-49, -45, -4, 33], [-45, -49, 7, 31]]) {
    const [bx, by] = P(x, y, 0), t = [bx + lean * 2.05, by - h * 1.78];
    path(seg([bx, by], t), "nf");
    for (const s of [-1, 1, 0]) path(poly(fillet([[t[0], t[1] + 4], [t[0] + s * 8 - 3, t[1] - 3], [t[0] + s * 6, t[1] - (s ? 7 : 11)], [t[0] + s * 8 * 0.3 + 3, t[1] - 3]], [1, 2, 1, 2])), "sil");
  }
  for (const r of rim) if (r[0] + r[1] <= 0) rock(...r);

  const koi = KOI.map(([x, y, deg], k) => {
    const grp = mk("g", {}, g), a = (deg * Math.PI) / 180;
    return {
      k, x, y, a, fins: mk("path", { class: "" }, grp), body: mk("path", { class: "sil" }, grp), marks: mk("path", { class: "nf lo" }, grp),
      eyes: [flatDot(grp, C, 0.7, "dot m"), flatDot(grp, C, 0.7, "dot m")], sx: spring(x), sy: spring(y), sa: spring(a), key: "",
    };
  });
  for (const [x, y, r] of STONES) put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - 1.2), 0, 3.5));
  for (const [x, y, r, deg] of PADS) {
    const a = (deg * Math.PI) / 180, pts = [P(x + r * 0.15 * Math.cos(a), y + r * 0.15 * Math.sin(a), 0.6)];
    for (let i = 0; i <= 28; i++) { const t = a + 0.35 + (i / 28) * (Math.PI * 2 - 0.7); pts.push(P(x + r * Math.cos(t), y + r * Math.sin(t), 0.6)); }
    path(poly(pts), "sil");
    path([1.2, 2.4, 3.6, 4.9].map((t) => seg(P(x, y, 0.6), P(x + r * 0.7 * Math.cos(a + t), y + r * 0.7 * Math.sin(a + t), 0.6))).join(""), "nf lo");
  }
  // the lotus on the biggest pad: petals from the back to the front
  const [fx, fy] = P(18, 45, 1);
  for (const [s, w, h] of [[-0.5, 4, 15], [0.5, 4, 15], [-1.25, 4, 10], [1.25, 4, 10], [0, 4.6, 12]]) {
    const tx = fx + s * 9, ty = fy - h, mx = fx + s * 5.5, my = fy - h * 0.5;
    path(poly(fillet([[fx, fy + 2], [mx - w, my], [tx, ty], [mx + w, my]], [1, 4, 0.6, 4])), "sil");
  }
  for (const r of rim) if (r[0] + r[1] > 0) rock(...r);

  function draw(f) {
    const key = [f.sx.x, f.sy.x, f.sa.x].map((v) => v.toFixed(2)).join();
    if (key === f.key) return;
    f.key = key;
    // the tail trails the turn: the body bends by how far the heading still has to go
    const c = Math.cos(f.sa.x), s = Math.sin(f.sa.x), bend = clamp(f.sa.t - f.sa.x, -1, 1) * 0.03 + (f.k % 2 ? 0.012 : -0.012);
    const at = (u, v) => { const w = v + (u < 6 ? bend * (u - 6) ** 2 : 0); return P(f.sx.x + L * (u * c - w * s), f.sy.x + L * (u * s + w * c), 0.3); };
    const line = [...HALF.map(([u, v]) => at(u, v)), at(-11.5, 0), ...HALF.slice().reverse().map(([u, v]) => at(u, -v))];
    f.body.setAttribute("d", poly(fillet(line, line.map((_, i) => (i === 6 || i === 8 ? 1 : 5)))));
    const fin = (m) => poly(fillet([at(5.5, 2.5 * m), at(1.5, 8 * m), at(0, 6.6 * m), at(1.5, 2.5 * m)], [1, 1.5, 1.5, 1]));
    f.fins.setAttribute("d", fin(1) + fin(-1));
    const spot = (u, v, r, q) => poly(Array.from({ length: 14 }, (_, i) => at(u + r * Math.cos((i / 14) * 6.2832), v + q * Math.sin((i / 14) * 6.2832))));
    f.marks.setAttribute("d", (f.k % 3 ? spot(3.4, 0.4, 2.1, 2) : "") + spot(-2.4, f.k % 2 ? 0.4 : -0.4, 2.2, 1.6) + open([at(-9, 0.4), at(-12.5, 2.4)]) + open([at(-9, -0.4), at(-12.5, -2.4)]));
    place(f.eyes[0], at(8, 1.7)); place(f.eyes[1], at(8, -1.7));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const f of koi) { const a = stepS(f.sx, dt), b = stepS(f.sy, dt), c = stepS(f.sa, dt); if (a || b || c) m = true; draw(f); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let come = [], lead = KOI.length ? FAV : 0;
    if (over) {
      const [ox, oy] = over, r = Math.hypot(ox, oy), inward = Math.atan2(-oy, -ox);
      come = koi.filter((f) => Math.hypot(f.x - ox, f.y - oy) < reach);
      // by bearing, so no two cross; near the bank they crowd in from the water side only
      come.forEach((f) => { f.rel = wrap(Math.atan2(f.y - oy, f.x - ox) - inward); });
      come.sort((a, b) => a.rel - b.rel);
      const n = come.length, span = lerp(1, 0.52, clamp(r / 25, 0, 1)) * Math.PI * 2;
      come.forEach((f, i) => {
        const t = inward + (n > 1 ? ((i + 0.5) / n - 0.5) * span : 0), d = i % 2 ? 29 : 20;
        f.sx.t = ox + d * Math.cos(t); f.sy.t = oy + d * Math.sin(t);
        f.sa.t = f.sa.t + wrap(t + Math.PI - f.sa.t);
      });
      lead = come.length ? come.reduce((a, b) => (Math.hypot(a.x - ox, a.y - oy) < Math.hypot(b.x - ox, b.y - oy) ? a : b)).k : -1;
      ripples.forEach((e, i) => e.setAttribute("d", poly(ringAt(P, disc(ox, oy, 2.2 + i * 2.6), 0.2))));
    } else ripples.forEach((e) => e.setAttribute("d", ""));
    for (const f of koi) {
      if (!come.includes(f)) {
        f.sx.t = f.x; f.sy.t = f.y;
        f.sa.t = f.sa.t + wrap((over ? Math.atan2(over[1] - f.y, over[0] - f.x) : f.a) - f.sa.t);
      }
      f.body.classList.toggle("hi", f.k === lead);
    }
    read.textContent = over ? come.length + " koi" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y), k = Math.min(1, 25 / (r || 1));
      over = r > 76 ? null : [x * k, y * k];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "koipond",
  means: "A koi pond: every koi within reach swims to the pointer and noses in, and the ones too far turn to look.",
  rules: [1, 3, 5, 8],
  range: [34, 58, 90],
  tour: [[200, 205], [84, 190], [287, 210], null],
  mount,
});
