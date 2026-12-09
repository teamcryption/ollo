/**
 * Coffee pulper: a hand-cranked pulping box, a flared hopper on its top, the
 * drum's end plate and a crank on its side, and a spout on the front where
 * the beans drop out. The pointer, moving along the pulper, sets how fast the
 * crank turns: the crank swings round and the beans fall from the spout with
 * it. At rest the crank stands part-way round, bright. The slider is the most
 * the crank turns.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid, unproj,
} = HL;

const L = 44, W = 30, H = 30, HT = 52, DY = 15, DZ = 17, DR = 11, AR = 14, CX = L + 2;
const REST = 40, NB = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let most = value;
  const C = Cam(45, 0.5, 3.25);
  fit(C, [[0, -2, 0], [L, W + 8, 0], [L + 12, 0, 0], [0, -2, HT], [L + 12, DY + AR + 4, DZ + AR + 4], [L + 2, W + 2, HT]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);

  // the box
  const [br, bi] = rings(0, 0, L, W, 4, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, H));
  // the hopper: a flared funnel, its foot inside the box top, its mouth wider
  const foot = rrect(8, 6, L - 8, W - 6, 3, 4), top = rrect(0, -2, L + 2, W + 2, 5, 6), inner = rrect(1.6, -0.4, L + 0.4, W + 0.4, 3.4, 6);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, H).concat(ringAt(P, top, HT)))), crease: open(ringAt(P, run(inner, front), HT)) });
  mk("path", { class: "nf lo", d: poly(ringAt(P, rrect(12, 10, L - 12, W - 10, 2, 4), HT)) }, g);
  // the spout on the front face, and the beans dropping from it
  const [sr, si] = rings(14, W, 30, W + 8, 2, 0.8);
  put(solid(g), prism(P, front, sr, si, 9, 12));
  const beans = [];
  for (let k = 0; k < NB; k++) beans.push(mk("ellipse", { rx: 2.4, ry: 2.4, class: "dot m" }, g));
  // the drum's end plate on the side face, a ring of bolts round it
  const disc = (x, r, n = 40) => Array.from({ length: n }, (_, k) => { const t = (k / n) * 2 * Math.PI; return P(x, DY + r * Math.cos(t), DZ + r * Math.sin(t)); });
  mk("path", { d: poly(hull(disc(L, DR).concat(disc(L + 2, DR)))) }, g);
  mk("path", { class: "nf lo", d: poly(disc(L + 2, DR - 3)) }, g);
  // the crank: an arm from the axle and a handle sticking out of its end
  const arm = mk("path", { class: "sil" }, g), handle = mk("path", { class: "" }, g);
  const a = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (deg === last) return;
    last = deg;
    const t = rad(deg), ey = DY + AR * Math.cos(t), ez = DZ + AR * Math.sin(t);
    const cap = (y, z, r, x) => Array.from({ length: 16 }, (_, k) => { const u = (k / 16) * 2 * Math.PI; return P(x, y + r * Math.cos(u), z + r * Math.sin(u)); });
    arm.setAttribute("d", poly(hull(cap(DY, DZ, 3, CX).concat(cap(ey, ez, 2.4, CX), cap(DY, DZ, 3, CX + 2), cap(ey, ez, 2.4, CX + 2)))));
    handle.setAttribute("d", poly(hull(cap(ey, ez, 1.8, CX + 2).concat(cap(ey, ez, 1.8, CX + 11)))));
    beans.forEach((b, k) => {
      const ph = (((deg - REST) / 120 + k / NB) % 1 + 1) % 1;
      const q = P(17 + k * 5, W + 5, 7 - ph * 7);
      b.setAttribute("cx", q[0].toFixed(2)); b.setAttribute("cy", q[1].toFixed(2));
    });
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(a.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground, inside the pulper's footprint; how far along it is the speed
  const X0 = P(0, W + 8, 0)[0], X1 = P(L + 12, 0, 0)[0];
  let on = -2;
  function set(f) {
    if (f === on) return;
    on = f;
    a.t = f < 0 ? REST : REST + 60 + f * most;
    arm.classList.toggle("hi", true);
    read.textContent = f < 0 ? "rest" : Math.round(20 + f * 60) + " rpm";
    B.wake();
  }
  set(-1);
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, H / 2);
    if (x < -8 || x > L + 16 || y < -8 || y > W + 12) return -1;
    return Math.round(clamp((sx - X0) / (X1 - X0), 0, 1) * 10) / 10;
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { most = v; if (on >= 0) { a.t = REST + 60 + on * most; B.wake(); } }, destroy: bag.dispose };
}

hairline({
  name: "coffeepulper",
  means: "A hand-cranked coffee pulper: the pointer along it turns the crank round, and beans drop from the spout as it goes.",
  rules: [1, 3, 4, 5],
  range: [120, 240, 360],
  tour: [[165, 165], [200, 170], [240, 175], null],
  mount,
});
