/**
 * Copy holder: a typist's easel, a board leaning back on a strut over a flat
 * foot, a ledge along its bottom, a clip at its top holding a sheet of copy,
 * and a line guide bar laid across the sheet. The pointer is the line being
 * typed: the guide slides down the board to it, bright. At rest the guide
 * sits a third of the way down. The slider is how quickly it follows.
 *
 * The pattern: a continuous value on a spring; the line is read from the
 * pointer against the board's projection, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, proj, rrect, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const BH = 90, BW = 40, PHI = 0.36, REST = 60, VLO = 14, VHI = 72;
const A = [1, 0, 0], Bk = [0, -1, 0], Z = [0, 0, 1];
const Bv = [0, -Math.sin(PHI), Math.cos(PHI)], Nv = [0, Math.cos(PHI), Math.sin(PHI)];
const add = (o, ...ts) => o.map((c, j) => c + ts.reduce((s, [k, v]) => s + k * v[j], 0));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  const O = [0, 0, 4];
  const map = (f, u, v, t) => add(f.o, [u, f.a], [v, f.b], [t, f.n]);
  const board = { o: O, a: A, b: Bv, n: Nv }, foot = { o: [0, 6, 0], a: A, b: Bk, n: Z };
  const top = map(board, 0, 70, -2), heel = map(foot, 0, 44, 4);
  const sb = add(heel, [-1, top]), sl = Math.hypot(...sb);
  const strut = { o: top, a: A, b: sb.map((c) => c / sl), n: [0, 0, 0] };
  fit(C, [map(foot, -BW - 4, -2, 0), map(foot, BW + 4, -2, 0), map(foot, -BW - 4, 46, 0), map(board, -BW - 3, BH, 0), map(board, BW + 3, BH, 0)], 200, 166);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const Pm = (f, u, v, t) => P(...map(f, u, v, t));
  /** A rounded plate in frame f, from t0 to t1: silhouette and its front face. */
  function plate(f, u0, v0, u1, v1, r, t0, t1, cls = "sil") {
    const ring = rrect(u0, v0, u1, v1, r, 4), face = (t) => ring.map((q) => Pm(f, q.u, q.v, t));
    const sil = mk("path", { class: cls }, g), cr = mk("path", { class: "nf lo" }, g);
    const set = (dv) => {
      const fr = ring.map((q) => Pm(f, q.u, q.v + dv, t1));
      sil.setAttribute("d", poly(hull(ring.map((q) => Pm(f, q.u, q.v + dv, t0)).concat(fr))));
      cr.setAttribute("d", poly(fr));
    };
    set(0);
    return { sil, set, face };
  }
  plate(strut, -5, 0, 5, sl, 2, -1, 1);
  plate(foot, -BW - 4, -2, BW + 4, 46, 6, 0, 4);
  plate(board, -BW, 0, BW, BH, 4, -2.5, 0);
  mk("path", { d: poly([Pm(board, -31, 8, 0.1), Pm(board, 31, 8, 0.1), Pm(board, 31, 84, 0.1), Pm(board, -31, 84, 0.1)]), class: "nf lo" }, g);
  let d = "";
  for (let v = 16, i = 0; v <= 78; v += 6, i++) d += seg(Pm(board, -25, v, 0.1), Pm(board, 25 - ((i * 7) % 19), v, 0.1));
  mk("path", { d, class: "nf lo" }, g);
  plate(board, -BW - 1, -1, BW + 1, 5, 1.5, 0, 6);
  const guide = plate(board, -BW - 3, -4, BW + 3, 4, 2, 0, 3, "sil hi");
  plate(board, -9, 80, 9, 89, 2, 0, 3);

  const gv = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    const v = Math.round(gv.x * 20) / 20;
    if (v === last) return;
    last = v;
    guide.set(v);
    if (over) read.textContent = Math.round((BH - v) * 0.3) + " cm";
  }
  const B = register(stage, (dt) => { const m = stepS(gv, dt); draw(); return m; });
  bag.add(B.unregister);

  const yb = Pm(board, 0, 0, 0)[1], yt = Pm(board, 0, BH, 0)[1], xc = Pm(board, 0, BH / 2, 0)[0];
  function aim(p) {
    over = !!p && Math.abs(p[0] - xc) < 110;
    gv.t = over ? clamp(((yb - p[1]) / (yb - yt)) * BH, VLO, VHI) : REST;
    if (!over) read.textContent = "rest";
    last = NaN;
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return {
    set: (v) => { gv.k = 100 * v; gv.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "copyholder",
  means: "A typist's copy holder: the line guide bar slides down the sheet on the easel to the line under the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[186, 180], [190, 120], [200, 220], null],
  mount,
});
