/**
 * Paper roll cutter: a long table with two end stands holding a big kraft
 * paper roll on its axle, and a cutter bar with a serrated edge across the
 * front of the roll. The pointer along the table is how far the paper is
 * pulled: the sheet runs out under the bar to it on a spring. At rest a short
 * tongue of paper hangs past the bar, and the bar is bright. The slider is
 * the reach.
 *
 * The pattern: one part along a track (abwheel); the hit is on the fixed
 * plane of the table top.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, RR = 14, ZT = 10, ZA = ZT + RR + 1, BX = 18, X1 = 104, REST = 14, MAX = X1 - BX - 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value / 100;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-16, -8, 0], [X1, W + 8, 0], [X1, -8, 0], [-16, W + 8, 0], [0, 0, ZA + RR + 2], [0, W, ZA + RR + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const disc = (y, r, n = 32) => {
    const o = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI; o.push(P(r * Math.cos(a), y, ZA + r * Math.sin(a))); }
    return o;
  };
  const g = mk("g", {}, svg);

  // the table, then the far stand
  { const [r, i] = rings(-16, -4, X1, W + 4, 4, 1.6); put(solid(g), prism(P, front, r, i, ZT - 3, ZT)); }
  const stand = (y0, y1) => { const [r, i] = rings(-12, y0, 12, y1, 2.5, 1); put(solid(g), prism(P, front, r, i, 0, ZA + 6)); };
  stand(-8, -2);

  // the paper sheet, under the roll and out along the table
  const paper = solid(g);
  const lines = mk("path", { class: "nf lo" }, paper.g);
  // the roll, its axle and core on the near face
  put(solid(g), { sil: poly(hull(disc(0, RR).concat(disc(W, RR)))), crease: poly(disc(W, RR - 1.2)) });
  mk("path", { class: "nf lo", d: poly(disc(W, 4, 20)) + poly(disc(W, RR - 5)) }, g);
  // the cutter bar: a rounded bar across the paper with a serrated lower edge
  const bar = solid(g);
  { const [r, i] = rings(BX - 2, -2, BX + 2, W + 2, 1.2, 0.6); put(bar, prism(P, front, r, i, ZT + 2, ZT + 6)); }
  bar.sil.classList.add("hi");
  { let d = ""; for (let y = 1; y < W - 1; y += 3) d += seg(P(BX + 2, y, ZT + 2), P(BX + 2.4, y + 1.5, ZT + 0.6)) + seg(P(BX + 2.4, y + 1.5, ZT + 0.6), P(BX + 2, y + 3, ZT + 2)); mk("path", { class: "nf lo", d }, g); }
  stand(W + 2, W + 8);

  let last = NaN;
  function draw(len) {
    if (len === last) return;
    last = len;
    const [r, i] = rings(-2, 2, BX + len, W - 2, 1, 0.5);
    put(paper, prism(P, front, r, i, ZT, ZT + 0.8));
    let d = "";
    for (let x = BX + 10; x < BX + len - 3; x += 10) d += seg(P(x, 3, ZT + 0.8), P(x, W - 3, ZT + 0.8));
    lines.setAttribute("d", d);
  }

  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t;
    paper.sil.classList.toggle("hi", t !== REST);
    bar.sil.classList.toggle("hi", t === REST);
    read.textContent = t === REST ? "rest" : Math.round(t * 1.5) + " cm";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZT);
    if (x < -16 || x > X1 + 12 || y < -14 || y > W + 14) return aim(REST);
    aim(Math.round(clamp(x - BX, 4, lerp(30, MAX, reach))));
  }
  aim(REST);
  draw(REST);
  bag.add(pointer(stage, { move, leave: () => aim(REST) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v / 100; }, destroy: bag.dispose };
}

hairline({
  name: "paperrollcutter",
  means: "A paper roll cutter: kraft paper pulls out from the roll under the serrated bar, along the table to the pointer.",
  rules: [1, 3, 5, 8],
  range: [0, 100, 100],
  tour: [[205, 170], [240, 190], [272, 206], null],
  mount,
});
