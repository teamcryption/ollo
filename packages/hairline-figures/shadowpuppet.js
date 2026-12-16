/**
 * Shadow puppet: a flat cut-out figure standing on its central rod in a
 * weighted base, a crown on its head, one arm hanging behind and one jointed
 * arm in front, a thin control rod hanging from its hand. The pointer lifts
 * that rod: the higher it stands above the shoulder, the further the upper
 * arm swings up and the forearm bends at the elbow after it. At rest the arm
 * hangs a little forward, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous lift on one spring; the hit is a fixed box made
 * from the rest pose, and the angle reads the pointer, never the arm.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj,
  spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const S2 = Math.SQRT1_2, SH = [7, 69], UA = 15, FA = 13, REST = 38, LO = 15, HI = 160, BEND = 35;
// u runs across the screen, w toward the viewer, z up: the puppet faces the camera
const F = (u, z, w = 0) => [(u + w) * S2, (w - u) * S2, z];
const ball = (P, c, r, n = 10) => {
  const o = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, s = Math.sin(a) * r, k = Math.cos(a) * r;
    o.push(P(c[0] + k, c[1] + s, c[2]), P(c[0] + k, c[1], c[2] + s), P(c[0], c[1] + k, c[2] + s));
  }
  return o;
};
const rod = (P, a, b, r) => poly(hull(ball(P, a, r).concat(ball(P, b, r))));
const pose = (deg) => {
  const a = (deg * Math.PI) / 180, b = ((deg + BEND) * Math.PI) / 180;
  const el = [SH[0] + UA * Math.sin(a), SH[1] - UA * Math.cos(a)], hand = [el[0] + FA * Math.sin(b), el[1] - FA * Math.cos(b)];
  return { el, hand, end: [hand[0] + 5, hand[1] - 44] };
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.95);
  const ext = [F(-16, 0, -16), F(16, 0, 16), F(0, 96), F(-14, 30)];
  for (const d of [LO, 60, 100, HI]) { const q = pose(d); ext.push(F(q.hand[0], q.hand[1] + 3, 3), F(q.end[0], q.end[1], 3)); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const slab = (pts, w0, w1, cls) => {
    const fr = pts.map(([u, z]) => P(...F(u, z, w1)));
    mk("path", { class: cls, d: poly(hull(fr.concat(pts.map(([u, z]) => P(...F(u, z, w0)))))) }, g);
  };
  const disc = circ(14, 40).map((q) => ({ ...q, u: q.u, v: q.v }));
  put(solid(g), prism(P, front, disc, circ(12.4, 40), 0, 5));
  mk("path", { class: "sil", d: rod(P, F(0, 5, -1.2), F(0, 92, -1.2), 1.2) }, g);
  // the arm behind: hanging, with its own rod to the base
  const back = [[-7, 69], [-10, 56], [-7, 44]];
  mk("path", { class: "nf lo", d: open([P(...F(-7, 44, -0.8)), P(...F(-9, 8, -0.8))]) }, g);
  mk("path", { class: "sil", d: rod(P, F(...back[0], -0.8), F(...back[1], -0.8), 1.5) + rod(P, F(...back[1], -0.8), F(...back[2], -0.8), 1.4) }, g);
  // the cut-out: skirt, torso, head and crown, each a thin plate
  const round = (pts, r) => { const o = []; pts.forEach(([u, z]) => { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; o.push([u + r * Math.cos(a), z + r * Math.sin(a)]); } }); return o; };
  slab(round([[-12, 38.5], [12, 38.5], [5.5, 53], [-5.5, 53]], 1.2), 0, 1.2, "sil");
  slab(round([[-7.5, 71], [7.5, 71], [5, 54], [-5, 54]], 1.2), 0, 1.2, "sil");
  slab(round([[1, 79.5]], 6), 0, 1.2, "sil");
  slab(round([[-3.5, 85], [4.5, 85], [1.5, 94]], 1), 0, 1.2, "sil");
  mk("path", { class: "nf lo", d: open([P(...F(-5, 62, 1.2)), P(...F(5, 62, 1.2))]) + open([P(...F(-9, 45, 1.2)), P(...F(9, 45, 1.2))]) }, g);
  place(flatDot(g, C, 0.8, "dot off"), P(...F(3.5, 80.5, 1.3)));
  // the arm in front, jointed at shoulder and elbow, with its control rod
  const ctl = mk("path", { class: "nf sil" }, g), upper = mk("path", { class: "sil" }, g), fore = mk("path", { class: "sil" }, g);
  const elDot = flatDot(g, C, 0.9, "dot m");
  place(flatDot(g, C, 0.9, "dot m"), P(...F(SH[0], SH[1], 2.4)));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const d = sp.x;
    if (Math.abs(d - drawn) < 0.01) return;
    drawn = d;
    const q = pose(d);
    upper.setAttribute("d", rod(P, F(SH[0], SH[1], 2), F(q.el[0], q.el[1], 2), 1.7));
    fore.setAttribute("d", rod(P, F(q.el[0], q.el[1], 2.6), F(q.hand[0], q.hand[1], 2.6), 1.5));
    ctl.setAttribute("d", open([P(...F(q.hand[0], q.hand[1], 3.2)), P(...F(q.end[0], q.end[1], 3.2))]));
    place(elDot, P(...F(q.el[0], q.el[1], 3)));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const box = ext.map((p) => P(...p));
  const x0 = Math.min(...box.map((p) => p[0])) - 16, x1 = Math.max(...box.map((p) => p[0])) + 16;
  const y0 = Math.min(...box.map((p) => p[1])) - 10, y1 = Math.max(...box.map((p) => p[1])) + 10;
  const top = P(...F(SH[0], SH[1] + 28))[1], low = P(...F(SH[0], SH[1] - 36))[1];
  function set(p) {
    const on = p && p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1;
    sp.t = on ? LO + clamp((low - p[1]) / (low - top), 0, 1) * (HI - LO) : REST;
    for (const el of [upper, fore, ctl]) el.classList.toggle("hi", true);
    read.textContent = on ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(p), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "shadowpuppet",
  means: "A shadow puppet on its rod: the pointer lifts the control rod, and the jointed arm swings up and bends at the elbow.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 200], [170, 130], [188, 48], null],
  mount,
});
