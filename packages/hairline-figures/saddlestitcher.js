/**
 * Saddle stitcher: a tent-shaped saddle on a plinth, folded sheets draped
 * over its ridge, and a wire stitching head with its driver nose above.
 * The pointer sets where along the spine to stitch: the head runs there and
 * drops onto the fold on springs, and a staple sits on the spine under it.
 * Off the saddle the head lifts back to its rest. Two staples are already
 * driven at rest; the head is bright. The slider is the staple length.
 *
 * The pattern: a continuous position along one edge (spring); the hit is on
 * a fixed plane through the ridge.
 */
const {
  Cam, clamp, fit, facing, fillet, hull, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BEAM = 74, L = 84, YC = 14, W = 12, H = 18, BZ = 8, RZ = BZ + H + 1.6, XA = 18, XB = L - 18, HX0 = 42, UP = 46, DOWN = RZ + 5;
const ext = (prof, x0, x1) => [prof.map(([y, z]) => [x0, y, z]), prof.map(([y, z]) => [x1, y, z])];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let half = value / 2;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-4, -4, 0], [L + 4, 32, 0], [L + 4, -4, 0], [-4, 32, 0], [0, YC, BEAM + 6], [L, YC, BEAM + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };
  box(solid(g), -4, -4, L + 4, 32, 3, 1.2, 0, BZ);
  box(solid(g), -2, YC - 3, 3, YC + 3, 1.2, 0.5, BZ, BEAM);

  // the saddle: a rounded-ridge profile in y–z, given a length along x
  const prof = fillet([[YC - W, BZ], [YC + W, BZ], [YC, BZ + H]], [0, 0, 2.5], 4);
  const [far, near] = ext(prof, 4, L - 4);
  const sad = solid(g);
  sad.sil.setAttribute("d", poly(hull(far.concat(near).map((p) => P(...p)))));
  sad.cr.setAttribute("d", open(near.map((p) => P(...p))));
  // the folded sheets: two thin leaves lying on the slopes
  const leaf = (s) => {
    const q = [[YC + s * (W - 1), BZ + 1.6], [YC, RZ], [YC, RZ - 1.2], [YC + s * (W - 1), BZ + 0.4]];
    const [a, b] = ext(q, 16, L - 16), el = solid(g);
    el.sil.setAttribute("d", poly(hull(a.concat(b).map((p) => P(...p)))));
    el.cr.setAttribute("d", open([b[0], b[1]].map((p) => P(...p))));
  };
  leaf(-1); leaf(1);
  const staples = mk("path", { class: "nf lo" }, g);
  const nose = solid(g), head = solid(g), rod = solid(g);
  head.sil.classList.add("hi");
  box(solid(g), -2, YC - 3, L + 2, YC + 3, 1.5, 0.6, BEAM, BEAM + 6);
  box(solid(g), L - 3, YC - 3, L + 2, YC + 3, 1.2, 0.5, BZ, BEAM);

  const hx = spring(HX0), hz = spring(UP);
  let last = "";
  function draw(x, z) {
    const key = x.toFixed(2) + z.toFixed(2) + half;
    if (key === last) return;
    last = key;
    const st = (s) => seg(P(s - half, YC, RZ + 0.2), P(s + half, YC, RZ + 0.2));
    staples.setAttribute("d", st(26) + st(58) + (z < DOWN + 1 ? st(x) : ""));
    box(nose, x - 3, YC - 1.6, x + 3, YC + 1.6, 0.8, 0.4, z - 5, z);
    box(head, x - 7, YC - 7, x + 7, YC + 7, 2.5, 1, z, z + 16);
    box(rod, x - 1.6, YC - 1.6, x + 1.6, YC + 1.6, 0.8, 0.4, z + 16, BEAM);
  }

  const B = register(stage, (dt) => { const m = stepS(hx, dt) | stepS(hz, dt); draw(hx.x, hz.x); return !!m; });
  bag.add(B.unregister);

  // the hit: the pointer on a fixed plane through the ridge, read along x
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, RZ);
    return x < -4 || x > L + 4 || y < -14 || y > 42 ? -1 : clamp(x, XA, XB);
  }
  function setAt(x) {
    hx.t = x < 0 ? HX0 : x; hz.t = x < 0 ? UP : DOWN;
    read.textContent = x < 0 ? "rest" : Math.round((x - XA) * 4) + " mm";
    B.wake();
  }
  setAt(-1);
  bag.add(pointer(stage, { move: (p) => setAt(hit(p)), leave: () => setAt(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { half = v / 2; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "saddlestitcher",
  means: "A saddle stitcher: the wire head runs along the spine to the pointer and drops onto the fold to drive a staple.",
  rules: [1, 3, 5, 8],
  range: [4, 6, 8],
  tour: [[158, 165], [214, 193], [242, 208], null],
  mount,
});
