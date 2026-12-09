/**
 * Asphalt paver: a tracked tractor with a flared hopper at the front, an
 * operator's canopy on posts and a long screed towed behind it, laying a
 * strip of fresh mat. The pointer, sideways off the machine, slides the
 * screed's two extensions out toward it, and the mat widens with them. At
 * rest the extensions are slightly out and the fresh mat is bright. The
 * slider is how far the extensions may reach.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const B0 = 17, REST = 5, EMAX = 18, MX0 = -62, SX0 = -18;
const metres = (e) => ((2 * (B0 + e)) / (2 * B0)) * 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.25);
  const W = B0 + EMAX;
  fit(C, [[MX0, -W, 0], [MX0, W, 0], [SX0, -W, 0], [SX0, W, 8], [76, -19, 0], [76, 19, 0], [76, 19, 26], [24, -15, 44], [24, 15, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => {
    const [rr, ii] = rings(x0, y0, x1, y1, r, b), s = solid(g);
    put(s, prism(P, front, rr, ii, z0, z1));
    return s;
  };

  // back to front: the mat, the screed (extensions behind it), the far track, the body, the canopy, the near track, the hopper
  const mat = solid(g);
  mat.sil.classList.add("hi");
  const farExt = solid(g), nearExt = solid(g);
  box(SX0 + 6, -B0, -2, B0, 1, 9, 1.5, 0.8);
  mk("path", { class: "nf lo", d: seg(P(-2, -B0 + 3, 6), P(8, -12, 12)) + seg(P(-2, B0 - 3, 6), P(8, 12, 12)) }, g);
  box(4, -16, 56, -6, 0, 9, 4.5, 1.2);
  box(2, -14, 56, 14, 9, 22, 3, 1.2);
  mk("path", { class: "nf", d: seg(P(14, -13, 22), P(14, -13, 42)) }, g);
  box(18, -11, 30, 11, 22, 30, 2, 1);
  mk("path", { class: "nf", d: seg(P(34, -13, 22), P(34, -13, 42)) + seg(P(14, 13, 22), P(14, 13, 42)) + seg(P(34, 13, 22), P(34, 13, 42)) }, g);
  box(11, -15, 37, 15, 42, 44, 2, 1);
  const nt = box(4, 6, 56, 16, 0, 9, 4.5, 1.2);
  mk("path", { class: "nf lo", d: seg(P(10, 16, 4.5), P(50, 16, 4.5)) }, nt.g);
  const foot = rrect(56, -12, 70, 12, 2, 4), top = rrect(54, -19, 76, 19, 2.5, 4), inner = rrect(55.4, -17.6, 74.6, 17.6, 1.5, 4);
  const hop = solid(g);
  put(hop, { sil: poly(hull(ringAt(P, foot, 9).concat(ringAt(P, top, 26)))), crease: open(ringAt(P, run(inner, front), 26)) });

  let last = NaN;
  function draw(e) {
    if (e === last) return;
    last = e;
    const w = B0 + e;
    let [r, i] = rings(MX0, -w, SX0 + 3, w, 3, 1.4);
    put(mat, prism(P, front, r, i, 0, 1.2));
    [r, i] = rings(SX0, -w, SX0 + 6, -B0 + 8, 1.5, 0.8);
    put(farExt, prism(P, front, r, i, 2, 8));
    [r, i] = rings(SX0, B0 - 8, SX0 + 6, w, 1.5, 0.8);
    put(nearExt, prism(P, front, r, i, 2, 8));
  }
  // the near extension slides out toward the reader: paint it after the near track
  g.appendChild(nearExt.g);

  const ext = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(ext, dt); draw(ext.x); return m; });
  bag.add(B.unregister);

  // the hit: the pointer on the ground plane, its distance off the centre line
  function aim(p) {
    const [x, y] = unproj(C, p[0], p[1], 0);
    if (x < MX0 - 10 || x > 90 || Math.abs(y) > 70) return leave();
    ext.t = clamp(Math.abs(y) - B0, 0, (EMAX * reach) / 100);
    read.textContent = metres(ext.t).toFixed(1) + " m";
    B.wake();
  }
  function leave() { ext.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move: aim, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "asphaltpaver",
  means: "An asphalt paver: the pointer off its side slides the screed extensions out toward it, and the fresh mat widens to match.",
  rules: [1, 3, 5, 8],
  range: [30, 100, 100],
  tour: [[120, 184], [175, 95], [230, 215], null],
  mount,
});
