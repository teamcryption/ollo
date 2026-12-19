/**
 * Serinette: the little bird organ, a wooden box with a lid, a rank of seven
 * graded pipes standing on it and a crank on its front face. The pointer turns
 * the crank: the further right across the box, the further it winds round on
 * a spring, and the pipe its pinned barrel reaches at that turn is bright. At
 * rest the crank stands at an angle and its handle is bright. The slider is
 * the top cranking speed, in rpm.
 *
 * The pattern: a continuous press read along one axis, pick by screen x.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BX = 30, BY = 20, BZ = 30, NP = 7, REST = 0.7, HZ = 14, ARM = 10, TUNE = [3, 5, 1, 6, 2, 4, 0];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.45);
  const pts = [[-BX - 2, -BY - 2, 0], [BX + 2, BY + 2, 0], [BX + 2, -BY - 2, 0], [-BX - 2, BY + 2, 0], [-21, -6, BZ + 30], [21, -6, BZ + 18], [0, BY + 12, HZ - ARM - 2]];
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-BX, -BY, BX, BY, 3, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, BZ));
  const [lr, li] = rings(-BX - 1.5, -BY - 1.5, BX + 1.5, BY + 1.5, 3.5, 1.2);
  put(solid(g), prism(P, front, lr, li, BZ, BZ + 3));
  const pipes = [];
  for (let i = 0; i < NP; i++) {
    const x = -21 + 7 * i, y = -6, h = 27 - 2.6 * i, s = solid(g);
    put(s, prism(P, front, disc(x, y, 2.5), disc(x, y, 1.8), BZ + 3, BZ + 3 + h));
    mk("path", { class: "nf lo", d: seg(P(x + 0.4, y + 2.4, BZ + 9), P(x + 2.4, y + 0.4, BZ + 9)) }, g);
    pipes.push(s);
  }
  // the crank: a boss on the front face, the arm, the handle standing out from it
  const cap = (a, b, r) => {
    const q = [];
    for (const c of [a, b]) for (let i = 0; i < 20; i++) { const t = (i / 20) * Math.PI * 2; q.push(P(c[0] + r * Math.cos(t), c[1], c[2] + r * Math.sin(t))); }
    return poly(hull(q));
  };
  mk("path", { class: "sil", d: cap([0, BY, HZ], [0, BY + 4, HZ], 3) }, g);
  const arm = mk("path", { class: "sil" }, g), handle = mk("path", { class: "sil" }, g);

  const sp = spring(REST);
  let last = NaN, lit = -2, cur = -1;
  function draw(v) {
    const r = Math.round(v * 1000) / 1000;
    if (r === last) return;
    last = r;
    const ex = ARM * Math.cos(r), ez = HZ + ARM * Math.sin(r);
    arm.setAttribute("d", cap([0, BY + 4.5, HZ], [ex, BY + 4.5, ez], 1.8));
    handle.setAttribute("d", cap([ex, BY + 5, ez], [ex, BY + 12, ez], 1.6));
    const step = Math.floor((r - REST) / (Math.PI / 3.5) + 1e-6), k = cur < 0 ? -1 : TUNE[((step % NP) + NP) % NP];
    if (k !== lit) {
      lit = k;
      pipes.forEach((s, i) => s.sil.classList.toggle("hi", i === k));
      handle.classList.toggle("hi", k < 0);
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const scr = pts.map((q) => P(...q)), xs = scr.map((q) => q[0]), ys = scr.map((q) => q[1]);
  const X0 = Math.min(...xs), X1 = Math.max(...xs), Y0 = Math.min(...ys), Y1 = Math.max(...ys);
  function hit([sx, sy]) {
    if (sx < X0 - 10 || sx > X1 + 10 || sy < Y0 - 10 || sy > Y1 + 10) return -1;
    return clamp((sx - X0 - 15) / (X1 - X0 - 30), 0, 1);
  }
  function set(p) {
    cur = p;
    sp.t = p < 0 ? REST : REST + 0.3 + p * 4 * Math.PI;
    last = NaN;
    read.textContent = p < 0 ? "rest" : Math.round((0.1 + 0.9 * p) * top) + " rpm";
    B.wake();
  }
  set(-1);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "serinette",
  means: "A serinette bird organ: the pointer turns the crank on its box, and the pipe its barrel reaches lights up.",
  rules: [1, 3, 5, 8],
  range: [30, 60, 120],
  tour: [[148, 122], [226, 161], [252, 174], null],
  mount,
});
