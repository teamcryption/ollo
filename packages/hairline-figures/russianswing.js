/**
 * Russian swing: a circus swing, a broad platform hung on rigid arms from a
 * beam, the beam carried on two posts braced from behind. The pointer is the
 * push: the further it reaches out in front, the higher the platform swings up
 * on its arms, which stay straight. At rest the platform hangs a little out of
 * true, bright. The slider is how quickly it answers (a stiffer or softer
 * spring).
 *
 * The pattern: a continuous aim on one moving part; the hit is a fixed screen
 * band and the platform is painted last, in front of the frame behind it.
 */
const {
  Cam, fit, proj, poly, hull, fillet, seg, clamp, rad, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const W = 64, H = 76, LR = 56, D = 11, TH = 2.6, REST = 14, MAX = 72;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  const box = [[-3, -32, 0], [W + 3, -32, 0], [-3, 2, 0], [W + 3, 2, 0], [0, 0, H + 3], [W, 0, H + 3], [0, 64, 64], [W, 64, 64]];
  fit(C, box, 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const tube = (A, B, r, n = 20) => {
    const d = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], l = Math.hypot(...d), e = d.map((v) => v / l);
    let u = Math.abs(e[2]) < 0.9 ? [e[1], -e[0], 0] : [1, 0, 0];
    const ul = Math.hypot(...u); u = u.map((v) => v / ul);
    const w = [e[1] * u[2] - e[2] * u[1], e[2] * u[0] - e[0] * u[2], e[0] * u[1] - e[1] * u[0]], pts = [];
    for (const Q of [A, B]) for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, c = Math.cos(t) * r, s = Math.sin(t) * r; pts.push(P(Q[0] + c * u[0] + s * w[0], Q[1] + c * u[1] + s * w[1], Q[2] + c * u[2] + s * w[2])); }
    return poly(hull(pts));
  };
  for (const x of [0, W]) {
    mk("path", { class: "sil", d: tube([x, -30, 0], [x, 0, H * 0.82], 1.5) }, g);
    mk("path", { class: "sil", d: tube([x, 0, 0], [x, 0, H], 2.2) }, g);
  }
  mk("path", { class: "sil", d: tube([-4, 0, H], [W + 4, 0, H], 2.6, 28) }, g);
  const arms = mk("path", { class: "nf sil" }, g), plate = mk("path", { class: "sil" }, g), crease = mk("path", { class: "nf lo" }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const a = rad(sp.x), ca = Math.cos(a), sa = Math.sin(a);
    const cy = LR * sa, cz = H - LR * ca, t = [ca, sa], r = [sa, -ca];
    const pt = (x, s, h) => P(x, cy + s * t[0] + h * r[0], cz + s * t[1] + h * r[1]);
    let d = "";
    for (const x of [8, W - 8]) d += seg(P(x, 0, H), pt(x, -D, 0)) + seg(P(x, 0, H), pt(x, D, 0));
    arms.setAttribute("d", d);
    const pts = [];
    for (const x of [5, W - 5]) for (const s of [-D, D]) for (const h of [0, TH]) pts.push(pt(x, s, h));
    const hl = hull(pts);
    plate.setAttribute("d", poly(fillet(hl, hl.map(() => 1.6))));
    const h = -0.612 * sa + 0.5 * ca > 0 ? 0 : TH, b = 1.3;
    crease.setAttribute("d", poly([pt(5 + b, -D + b, h), pt(W - 5 - b, -D + b, h), pt(W - 5 - b, D - b, h), pt(5 + b, D - b, h)]));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const s0 = P(W, 0, 0)[0], s1 = P(0, 64, 0)[0];
  const pts = box.map((q) => P(...q)), bx0 = Math.min(...pts.map((p) => p[0])) - 12, bx1 = Math.max(...pts.map((p) => p[0])) + 12;
  const by0 = Math.min(...pts.map((p) => p[1])) - 12, by1 = Math.max(...pts.map((p) => p[1])) + 12;
  function set(f) {
    const deg = f == null ? REST : Math.round(f * MAX);
    sp.t = deg;
    plate.classList.add("hi");
    read.textContent = f == null ? "rest" : deg + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([x, y]) => (x < bx0 || x > bx1 || y < by0 || y > by1 ? set(null) : set(clamp((x - s0) / (s1 - s0), 0, 1))),
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "russianswing",
  means: "A Russian swing on its beam: the further the pointer reaches out in front, the higher the platform swings up on its rigid arms.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[250, 250], [170, 240], [100, 250], null],
  mount,
});
