/**
 * Ambulift: a truck whose rear is a boxed cabin on a scissor lift, with a
 * door in its front end, behind the driver's cab. The pointer's height says
 * where the aircraft door is: the cabin rises on its scissor legs to meet it,
 * on a spring. At rest the cabin is part way up and bright. The slider is
 * the highest the lift may go.
 *
 * The pattern: a continuous lift read from the rest pose's screen height.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 92, W = 30, CH = 14, BOX = 30, MAXH = 50, REST_H = 18, UPM = 12.5;

function rimAt(P, c, d, off, r, n = 24) {
  let u = Math.abs(d[2]) > 0.99 ? [1, 0, 0] : [d[1], -d[0], 0];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * off + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[0, 0, 0], [L, 0, 0], [L, W, 0], [0, W, 0], [0, 0, CH + 4 + MAXH + BOX], [64, W, CH + 4 + MAXH + BOX]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (gg, x, y) => {
    const s = solid(gg), a = rimAt(P, [x, y, 6], [0, 1, 0], -2, 6), b = rimAt(P, [x, y, 6], [0, 1, 0], 2, 6);
    s.sil.setAttribute("d", poly(hull(a.concat(b))));
    s.cr.setAttribute("d", poly(rimAt(P, [x, y, 6], [0, 1, 0], 2, 2.8)));
  };
  wheel(g, 16, -2); wheel(g, 76, -2);
  put(solid(g), prism(P, front, ...rings(0, 0, L, W, 4, 1.4), 5, CH));
  const farX = mk("path", { class: "nf" }, g);
  const nearX = mk("path", { class: "nf" }, g);
  const cabin = solid(g), door = mk("path", { class: "nf lo" }, g);
  const tc = solid(g), screen = mk("path", { class: "nf lo" }, g);
  put(tc, prism(P, front, ...rings(70, 1, L, W - 1, 5, 1.6), CH, CH + 24));
  screen.setAttribute("d", poly([P(L + 0.2, 5, CH + 12), P(L + 0.2, W - 5, CH + 12), P(L + 0.2, W - 5, CH + 21), P(L + 0.2, 5, CH + 21)]));
  wheel(g, 16, W + 2); wheel(g, 76, W + 2);
  const h = spring(REST_H);
  let last = NaN, over = false;

  function draw() {
    const v = Math.round(h.x * 20) / 20;
    if (v === last) return;
    last = v;
    const b = CH + 4 + v;
    const X = (y) => seg(P(6, y, CH), P(58, y, b)) + seg(P(58, y, CH), P(6, y, b)) + seg(P(6, y, b), P(58, y, b));
    farX.setAttribute("d", X(3));
    nearX.setAttribute("d", X(W - 3));
    put(cabin, prism(P, front, ...rings(2, 0, 64, W, 4, 1.6), b, b + BOX));
    door.setAttribute("d", poly([P(64.2, 9, b + 3), P(64.2, W - 9, b + 3), P(64.2, W - 9, b + BOX - 5), P(64.2, 9, b + BOX - 5)]));
  }

  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(); return m; });
  bag.add(B.unregister);

  // the hit reads the rest pose: the ground under the cabin, and how far above it the pointer is
  const base = P(32, W / 2, 0), zs = base[1] - P(32, W / 2, 1)[1], xl = P(0, W, 0)[0] - 20, xr = P(L, 0, 0)[0] + 20;
  function retarget(p) {
    over = !!p && p[0] > xl && p[0] < xr && p[1] < base[1] + 30;
    h.t = over ? clamp((base[1] - p[1]) / zs - CH - 4 - BOX / 2, 0, MAXH * top) : REST_H;
    cabin.sil.classList.add("hi");
    read.textContent = over ? ((h.t + CH + 4) / UPM).toFixed(1) + " m" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { top = v; retarget(null); }, destroy: bag.dispose };
}

hairline({
  name: "ambulift",
  means: "An ambulift: the boxed cabin rises on its scissor legs to the height of the pointer, the aircraft's door.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[179, 134], [249, 77], [200, 190], null],
  mount,
});
