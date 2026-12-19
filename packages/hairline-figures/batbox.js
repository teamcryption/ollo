/**
 * Bat box: a wooden roost box on a post, a roof plate over it and the back
 * board running on below it as a landing plate, the entry slot open at the
 * bottom. The nearer the pointer, the more bats drop out of the slot, the
 * middle one first and the others after it. At rest one bat hangs just out of
 * the slot, bright. The slider is the stagger.
 *
 * The pattern: a count chosen by distance (discrete, tweens), staggered from
 * the middle; the hit is a fixed screen point.
 */
const {
  Cam, fit, fillet, poly, prism, proj, rings, facing, seg, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, ZB = 46, XS = [-10, 0, 10], DROP = [22, 16, 26];
const BAT = [[0, 2.6], [1, 3.8], [1.6, 2], [4, 3.2], [7.5, 2.6], [6.4, 0], [4.4, -1], [2.4, -0.4], [0, -2.8], [-2.4, -0.4], [-4.4, -1], [-6.4, 0], [-7.5, 2.6], [-4, 3.2], [-1.6, 2], [-1, 3.8]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.95);
  fit(C, [[-22, -16, 0], [22, 10, 0], [22, -16, 0], [-22, 10, 0], [-22, -10, 94], [22, 10, 94], [-20, 6, ZB - 30], [20, 6, ZB - 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-9, -18, 9, -2, 4, 1.5);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  const [pr, pi] = rings(-3.5, -13, 3.5, -6, 1.5, 0.6);
  put(solid(g), prism(P, front, pr, pi, 3, 90));
  const [br, bi] = rings(-18, -6, 18, -3.5, 1.2, 0.5);
  put(solid(g), prism(P, front, br, bi, ZB - 22, 90));
  // the bats hang in the box, behind its front, until they drop
  const bats = XS.map((x, k) => ({ k, x, el: mk("path", { class: "sil" }, g), tw: tween(k === 1 ? 0.55 : 0), last: NaN }));
  const [xr, xi] = rings(-18, -3.5, 18, 6, 2, 0.8);
  put(solid(g), prism(P, front, xr, xi, ZB, 90));
  mk("path", { d: seg(P(-17, 6, ZB + 3), P(17, 6, ZB + 3)), class: "nf lo" }, g);
  const [rr, ri] = rings(-21, -9, 21, 9, 3, 1.2);
  put(solid(g), prism(P, front, rr, ri, 90, 94));

  function draw(b, d) {
    if (d === b.last) return;
    b.last = d;
    const z = ZB + 4 - d * DROP[b.k], open = 0.35 + 0.65 * Math.min(1, d * 1.5);
    const pts = BAT.map(([u, w]) => P(b.x + u * open * 1.2 + d * (b.k - 1) * 3, 1, z + w * 1.2));
    b.el.setAttribute("d", poly(fillet(pts, pts.map(() => 0.5), 2)));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of bats) { draw(b, tval(b.tw, now)); if (!tdone(b.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const mid = P(0, 0, ZB - 6);
  let cnt = -1;
  function set(n) {
    if (n === cnt) return;
    cnt = n;
    const now = performance.now();
    bats.forEach((b) => {
      const rank = b.k === 1 ? 0 : b.k === 0 ? 1 : 2, out = n > 0 ? rank < n : b.k === 1;
      tset(b.tw, n > 0 ? (out ? 1 : 0) : b.k === 1 ? 0.55 : 0, now, Math.abs(b.k - 1) * stag);
      b.el.classList.toggle("hi", out);
    });
    read.textContent = n > 0 ? n + (n > 1 ? " bats" : " bat") : "rest";
    B.wake();
  }
  function move([sx, sy]) {
    const d = Math.hypot(sx - mid[0], (sy - mid[1]) * 0.8);
    set(d > 130 ? 0 : d > 85 ? 1 : d > 45 ? 2 : 3);
  }
  bag.add(pointer(stage, { move, leave: () => set(0) }));
  bag.add(() => svg.replaceChildren());
  set(0);
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "batbox",
  means: "A bat box on a post: bats drop out of the entry slot, more of them the nearer the pointer comes.",
  rules: [1, 2, 4, 5],
  range: [0, 60, 120],
  tour: [[192, 195], [260, 150], [127, 274], null],
  mount,
});
