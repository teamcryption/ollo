/**
 * Knapsack sprayer: an upright tank with a filler cap, a pump lever down its
 * side, a hose to a lance grip and a long lance. The pointer is where to
 * spray: the lance swings to aim at it on a spring, mist fans from the
 * nozzle, and the lever rocks further the farther it has to reach. At rest
 * the lance points ahead and the lever is bright. The slider is the fan.
 */
const {
  Cam, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const G = [30, 22, 16], LL = 40, PIV = [-9, 10, 40], LV = 32, REST = { phi: 0.35, th: 0.15 };

function tubeD(P, a, b, r) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d), e = d.map((x) => x / n);
  let u = [e[1], -e[0], 0]; const un = Math.hypot(...u) || 1; u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c) => Array.from({ length: 16 }, (_, i) => {
    const t = (i / 16) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j])));
  });
  return poly(hull(ring(a).concat(ring(b))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let fan = value;
  const C = Cam(45, 0.5, 3.1);
  fit(C, [[-14, -10, 0], [14, 10, 0], [-14, -10, 52], [G[0] + LL + 12, G[1], 0], [G[0], G[1] + LL + 10, 0], [-14, 14, 0], [G[0] + 30, G[1] - 30, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [r, i] = rings(-13, -9, 13, 9, 7, 1.4);
  put(solid(g), prism(P, front, r, i, 0, 46));
  const [cr, ci] = rings(-9, -5, -1, 3, 4, 1);
  put(solid(g), prism(P, front, cr, ci, 46, 50));
  mk("path", { class: "nf lo", d: open([P(9, 10, 5), P(18, 21, 1), P(G[0] - 2, G[1], G[2] - 2)]) }, g);
  const lever = mk("path", { class: "sil" }, g), bar = mk("path", { class: "sil" }, g);
  const lance = mk("path", { class: "sil" }, g), grip = mk("path", { class: "sil" }, g);
  const mist = Array.from({ length: 7 }, () => mk("circle", { class: "dot off", r: 2.2 }, g));
  const phi = spring(REST.phi), th = spring(REST.th), spray = tween(0);
  let last = "";

  function draw(now) {
    const s = tval(spray, now), key = phi.x.toFixed(3) + th.x.toFixed(3) + s.toFixed(3);
    if (key === last) return;
    last = key;
    const end = [PIV[0], PIV[1] + Math.sin(th.x) * LV, PIV[2] - Math.cos(th.x) * LV];
    lever.setAttribute("d", tubeD(P, PIV, end, 1.4));
    bar.setAttribute("d", tubeD(P, [end[0] - 5, end[1], end[2]], [end[0] + 5, end[1], end[2]], 1.8));
    const d = [Math.cos(phi.x), Math.sin(phi.x), -0.08], n = [G[0] + d[0] * LL, G[1] + d[1] * LL, G[2] + d[2] * LL];
    lance.setAttribute("d", tubeD(P, G, n, 1.1));
    grip.setAttribute("d", tubeD(P, G, [G[0] + d[0] * 9, G[1] + d[1] * 9, G[2] + d[2] * 9], 2.3));
    mist.forEach((el, k) => {
      const a = 3 + (k % 4) * 4, side = ((k % 3) - 1) * a * 0.35 * fan;
      const p = P(n[0] + s * (d[0] * a - d[1] * side), n[1] + s * (d[1] * a + d[0] * side), n[2] + s * ((k % 2) * 3 - 1.5));
      el.setAttribute("cx", p[0].toFixed(2)); el.setAttribute("cy", p[1].toFixed(2));
    });
  }
  const B = register(stage, (dt, now) => { const a = stepS(phi, dt), b = stepS(th, dt); draw(now); return a || b || !tdone(spray, now); });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0), dist = Math.hypot(x - G[0], y - G[1]);
    const over = dist < 120 && dist > 12 && !(Math.abs(x) < 16 && Math.abs(y) < 12);
    phi.t = over ? clamp(Math.atan2(y - G[1], x - G[0]), -0.9, 1.6) : REST.phi;
    th.t = over ? clamp(dist / 110, 0.2, 0.75) : REST.th;
    tset(spray, over ? 1 : 0, performance.now(), 0);
    lever.classList.toggle("hi", !over);
    lance.classList.toggle("hi", over);
    mist.forEach((el) => el.setAttribute("class", over ? "dot m" : "dot off"));
    read.textContent = over ? (1 + th.t * 4).toFixed(1) + " bar" : "rest";
    B.wake();
  }
  move([-999, -999]);
  bag.add(pointer(stage, { move, leave: () => move([-999, -999]) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { fan = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "knapsacksprayer",
  means: "A knapsack sprayer: the lance swings to mist where the pointer is, and the pump lever rocks harder the farther it sprays.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.6],
  tour: [[281, 300], [150, 300], [340, 270], null],
  mount,
});
