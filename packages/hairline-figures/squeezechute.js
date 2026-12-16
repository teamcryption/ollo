/**
 * Squeeze chute: a cattle chute on its floor plate, two barred side walls
 * that close in on the animal, and a headgate at the front end, two tall
 * leaves hung from posts under a header beam. The pointer, moving along the
 * chute toward the head, closes it: the leaves swing shut and the walls
 * squeeze in together. At rest the gate stands half open, bright. The slider
 * is how far the walls squeeze.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 84, W = 36, WZ = 38, GZ = 46, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[-4, -6, 0], [L + 30, -6, 0], [-4, W + 6, 0], [L + 30, W + 6, 0], [L, -6, GZ + 4], [L, W + 6, GZ + 4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-4, -4, L + 4, W + 4, 3, 1.2), 0, 3));
  put(solid(g), prism(P, front, ...rings(L, -6, L + 3, -3, 1, 0.5), 0, GZ));
  const farW = solid(g), farB = mk("path", { class: "nf lo" }, g), farL = solid(g);
  const nearW = solid(g), nearB = mk("path", { class: "nf lo" }, g), nearL = solid(g);
  put(solid(g), prism(P, front, ...rings(L, W + 3, L + 3, W + 6, 1, 0.5), 0, GZ));
  put(solid(g), prism(P, front, ...rings(L - 1, -7, L + 4, W + 7, 1.5, 0.6), GZ, GZ + 4));

  // a leaf: a slab from its pivot, along its direction, rounded at its four corners
  function leaf(s, px, py, dx, dy, len) {
    const nx = -dy, ny = dx, ex = px + dx * len, ey = py + dy * len;
    const foot = fillet([[px + nx, py + ny], [ex + nx, ey + ny], [ex - nx, ey - ny], [px - nx, py - ny]], [0.8, 0.8, 0.8, 0.8], 3);
    const lo = foot.map(([x, y]) => P(x, y, 5)), hi = foot.map(([x, y]) => P(x, y, GZ - 1));
    put(s, { sil: poly(hull(lo.concat(hi))), crease: poly(hi) });
  }
  function bars(y) {
    let d = "";
    for (const z of [13, 22, 31]) d += seg(P(2, y, z), P(L - 2, y, z));
    for (let x = 14; x < L; x += 14) d += seg(P(x, y, 6), P(x, y, WZ - 2));
    return d;
  }
  const f = spring(REST);
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const s = v * most, th = rad(80 * (1 - v)), len = (W - 2 * s) / 2 - 1.5;
    put(farW, prism(P, front, ...rings(0, s - 2, L, s, 1, 0.5), 3, WZ));
    farB.setAttribute("d", bars(s));
    leaf(farL, L + 1, s, Math.sin(th), Math.cos(th), len);
    put(nearW, prism(P, front, ...rings(0, W - s, L, W - s + 2, 1, 0.5), 3, WZ));
    nearB.setAttribute("d", bars(W - s + 2));
    leaf(nearL, L + 1, W - s, Math.sin(th), -Math.cos(th), len);
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(f, dt); draw(f.x); return m; });
  bag.add(B.unregister);

  // the hit: a fixed screen band over the chute; how far toward the head the pointer is closes it
  const X0 = P(0, W, 0)[0], X1 = P(L, 0, 0)[0], Y0 = P(0, 0, GZ + 4)[1], Y1 = P(L, W, 0)[1];
  let on = -2;
  function set(v) {
    if (v === on) return;
    on = v;
    f.t = v < 0 ? REST : v;
    for (const s of [farL, nearL]) s.sil.classList.toggle("hi", true);
    read.textContent = v < 0 ? "rest" : Math.round((W - 2 * v * most) * 2) + " cm";
    B.wake();
  }
  set(-1);
  function hit([sx, sy]) {
    if (sx < X0 - 20 || sx > X1 + 40 || sy < Y0 - 20 || sy > Y1 + 20) return -1;
    return Math.round(clamp((sx - X0) / (X1 - X0), 0, 1) * 20) / 20;
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; last = NaN; B.wake(); if (on >= 0) read.textContent = Math.round((W - 2 * on * most) * 2) + " cm"; }, destroy: bag.dispose };
}

hairline({
  name: "squeezechute",
  means: "A cattle squeeze chute: the pointer toward its head swings the headgate's two leaves shut as the side walls squeeze in.",
  rules: [1, 3, 4, 5],
  range: [4, 7, 10],
  tour: [[150, 150], [223, 119], [270, 170], null],
  mount,
});
