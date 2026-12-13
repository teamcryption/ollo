/**
 * Port fire shutter: a projection-booth wall with its viewing port, and the
 * steel fire shutter that drops over the port, running in two guide rails
 * and held up by a fusible link. The pointer lowers the shutter: the lower
 * the pointer on the wall, the further it drops, on a spring, until the port
 * is sealed. At rest the shutter hangs up clear and the link is the bright
 * mark. The slider is how quickly the shutter follows.
 *
 * The pattern: a continuous drop (terrain's spring, on one height); the hit
 * is a fixed screen band over the wall.
 */
const {
  Cam, clamp, facing, fillet, fit, lerp, poly, prism, proj, rings, seg, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 92, T = 7, H = 104, PX0 = 28, PX1 = 64, PZ0 = 34, PZ1 = 58, SX0 = 22, SX1 = 70, SH = 32;
const UP = 64, DOWN = 28;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [W, T + 4, 0], [W, 0, 0], [0, T + 4, 0], [0, 0, H], [W, T, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the wall and its port, a rounded opening on the face toward us
  const wall = solid(g);
  put(wall, prism(P, front, ...rings(0, 0, W, T, 3, 1.4), 0, H));
  const port = [[PX0, PZ0], [PX1, PZ0], [PX1, PZ1], [PX0, PZ1]].map(([x, z]) => P(x, T, z));
  mk("path", { class: "nf lo", d: poly(fillet(port, [3, 3, 3, 3], 4)) }, wall.g);
  // the fusible link's chain, from the wall above to the shutter's top
  const chain = mk("path", { class: "nf lo" }, wall.g);
  const link = flatDot(wall.g, C, 1.7, "dot");
  place(link, P((SX0 + SX1) / 2, T + 1, UP + SH + 14));

  const rail = (x) => put(solid(g), prism(P, front, ...rings(x - 2.2, T, x + 2.2, T + 3.6, 1, 0.5), 22, UP + SH + 6));
  rail(SX0 - 2.2);
  const shutter = solid(g), grip = mk("path", { class: "nf lo" }, shutter.g);
  rail(SX1 + 2.2);

  const sp = spring(UP, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(zb) {
    if (zb === last) return;
    last = zb;
    put(shutter, prism(P, front, ...rings(SX0, T + 0.8, SX1, T + 2.8, 0.8, 0.5), zb, zb + SH));
    const xm = (SX0 + SX1) / 2;
    grip.setAttribute("d", seg(P(xm - 8, T + 2.8, zb + 5), P(xm + 8, T + 2.8, zb + 5)));
    chain.setAttribute("d", seg(P(xm, T + 1, UP + SH + 13), P(xm, T + 1, zb + SH)));
  }
  draw(UP);

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  // the hit: a fixed band over the wall; lower on screen drops the shutter further
  const xl = P(0, T, 0)[0] - 6, xr = P(W, T, 0)[0] + 6;
  const top = P(W / 2, T, UP + SH)[1], bot = P(W / 2, T, DOWN)[1];
  function hit([sx, sy]) {
    if (sx < xl || sx > xr || sy < P(W, T, H)[1] - 10 || sy > P(0, T, 0)[1] + 10) return -1;
    return clamp((sy - top) / (bot - top), 0, 1);
  }

  let on = null;
  function setDrop(t) {
    const active = t >= 0;
    sp.t = active ? lerp(UP - 3, DOWN, t) : UP;
    if (active !== on) {
      on = active;
      shutter.sil.classList.toggle("hi", active);
      link.setAttribute("class", active ? "dot m" : "dot");
    }
    read.textContent = active ? Math.round((UP - sp.t) * 1.5) + " cm" : "rest";
    B.wake();
  }
  setDrop(-1);
  bag.add(pointer(stage, { move: (p) => setDrop(hit(p)), leave: () => setDrop(-1) }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "portshutter",
  means: "A projection-booth fire shutter in its rails: the lower the pointer on the wall, the further the shutter drops over the port.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[198, 110], [198, 185], [198, 140], null],
  mount,
});
