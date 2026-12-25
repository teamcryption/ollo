/**
 * Ski slope: a snowy hill falling from a lodge at the top, five slalom gates
 * down the run and firs along both edges. The skier runs the gates to the
 * pointer, leaving the track behind. At rest the skier is partway down. The
 * slider is how wide the turns swing.
 *
 * The pattern: one spring along the run; the hit is each gate's own place on
 * the hill, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, mk, open, pointer, poly, prism, proj, put, register, rings, solid, spring, stepS, disposer,
} = HL;

const S = 1.94, W = 44, TOP = 64, GX = [-28, -11, 6, 23, 40], REST = 0.3;
const zAt = (x) => (x < -40 ? TOP : 4 + (TOP - 4) * (1 - Math.min(1, (x + 40) / 104)) ** 1.35);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-66, -W, TOP], [-54, -18, TOP + 33], [66, W, -4], [-66, W, -4], [66, -W, 0]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, c] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, c, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0, n = 24) => { const at = (R) => circ(R, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p); put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1)); return s; };
  const face = (p, pts, cls = "") => mk("path", { class: cls, d: poly(pts.map((q) => P(...q))) }, p);
  const line = (p, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, p);
  // a limb: the hull of round joints [x, y, z, r]
  const limb = (js) => poly(hull(js.flatMap(([x, y, z, r]) => { const [a, b] = P(x, y, z); return Array.from({ length: 14 }, (_, i) => [a + r * S * Math.cos(i * 0.4488), b + r * S * Math.sin(i * 0.4488)]); })));
  const xs = Array.from({ length: 45 }, (_, i) => -66 + i * 3), edge = (y) => xs.map((x) => [x, y, zAt(x)]);
  // the hill: its whole outline, then the near edge of the snow, then the rock line under it
  mk("path", { class: "sil", d: poly(fillet([...edge(-W), [66, -W, -5], [66, W, -5], [-66, W, -5], [-66, W, TOP]].map((q) => P(...q)), [5, ...xs.slice(1).map(() => 1), 3, 6, 6, 5])) }, g);
  line(g, [...edge(W - 1.5).slice(1), [64.5, W - 3, zAt(64.5)], [64.5, -W + 2, zAt(64.5)]], "nf");
  line(g, xs.slice(1, -1).map((x, i) => [x, W, zAt(x) * 0.8 - 5 + 2.4 * Math.sin(i * 1.3)]));
  const track = mk("path", { class: "nf sil" }, g);

  const items = [], add = (d) => { const el = mk("g", {}, g); items.push({ d, el }); return el; };
  const fir = (x, y, h) => {
    const z = zAt(x), p = add(x + y), r = h * 0.27;
    cyl(p, x, y, 1.4, z - 1, z + h * 0.2);
    for (const [a, b, k] of [[0.16, 0.62, 1], [0.4, 0.82, 0.78], [0.62, 1, 0.55]])
      mk("path", { class: "sil", d: poly(hull([...circ(r * k, 20).map((q) => P(x + q.u, y + q.v, z + h * a)), P(x - 0.3, y, z + h * b), P(x + 0.3, y, z + h * b)])) }, p);
  };
  for (const [x, y, h] of [[-30, -37, 26], [-12, -35, 21], [5, -38, 25], [27, -36, 19], [49, -37, 23], [-44, 36, 22], [-22, 37, 18], [30, 37, 20]]) fir(x, y, h);
  // the lodge: log walls under a steep roof with deep eaves, its gable to the run
  const L = add(-66 - 10), lx0 = -62, lx1 = -44, ly0 = -28, ly1 = 4, e = TOP + 13, r = TOP + 29, ym = (ly0 + ly1) / 2;
  face(L, [[lx1, ly0, TOP], [lx1, ly1, TOP], [lx1, ly1, e], [lx1, ym, r - 2], [lx1, ly0, e]], "sil");
  face(L, [[lx0, ly1, TOP], [lx1, ly1, TOP], [lx1, ly1, e], [lx0, ly1, e]], "sil");
  face(L, [[lx1, ym - 3.5, TOP], [lx1, ym + 3.5, TOP], [lx1, ym + 3.5, TOP + 10], [lx1, ym - 3.5, TOP + 10]]);
  for (const y of [ly0 + 3.5, ly1 - 8.5]) face(L, [[lx1, y, TOP + 4.5], [lx1, y + 5, TOP + 4.5], [lx1, y + 5, TOP + 10], [lx1, y, TOP + 10]]);
  face(L, [[lx0 + 5, ly1, TOP + 4], [lx1 - 5, ly1, TOP + 4], [lx1 - 5, ly1, TOP + 10], [lx0 + 5, ly1, TOP + 10]]);
  const ex = lx1 + 4, dr = 16 / 16 * 4;
  face(L, [[lx0, ym, r], [ex, ym, r], [ex, ly1 + 4, e - dr], [lx0, ly1 + 4, e - dr]], "sil");
  face(L, [[ex, ym, r], [ex, ly1 + 4, e - dr], [ex, ly1 + 4, e - dr - 3], [ex, ym, r - 3.4], [ex, ly0 - 4, e - dr - 3], [ex, ly0 - 4, e - dr]], "sil");
  box(L, -58, -5, -53, 0, e + 1, r + 4, 0.8, 0.6);

  const yAt = (i) => (i % 2 ? 1 : -1) * 13;
  const gates = GX.map((x, i) => {
    const y = yAt(i), z = zAt(x), p = add(x + y), o = i % 2 ? 1 : -1, ys = [y + o * 2, y + o * 13];
    for (const q of ys) mk("path", { class: "sil", d: limb([[x, q, z, 0.55], [x, q, z + 15, 0.55]]) }, p);
    const flag = mk("path", { class: "sil" }, p);
    return { x, z, ys, flag, sway: spring(0), drawn: NaN };
  });
  const skier = mk("g", {}, g), body = Array.from({ length: 9 }, () => mk("path", { class: "sil" }, skier));
  items.sort((a, b) => a.d - b.d).forEach((it) => g.append(it.el));

  let over = null, amt = value, last = "", slot;
  const run = spring(REST), swing = spring(value);
  const spot = (t) => { const x = lerp(GX[0], GX[1], t); return [x, -Math.cos(Math.PI * t) * 12.5 * swing.x, zAt(x)]; };
  function draw() {
    const key = run.x.toFixed(3) + swing.x.toFixed(3);
    if (key === last) return;
    last = key;
    const t = run.x, [x, y, z] = spot(t), [x2, y2, z2] = spot(t + 0.06);
    const n = Math.hypot(x2 - x, y2 - y) || 1, ux = (x2 - x) / n, uy = (y2 - y) / n, fall = (z2 - z) / n;
    const pts = [];
    for (let s = -0.7; s < t; s += 0.06) pts.push(spot(s));
    pts.push([x, y, z]);
    track.setAttribute("d", [-1.5, 1.5].map((o) => open(pts.map(([a, b, c]) => P(a, b + o, c)))).join(""));
    const tip = Math.sin(Math.PI * t) * -3, q = (f, s, h, r) => [x + ux * f - uy * s + 0, y + uy * f + ux * s + (tip * h) / 15, z + fall * f + h, r];
    const parts = [
      [q(-8, -2, 0.6, 0.6), q(9, -2, 0.6, 0.6)], [q(-8, 2, 0.6, 0.6), q(9, 2, 0.6, 0.6)],
      [q(0, -2, 1, 1.2), q(2.4, -2, 5, 1.4), q(-1, -1.4, 8.5, 1.5)], [q(0, 2, 1, 1.2), q(2.4, 2, 5, 1.4), q(-1, 1.4, 8.5, 1.5)],
      [q(4, -5, 10, 0.4), q(-7, -6, 3, 0.4)], [q(-1, 0, 8.5, 2.2), q(3, 0, 15, 2.5)], [q(2.6, 2, 14.4, 1.1), q(4.5, 5, 10, 1.1)], [q(4, 5, 10, 0.4), q(-7, 6, 3, 0.4)], [q(4.8, 0, 19.2, 2.6)],
    ];
    body.forEach((el, i) => el.setAttribute("d", limb(parts[i])));
    const s = items.find((it) => it.d > x + y) ?? null;
    if (s !== slot) { slot = s; g.insertBefore(skier, s ? s.el : null); }
  }
  function drawGate(a) {
    const w = a.sway.x;
    if (Math.abs(w - a.drawn) < 0.01) return;
    a.drawn = w;
    const [u, v] = a.ys, pt = (y, h, k) => P(a.x + w * k, y, a.z + h);
    const row = (h) => Array.from({ length: 9 }, (_, i) => pt(lerp(u, v, i / 8), h, Math.sin((Math.PI * i) / 8)));
    a.flag.setAttribute("d", poly([...row(14), ...row(5.5).reverse()]));
  }

  const B = register(stage, (dt) => { let m = stepS(run, dt); m = stepS(swing, dt) || m; draw(); for (const a of gates) { m = stepS(a.sway, dt) || m; drawGate(a); } return m; });
  bag.add(B.unregister);
  function retarget() {
    const t = over ?? REST, near = over === null ? 1 : Math.round(clamp(over, 0, 4));
    run.t = t; swing.t = amt;
    gates.forEach((a, i) => { a.sway.t = over === null ? 1.2 : 6 * Math.exp(-((i - over) ** 2)); a.flag.classList.toggle("hi", i === near); });
    read.textContent = over === null ? "rest" : Math.round((over + 0.7) * 85) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      // the place on the run whose resting screen point is nearest
      let bd = Infinity, bt = 0;
      for (let t = -0.1; t <= 4.4; t += 0.05) { const x = lerp(GX[0], GX[1], t), q = P(x, 0, zAt(x)), d = Math.hypot((q[0] - p[0]) * 0.6, q[1] - p[1]); if (d < bd) { bd = d; bt = t; } }
      over = bd > 90 ? null : bt;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { amt = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "skislope",
  means: "A ski slope below a lodge: the skier runs the slalom gates down to the pointer and leaves a track in the snow.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.15],
  tour: [[255, 230], [190, 150], [228, 196], null],
  mount,
});
