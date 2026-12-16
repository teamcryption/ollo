/**
 * Concert stage: a trussed stage with a big screen, a drum kit, hung speaker
 * arrays and a runway out to a round thrust, a crowd on either side. Five
 * moving heads hang on the front truss: the middle one lands its beam on the
 * pointer and the others fan out around it. At rest the fan crosses the stage
 * unevenly, its middle beam bright. The slider is how wide the fan spreads.
 *
 * The pattern: a continuous aim (a spring on each coordinate of every beam);
 * the hit is on the stage floor's fixed plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, seg, solid,
} = HL;

const L = 136, S = 1.56, DZ = 12, TZ = 92, TY = 58, MID = 68;
const HEADS = [28, 48, 68, 88, 108], REST = [[26, 34], [58, 48], [68, 94], [84, 40], [116, 52]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value, over = null;
  const C = Cam(45, 0.5, S);
  fit(C, [[0, 0, -5], [L, 0, -5], [0, L, -5], [L, L, -5], [12, 10, TZ + 8]], 200, 164);
  const P = proj(C), front = facing(C);
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1) => { const s = solid(to), [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, (x1 - x0) * 0.25, (y1 - y0) * 0.25)); put(s, prism(P, front, a, b, z0, z1)); return s; };
  const drum = (to, x, y, q, z0, z1) => { const s = solid(to), at = (c) => ({ ...c, u: c.u + x, v: c.v + y }); put(s, prism(P, front, circ(q, 40).map(at), q > 3 ? circ(q - 1, 40).map(at) : null, z0, z1)); return s; };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (to, pts, r, cls = "") => mk("path", { class: cls, d: poly(hull(pts.flatMap((p) => ball(p, r)))) }, to);
  const lines = (to, list, cls = "nf lo") => mk("path", { class: cls, d: list.map((l) => open(l.map((p) => P(...p)))).join("") }, to);
  const onY = (to, y, x0, z0, x1, z1, r, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  // a truss: a square tube with its zigzag bracing on the faces we see
  const zig = (n, a, b, at) => Array.from({ length: n + 1 }, (_, i) => at(a + (b - a) * i / n, i % 2));
  const post = (to, x, y, braced) => { box(to, x - 3, y - 3, x + 3, y + 3, 0, TZ); if (braced) lines(to, [zig(12, 2, TZ - 1, (z, k) => [x - 2.4 + k * 4.8, y + 3, z]), zig(12, 2, TZ - 1, (z, k) => [x + 3, y - 2.4 + k * 4.8, z])]); };
  const g = mk("g", {}, svg);
  box(g, 0, 0, L, L, -5, 0, 8);

  // the back of the stage: two far posts, then the deck and its runway
  post(g, 12, 12); post(g, 124, 12);
  box(g, 12, 10, 124, 60, 0, DZ, 2);
  lines(g, [[[16, 60, 4], [56, 60, 4]], [[80, 60, 4], [121, 60, 4]]]);
  // the big screen: a bright sun over rolling waves
  box(g, 22, 13, 114, 17, 24, 74, 1);
  onY(g, 17, 25, 27, 111, 71, 1.5, "nf lo");
  mk("path", { class: "nf", d: poly(circ(11, 40).map((q) => P(46 + q.u, 17, 53 + q.v))) }, g);
  for (const [z, k] of [[40, 0], [33, 1.6]]) lines(g, [Array.from({ length: 42 }, (_, i) => [28 + i * 80 / 41, 17, z + 3 * Math.sin(i * 0.46 + k)])]);
  // the drum kit on its riser, and an amplifier
  box(g, 50, 22, 88, 46, DZ, DZ + 4, 2);
  box(g, 24, 24, 42, 34, DZ, DZ + 18); lines(g, [[[26, 34, DZ + 12], [40, 34, DZ + 12]]]);
  drum(g, 58, 30, 4.5, 24, 31); drum(g, 79, 30, 4.5, 24, 31);
  mk("path", { class: "sil", d: poly(hull([34, 41].flatMap((y) => circ(8, 32).map((q) => P(68 + q.u, y, 24.5 + q.v))))) }, g);
  mk("path", { class: "nf lo", d: poly(circ(6.4, 32).map((q) => P(68 + q.u, 41, 24.5 + q.v))) }, g);
  for (const x of [53, 84]) { bar(g, [[x, 38, 16], [x, 38, 36]], 0.5); mk("path", { class: "", d: poly(circ(6, 24).map((q) => P(x + q.u, 38 + q.v, 36))) }, g); }

  // the front truss on its posts, joined back by two side trusses
  for (const x of [12, 124]) box(g, x - 3, 12, x + 3, TY, TZ, TZ + 6);
  box(g, 9, 9, 127, 15, TZ, TZ + 6);
  for (const x of [12, 124]) post(g, x, TY, true);

  // runway and round thrust with a microphone
  box(g, 57, 59, 79, 88, 0, DZ, 1);
  drum(g, MID, 96, 18, 0, DZ);
  const beams = mk("g", {}, g);
  // the crowd, back rows first
  const crowd = [];
  for (const [y, xs] of [[76, [16, 30, 44, 94, 108, 122]], [92, [22, 36, 102, 116]], [108, [14, 28, 42, 96, 110, 124]], [123, [34, 50, 66, 82, 98]]]) for (const x of xs) crowd.push([x, y]);
  crowd.sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([x, y], i) => {
    if (i % 3 === 0) for (const k of [-1, 1]) bar(g, [[x + k * 3, y, 7], [x + k * 4.5, y, 17]], 0.8);
    bar(g, [[x - 1.5, y, 2], [x + 1.5, y, 2], [x - 1.5, y, 7], [x + 1.5, y, 7]], 2);
    bar(g, [[x, y, 13]], 2.7);
  });

  // line arrays: boxes hung in a curve off the truss ends
  const array = (x) => {
    for (let i = 6; i >= 0; i--) {
      const y = TY + 5 - Math.max(0, i - 3) * 1.2, z = TZ - 8 - i * 6.6;
      box(g, x - 8, y, x + 8, y + 9, z, z + 6); lines(g, [[[x - 5, y + 9, z + 3], [x + 5, y + 9, z + 3]]]);
    }
  };
  array(12);
  box(g, 9, TY - 3, 127, TY + 3, TZ, TZ + 6);
  lines(g, [zig(28, 11, 125, (x, k) => [x, TY + 3, TZ + 0.8 + k * 4.4])]);
  const heads = HEADS.map((x, i) => ({
    x, pool: mk("path", { class: "nf" }, beams), beam: mk("path", { class: "nf" }, g), can: mk("path", { class: "sil" }, g),
    sx: spring(REST[i][0]), sy: spring(REST[i][1]),
  }));
  array(124); // it hangs in front of the beams
  for (const el of [heads[2].pool, heads[2].beam]) el.classList.add("hi");

  const draw = () => heads.forEach((h) => {
    const key = h.sx.x.toFixed(2) + "," + h.sy.x.toFixed(2);
    if (key === h.last) return;
    h.last = key;
    const x = h.sx.x, y = h.sy.x, from = [h.x, TY, TZ - 5], v = [x - h.x, y - TY, DZ - from[2]], d = Math.hypot(...v), tip = from.map((c, i) => c + v[i] / d * 8);
    h.can.setAttribute("d", poly(hull([...ball(from, 2.6), ...ball(tip, 3.6)])));
    h.pool.setAttribute("d", poly(circ(10, 40).map((q) => P(x + q.u, y + q.v, DZ))));
    const a = P(...tip), [px, py] = P(x, y, DZ), [q] = [P(x + 10 * Math.SQRT1_2, y - 10 * Math.SQRT1_2, DZ)], r = q[0] - px;
    h.beam.setAttribute("d", seg([a[0] - 4, a[1] + 2], [px - r, py]) + seg([a[0] + 4, a[1] + 2], [px + r, py]));
  });
  const B = register(stage, (dt) => { let m = false; for (const h of heads) { const a = stepS(h.sx, dt), b = stepS(h.sy, dt); m = a || b || m; } draw(); return m; });
  bag.add(B.unregister);
  function aim() {
    heads.forEach((h, i) => {
      const k = i - 2;
      h.sx.t = clamp(over ? over[0] + k * wide : MID + (REST[i][0] - MID) * (0.6 + wide / 45), 14, 122);
      h.sy.t = over ? clamp(over[1] - Math.abs(k) * wide * 0.35, 24, 112) : REST[i][1];
    });
    read.textContent = over ? Math.round(Math.atan2(over[0] - MID, TZ - DZ) * 180 / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], DZ); over = [clamp(x, 18, 118), clamp(y, 26, 112)]; aim(); },
    leave: () => { over = null; aim(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); aim();
  return { set: (v) => { wide = v; aim(); }, destroy: bag.dispose };
}

hairline({
  name: "concertstage",
  means: "A concert stage: the moving heads on the front truss sweep their beams to the pointer and fan out around it.",
  rules: [1, 3, 5, 8],
  range: [8, 18, 28],
  tour: [[110, 180], [290, 170], [200, 200], null],
  mount,
});
