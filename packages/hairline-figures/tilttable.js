/**
 * Tilt table: a rehab table on a pedestal and floor frame, its top pivoting
 * near the foot end, with a footboard square to the top. The pointer's height
 * is how upright it should stand: the top tilts head-up on a spring and the
 * read-out gives the angle. At rest it leans a little, the footboard bright.
 * The slider is the steepest tilt.
 *
 * The pattern: a continuous tilt read from the pointer's y (fanlight).
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 40, HD = 74, FT = 26, REST = 16, rad = Math.PI / 180;
const area = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-HD - 2, -16, PZ + 4], [-HD - 2, 16, PZ + 4], [FT + 4, 16, PZ + 16], [FT + 4, -16, PZ + 16], [-8, 0, PZ + HD + 4], [30, 22, 0], [-44, -22, 0], [FT + 6, 16, 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const SG = Math.sign(area(rrect(0, 0, 10, 10, 2, 4).map((q) => P(q.u, q.v, 0))));
  function slab(s, map, ring, inner, w0, w1) {
    const A = ring.map((q) => P(...map(q.u, q.v, w0))), B = ring.map((q) => P(...map(q.u, q.v, w1)));
    const wf = area(B) * SG > 0 ? w1 : w0;
    put(s, { sil: poly(hull(A.concat(B))), crease: poly(inner.map((q) => P(...map(q.u, q.v, wf)))) });
  }
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-44, -20, 30, 20, 6, 1.8);
  put(solid(g), prism(P, front, fr, fi, 0, 4));
  const [pr, pi] = rings(-6, -6, 6, 6, 2.5, 1);
  put(solid(g), prism(P, front, pr, pi, 4, PZ - 3));
  const [hr, hi] = rings(-8, -12, 8, 12, 3, 1.2);
  put(solid(g), prism(P, front, hr, hi, PZ - 6, PZ - 1));
  const top = solid(g), board = solid(g);
  const a = spring(REST);
  let last = NaN;
  function draw() {
    const t = Math.round(a.x * 20) / 20;
    if (t === last) return;
    last = t;
    const c = Math.cos(t * rad), s = Math.sin(t * rad);
    const tm = (u, v, w) => [-u * c + w * s, v, PZ + u * s + w * c];
    slab(top, tm, rrect(-FT, -16, HD, 16, 6, 6), rrect(-FT + 3, -13, HD - 3, 13, 4, 5), 0, 3);
    slab(board, (p, v, q) => tm(-FT - 3 + q, v, p), rrect(0, -16, 16, 16, 3, 4), rrect(3, -13, 13, 13, 2, 4), 0, 2.5);
  }
  const B = register(stage, (dt) => { const m = stepS(a, dt); draw(); return m; });
  bag.add(B.unregister);

  const T = P(-30, 0, PZ + 70), K = P(-30, 0, PZ), XL = P(-HD, 16, PZ)[0], XR = P(FT, -16, PZ)[0];
  let tgt = null;
  function retarget() {
    a.t = tgt ?? REST;
    board.sil.classList.toggle("hi", tgt === null);
    top.sil.classList.toggle("hi", tgt !== null);
    read.textContent = tgt === null ? "rest" : Math.round(tgt) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      tgt = sx < XL - 20 || sx > XR + 20 || sy < T[1] - 50 || sy > K[1] + 70 ? null : clamp((K[1] - sy) / (K[1] - T[1]), 0, 1) * max;
      retarget();
    },
    leave: () => { tgt = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; if (tgt !== null) { tgt = clamp(tgt, 0, max); retarget(); } }, destroy: bag.dispose };
}

hairline({
  name: "tilttable",
  means: "A rehab tilt table: its top tilts head-up toward the pointer's height on the pedestal pivot, read out in degrees.",
  rules: [1, 3, 5, 8],
  range: [40, 70, 85],
  tour: [[177, 125], [135, 118], [221, 59], null],
  mount,
});
