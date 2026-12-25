/**
 * Hotel spa: an open-top cutaway of an indoor pool hall. Two back walls with
 * tall windows, a steam room cabin in the far corner with a glass door, a
 * sunken pool with ripples and three loungers along the front. The nearer the
 * pointer comes to the steam room, the wider its door swings open. At rest the
 * door stands ajar, bright. The slider is how far the door can open.
 *
 * The pattern: a continuous reach (spring), picked on the ground plane.
 */
const {
  Cam, clamp, facing, fillet, fit, open, poly, prism, proj, put, rings, ringAt, rrect, run, solid,
  spring, stepS, unproj, disposer, mk, pointer, register,
} = HL;

const W = 130, D = 100, H = 40, REST = 20, HX = 40, HY0 = 12, DW = 16, DH = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-3, -3, -4], [W, D, -4], [W, -3, -4], [-3, D, -4], [0, 0, H], [W, 0, H], [0, D, H]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (pts, cls = "") => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => 1))), class: cls }, g);
  const line = (pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, g);

  box(-3, -3, W, D, -4, 0, 4, 1.6);
  box(0, 0, W, 4, 0, H, 1.5, 0.8);
  box(0, 4, 4, D, 0, H, 1.5, 0.8);
  // tall windows on the back wall, one on the side wall
  for (const x of [56, 80, 104]) { face([[x, 4, 10], [x + 16, 4, 10], [x + 16, 4, 34], [x, 4, 34]], "nf lo"); line([[x + 8, 4, 10], [x + 8, 4, 34]]); }
  face([[4, 54, 10], [4, 84, 10], [4, 84, 32], [4, 54, 32]], "nf lo"); line([[4, 69, 10], [4, 69, 32]]);
  // the steam room cabin, its doorway and the bench inside
  box(4, 4, HX, 36, 0, 34, 2, 1);
  face([[HX, HY0, 0], [HX, HY0 + DW, 0], [HX, HY0 + DW, DH], [HX, HY0, DH]], "");
  line([[HX, HY0 + 2, 10], [HX, HY0 + DW - 2, 10]]);
  const door = mk("path", { class: "sil" }, g), port = mk("path", { class: "nf lo" }, g);
  // the sunken pool: coping, far inner wall, waterline and ripples
  const pool = rrect(56, 28, 122, 70, 8, 8), inner = rrect(59, 31, 119, 67, 6, 8);
  mk("path", { d: poly(ringAt(P, pool, 0)), class: "nf" }, g);
  mk("path", { d: poly(ringAt(P, inner, 0)), class: "nf lo" }, g);
  mk("path", { d: open(ringAt(P, run(inner, (s) => !front(s)), -3)), class: "nf lo" }, g);
  for (const [x, y, l] of [[72, 42, 14], [92, 52, 18], [80, 60, 10]]) line([[x, y, 0], [x + l, y, 0]]);
  line([[110, 31, 0], [110, 31, -3]]); line([[114, 31, 0], [114, 31, -3]]);
  // loungers along the front
  for (const x of [58, 80, 102]) {
    box(x + 1, 80, x + 3, 82, 0, 4, 0.8, 0.4); box(x + 10, 80, x + 12, 82, 0, 4, 0.8, 0.4);
    box(x, 79, x + 13, 96, 4, 6, 2, 0.8);
    face([[x, 80, 6], [x + 13, 80, 6], [x + 13, 75, 16], [x, 75, 16]]);
    box(x + 1, 93, x + 3, 95, 0, 4, 0.8, 0.4); box(x + 10, 93, x + 12, 95, 0, 4, 0.8, 0.4);
  }

  const ang = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const r = (a * Math.PI) / 180, ex = HX + DW * Math.sin(r), ey = HY0 + DW * Math.cos(r);
    const q = (t, z) => [HX + (ex - HX) * t, HY0 + (ey - HY0) * t, z];
    door.setAttribute("d", poly(fillet([q(0, 0), q(1, 0), q(1, DH), q(0, DH)].map((p) => P(...p)), [1, 1, 1, 1])));
    port.setAttribute("d", poly(fillet([q(0.25, 13), q(0.75, 13), q(0.75, 24), q(0.25, 24)].map((p) => P(...p)), [2, 2, 2, 2])));
  }
  const B = register(stage, (dt) => { const m = stepS(ang, dt); draw(ang.x); return m; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -3 || y < -3 || x > W || y > D) return leave();
    const d = Math.hypot(x - HX, y - (HY0 + DW / 2));
    const a = Math.round(clamp(REST + (max - REST) * (1 - d / 90), 8, max));
    ang.t = a;
    door.classList.add("hi");
    read.textContent = a + "°";
    B.wake();
  }
  function leave() { ang.t = REST; door.classList.add("hi"); read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "hotelspa",
  means: "An indoor spa pool with loungers and a steam room: the nearer the pointer comes, the wider the steam room door swings open.",
  rules: [1, 3, 5, 8],
  range: [40, 100, 120],
  tour: [[150, 250], [260, 220], [211, 166], null],
  mount,
});
