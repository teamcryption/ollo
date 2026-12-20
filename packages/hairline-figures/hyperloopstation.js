/**
 * Hyperloop station: a vacuum tube cut open along its near side, a round
 * airlock at its mouth, and a pod that runs out along the guideway beside a
 * stepped platform under a canopy. The pointer's place along the track calls
 * the pod there, on a spring. At rest its nose just clears the airlock,
 * bright. The slider is how quickly the pod follows.
 *
 * The pattern: a continuous slide; the hit is on the tube's own level, which
 * never moves. The pod is drawn in two parts, behind the airlock and before it.
 */
const { Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const YC = -10, ZC = 25, R = 18, RP = 13.6, LEN = 66, REST = 24, FAR = 88, LOCK = [0, 12];
const rd = Math.PI / 180;
const arc = (x, r, a0 = 0, a1 = 360, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * rd; return [x, YC + r * Math.cos(a), ZC + r * Math.sin(a)]; });
/** The pod's radius at u, 0 its tail and 1 its nose. */
const rad = (u) => RP * (u < 0.12 ? Math.sqrt(1 - ((0.12 - u) / 0.12) ** 2 * 0.75) : u > 0.6 ? Math.sqrt(Math.max(0, 1 - ((u - 0.6) / 0.4) ** 2)) : 1);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-80, -42, -5], [84, 50, -5], [84, -42, -5], [-80, 50, -5], [22, -40, 60], [-78, -10, 43]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (cls, d) => mk("path", { class: cls, d: d || "" }, g), T = (pts) => pts.map((p) => P(...p));
  const bx = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const H = (...sets) => poly(hull(T(sets.flat())));

  bx(-80, -42, 84, 50, -5, 0, 8, 1.6);
  // the canopy behind the track
  for (const x of [26, 52, 76]) bx(x - 1.5, -37, x + 1.5, -34, 0, 55, 1, 0.5);
  bx(22, -40, 82, -22, 55, 59, 4, 1.2);
  // the saddles, the guideway, and the tube's far wall
  for (const x of [-68, -34]) bx(x - 5, YC - 13, x + 5, YC + 13, 0, 12, 1.5);
  bx(8, YC - 10, 82, YC + 10, 0, 8, 2);
  path("nf lo", seg(P(14, YC - 4, 8), P(80, YC - 4, 8)) + seg(P(14, YC + 4, 8), P(80, YC + 4, 8)));
  path("sil", H(arc(-78, R), arc(LOCK[0], R)));
  for (const x of [-46, -31, -16]) path("nf lo", open(T(arc(x, R, 92, 128, 10))));
  const inner = path("sil"), innerW = path("nf lo");
  // the near shell, below the cut, and the whole tube at the far end
  path("sil", H(arc(-60, R, -100, 2, 20), arc(LOCK[0], R, -100, 2, 20)));
  path("nf lo", seg(P(-60, YC, ZC + R), P(0, YC, ZC + R)));
  path("sil", H(arc(-78, R), arc(-60, R)));
  path("nf lo", poly(T(arc(-60, R - 1.6))) + open(T(arc(-70, R, -50, 128, 20))));
  // the airlock: a thick collar, its mouth, and bolts round its face
  path("sil", H(arc(LOCK[0], R + 5), arc(LOCK[1], R + 5)));
  path("nf lo", poly(T(arc(LOCK[1], R + 3.6))));
  path("", poly(T(arc(LOCK[1], R - 2))));
  const outer = path("sil"), outerW = path("nf lo");
  // the platform, its steps and two benches
  bx(-6, 13, 82, 39, 0, 9, 3, 1.2);
  path("nf lo", seg(P(-2, 17, 9), P(78, 17, 9)));
  for (const x of [4, 56]) { bx(x + 1, 26, x + 17, 31, 9, 12, 1, 0.5); bx(x, 25, x + 18, 32, 12, 14.5, 1.5, 0.7); }
  bx(26, 37, 46, 43, 0, 6, 1, 0.6); bx(26, 41, 46, 47, 0, 3, 1, 0.6);

  const pos = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;
  /** The slice of the pod that lies between a and b along the track. */
  function part(a, b, body, win) {
    const x0 = pos.x - LEN, us = [];
    for (let i = 0; i <= 28; i++) { const x = x0 + (LEN * i) / 28; if (x >= a && x <= b) us.push(x); }
    if (a > x0 && a < pos.x) us.unshift(a);
    if (b > x0 && b < pos.x) us.push(b);
    if (us.length < 2) { body.setAttribute("d", ""); win.setAttribute("d", ""); return; }
    body.setAttribute("d", poly(hull(us.flatMap((x) => T(arc(x, rad((x - x0) / LEN), 0, 360, 24))))));
    const w = us.filter((x) => x > x0 + LEN * 0.14 && x < x0 + LEN * 0.9);
    const line = (deg) => open(w.map((x) => { const r = rad((x - x0) / LEN); return P(x, YC + r * Math.cos(deg * rd), ZC + r * Math.sin(deg * rd)); }));
    win.setAttribute("d", w.length > 1 ? line(18) + line(48) : "");
  }
  function draw() {
    if (pos.x === last) return;
    last = pos.x;
    part(-90, LOCK[0], inner, innerW); part(LOCK[1], 90, outer, outerW);
  }
  inner.classList.add("hi"); outer.classList.add("hi");
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(); return m; });
  bag.add(B.unregister);
  function retarget() {
    pos.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(pos.t - LOCK[1]) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, ZC); over = x < -100 || x > 110 || y < -70 || y > 90 ? null : clamp(x + 34, 14, FAR); retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(); retarget();
  return { set: (v) => { pos.k = 100 * v; pos.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "hyperloopstation",
  means: "A hyperloop station: the pod glides out of its cutaway tube, through the airlock, to where the pointer stands.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[225, 135], [294, 171], [250, 148], null],
  mount,
});
