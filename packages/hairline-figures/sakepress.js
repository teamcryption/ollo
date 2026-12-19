/**
 * Sake press: the old lever press, a slatted box of mash with a lid, a post
 * at one end holding the pivot of a long beam, and a stone hung from the
 * beam's free end. The pointer's height is the beam's: as it descends the
 * beam lowers onto the lid on a spring, the stone swinging down with it. At
 * rest the beam stands a little raised, bright. The slider is how quickly the
 * beam follows (a stiffer or softer spring).
 *
 * The pattern: a continuous angle (terrain's spring) read from the pointer's
 * height against the figure's fixed screen box.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rad, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PX = -62, PZ = 60, BW = 5, BT = 6, L0 = -8, L1 = 150, LO = -6.4, HI = 15, REST = 7, ROPE = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-74, -20, 0], [74, 20, 0], [74, -20, 0], [-74, 20, 0], [82, 0, PZ + 42], [82, 0, 0], [-62, 0, PZ + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the post, the box and its lid, the slats on the box's near faces
  const [pr, pi] = rings(PX - 6, -9, PX + 6, 9, 2.5, 1.2);
  put(solid(g), prism(P, front, pr, pi, 0, PZ + 6));
  const [br, bi] = rings(-4, -20, 40, 20, 3, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 34));
  let slats = "";
  for (let i = 1; i < 5; i++) slats += seg(P(-4 + i * 8.8, 20, 3), P(-4 + i * 8.8, 20, 31));
  for (let i = 1; i < 4; i++) slats += seg(P(40, -20 + i * 10, 3), P(40, -20 + i * 10, 31));
  mk("path", { d: slats, class: "nf lo" }, g);
  const [lr, li] = rings(-1, -17, 37, 17, 2.5, 1.2);
  put(solid(g), prism(P, front, lr, li, 34, 38));
  const [kr, ki] = rings(6, -11, 30, 11, 2, 1);
  put(solid(g), prism(P, front, kr, ki, 38, 48));
  const rope = mk("path", { class: "nf lo" }, g), stone = solid(g), beam = solid(g);
  beam.sil.classList.add("hi");
  const [sr, si] = rings(-9, -9, 9, 9, 6, 1.6);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const a = rad(sp.x);
    if (Math.abs(sp.x - drawn) < 0.005) return;
    drawn = sp.x;
    const c = Math.cos(a), s = Math.sin(a);
    const at = (l, y, h) => P(PX + l * c - h * s, y, PZ + l * s + h * c);
    const pts = [];
    for (const l of [L0, L1]) for (const y of [-BW, BW]) for (const h of [-BT / 2, BT / 2]) pts.push(at(l, y, h));
    beam.sil.setAttribute("d", poly(hull(pts)));
    beam.cr.setAttribute("d", seg(at(L0 + 1.5, BW - 1.2, BT / 2), at(L1 - 1.5, BW - 1.2, BT / 2)));
    const ex = PX + (L1 - 6) * c, ez = PZ + (L1 - 6) * s - BT / 2, sz = ez - ROPE - 12;
    rope.setAttribute("d", seg(P(ex, 0, ez), P(ex, 0, sz + 12)));
    const ring = sr.map((q) => ({ ...q, u: q.u + ex, v: q.v })), inner = si.map((q) => ({ ...q, u: q.u + ex, v: q.v }));
    put(stone, prism(P, front, ring, inner, sz, sz + 12));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const yTop = P(0, 0, PZ + 44)[1], yBot = P(40, 20, 0)[1], xL = P(-74, 20, 0)[0] - 10, xR = P(74, -20, 0)[0] + 10;
  let over = null;
  function retarget() {
    sp.t = over == null ? REST : over;
    read.textContent = over == null ? "rest" : Math.round(over) + "°";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      over = sx < xL || sx > xR || sy < yTop - 20 || sy > yBot + 20 ? null : clamp(HI + ((sy - yTop) / (yBot - yTop)) * (LO - HI), LO, HI);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sakepress",
  means: "A lever sake press: the long beam, a stone hung from its end, lowers onto the press box as the pointer descends.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[225, 110], [225, 245], [225, 159], null],
  mount,
});
