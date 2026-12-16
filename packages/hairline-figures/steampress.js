/**
 * Steam press: a laundry press, a padded buck shaped like a board with a
 * narrow nose on a pedestal, and a matching press head hinged on a column at
 * the back, with a handle bar along its front. The pointer over the buck
 * brings the head down onto it, closer the nearer the pointer is to the
 * buck's middle. At rest the head stands open, bright.
 * The slider is how far the head stands open at rest.
 *
 * The pattern: a continuous closing (a spring on one angle); the hit is on
 * the buck's top plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 46, HY = -18, HZ = 48, TH = 5, SHUT = 2, OPENMAX = 70;
const board = (b) => rrect(-45 + b, -15 + b, 45 - b, 15 - b, 8 - b, 6).map((q) => ({ ...q, v: q.v * lerp(1, 0.62, (q.u + 45) / 90) }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let open = value;
  const S = 2.1, C = Cam(45, 0.5, S);
  const lift = (u, v, w, th) => [u, HY + (v - HY) * Math.cos(th) - w * Math.sin(th), HZ + (v - HY) * Math.sin(th) + w * Math.cos(th)];
  const hi = rad(OPENMAX);
  fit(C, [[-34, -36, 0], [34, 20, 0], [34, -36, 0], [-34, 20, 0], lift(-45, 15, TH, hi), lift(45, 9, TH, hi), lift(0, 15, TH + 9, hi)], 200, 170);
  const P = proj(C), front = facing(C);
  const cap = (a, b, r) => { const pts = []; for (const q of [a, b]) { const [x, y] = P(...q); for (let i = 0; i < 12; i++) { const t = (i / 12) * Math.PI * 2; pts.push([x + r * S * Math.cos(t), y + r * S * Math.sin(t)]); } } return poly(hull(pts)); };
  const g = mk("g", {}, svg);

  // the foot, the back column and the pedestal, far to near
  const [fr, fi] = rings(-30, -36, 30, 18, 8, 2);
  put(solid(g), prism(P, front, fr, fi, 0, 5));
  mk("path", { d: cap([0, -30, 5], [0, -30, HZ + 10], 4), class: "sil" }, g);
  mk("path", { d: cap([0, 0, 5], [0, 0, H - 6], 5), class: "sil" }, g);
  // the buck: a padded board
  put(solid(g), prism(P, front, board(0), board(2), H - 6, H));
  // the arm from the column to the hinge, then the head and its handle
  const arm = mk("path", { class: "sil" }, g), head = mk("path", { class: "sil hi" }, g), face = mk("path", { class: "nf lo" }, g);
  const posts = mk("path", { class: "sil" }, g), bar = mk("path", { class: "sil" }, g);
  const outer = board(0), inner = board(3);
  const th = spring(open, { k: 100, c: 18 });
  let last = NaN;

  function draw() {
    const a = Math.round(th.x * 100) / 100;
    if (a === last) return;
    last = a;
    const t = rad(a), lo = outer.map((q) => P(...lift(q.u, q.v, 0, t))), up = outer.map((q) => P(...lift(q.u, q.v, TH, t)));
    head.setAttribute("d", poly(hull(lo.concat(up))));
    const top = -0.612 * Math.sin(t) + 0.5 * Math.cos(t) > 0;
    face.setAttribute("d", poly(inner.map((q) => P(...lift(q.u, q.v, top ? TH : 0, t)))));
    if (top) face.after(posts, bar); else head.before(posts, bar);
    arm.setAttribute("d", cap([0, -30, HZ + 10], lift(0, -12, TH, t), 3));
    posts.setAttribute("d", cap(lift(-16, 6, TH, t), lift(-16, 12, TH + 8, t), 1.5) + cap(lift(16, 6, TH, t), lift(16, 10, TH + 8, t), 1.5));
    bar.setAttribute("d", cap(lift(-19, 12, TH + 8, t), lift(19, 10, TH + 8, t), 2));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    let k = -1;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], H), d = Math.hypot(x / 1.8, y);
      if (d < 46) k = clamp(1 - d / 34, 0, 1);
    }
    th.t = k < 0 ? open : lerp(open * 0.7, SHUT, k);
    read.textContent = k < 0 ? "rest" : Math.round(th.t) + "°";
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { open = v; retarget(null); }, destroy: bag.dispose };
}

hairline({
  name: "steampress",
  means: "A laundry press: the hinged head swings down onto the padded buck, closer the nearer the pointer is to its middle.",
  rules: [1, 3, 5, 8],
  range: [50, 60, 70],
  tour: [[150, 145], [193, 166], [235, 182], null],
  mount,
});
