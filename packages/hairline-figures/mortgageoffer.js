/**
 * Mortgage offer: a loan document on the desk with a house model standing on
 * it (gable roof, chimney, door, steps), a rubber stamp beside it and a house
 * key lying in front. The pointer's place across the document is how far the
 * approval has got: toward the left the stamp lifts off and the key rises,
 * toward the right the stamp comes down on its mark and the key drops beside
 * the house. At rest the offer is approved, the stamp bright on its mark.
 * The slider is how high the stamp lifts.
 *
 * The pattern: a continuous reading on a fixed ground plane, one spring.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, run, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DW = 84, DD = 60, DZ = 1.2;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lift = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[0, 0, 0], [DW, DD, 0], [DW, 0, 0], [0, DD, 0], [68, 30, 40 + 20], [30, 26, 40]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.7) => { const s = solid(par); const [R, I] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, R, I, z0, z1)); return s; };

  // the document: a thin sheet with ruled lines and a signature line
  box(g, 0, 0, DW, DD, 0, DZ, 2, 1);
  let rules = "";
  for (let i = 0; i < 4; i++) rules += seg(P(50 + i * 3, 4, DZ), P(50 + i * 3, 16, DZ));
  rules += seg(P(56, 48, DZ), P(56, 58, DZ)) + seg(P(8, 46, DZ), P(8, 56, DZ));
  mk("path", { class: "nf lo", d: rules }, g);
  const mark = mk("path", { class: "nf lo", d: "" }, g);

  // the house model: walls, gable roof along x, chimney on the near slope, door and steps
  const hx0 = 10, hx1 = 42, hy0 = 10, hy1 = 34, hz = 20, rz = 34, ym = (hy0 + hy1) / 2;
  box(g, hx0, hy0, hx1, hy1, DZ, hz, 1.2, 0.6);
  let feats = poly([P(24, hy1, DZ), P(24, hy1, 13), P(30, hy1, 13), P(30, hy1, DZ)]);
  feats += poly([P(hx1, 16, 9), P(hx1, 16, 15), P(hx1, 22, 15), P(hx1, 22, 9)]) + poly([P(hx1, 26, 9), P(hx1, 26, 15), P(hx1, 30, 15), P(hx1, 30, 9)]);
  feats += poly([P(14, hy1, 9), P(14, hy1, 15), P(19, hy1, 15), P(19, hy1, 9)]);
  mk("path", { class: "nf lo", d: feats }, g);
  box(g, 22, hy1, 32, hy1 + 4, DZ, DZ + 2, 0.8, 0.4);
  const foot = rrect(hx0 - 2, hy0 - 2, hx1 + 2, hy1 + 2, 1, 4), ridge = rrect(hx0 - 2, ym - 0.6, hx1 + 2, ym + 0.6, 0.5, 4);
  const roof = solid(g);
  roof.sil.setAttribute("d", poly(hull(ringAt(P, foot, hz).concat(ringAt(P, ridge, rz)))));
  roof.cr.setAttribute("d", seg(P(hx1 + 2, hy0 - 2, hz), P(hx1 + 2, ym, rz)) + seg(P(hx1 + 2, ym, rz), P(hx1 + 2, hy1 + 2, hz)));
  box(g, 16, 27, 21, 31, 26, 38, 0.8, 0.4);

  // the key lying in front, and the stamp: rubber block, stem and knob
  const kg = mk("g", {}, g), sg = mk("g", {}, g);
  const kBow = solid(kg), kShaft = solid(kg), kBit = solid(kg);
  const sBlock = solid(sg), sStem = solid(sg), sKnob = solid(sg);
  const SX0 = 56, SY0 = 22, SX1 = 76, SY1 = 42;
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const sz = DZ + (1 - t) * lift, kz = DZ + clamp((0.55 - t) / 0.55, 0, 1) * lift * 0.9;
    put(kBow, prism(P, front, disc(18, 50, 5), disc(18, 50, 3.2), kz, kz + 1.4));
    { const [R, I] = rings(23, 48.6, 44, 51.4, 1, 0.4); put(kShaft, prism(P, front, R, I, kz, kz + 1.4)); }
    { const [R, I] = rings(36, 51.4, 42, 55, 0.6, 0.3); put(kBit, prism(P, front, R, I, kz, kz + 1.4)); }
    { const [R, I] = rings(SX0, SY0, SX1, SY1, 2, 1); put(sBlock, prism(P, front, R, I, sz, sz + 6)); }
    put(sStem, prism(P, front, disc(66, 32, 3), disc(66, 32, 2), sz + 6, sz + 16));
    put(sKnob, prism(P, front, disc(66, 32, 6.5), disc(66, 32, 5), sz + 16, sz + 22));
    mark.setAttribute("d", t < 0.97 ? poly(ringAt(P, rrect(SX0 + 1, SY0 + 1, SX1 - 1, SY1 - 1, 2, 4), DZ)) + poly(ringAt(P, disc(66, 32, 5, 24), DZ)) : "");
  }
  const sp = spring(1);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(clamp(sp.x, 0, 1)); return m; });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -4 || x > DW + 4 || y < -4 || y > DD + 4) return -1;
    return clamp((x - 4) / (DW - 14), 0, 1);
  }
  let act = -2;
  function setActive(t) {
    const a = t < 0 ? -1 : Math.round(t * 100);
    if (a === act) return;
    act = a;
    sp.t = t < 0 ? 1 : t;
    sKnob.sil.classList.toggle("hi", a < 0);
    sBlock.sil.classList.toggle("hi", a < 0);
    kBow.sil.classList.toggle("hi", a >= 0);
    read.textContent = a < 0 ? "rest" : a + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lift = v; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "mortgageoffer",
  means: "A house model on a loan document: across the page the approval runs, the stamp lifting off and the key rising or landing.",
  rules: [1, 3, 5, 8],
  range: [16, 28, 40],
  tour: [[180, 132], [205, 175], [240, 225], null],
  mount,
});
