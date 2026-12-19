/**
 * Steelworks: a cutaway melt shop with an arc furnace and its three electrodes
 * in the corner, and an overhead crane carrying a ladle along a casting trough.
 * The pointer calls the crane along its bridge, and pulls the ladle over: the
 * nearer the viewer it comes, the further the ladle tips and pours. At rest the
 * ladle, bright, is part way over with its stream running. The slider is how far
 * the ladle may tip.
 *
 * The pattern: one part answering where the pointer is (a carriage and a tilt).
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, rrect, run, seg,
  unproj, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's kit: rounded, opaque solids and panels, projected by one camera. */
function kit(C, S) {
  const P = proj(C), front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.5) => { const m = Math.min(x1 - x0, y1 - y0), [a, b] = rings(x0, y0, x1, y1, Math.min(r, m / 2), Math.min(1, m * 0.3)); return prism(P, front, a, b, z0, z1); };
  const box = (to, ...v) => { const s = solid(to); put(s, boxD(...v)); return s; };
  const taper = (to, foot, top, inner, z0, z1) => { const s = solid(to); put(s, { sil: poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))), crease: open(ringAt(P, run(inner, front), z1)) }); return s; };
  const cone = (to, x, y, R0, R1, z0, z1) => taper(to, at(circ(R0, 48), x, y), at(circ(R1, 48), x, y), at(circ(Math.max(R1 - 1.2, R1 * 0.6), 48), x, y), z0, z1);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * S * Math.cos(i * Math.PI / 8), b + r * S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  return { P, boxD, box, cone, onY, line, bar };
}

