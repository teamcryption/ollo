/**
 * Bullet train: one high-speed power car on its two bogies, a long nose
 * sloping from the roof down to a low point, a window band along its side
 * and a windscreen high on the nose. The pointer nearing the car draws it
 * forward along its track, on a spring, more the nearer it comes, and the
 * read-out gives its speed. At rest the car stands a little forward of its
 * mark, bright. The slider is how far it may glide.
 *
 * The pattern: a continuous reach with a falloff (spring); the hit is the
 * pointer's distance to the car's rest footprint on the ground plane.
 */
const {
  Cam, clamp, fillet, fit, facing, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 168, W = 24, Z0 = 8, ZT = 34, NOSE = 52, GO = 34, REST = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxG = value;
  const C = Cam(45, 0.5, 1.6);
  fit(C, [[-4, -4, 0], [L + GO + 4, W + 4, 0], [L + GO + 4, -4, 0], [-4, W + 4, 0], [0, 0, ZT + 2], [L + GO, 0, ZT + 2]], 200, 170);
  const P = proj(C), front = facing(C);
  mk("path", { d: seg(P(-8, W / 2, 0), P(L + GO + 6, W / 2, 0)), class: "nf dash" }, svg);
  const g = mk("g", {}, svg);
  // two bogies under the body, their near wheels on the side
  for (const x0 of [16, L - NOSE - 34]) {
    const [r, i] = rings(x0, 3, x0 + 34, W - 3, 3, 1);
    put(solid(g), prism(P, front, r, i, 1, Z0));
    for (const cx of [x0 + 8, x0 + 26]) {
      const pts = [];
      for (let k = 0; k < 20; k++) { const t = (k / 20) * Math.PI * 2; pts.push(P(cx + 4.5 * Math.cos(t), W - 2.5, 5 + 4.5 * Math.sin(t))); }
      mk("path", { d: poly(pts), class: "sil" }, g);
    }
  }
  // the body: a flat-sided car whose foot runs out to a point, under a short roof
  const foot = fillet([[0, 0], [L - NOSE, 0], [L, W / 2 - 1], [L, W / 2 + 1], [L - NOSE, W], [0, W]], [3, 3, 3, 3, 3, 3])
    .map(([u, v]) => ({ u, v }));
  const roof = rrect(4, 3, L - NOSE - 10, W - 3, 6, 4), inner = rrect(6, 5, L - NOSE - 12, W - 5, 4, 4);
  const body = solid(g);
  put(body, {
    sil: poly(hull(ringAt(P, foot, Z0).concat(ringAt(P, foot, Z0 + 3), ringAt(P, roof, ZT)))),
    crease: open(ringAt(P, run(inner, front), ZT)),
  });
  const screen = [[L - NOSE - 4, W / 2 - 7, ZT - 2], [L - NOSE - 4, W / 2 + 7, ZT - 2], [L - NOSE + 14, W / 2 + 5.5, ZT - 8], [L - NOSE + 14, W / 2 - 5.5, ZT - 8]].map((q) => P(...q));
  const band = seg(P(8, W - 0.6, 24), P(L - NOSE - 8, W - 0.6, 24)) + seg(P(8, W, 18), P(L - NOSE - 8, W, 18));
  mk("path", { d: band + poly(fillet(screen, [1.5, 1.5, 1.5, 1.5])), class: "nf lo" }, g);
  body.sil.classList.add("hi");

  const d = spring(REST), base = P(0, 0, 0);
  let last = NaN;
  function draw() {
    if (d.x === last) return;
    last = d.x;
    const q = P(d.x, 0, 0);
    g.setAttribute("transform", "translate(" + (q[0] - base[0]).toFixed(2) + " " + (q[1] - base[1]).toFixed(2) + ")");
  }
  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(); return m; });
  bag.add(B.unregister);
  draw();

  let f = null;
  function retarget() {
    d.t = f === null ? REST : clamp(REST + (GO * maxG - REST) * f, REST, GO);
    read.textContent = f === null ? "rest" : Math.round((d.t / GO) * 320) + " km/h";
    B.wake();
  }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 20);
    const dx = Math.max(0, -x, x - L), dy = Math.max(0, -y, y - W), r = Math.hypot(dx, dy);
    f = r > 70 ? null : r < 22 ? 1 : r < 45 ? 0.55 : 0.2;
    retarget();
  }
  retarget();
  bag.add(pointer(stage, { move, leave: () => { f = null; retarget(); } }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxG = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "bullettrain",
  means: "A long-nosed high-speed power car on its bogies: it glides forward along its track as the pointer nears it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[154, 122], [215, 175], [262, 230], null],
  mount,
});
