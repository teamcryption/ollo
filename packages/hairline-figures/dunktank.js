/**
 * Dunk tank: an open water tank with a tip-up seat on a bracket over it and a
 * round target on a post beside it. The pointer, read left to right, is how
 * hard the target was hit: the seat swings down on its hinge into the tank,
 * on a spring. At rest the seat sits nearly level and the target is bright.
 * The slider is how far the seat can drop.
 *
 * The pattern: one continuous value on a spring (spotlights); the hit reads
 * the pointer's screen x, which never moves with the drawing.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rad, rings, ringAt, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = 60, TY = 44, TH = 46, HZ = 54, HY = 5, SW = 20, REST = 8, MAXA = 78;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function ring3(P, c, d, r, n = 24) {
  d = nrm(d);
  const u = nrm(Math.abs(d[2]) < 0.9 ? cross(d, [0, 0, 1]) : cross(d, [1, 0, 0])), v = cross(u, d);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, a = Math.cos(t) * r, b = Math.sin(t) * r;
    return P(c[0] + a * u[0] + b * v[0], c[1] + a * u[1] + b * v[1], c[2] + a * u[2] + b * v[2]);
  });
}
const tube = (P, a, b, r, n = 16) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; return poly(hull(ring3(P, a, d, r, n).concat(ring3(P, b, d, r, n)))); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [TX, TY, 0], [TX, 0, 0], [0, TY, 0], [6, 2, HZ + 24], [TX - 6, 2, HZ + 24], [92, 30, 46], [92, 30, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [ring, inner] = rings(0, 0, TX, TY, 6, 2.2);
  const tank = prism(P, front, ring, inner, 0, TH);
  put(solid(g), tank);
  mk("path", { d: poly(ringAt(P, inner, TH)), class: "lo" }, g);
  // the water line on the far inner walls
  mk("path", { d: open(ringAt(P, run(inner, (q) => !front(q)), TH - 12)), class: "nf lo" }, g);
  // the bracket that carries the hinge
  mk("path", { d: tube(P, [TX / 2, 1, TH], [TX / 2, HY, HZ - 1.5], 1.8), class: "sil" }, g);
  mk("path", { d: tube(P, [TX / 2 - 12, HY, HZ - 1.5], [TX / 2 + 12, HY, HZ - 1.5], 1.4), class: "sil" }, g);
  // the cage's back posts and rail
  for (const x of [6, TX - 6]) mk("path", { d: tube(P, [x, 2, TH], [x, 2, HZ + 22], 1.4), class: "sil" }, g);
  mk("path", { d: tube(P, [6, 2, HZ + 22], [TX - 6, 2, HZ + 22], 1.4), class: "sil" }, g);
  const seat = mk("path", { class: "sil" }, g), seatTop = mk("path", { class: "nf lo" }, g);
  // the tank's front wall, painted again over anything that has dropped inside
  const fw = ringAt(P, run(inner, front), TH).concat(ringAt(P, run(ring, front), 0).reverse());
  mk("path", { d: poly(fw), class: "fo" }, g);
  mk("path", { d: tank.sil, class: "sil nf" }, g);
  mk("path", { d: tank.crease, class: "nf lo" }, g);
  // the viewing window on the side, with the water's surface in it
  const win = rrect(10, 8, 36, 36, 4, 4).map((q) => P(TX + 0.2, q.u, q.v));
  mk("path", { d: poly(win), class: "nf lo" }, g);
  mk("path", { d: open(Array.from({ length: 13 }, (_, i) => P(TX + 0.2, 10.5 + i * 2.1, 29 + 1.2 * Math.sin(i * 1.3)))), class: "nf lo" }, g);
  // the target on its post
  mk("path", { d: tube(P, [92, 30, 0], [92, 30, 30], 1.8), class: "sil" }, g);
  mk("path", { d: tube(P, [88, 30, 36], [94, 30, 36], 2.2), class: "sil" }, g);
  const target = mk("path", { d: tube(P, [94, 30, 36], [96, 30, 36], 11, 36), class: "sil" }, g);
  mk("path", { d: poly(ring3(P, [96, 30, 36], [1, 0, 0], 6.5, 28)), class: "nf lo" }, g);
  mk("path", { d: poly(ring3(P, [96, 30, 36], [1, 0, 0], 2.2, 16)), class: "nf" }, g);

  const plate = rrect(TX / 2 - 13, 0, TX / 2 + 13, SW, 3, 4), plateIn = rrect(TX / 2 - 11, 2, TX / 2 + 11, SW - 2, 2, 4);
  const sp = spring(REST);
  let last = NaN, over = null;
  function draw() {
    const a = Math.round(sp.x * 10) / 10;
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    const at = (q, t) => P(q.u, HY + q.v * c + t * s, HZ - q.v * s + t * c);
    seat.setAttribute("d", poly(hull(plate.map((q) => at(q, 0)).concat(plate.map((q) => at(q, 2.4))))));
    seatTop.setAttribute("d", poly(plateIn.map((q) => at(q, 2.4))));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const L = P(-4, TY + 4, 0)[0], R = P(TX + 4, -4, 0)[0];
  function retarget() {
    sp.t = over == null ? REST : lerp(REST, MAXA * reach, over);
    seat.classList.toggle("hi", over != null);
    target.classList.toggle("hi", over == null);
    read.textContent = over == null ? "rest" : Math.round(SW * Math.sin(rad(sp.t)) * 2.5) + "cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { over = p[0] < L - 30 || p[0] > R + 60 || p[1] < 30 || p[1] > 300 ? null : clamp((p[0] - L) / (R - L), 0, 1); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "dunktank",
  means: "A dunk tank: the further right the pointer, the harder the hit, and the seat swings down on its hinge into the water.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[150, 200], [230, 200], [300, 190], null],
  mount,
});
