/**
 * Paneer press: a perforated curd box, open at the top, with a follower lid
 * fitted inside it and a round iron weight on the lid. The lower the pointer
 * stands over the press, the deeper the weighted lid presses down into the
 * box, on a spring; the front walls hide what has gone below the rim. At
 * rest the lid sits high in the box, its weight bright. The slider is how
 * deep the lid may press.
 *
 * The pattern: one part following the pointer (aim); the box's front walls
 * are a fill painted over the lid, so the rim honestly hides it.
 */
const {
  Cam, circ, clamp, fit, facing, lerp, open, place, poly, prism, proj, rings, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 56, H = 30, B = 2.4, LT = 3, WR = 13, WH = 14, REST = H - 7;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let low = value;
  const C = Cam(45, 0.5, 2.8);
  fit(C, [[0, 0, 0], [W, W, 0], [W, 0, 0], [0, W, 0], [W / 2, W / 2, REST + LT + WH + 5]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the box: an opaque shell, its whole inner rim drawn as the opening
  const [or, ir] = rings(0, 0, W, W, 8, B);
  const box = solid(g), pr = prism(P, front, or, ir, 0, H);
  put(box, { sil: pr.sil, crease: poly(ringAt(P, ir, H)) });
  // the lid and the weight, inside
  const lid = solid(g), wt = solid(g), knob = solid(g);
  wt.sil.classList.add("hi");
  const [lr, li] = rings(B + 1, B + 1, W - B - 1, W - B - 1, 6, 1.2);
  const [kr, ki] = rings(W / 2 - 5, W / 2 - 1.6, W / 2 + 5, W / 2 + 1.6, 1.5, 0.5);
  // the front walls, over the lid: from the rim's front edge down to the floor
  const fr = run(ir, front);
  mk("path", { d: poly(ringAt(P, fr, H).concat(ringAt(P, fr, 1).reverse())), class: "fo" }, g);
  mk("path", { d: open(ringAt(P, fr, H)), class: "nf lo" }, g);
  // the whey holes on the two front faces
  for (const a of [14, 23, 32, 41]) for (const z of [8, 15, 22]) {
    place(mk("circle", { r: 1.2, class: "dot off" }, g), P(W, a, z));
    place(mk("circle", { r: 1.2, class: "dot off" }, g), P(a, W, z));
  }
  const zl = spring(REST);
  let last = NaN;
  function draw(z) {
    if (z === last) return;
    last = z;
    put(lid, prism(P, front, lr, li, z, z + LT));
    const t = z + LT;
    put(wt, prism(P, front, disc(W / 2, W / 2, WR), disc(W / 2, W / 2, WR - 2), t, t + WH));
    put(knob, prism(P, front, kr, ki, t + WH, t + WH + 4));
  }
  const Bk = register(stage, (dt) => { const m = stepS(zl, dt); draw(zl.x); return m; });
  bag.add(Bk.unregister);

  const top = P(W / 2, W / 2, H)[1];
  function move([, sy]) {
    const t = clamp((sy - top + 60) / 150, 0, 1);
    zl.t = lerp(REST - 2, low, t);
    read.textContent = Math.round(lerp(1, 20, (REST - zl.t) / (REST - 6))) + " kg";
    Bk.wake();
  }
  function leave() { zl.t = REST; read.textContent = "rest"; Bk.wake(); }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { low = v; }, destroy: bag.dispose };
}

hairline({
  name: "paneerpress",
  means: "A paneer press: the lower the pointer, the deeper the weighted lid presses down into the perforated curd box.",
  rules: [3, 5, 6, 8],
  range: [6, 10, 16],
  tour: [[200, 60], [200, 170], [200, 280], null],
  mount,
});
