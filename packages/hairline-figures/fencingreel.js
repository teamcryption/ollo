/**
 * Fencing reel: the spring reel a fencer's body cord runs from, a drum
 * between two posts on a base, the cord wound round it, and the plug on the
 * cord's end lying on the floor. The cord pays out toward the pointer on a
 * spring: the plug follows it across the floor and the drum turns by the
 * length let out, its spokes showing the spin. At rest a little cord is out
 * and the plug is bright. The slider is how much cord the reel holds.
 *
 * The pattern: a continuous pull (terrain's spring, on one length); the hit
 * is on the floor.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 16, W = 22, H = 22, XC = W / 2, Y0 = 26, LMAX = 48, REST = 7, MIN = 4;
const disc = (x, r, n = 36) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [x, r * Math.cos(t), H + r * Math.sin(t), t]; });

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 3.5);
  fit(C, [[-8, -14, 0], [W + 8, -14, 0], [W + 8, 14, 0], [XC - 4, Y0 + LMAX + 12, 0], [XC + 4, Y0 + LMAX + 12, 0], [0, -R, H + R], [W, 0, H + R]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const pp = (q) => P(q[0], q[1], q[2]);

  // the base and the far post
  const [br, bi] = rings(-8, -14, W + 8, 14, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 3));
  const post = (x0) => { const [r, i] = rings(x0, -3.5, x0 + 3, 3.5, 1.2, 0.6); put(solid(g), prism(P, front, r, i, 3, H + 3)); };
  post(-4);
  // the drum: the hull of its two end rims, with the cord's turns on its face
  const drum = solid(g);
  drum.sil.setAttribute("d", poly(hull(disc(0, R).concat(disc(W, R)).map(pp))));
  const seen = (t) => 0.61 * Math.cos(t) + 0.5 * Math.sin(t) > 0.05;
  let turns = poly(disc(W, R).map(pp));
  for (const x of [4, 9, 14]) turns += open(disc(x, R, 48).filter((q) => seen(q[3])).sort((a, b) => ((a[3] + 2.3) % 6.283) - ((b[3] + 2.3) % 6.283)).map(pp));
  mk("path", { class: "nf lo", d: turns }, drum.g);
  const spokes = mk("path", { class: "nf lo" }, drum.g);
  post(W + 1);
  // the cord off the drum's front, and the plug on its end
  const cord = mk("path", { class: "nf" }, g);
  const plug = solid(g), pins = mk("path", { class: "nf lo" }, plug.g);
  plug.sil.classList.add("hi");
  const L = spring(REST);
  let last = NaN;

  function draw() {
    const v = Math.round(L.x * 10) / 10;
    if (v === last) return;
    last = v;
    const phi = v / R;
    let sp = "";
    for (let k = 0; k < 3; k++) { const a = phi + (k * 2 * Math.PI) / 3; sp += seg(P(W + 0.1, 3 * Math.cos(a), H + 3 * Math.sin(a)), P(W + 0.1, (R - 3) * Math.cos(a), H + (R - 3) * Math.sin(a))); }
    spokes.setAttribute("d", sp);
    const yp = Y0 + v, pts = [];
    for (let i = 0; i <= 10; i++) { const s = i / 10, u = 1 - s; pts.push([XC, u * u * 12.3 + 2 * u * s * 20 + s * s * Y0, u * u * 11.7 + 2 * u * s * 0.6 + s * s * 1.2]); }
    pts.push([XC, yp, 1.2]);
    cord.setAttribute("d", open(pts.map(pp)));
    const [r, i] = rings(XC - 3, yp, XC + 3, yp + 8, 1.4, 0.8);
    put(plug, prism(P, front, r, i, 0, 4));
    pins.setAttribute("d", seg(P(XC - 1.5, yp + 8, 2), P(XC - 1.5, yp + 11, 2)) + seg(P(XC + 1.5, yp + 8, 2), P(XC + 1.5, yp + 11, 2)));
  }
  const B = register(stage, (dt) => { const m = stepS(L, dt); draw(); return m; });
  bag.add(B.unregister);

  function pull(p) {
    const [x, y] = unproj(C, p[0], p[1], 0);
    if (x < -30 || x > W + 30 || y < -20 || y > Y0 + LMAX + 30) return leave();
    const v = clamp(y - Y0 - 4, MIN, LMAX * max);
    L.t = v;
    read.textContent = ((v / LMAX) * 20).toFixed(1) + " m";
    B.wake();
  }
  function leave() { L.t = REST; read.textContent = "rest"; B.wake(); }
  leave();
  bag.add(pointer(stage, { move: pull, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "fencingreel",
  means: "A fencing reel: the body cord pays out toward the pointer, the plug sliding over the floor as the drum spins.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.9, 1],
  tour: [[107, 266], [50, 290], [150, 250], null],
  mount,
});
