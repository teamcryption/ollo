/**
 * Plate rolls: a bending machine of three long rolls between two housings,
 * two rolls below and one above, with a steel plate fed between them. The
 * pointer's height says how hard the top roll presses: it comes down and the
 * plate curls up around it. At rest the plate is half curled and the top roll
 * is bright. The slider is the deepest curl.
 *
 * The pattern: a continuous press (spring on one number); the hit is the
 * pointer's screen height, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, BR = 6, BY = 18, BZ = 16, TR = 9, W = 96, T = 1.6, X0 = 6, X1 = L - 6, MIN = 20, REST = 70;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-14, -44, 0], [L + 14, 44, 0], [L + 14, -44, 0], [-14, 44, 0], [0, 0, 52], [L, -44, 40], [L, 44, 40]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const cyl = (y, z, r) => { const pts = []; for (const x of [0, L]) for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(x, y + r * Math.cos(t), z + r * Math.sin(t))); } return poly(hull(pts)); };
  const groove = (y, z, r) => open([P(0, y + r * 0.35, z + r * 0.94), P(L, y + r * 0.35, z + r * 0.94)]);

  box(-14, -44, L + 14, 44, 0, 6, 4, 2);
  box(-10, -16, 0, 16, 6, 52, 4, 1.6);
  for (const y of [-BY, BY]) { mk("path", { d: cyl(y, BZ, BR), class: "sil" }, g); mk("path", { d: groove(y, BZ, BR), class: "nf lo" }, g); }
  const farPlate = mk("path", {}, g);
  const top = mk("path", { class: "sil hi" }, g), topLine = mk("path", { class: "nf lo" }, g);
  const nearFill = mk("path", { class: "fo" }, g), nearEdge = mk("path", { class: "nf" }, g), thick = mk("path", { class: "nf lo" }, g);
  box(L, -16, L + 10, 16, 6, 52, 4, 1.6);

  const th = spring(REST);
  let last = NaN;
  function arc(x, a, R, zb, f0, f1, dz) {
    const out = [];
    for (let i = 0; i <= 12; i++) { const f = f0 + ((f1 - f0) * i) / 12; out.push(P(x, R * Math.sin(f), zb + R * (1 - Math.cos(f)) + dz)); }
    return out;
  }
  function draw() {
    const d = Math.round(th.x * 10) / 10;
    if (d === last) return;
    last = d;
    const a = (d * Math.PI) / 180, R = W / a, zb = BZ + BR - R * (1 - Math.cos(Math.asin(Math.min(1, BY / R)))), h = a / 2;
    const fs = Math.asin(Math.min(1, (TR * 0.8) / R));
    farPlate.setAttribute("d", poly(arc(X0, a, R, zb, -h, 0, T).concat(arc(X1, a, R, zb, -h, 0, T).reverse())));
    const tz = zb + T + TR;
    top.setAttribute("d", cyl(0, tz, TR));
    topLine.setAttribute("d", groove(0, tz, TR));
    const n0 = arc(X0, a, R, zb, fs, h, T), n1 = arc(X1, a, R, zb, fs, h, T);
    nearFill.setAttribute("d", poly(n0.concat(n1.slice().reverse())));
    nearEdge.setAttribute("d", open(n0.concat(n1.slice().reverse())));
    thick.setAttribute("d", open(arc(X1, a, R, zb, fs, h, 0)));
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);
  function aim(v) {
    th.t = v;
    read.textContent = v === REST && !over ? "rest" : Math.round(v) + "°";
    B.wake();
  }
  let over = false;
  bag.add(pointer(stage, {
    move: ([, sy]) => { over = true; aim(MIN + clamp((sy - 90) / 150, 0, 1) * (max - MIN)); },
    leave: () => { over = false; aim(REST); },
  }));
  bag.add(() => svg.replaceChildren());
  aim(REST);
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "platerolls",
  means: "Plate bending rolls: the lower the pointer, the harder the top roll presses down and the further the plate curls.",
  rules: [1, 3, 5, 8],
  range: [80, 120, 150],
  tour: [[200, 110], [200, 190], [200, 240], null],
  mount,
});