const S = 1.72, W = 60, H = 84, YC = 22, ZC = 37, R = 16, HH = 14, REST = [10, 42];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-W - 4, W, -5], [W, -W - 4, -5], [W, W, -5], [-W - 4, -W - 4, H]], 200, 162);
  const { P, boxD, box, cone, onY, line, bar } = kit(C, S);
  const g = mk("g", {}, svg);
  box(g, -W - 4, -W - 4, W, W, -5, 0, 2);
  box(g, -W - 4, -W - 4, -W, W, 0, H, 0.8);
  box(g, -W, -W - 4, W, -W, 0, H, 0.8);
  // tall mill windows on the right wall, a rolling gate under them
  for (const x of [2, 21, 40]) { onY(g, -W, x, 46, x + 14, 76, 1); line(g, [[x + 7, -W, 47], [x + 7, -W, 75]]); line(g, [[x + 1, -W, 61], [x + 13, -W, 61]]); }
  onY(g, -W, 14, 0, 50, 36, 1);
  for (const z of [7, 14, 21, 28]) line(g, [[15, -W, z], [49, -W, z]]);
  // the crane's rail along the left wall, on brackets
  for (const y of [-40, -6, 46]) box(g, -W, y, -W + 5, y + 4, 54, 64, 0.8);
  box(g, -W, -W, -W + 7, W - 2, 64, 69, 1);
  // the furnace: plinth, shell, roof and three electrodes
  box(g, -56, -56, -6, -6, 0, 5, 6);
  cone(g, -31, -31, 20, 23, 5, 34);
  cone(g, -31, -31, 24.5, 24.5, 34, 38);
  cone(g, -31, -31, 23, 13, 38, 47);
  for (const [x, y] of [[-36, -36], [-27, -38], [-32, -27]]) cone(g, x, y, 2.6, 2.6, 46, 72);
  // cast billets, stacked by the gate
  for (const [y, z] of [[-48, 0], [-34, 0], [-41, 9]]) box(g, 10, y, 50, y + 12, z, z + 9, 2);
  // the casting trough on the floor, with its cross ribs
  box(g, -46, 32, 44, 50, 0, 11, 3);
  mk("path", { d: poly(rrect(-42, 35, 40, 47, 3, 6).map((q) => P(q.u, q.v, 11))) }, g);
  for (let x = -34; x < 40; x += 12) line(g, [[x, 50, 2], [x, 50, 9]]);
  // ladle, stream and hangers
  const el = (cls) => mk("path", { class: cls }, g);
  const ropes = el("nf"), hangB = el("sil"), body = el("sil hi"), rim = el(""), metal = el("nf lo"), pour = el("sil hi"), hangA = el("sil"), beam = el("sil"), axle = el("");
  // the bridge, its near leg and the trolley ride above
  for (const y of [YC - 7, YC + 4]) box(g, -W + 1, y, W - 2, y + 3, 70, 77, 0.8);
  mk("path", { class: "sil", d: bar([[W - 5, YC - 12, 2], [W - 5, YC - 3, 70]], 2) }, g);
  mk("path", { class: "sil", d: bar([[W - 5, YC + 14, 2], [W - 5, YC + 4, 70]], 2) }, g);
  box(g, W - 9, YC - 10, W - 1, YC + 11, 69, 77, 1);
  const cab = solid(g);

  const N = 40, ring = (x, a, r, h) => Array.from({ length: N }, (_, i) => {
    const t = i * 2 * Math.PI / N, v = r * Math.sin(t), s = Math.sin(a), c = Math.cos(a);
    return P(x + r * Math.cos(t), YC + v * c + h * s, ZC - v * s + h * c);
  });
  const sx = spring(REST[0]), st = spring(REST[1]);
  let last = "";
  function draw() {
    const key = sx.x.toFixed(2) + "," + st.x.toFixed(2);
    if (key === last) return;
    last = key;
    const x = sx.x, a = rad(st.x), k = R + 3;
    ropes.setAttribute("d", [-8, 8].map((u) => seg(P(x + u, YC, 62), P(x + u, YC, 74))).join(""));
    hangB.setAttribute("d", bar([[x - k, YC, ZC], [x - k, YC, 60]], 1.6));
    hangA.setAttribute("d", bar([[x + k, YC, ZC], [x + k, YC, 60]], 1.6));
    beam.setAttribute("d", bar([[x - k, YC, 61], [x + k, YC, 61]], 2.6));
    axle.setAttribute("d", bar([[x + k, YC, ZC]], 3));
    body.setAttribute("d", poly(hull(ring(x, a, R, HH).concat(ring(x, a, R * 0.76, -HH)))));
    rim.setAttribute("d", poly(ring(x, a, R - 2, HH)));
    metal.setAttribute("d", poly(ring(x, a, R - 4.5, HH)));
    const on = clamp((st.x - 24) / 14, 0, 1), y = YC + (R - 1) * Math.cos(a) + HH * Math.sin(a), z = ZC - (R - 1) * Math.sin(a) + HH * Math.cos(a);
    pour.setAttribute("d", on > 0.02 ? bar([[x, y, z], [x, y, lerp(z, 11, on)]], 1.9 * on) : "");
    put(cab, boxD(x - 11, YC - 9, x + 11, YC + 9, 77, 83, 2));
  }
  const B = register(stage, (dt) => { const m = stepS(sx, dt), n = stepS(st, dt); draw(); return m || n; });
  bag.add(B.unregister);
  function aim(x, t, txt) { sx.t = x; st.t = t; read.textContent = txt; B.wake(); }
  const leave = () => aim(...REST, "rest");
  bag.add(pointer(stage, {
    move: ([px, py]) => {
      const [wx, wy] = unproj(C, px, py, ZC), t = clamp((wy - 8) * 3.4, 0, max);
      aim(clamp(wx, -26, 32), t, Math.round(t) + "°");
    },
    leave,
  }));
  bag.add(() => svg.replaceChildren());
  draw(); leave();
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "steelworks",
  means: "A melt shop: the overhead crane runs to the pointer and tips its ladle, pouring steel into the casting trough.",
  rules: [3, 5, 6, 8],
  range: [60, 88, 98],
  tour: [[120, 190], [260, 190], [200, 130], null],
  mount,
});
