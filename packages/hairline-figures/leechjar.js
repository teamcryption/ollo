/**
 * Leech jar: an apothecary's urn on a round foot, a swelling body with a
 * glaze band, a short neck and rim, and a domed lid pierced with a ring of
 * air holes under its knob. The pointer opens it: the further right across
 * the jar, the higher the lid lifts off the rim and the further it tips back,
 * showing its holes and the open mouth, on a spring. At rest the lid sits a
 * little askew, bright. The slider is the furthest tip.
 *
 * The pattern: a continuous press read along one axis, pick by screen x.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZR = 64, LIFT = 16, REST = 0.1;
const disc = (r, n = 40) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 3.0);
  const pts = [[-21, -21, 0], [21, 21, 0], [21, -21, 0], [-21, 21, 0], [0, 0, ZR + LIFT + 22], [-20, 0, ZR + LIFT + 16], [20, 0, ZR + LIFT + 16], [0, 20, ZR + LIFT + 8]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the foot, the body (a hull of rings), its glaze band, the neck and the rim
  put(solid(g), prism(P, front, disc(14), disc(12.8), 0, 4));
  const body = [];
  for (const [r, z] of [[10, 4], [15, 10], [19, 20], [21, 32], [20, 42], [16, 52], [12.5, 57]]) body.push(...ringAt(P, disc(r, 48), z));
  mk("path", { d: poly(hull(body)), class: "sil" }, g);
  mk("path", { d: open(ringAt(P, run(disc(20.2, 48), front), 40)), class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(12.5), disc(11.5), 56, 60));
  put(solid(g), prism(P, front, disc(15), disc(13.4), 60, ZR));
  mk("path", { d: poly(ringAt(P, disc(11.5), ZR - 0.2)), class: "nf lo" }, g);
  // the lid: one hull, its flange line, the ring of holes, the knob
  const lid = mk("path", { class: "sil hi" }, g), flange = mk("path", { class: "nf lo" }, g);
  const holes = Array.from({ length: 7 }, () => mk("path", { class: "nf lo" }, g));
  const knob = mk("path", { class: "sil" }, g);

  const sp = spring(REST);
  let last = NaN, maxA = value;
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const a = (r * maxA * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a), dz = r * LIFT;
    const L = (u, v2, w) => P(u * ca + w * sa, v2, ZR + dz + w * ca - u * sa);
    const ring = (R, w, n = 40, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return L(cx + R * Math.cos(t), cy + R * Math.sin(t), w); });
    let pl = [];
    for (const [R, w] of [[16, 0], [16, 2.5], [14.5, 2.5], [13, 6], [9.5, 9], [4, 11]]) pl = pl.concat(ring(R, w));
    lid.setAttribute("d", poly(hull(pl)));
    const fl = [];
    for (let i = 0; i < 40; i++) { const t = (i / 40) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); fl.push({ p: L(16 * c, 16 * s, 2.5), d: 0.612 * c * ca + 0.612 * s - 0.5 * c * sa }); }
    const st = fl.findIndex((f, i) => f.d > 0 && fl[(i + 39) % 40].d <= 0), arc = [];
    for (let i = 0; i < 40 && fl[(st + i) % 40].d > 0; i++) arc.push(fl[(st + i) % 40].p);
    flange.setAttribute("d", open(arc));
    holes.forEach((h, k) => { const t = (k / 7) * Math.PI * 2 + 0.3; h.setAttribute("d", poly(ring(1.3, 8.4, 12, 9 * Math.cos(t), 9 * Math.sin(t)))); });
    let kp = [];
    for (const [R, w] of [[2.2, 10.5], [2.2, 14], [3.6, 15.5], [3.6, 17.5], [2, 19]]) kp = kp.concat(ring(R, w, 20));
    knob.setAttribute("d", poly(hull(kp)));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0 - 10) / (X1 - X0 - 20), 0, 1);
  }
  let cur = -1;
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + p * (1 - REST);
    read.textContent = p < 0 ? "rest" : Math.round((REST + p * (1 - REST)) * top) + "°";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; maxA = v; last = NaN; draw(sp.x); set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "leechjar",
  means: "An apothecary's leech jar: the pointer opens it, the pierced lid lifts off the rim and tips back to show its air holes.",
  rules: [1, 3, 5, 8],
  range: [15, 25, 35],
  tour: [[140, 250], [200, 97], [270, 260], null],
  mount,
});
