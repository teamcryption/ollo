/**
 * Eudiometer: a tall graduated tube, closed and domed at the top with two
 * wires through it, standing mouth-down in a round trough and held by a clamp
 * on a stand. The pointer's height along the tube is the water line inside
 * it: the meniscus follows on a spring and the gas column above it reads in
 * ml. At rest the column fills the top third and the meniscus is bright. The
 * slider is the tube's full scale.
 *
 * The pattern: a continuous level on a spring; the hit is the pointer's
 * height against the tube's rest axis, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RT = 34, ZT = 14, TR = 7, TOP = 124, LO = 26, HI = 106, REST = 78, CZ = 110;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let full = value;
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[-RT, -RT, 0], [RT, RT, 0], [RT, -RT, 0], [-RT, RT, 0], [-54, 32, 0], [0, 0, TOP + 12]], 200, 162);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the stand: a foot, a rod, and the arm reaching to the clamp
  const [fr, fi] = rings(-54, 12, -34, 32, 4, 1.2);
  put(solid(g), prism(P, front, fr, fi, 0, 3));
  put(solid(g), prism(P, front, disc(-44, 22, 2.2, 20), disc(-44, 22, 1.4, 20), 3, TOP + 6));
  put(solid(g), prism(P, front, disc(-44, 22, 3.6, 20), disc(-44, 22, 2.6, 20), CZ, CZ + 5));
  mk("path", { d: seg(P(-44, 22, CZ + 2.5), P(-6, 3, CZ + 2.5)), class: "nf" }, g);
  // the trough
  put(solid(g), prism(P, front, disc(0, 0, RT, 64), disc(0, 0, RT - 2.5, 64), 0, ZT));
  mk("path", { d: open(run(disc(0, 0, RT - 6, 64), front).map((q) => P(q.u, q.v, ZT - 3))), class: "nf lo" }, g);
  // the tube, domed at its closed top
  const pts = disc(0, 0, TR, 28).map((q) => P(q.u, q.v, ZT - 2));
  for (let i = 0; i <= 4; i++) { const t = (i / 4) * (Math.PI / 2); pts.push(...disc(0, 0, TR * Math.cos(t), 28).map((q) => P(q.u, q.v, TOP - TR + TR * Math.sin(t)))); }
  const tube = solid(g);
  tube.sil.setAttribute("d", poly(hull(pts)));
  for (let z = LO; z <= HI; z += 8) {
    const w = (z - LO) % 40 === 0 ? 0.7 : 0.38;
    const arc = Array.from({ length: 7 }, (_, i) => { const a = Math.PI / 4 - w + (i / 6) * 2 * w; return P(TR * Math.cos(a), TR * Math.sin(a), z); });
    mk("path", { d: open(arc), class: "nf lo" }, g);
  }
  const men = mk("path", { class: "nf hi" }, g);
  put(solid(g), prism(P, front, disc(0, 0, TR + 2, 28), disc(0, 0, TR + 1, 28), CZ, CZ + 5));
  for (const s of [-1, 1]) mk("path", { d: open([P(s * 2.5, -s * 2.5, TOP - 1), P(s * 3, -s * 3, TOP + 5), P(s * 7, -s * 7, TOP + 9)]), class: "nf" }, g);

  const lvl = spring(REST);
  let last = NaN, over = false;
  function draw() {
    if (lvl.x === last) return;
    last = lvl.x;
    men.setAttribute("d", poly(disc(0, 0, TR - 0.6, 28).map((q) => P(q.u, q.v, lvl.x))));
  }
  const B = register(stage, (dt) => { const m = stepS(lvl, dt); draw(); return m; });
  bag.add(B.unregister);

  const ml = (z) => Math.round((full * (HI - z)) / (HI - LO));
  const y0 = P(0, 0, 0)[1], dy = P(0, 0, 1)[1] - y0, x0 = P(0, 0, 0)[0];
  function set(on, z) {
    over = on;
    lvl.t = on ? z : REST;
    tube.sil.classList.toggle("hi", on); men.classList.toggle("hi", !on);
    read.textContent = on ? `${ml(z)} ml` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const z = (p[1] - y0) / dy;
      if (Math.abs(p[0] - x0) > 70 || z < 0 || z > TOP + 16) return over && set(false);
      set(true, clamp(z, LO, HI));
    },
    leave: () => set(false),
  }));
  bag.add(() => svg.replaceChildren());
  set(false);
  draw();
  return { set: (v) => { full = v; if (over) read.textContent = `${ml(lvl.t)} ml`; }, destroy: bag.dispose };
}

hairline({
  name: "eudiometer",
  means: "A eudiometer in its trough: the water line in the graduated tube follows the pointer, and the gas column above it reads in ml.",
  rules: [1, 3, 5, 8],
  range: [25, 50, 100],
  tour: [[211, 80], [211, 205], [211, 140], null],
  mount,
});
