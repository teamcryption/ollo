/**
 * Polenta stirrer: a deep paiolo of polenta with an electric stirrer clamped
 * to it, a motor housing outside the back rim, an arm over the pot to a hub
 * at its centre and an angled paddle hanging from the hub into the polenta.
 * The pointer is where the paddle should be: it sweeps round the pot on a
 * spring to point at it, and the read-out gives the speed the distance asks
 * for. At rest the paddle points to the back, bright. The slider is how
 * quickly it follows (a stiffer or softer spring).
 *
 * The pattern: a continuous aim on the rim's plane, which never moves
 * (spotlights' spring, on one angle).
 */
const {
  Cam, circ, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 32, ZR = 30, ZP = 20, HUB = 42, REST = -1.9;
const BLADE = [[1, HUB], [7, HUB], [24, 22], [28, 12], [28, 7], [19, 7], [1, 30]];
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-R - 18, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [-R - 18, 0, 52], [0, 0, HUB + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the motor housing, clamped outside the back rim
  const [mr, mi] = rings(-R - 18, -9, -R + 1, 9, 5, 1.6);
  put(solid(g), prism(P, front, mr, mi, 14, 50));
  const pot = circ(R, 64), lipR = circ(R + 2, 64);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, circ(R - 3, 64), 0).concat(ringAt(P, lipR, ZR)))) }, g);
  mk("path", { d: poly(ringAt(P, lipR, ZR)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, pot, ZR)) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(R - 2, 64), (q) => !front(q)), ZP)) }, g);
  const wake = mk("path", { class: "nf lo" }, g), blade = mk("path", { class: "hi" }, g);
  // the front wall, painted over whatever of the paddle is below the rim in front
  const fr = run(lipR, front), fb = run(circ(R - 3, 64), front);
  const wall = ringAt(P, fr, ZR).concat(ringAt(P, fb, 0).reverse());
  mk("path", { class: "sil", d: poly(wall) }, g);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(R - 0.6, 64), front), ZR - 5)) }, g);
  const [ar, ai] = rings(-R - 4, -3, 2, 3, 2, 0.8);
  put(solid(g), prism(P, front, ar, ai, HUB + 1, HUB + 5));
  put(solid(g), prism(P, front, circ(5, 24), circ(3.6, 24), HUB - 2, HUB + 7));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = null;

  function draw(a) {
    const r = Math.round(a * 1000) / 1000;
    if (r === last) return;
    last = r;
    const c = Math.cos(a), s = Math.sin(a);
    const pts = BLADE.map(([u, z]) => P(u * c, u * s, z));
    blade.setAttribute("d", poly(fillet(pts, BLADE.map(() => 1.6), 3)));
    let w = "";
    for (const rr of [26, 20, 14]) { const q = []; for (let i = 0; i <= 16; i++) { const b = a - 0.15 - (i / 16) * 1.6; q.push(P(rr * Math.cos(b), rr * Math.sin(b), ZP)); } w += open(q); }
    wake.setAttribute("d", w);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function retarget(a) {
    sp.t = a === null ? REST : sp.x + wrap(a - sp.x);
    read.textContent = over === null ? "rest" : over + "rpm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZR), d = Math.hypot(x, y);
      over = d > 110 ? null : Math.round(12 + 36 * clamp(d / 80, 0, 1));
      retarget(over === null ? null : Math.atan2(y, x));
    },
    leave: () => { over = null; retarget(null); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(REST);
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "polentastirrer",
  means: "An electric polenta stirrer on a paiolo: the paddle sweeps round the pot to point at the pointer, faster the further out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[285, 151], [110, 151], [200, 230], null],
  mount,
});
