/**
 * Loft apartment: a cutaway of one tall room, two walls standing. Three
 * arched windows fill one wall; along the other a mezzanine on posts holds a
 * bed behind a rail, with a kitchen island under it and a sofa by the glass.
 * A wide ladder-stair hooks on the mezzanine's edge and slides along it to
 * the pointer. At rest it stands toward the near end, bright. The slider is
 * how far it may run.
 *
 * The pattern: one part on a rail (slider).
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 104, Y = 80, H = 62, MX = 36, MZ = 31, Z = MZ + 3, HALF = 9, FOOT = 60, REST = 66, N = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let run = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-4, Y, -4], [X, -4, -4], [X, Y, -4], [-4, -4, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const line = (d, cls = "nf lo", par = g) => mk("path", { d, class: cls }, par);

  box(-4, -4, X, Y, 1.5, 1.2, -4, 0);
  box(-4, -4, X, 0, 1, 1, 0, H);
  for (const c of [19, 53, 86]) {
    const arch = (w, z0, z1) => { const a = [P(c - w, 0, z0)]; for (let i = 0; i <= 14; i++) { const t = Math.PI * (1 - i / 14); a.push(P(c + w * Math.cos(t), 0, z1 - w + w * Math.sin(t))); } a.push(P(c + w, 0, z0)); return poly(a); };
    line(arch(13, 9, 56), "nf");
    line(arch(11, 11, 54) + seg(P(c, 0, 11), P(c, 0, 54)) + seg(P(c - 11, 0, 27), P(c + 11, 0, 27)) + seg(P(c - 11, 0, 43), P(c + 11, 0, 43)));
  }
  box(-4, -1, 0, Y, 1, 1, 0, H);

  // under the mezzanine: the island; then the platform on its posts, the bed and the rail
  box(14, 18, 27, 62, 1.2, 1.2, 0, 13);
  for (const [x, y] of [[MX - 4, 1], [2, Y - 4], [MX - 4, Y - 4]]) box(x, y, x + 3, y + 3, 0.6, 0.4, 0, MZ);
  box(0, 0, MX, Y, 0.8, 1, MZ, Z);
  box(1, 14, 30, 44, 2, 1.5, Z, Z + 6);
  for (const y of [17, 30]) box(3, y, 11, y + 11, 2, 1, Z + 6, Z + 8);
  let d = "";
  for (let y = 2; y <= Y - 1; y += 11) d += seg(P(MX - 1, y, Z), P(MX - 1, y, Z + 11));
  for (const x of [1, 12, 23]) d += seg(P(x, Y - 1, Z), P(x, Y - 1, Z + 11));
  line(d);
  line(open([P(MX - 1, 1, Z + 11), P(MX - 1, Y - 1, Z + 11), P(1, Y - 1, Z + 11)]), "nf");

  // the living end: a rug, the sofa under the glass, a round table
  line(poly(ringAt(P, rings(67, 26, 102, 60, 4, 1)[0], 0)));
  box(64, 5, 101, 10, 2, 1, 0, 17);
  box(68, 10, 97, 22, 1.5, 1.2, 0, 8);
  line(seg(P(82.5, 11, 8), P(82.5, 21, 8)));
  for (const x of [64, 96]) box(x, 8, x + 5, 23, 1.5, 1, 0, 12);
  { const r = (q) => circ(q, 32).map((s) => ({ ...s, u: s.u + 85, v: s.v + 43 })); put(solid(g), prism(P, front, r(8), r(6.8), 0, 7)); }

  // the stair: far stringer, treads, near stringer, all redrawn as it slides
  const stair = mk("g", {}, g), farS = line("", "sil", stair);
  const treads = Array.from({ length: N }, () => ({ a: line("", "", stair), b: line("", "nf lo", stair) }));
  const nearS = line("", "sil", stair), hand = line("", "nf", stair);
  let last = "";
  function draw(y) {
    const key = y.toFixed(2);
    if (key === last) return;
    last = key;
    const side = (v) => poly(hull([P(FOOT, v, 0), P(FOOT - 6, v, 0), P(MX, v, Z - 3), P(MX, v, Z + 4), P(MX + 2, v, Z + 4)]));
    farS.setAttribute("d", side(y - HALF)); nearS.setAttribute("d", side(y + HALF));
    treads.forEach((t, i) => {
      const u = (i + 0.75) / (N + 0.2), x = lerp(FOOT - 3, MX + 1, u), z = Z * u, [r, n] = rings(x - 3, y - HALF, x + 4, y + HALF, 0.4, 0.5), p = prism(P, front, r, n, z - 1.4, z);
      t.a.setAttribute("d", p.sil); t.b.setAttribute("d", p.crease);
    });
    const rail = (v) => open([P(FOOT - 2, v, 3), P(FOOT - 2, v, 14), P(MX + 1, v, Z + 15), P(MX + 1, v, Z + 3)]);
    hand.setAttribute("d", rail(y - HALF) + rail(y + HALF));
  }
  const pos = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(pos, dt); draw(pos.x); return m; });
  bag.add(B.unregister);
  for (const e of [farS, nearS]) e.classList.add("hi");

  /** The pointer's place along the mezzanine's edge, read on the still plane half way up the stair. */
  function aim(p) {
    pos.t = p ? clamp(unproj(C, p[0], p[1], Z / 2)[1], 40 - run, 40 + run) : REST;
    read.textContent = p ? Math.round((pos.t - HALF) * 6) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { run = v; }, destroy: bag.dispose };
}

hairline({
  name: "lofthouse",
  means: "A tall room with arched windows and a mezzanine: the ladder-stair slides along the platform's edge to the pointer.",
  rules: [1, 3, 5, 8],
  range: [16, 28, 30],
  tour: [[236, 165], [185, 190], [135, 216], null],
  mount,
});
