/**
 * Fan scale: a weighing scale with a fan-shaped chart standing on its plinth,
 * a needle pivoting at the fan's foot over a row of ticks, and a round pan on
 * a stem above the fan. The pointer is where the needle should point: it
 * sweeps across the fan on a spring and the pan dips with the weight it reads.
 * At rest the needle sits a third of the way up, bright.
 * The slider is how quickly the needle follows.
 *
 * The pattern: a continuous aim (spotlights' spring, on one angle); the hit
 * is the fan's fixed screen shape, which never moves.
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 14, R = 62, A0 = 158, A1 = 22, YF = 4, PANZ = PZ + R + 13, MAX = 5, FR = 0.35;
const ang = (f) => rad(lerp(A0, A1, f));
const shift = (ring, dv) => ring.map((q) => ({ ...q, v: q.v + dv }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 2.05, C = Cam(45, 0.5, S);
  const top = PZ + R;
  fit(C, [[-46, -12, 0], [46, 16, 0], [46, -12, 0], [-46, 16, 0], [-R, 2, PZ + 22], [R, 2, PZ + 22], [0, -18, PANZ + 4], [0, 22, PANZ + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const cap = (a, b, r) => { const pts = []; for (const q of [a, b]) { const [x, y] = P(...q); for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; pts.push([x + r * S * Math.cos(t), y + r * S * Math.sin(t)]); } } return poly(hull(pts)); };
  const g = mk("g", {}, svg);

  // the plinth
  const [br, bi] = rings(-46, -12, 46, 16, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, 12));
  // the fan: a thin sector plate, its foot on the plinth
  const flat = [[0, 10]];
  for (let a = A0; a >= A1; a -= 4) flat.push([R * Math.cos(rad(a)), PZ + R * Math.sin(rad(a))]);
  const rad2 = flat.map((_, i) => (i === 0 ? 6 : i === 1 || i === flat.length - 1 ? 4 : 0.4));
  const fan = fillet(flat, rad2, 4);
  const face = (y) => fan.map(([u, z]) => P(u, y, z));
  mk("path", { d: poly(hull(face(0).concat(face(YF)))), class: "sil" }, g);
  mk("path", { d: poly(face(YF)), class: "nf lo" }, g);
  // the chart: an inner arc and the ticks
  const arc = [];
  for (let a = A0 - 4; a >= A1 + 4; a -= 2) arc.push(P(44 * Math.cos(rad(a)), YF + 0.2, PZ + 44 * Math.sin(rad(a))));
  let ticks = "";
  for (let i = 0; i <= 10; i++) {
    const a = ang(0.04 + i * 0.092), r1 = i % 5 === 0 ? 57 : 52;
    ticks += seg(P(46 * Math.cos(a), YF + 0.2, PZ + 46 * Math.sin(a)), P(r1 * Math.cos(a), YF + 0.2, PZ + r1 * Math.sin(a)));
  }
  mk("path", { d: "M" + arc.map((p) => p.join(",")).join("L") + ticks, class: "nf lo" }, g);
  const needle = mk("path", { class: "sil hi" }, g);
  const hub = mk("circle", { r: 2.4, class: "dot" }, g);
  const [hx, hy] = P(0, YF + 1, PZ); hub.setAttribute("cx", hx); hub.setAttribute("cy", hy);
  // the pan on its stem
  const stem = mk("path", { class: "sil" }, g), foot = solid(g), pan = solid(g);
  const f = spring(FR, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;

  function draw() {
    const v = Math.round(f.x * 1000) / 1000;
    if (v === last) return;
    last = v;
    const a = ang(v), tip = [56 * Math.cos(a), YF + 1, PZ + 56 * Math.sin(a)], tail = [-7 * Math.cos(a), YF + 1, PZ - 7 * Math.sin(a)];
    needle.setAttribute("d", cap(tail, tip, 1.1));
    const z = PANZ - v * 4;
    stem.setAttribute("d", cap([0, 2, top - 2], [0, 2, z - 3], 1.6));
    put(foot, prism(P, front, shift(circ(8, 24), 2), shift(circ(6.5, 24), 2), z - 3, z));
    put(pan, prism(P, front, shift(circ(19, 48), 2), shift(circ(16.5, 48), 2), z, z + 3));
  }

  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit: which needle direction is nearest the pointer, from the fixed pivot
  const piv = P(0, YF, PZ), dirs = [];
  for (let i = 0; i <= 50; i++) { const a = ang(i / 50), p = P(R * Math.cos(a), YF, PZ + R * Math.sin(a)); dirs.push(Math.atan2(p[1] - piv[1], p[0] - piv[0])); }
  const xs = fan.map(([u, z]) => P(u, YF, z)), x0 = Math.min(...xs.map((p) => p[0])), x1 = Math.max(...xs.map((p) => p[0]));
  const y0 = Math.min(...xs.map((p) => p[1]));
  function aim([sx, sy]) {
    if (sx < x0 - 10 || sx > x1 + 10 || sy < y0 - 10 || sy > piv[1] + 6) return null;
    const d = Math.atan2(sy - piv[1], sx - piv[0]);
    let best = 0, bd = Infinity;
    dirs.forEach((q, i) => { const e = Math.abs(Math.atan2(Math.sin(d - q), Math.cos(d - q))); if (e < bd) { bd = e; best = i; } });
    return best / 50;
  }
  function retarget(v) {
    over = v !== null;
    f.t = over ? clamp(v, 0, 1) : FR;
    read.textContent = over ? (f.t * MAX).toFixed(1) + " kg" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => retarget(aim(p)), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { f.k = 100 * v; f.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "fanscale",
  means: "A fan-chart scale: the needle sweeps across the fan toward the pointer and the pan dips with the weight it reads.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[113, 140], [180, 110], [241, 168], null],
  mount,
});
