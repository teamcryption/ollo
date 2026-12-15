/**
 * Greek temple: a three-step base, a colonnade of fluted columns round an
 * inner room with a door, and over them one lid: the beam, its frieze and
 * the pediment roof. The lid lifts off the columns, higher at the end nearer
 * the pointer, and shows the capitals and the top of the room. At rest it
 * hovers a little at the front, the gable bright. The slider is the lift.
 *
 * The pattern: a continuous lift that leans toward the pointer (lid).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 86, W = 54, BZ = 7.5, TOP = BZ + 30, E = 7, RISE = 15, O = 3, M = W / 2, RZ = E + 2 + RISE;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.08);
  fit(C, [[-10, W + 10, 0], [L + 10, -10, 0], [L + 10, W + 10, 0], [0, M, TOP + RZ + 37], [L, M, TOP + RZ + 37]], 200, 165);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const line = (d, cls = "nf lo", par = g) => mk("path", { d, class: cls }, par);

  for (let k = 0; k < 3; k++) { const o = 9 - k * 3.5; box(-o, -o, L + o, W + o, 1, 1.2, k * 2.5, k * 2.5 + 2.5); }

  function column(x, y) {
    line(poly(hull(ringAt(P, disc(x, y, 3.4), BZ).concat(ringAt(P, disc(x, y, 2.7), TOP - 4)))), "");
    let d = "";
    for (const a of [15, 45, 75]) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); d += seg(P(x + 3.4 * c, y + 3.4 * s, BZ + 1), P(x + 2.7 * c, y + 2.7 * s, TOP - 4.5)); }
    line(d);
    line(poly(hull(ringAt(P, disc(x, y, 2.7), TOP - 4).concat(ringAt(P, disc(x, y, 4), TOP - 2)))), "");
    box(x - 4.2, y - 4.2, x + 4.2, y + 4.2, 0.5, 0.7, TOP - 2, TOP);
  }
  // the far two rows, the room, then the near two rows
  const far = [], near = [];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
    if (i > 0 && i < 5 && j > 0 && j < 3) continue;
    (i === 5 || j === 3 ? near : far).push([5 + i * (L - 10) / 5, 5 + j * (W - 10) / 3]);
  }
  const order = (a, b) => a[0] + a[1] - b[0] - b[1];
  far.sort(order).forEach((c) => column(...c));
  box(17, 14, 68, W - 14, 1, 2.2, BZ, TOP - 1);
  line(poly([[19.5, 0], [19.5, 22], [W - 19.5, 22], [W - 19.5, 0]].map(([y, z]) => P(68, y, BZ + z))) + seg(P(68, M, BZ), P(68, M, BZ + 22)), "nf");
  near.sort(order).forEach((c) => column(...c));

  // the lid: the beam with its frieze, then the gable roof
  const lid = mk("g", {}, g), beam = line("", "sil", lid), frieze = line("", "nf lo", lid), roof = line("", "sil", lid);
  const tiles = line("", "nf lo", lid), gable = line("", "nf", lid), orn = [0, 1, 2, 3].map(() => line("", "", lid));
  let last = "";
  function draw(a, b) {
    const key = a.toFixed(2) + "," + b.toFixed(2);
    if (key === last) return;
    last = key;
    const Q = (x, y, z) => P(x, y, TOP + z + lerp(a, b, x / L)), soft = (pts) => { const h = hull(pts); return poly(fillet(h, h.map(() => 1.5))); };
    const X0 = -O, X1 = L + O, Y0 = -O, Y1 = W + O, Z = E + 2;
    beam.setAttribute("d", soft([[0, 0], [L, 0], [L, W], [0, W]].flatMap(([x, y]) => [Q(x, y, 0), Q(x, y, E)])));
    let d = seg(Q(0.5, W, 3), Q(L - 0.5, W, 3)) + seg(Q(L, W - 0.5, 3), Q(L, 0.5, 3));
    for (let i = 0; i <= 10; i++) { const x = 3 + i * (L - 6) / 10; d += seg(Q(x, W, 3), Q(x, W, E)); }
    for (let i = 0; i <= 6; i++) { const y = 3 + i * (W - 6) / 6; d += seg(Q(L, y, 3), Q(L, y, E)); }
    frieze.setAttribute("d", d);
    roof.setAttribute("d", soft([...[[X0, Y0], [X1, Y0], [X1, Y1], [X0, Y1]].flatMap(([x, y]) => [Q(x, y, E), Q(x, y, Z)]), Q(X0, M, RZ), Q(X1, M, RZ)]));
    d = seg(Q(X0, Y1, Z), Q(X1, Y1, Z)) + seg(Q(X1, Y1, Z), Q(X1, Y0, Z)) + seg(Q(X1, Y1, Z), Q(X1, M, RZ));
    for (let i = 1; i < 12; i++) { const x = X0 + i * (X1 - X0) / 12; d += seg(Q(x, M, RZ), Q(x, Y1, Z)); }
    tiles.setAttribute("d", d);
    gable.setAttribute("d", poly(fillet([Q(X1, W - 5, E + 3.8), Q(X1, M, RZ - 3), Q(X1, 5, E + 3.8)], [1.5, 1.5, 1.5])));
    [[X0 + 1, M, RZ], [X1 - 1, 0, Z], [X1 - 1, M, RZ], [X1 - 1, W, Z]].forEach(([x, y, z], i) => {
      const at = (r, dz) => ringAt(Q, disc(x, y, r, 14), z + dz);
      orn[i].setAttribute("d", poly(hull(at(1.6, 0).concat(at(2.2, 3), at(0.8, 5)))));
    });
  }

  const za = spring(2), zb = spring(8);
  const B = register(stage, (dt) => { const m = stepS(za, dt), n = stepS(zb, dt); draw(za.x, zb.x); return m || n; });
  bag.add(B.unregister);

  /** The pointer's place along the temple, read on the still plane at the top of the columns. */
  function aim(p) {
    const t = p ? clamp(unproj(C, p[0], p[1], TOP)[0] / L, 0, 1) : 0;
    za.t = p ? lerp(lift, lift * 0.68, t) : 2; zb.t = p ? lerp(lift * 0.68, lift, t) : 8;
    gable.classList.toggle("hi", !p); roof.classList.toggle("hi", !!p);
    read.textContent = p ? (Math.max(za.t, zb.t) / 5).toFixed(1) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; }, destroy: bag.dispose };
}

hairline({
  name: "greektemple",
  means: "A colonnade under a pediment roof: the roof lifts off the columns, higher at the end nearer the pointer.",
  rules: [3, 5, 8, 9],
  range: [12, 26, 32],
  tour: [[137, 115], [200, 146], [263, 178], null],
  mount,
});
