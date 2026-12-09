/**
 * NMR magnet: a big cylindrical magnet on three legs, a stepped cap with
 * the bore turret and two fill necks on top, and a raised access platform
 * on posts behind it with a back rail. The pointer's height over the magnet
 * draws the sample tube up out of the bore, its spinner on top; at rest the
 * tube stands a little proud, bright. The slider is the longest draw.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 30, Z0 = 26, ZM = 96, ZC = 100, ZB = 108, PZ = 84, REST = 10;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxL = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-R, -64, 0], [R, R, 0], [R, -64, 0], [-R, R, 0], [0, 0, ZB + 52], [-R, -64, PZ + 18]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.4) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  const cyl = (x, y, r, z0, z1, n = 32, b = 1.2) => { const s = solid(g); put(s, prism(P, front, disc(x, y, r, n), disc(x, y, r - b, n), z0, z1)); return s; };

  // the platform behind: posts, the deck, the back rail
  for (const [x, y] of [[-28, -64], [24, -64], [-28, -42], [24, -42]]) box(x, y, x + 3, y + 3, 0, PZ, 0.8, 0.3);
  const deck = solid(g), [dr, di] = rings(-R, -64, R, -38, 3, 1.2);
  put(deck, prism(P, front, dr, di, PZ, PZ + 3));
  for (const x of [-28, -1, 24]) box(x, -64, x + 2.4, -61.6, PZ + 3, PZ + 18, 0.6, 0.3);
  box(-R, -64.5, R, -61, PZ + 18, PZ + 21, 1.4, 0.5);
  mk("path", { class: "nf lo", d: seg(P(-R + 2, -62.8, PZ + 11), P(R - 2, -62.8, PZ + 11)) }, g);
  // three legs with their pads, far to near
  for (const [x, y] of [[0, -20], [-17.3, 10], [17.3, 10]]) { cyl(x, y, 5.5, 0, 2.4, 24, 1); cyl(x, y, 3.4, 2.4, Z0, 20, 1); }
  // the magnet, its cap, the necks and the bore turret
  const body = cyl(0, 0, R, Z0, ZM, 72, 2);
  mk("path", { class: "nf lo", d: seg(P(R * 0.707, R * 0.707, Z0 + 14), P(R * 0.707, R * 0.707, ZM - 14)) }, body.g);
  cyl(0, 0, R - 5, ZM, ZC, 64, 1.6);
  cyl(-4, -14, 2.6, ZC, ZC + 13, 16, 0.8);
  cyl(0, 0, 7, ZC, ZB, 32, 1.2);
  cyl(14, 3, 2.6, ZC, ZC + 13, 16, 0.8);
  // the sample tube and its spinner: one thing, one highlight
  const tube = solid(g), spin = solid(g);
  tube.sil.classList.add("hi");
  spin.sil.classList.add("hi");

  const sp = spring(REST);
  let last = NaN;
  function draw(L) {
    if (L === last) return;
    last = L;
    const zt = ZB + L;
    if (L > 0.4) put(tube, prism(P, front, disc(0, 0, 2, 16), disc(0, 0, 1.3, 16), ZB, zt));
    else put(tube, { sil: "", crease: "" });
    put(spin, prism(P, front, disc(0, 0, 4, 20), disc(0, 0, 3.1, 20), zt, zt + 5));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  draw(sp.x);
  read.textContent = "rest";

  // the hit: a fixed column over the magnet; height read against the bore's top
  const y0 = P(0, 0, ZB)[1], dz = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const xl = P(-R, R, 0)[0] - 10, xr = P(R, -R, 0)[0] + 10;
  function move([x, y]) {
    if (x < xl || x > xr || y < 6 || y > 314) return leave();
    const L = clamp((y0 - y) / dz + 4, 0, maxL);
    sp.t = L;
    read.textContent = Math.round(L * 3) + " mm";
    B.wake();
  }
  function leave() { sp.t = REST; read.textContent = "rest"; B.wake(); }
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxL = v; }, destroy: bag.dispose };
}

hairline({
  name: "nmr",
  means: "An NMR magnet on three legs by its access platform: the sample tube rises out of the top bore as the pointer rises.",
  rules: [1, 3, 5, 8],
  range: [24, 40, 46],
  tour: [[182, 190], [179, 57], [180, 115], null],
  mount,
});
