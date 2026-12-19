/**
 * Loop the loop: a coaster track on a long base, two rails with ties that run
 * in, climb round one vertical loop and run out again, and a small cart on
 * the rails. The pointer picks a place on the loop and the cart runs round to
 * it, faster at the bottom, slowest over the top. At rest the cart is high on
 * the far side of the loop, bright. The slider is how quickly it answers (a
 * stiffer or softer spring).
 *
 * The pattern: a continuous aim along a fixed path; the hit is the nearest
 * point of the loop's resting screen samples, which never move.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 40, XL = 92, Y = 6, REST = 130, V0 = 20, RM = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  const lp = (th, y, r = R) => [r * Math.sin(rad(th)), y, R - r * Math.cos(rad(th))];
  const box = [[-XL, -12, -3], [XL, 12, -3], [-XL, 12, -3], [XL, -12, -3], lp(180, 0), lp(90, 0), lp(270, 0)];
  fit(C, box, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-XL, -12, XL, 12, 3, 1.5);
  put(solid(g), prism(P, front, br, bi, -3, 0));

  const rail = (y) => {
    const loop = [];
    for (let th = 0; th <= 360; th += 6) loop.push(P(...lp(th, y)));
    return open(loop) + seg(P(-XL + 4, y, 0), P(XL - 4, y, 0));
  };
  mk("path", { class: "nf sil", d: rail(-Y) }, g);
  let ties = "";
  for (let th = 15; th < 360; th += 15) ties += seg(P(...lp(th, -Y)), P(...lp(th, Y)));
  for (let x = -XL + 8; x <= XL - 8; x += 10) ties += seg(P(x, -Y, 0), P(x, Y, 0));
  mk("path", { class: "nf lo", d: ties }, g);
  const cart = mk("path", { class: "sil hi" }, g), side = mk("path", { class: "nf lo" }, g);
  mk("path", { class: "nf sil", d: rail(Y) }, g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-3) return;
    drawn = sp.x;
    const th = rad(sp.x), t = [Math.cos(th), Math.sin(th)], n = [-Math.sin(th), Math.cos(th)];
    const base = lp(sp.x, 0);
    const q = (a, b, y) => P(base[0] + a * t[0] + b * n[0], y, base[2] + a * t[1] + b * n[1]);
    const pts = [];
    for (const a of [-9, 9]) for (const b of [1, 10]) for (const y of [-5, 5]) pts.push(q(a, b, y));
    const h = hull(pts);
    cart.setAttribute("d", poly(fillet(h, h.map(() => 1.6))));
    side.setAttribute("d", poly([q(-7.4, 2.6, 5), q(7.4, 2.6, 5), q(7.4, 8.4, 5), q(-7.4, 8.4, 5)]));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const samples = [];
  for (let th = 0; th < 360; th += 3) samples.push([th, P(...lp(th, 0))]);
  const speed = (th) => Math.sqrt(Math.max(0, V0 * V0 - 2 * 9.8 * RM * (1 - Math.cos(rad(th)))));
  let tgt = REST;
  function set(th) {
    const want = th == null ? REST : th;
    tgt += ((want - tgt + 540) % 360) - 180;
    sp.t = tgt;
    read.textContent = th == null ? "rest" : Math.round(speed(th)) + " m/s";
    B.wake();
  }
  function hit([x, y]) {
    let best = null, bd = Infinity;
    for (const [th, p] of samples) { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = th; } }
    return bd < 34 ? best : null;
  }
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "looptrack",
  means: "A loop-the-loop coaster track: the pointer picks a place on the loop and the cart runs round to it, slowest over the top.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[249, 156], [200, 71], [151, 107], null],
  mount,
});
