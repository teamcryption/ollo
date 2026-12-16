/**
 * Writing automaton: a clockwork desk with a sheet on its lid, a post and an
 * arm that hold a quill to the paper, and a winding key on its side. The
 * pointer winds the mechanism: the further right it moves across the desk,
 * the more turns the key takes, and the quill runs on along its line of
 * loops, leaving the stroke behind it on the sheet. At rest a few loops are
 * written and the quill is bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous wind on one spring; the hit is a fixed band made
 * from the rest pose, read by the pointer's x on screen.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const W = 64, D = 44, H = 28, N = 12, REST = 3.3, KEY = [W, 22, 14];
const tipAt = (t) => [18 + 2.4 * t - 2.6 * Math.sin(2 * Math.PI * t), 25 + 4 * Math.cos(2 * Math.PI * t)];
const ball = (P, c, r, n = 10) => {
  const o = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, s = Math.sin(a) * r, k = Math.cos(a) * r;
    o.push(P(c[0] + k, c[1] + s, c[2]), P(c[0] + k, c[1], c[2] + s), P(c[0], c[1] + k, c[2] + s));
  }
  return o;
};
const rod = (P, a, b, r) => poly(hull(ball(P, a, r).concat(ball(P, b, r))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, 0, H], [10, 15, 60], [42, 18, 60], [W + 10, 30, 22], [W + 10, 14, 6]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(0, 0, W, D, 3, 1.5);
  put(solid(g), prism(P, front, cr, ci, 0, H));
  // a drawer line and its pull on the front, a plate under the key on the side
  mk("path", { class: "nf lo", d: open([P(6, D, 19), P(W - 6, D, 19)]) }, g);
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return P(W, KEY[1] + 5 * Math.cos(a), KEY[2] + 5 * Math.sin(a)); })) }, g);
  mk("path", { class: "sil", d: rod(P, KEY, [W + 6, KEY[1], KEY[2]], 1.3) }, g);
  const bow = mk("path", { class: "sil" }, g);
  const [sr, si] = rings(14, 8, 52, 38, 1, 0.6);
  put(solid(g), prism(P, front, sr, si, H, H + 0.8));
  const trail = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "sil", d: rod(P, [8, 20, H], [8, 20, 50], 2) }, g);
  const arm = mk("path", { class: "sil" }, g), quill = mk("path", { class: "nf sil" }, g), feather = mk("path", { class: "sil" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-3) return;
    drawn = t;
    const pts = [];
    for (let s = 0; s < t; s += 0.04) { const [x, y] = tipAt(s); pts.push(P(x, y, H + 0.8)); }
    const [px, py] = tipAt(t);
    pts.push(P(px, py, H + 0.8));
    trail.setAttribute("d", pts.length > 1 ? open(pts) : "");
    arm.setAttribute("d", rod(P, [8, 20, 50], [px - 3, py - 4, 40], 1.4));
    quill.setAttribute("d", open([P(px, py, H + 0.9), P(px - 7, py - 9, 58)]));
    feather.setAttribute("d", rod(P, [px - 3.6, py - 4.6, 44], [px - 7, py - 9, 58], 2.2));
    const a = t * (Math.PI / 2), c = Math.cos(a) * 6.5, s2 = Math.sin(a) * 6.5;
    bow.setAttribute("d", rod(P, [W + 7, KEY[1] + c, KEY[2] + s2], [W + 7, KEY[1] - c, KEY[2] - s2], 2.6));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const box = [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [10, 15, 60], [W + 10, 22, 22]].map((p) => P(...p));
  const x0 = Math.min(...box.map((p) => p[0])) - 10, x1 = Math.max(...box.map((p) => p[0])) + 10;
  const y0 = Math.min(...box.map((p) => p[1])) - 16, y1 = Math.max(...box.map((p) => p[1])) + 16;
  function set(p) {
    const on = p && p[0] > x0 && p[0] < x1 && p[1] > y0 && p[1] < y1;
    sp.t = on ? clamp((p[0] - x0 - 20) / (x1 - x0 - 40), 0, 1) * N : REST;
    feather.classList.toggle("hi", !on);
    bow.classList.toggle("hi", !!on);
    read.textContent = on ? String(Math.round(sp.t)).padStart(2, "0") : "rest";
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
  name: "writingautomaton",
  means: "A writing automaton: the pointer winds its key, and the quill runs on along its line of loops on the sheet.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[103, 216], [214, 170], [276, 214], null],
  mount,
});
