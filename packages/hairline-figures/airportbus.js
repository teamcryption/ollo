/**
 * Apron bus: a long, low airport bus with three wide doorways along its near
 * side, each closed by two leaves that fold outwards from its jambs. The
 * pointer walks along the bus: the doors nearest it fold open wide, the ones
 * further off less, falling off with distance. At rest the front door stands
 * ajar, bright, the middle one barely cracked. The slider is how far a door
 * may open.
 *
 * The pattern: a continuous reach along a row (spring per door, falloff);
 * the hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, fillet, poly, prism, proj, rings, seg, unproj, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 124, W = 32, Z0 = 6, ZT = 36, HW = 9, DX = [100, 64, 30], REST = [26, 6, 0], FAV = 0;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = value;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-2, -2, 0], [L + 2, W + HW + 2, 0], [L + 2, -2, 0], [-2, W + HW + 2, 0], [0, 0, ZT + 2], [L, 0, ZT + 2]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const wheel = (cx, y) => {
    const pts = [];
    for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; pts.push(P(cx + 6 * Math.cos(t), y, 6 + 6 * Math.sin(t))); }
    return poly(pts);
  };
  for (const cx of [14, L - 14]) mk("path", { d: wheel(cx, 2), class: "lo" }, g);
  // the body: one long low solid, a roof cap, a window band and the windscreen
  const [bR, bI] = rings(0, 0, L, W, 7, 1.8);
  put(solid(g), prism(P, front, bR, bI, Z0, ZT));
  const [rR, rI] = rings(10, 5, L - 12, W - 5, 4, 1.2);
  put(solid(g), prism(P, front, rR, rI, ZT, ZT + 2));
  const band = seg(P(4, W, 18), P(DX[2] - HW - 2, W, 18)) + seg(P(DX[2] + HW + 2, W, 18), P(DX[1] - HW - 2, W, 18))
    + seg(P(DX[1] + HW + 2, W, 18), P(DX[0] - HW - 2, W, 18)) + seg(P(DX[0] + HW + 2, W, 18), P(L - 4, W, 18));
  const screen = [[L, 6, 19], [L, W - 6, 19], [L, W - 6, 31], [L, 6, 31]].map((q) => P(...q));
  mk("path", { d: band + poly(fillet(screen, [2, 2, 2, 2])), class: "nf lo" }, g);
  for (const cx of [14, L - 14]) mk("path", { d: wheel(cx, W), class: "sil" }, g);

  // three doorways on the near side (y = W), each two leaves hinged at its jambs
  const doors = DX.map((dx, k) => {
    const way = [[dx - HW, W, Z0 + 1], [dx + HW, W, Z0 + 1], [dx + HW, W, ZT - 4], [dx - HW, W, ZT - 4]].map((q) => P(...q));
    mk("path", { d: poly(fillet(way, [1, 1, 1.5, 1.5])), class: "nf lo" }, g);
    const leaves = [0, 1].map(() => mk("path", { class: "sil" }, g));
    return { k, dx, leaves, a: spring(REST[k]), last: NaN };
  });
  // paint by depth: the door with the largest x is nearest, so append doors far to near
  doors.slice().sort((p, q) => p.dx - q.dx).forEach((d) => d.leaves.forEach((l) => g.append(l)));

  function draw(d) {
    const a = d.a.x;
    if (a === d.last) return;
    d.last = a;
    const s = Math.sin(rad(a)), c = Math.cos(rad(a)), w = HW;
    [[d.dx - HW, 1], [d.dx + HW, -1]].forEach(([hx, dir], i) => {
      const tx = hx + dir * w * c, ty = W + w * s;
      const pts = [P(hx, W, Z0 + 1), P(tx, ty, Z0 + 1), P(tx, ty, ZT - 4), P(hx, W, ZT - 4)];
      d.leaves[i].setAttribute("d", poly(fillet(pts, [1, 1, 1, 1])));
    });
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const d of doors) { if (stepS(d.a, dt)) m = true; draw(d); }
    return m;
  });
  bag.add(B.unregister);
  doors.forEach(draw);

  let at = null;
  function retarget() {
    let open = 0, near = -1, bd = Infinity;
    doors.forEach((d, k) => {
      if (at === null) { d.a.t = REST[k]; return; }
      const dd = Math.abs(d.dx - at), f = dd < 14 ? 1 : dd < 40 ? 0.3 : 0.06;
      d.a.t = clamp(maxA * f, 0, 90);
      if (f > 0.2) open++;
      if (dd < bd) { bd = dd; near = k; }
    });
    const hiK = at === null ? FAV : near;
    doors.forEach((d, k) => d.leaves.forEach((l) => l.classList.toggle("hi", k === hiK)));
    read.textContent = at === null ? "rest" : open + " open";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    at = x < -20 || x > L + 20 || y < -30 || y > W + 50 ? null : clamp(x, 0, L);
    retarget();
  }
  retarget();
  bag.add(pointer(stage, { move, leave: () => { at = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxA = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "airportbus",
  means: "A long, low apron bus whose wide side doors fold open along its length toward the pointer, the nearest the widest.",
  rules: [1, 3, 5, 8],
  range: [40, 80, 90],
  tour: [[231, 253], [172, 224], [114, 195], null],
  mount,
});
