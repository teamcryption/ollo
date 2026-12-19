/**
 * Queen excluder: a beehive of two boxes on a floor board under a lid, held
 * apart by a gap. The slotted metal grid between them slides along the gap
 * toward the pointer, pulled out as far as the pointer reaches. At rest it
 * stands half out, bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous slide on a spring, hit on the grid's own plane.
 */
const {
  Cam, clamp, fit, facing, open, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 50, D = 40, ZL = 26, ZP = 30, ZU = 34, ZT = 58, OUT = 34, REST = 8;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-4, -4, 0], [W + OUT + 2, D + 4, 0], [W + OUT + 2, -4, ZP], [-4, D + 4, ZT + 5], [W + 4, -4, ZT + 5], [-4, -4, ZT + 5]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(par), prism(P, front, a, i, z0, z1)); };
  const hand = (par, z) => mk("path", { class: "nf lo", d: poly([P(W, 13, z - 1.6), P(W, 27, z - 1.6), P(W, 27, z + 1.6), P(W, 13, z + 1.6)]) }, par);
  box(g, -3, -3, W + 3, D + 3, 0, 3, 2, 1);
  box(g, 0, 0, W, D, 3, ZL, 2, 1.2);
  mk("path", { class: "nf lo", d: poly([P(14, D, 5), P(36, D, 5), P(36, D, 8), P(14, D, 8)]) }, g);
  hand(g, 16);
  // the grid: a thin plate with slots along x
  const pg = mk("g", {}, g), plate = solid(pg), slots = mk("path", { class: "nf lo" }, pg);
  plate.sil.classList.add("hi");
  const ug = mk("g", {}, g);
  box(ug, 0, 0, W, D, ZU, ZT, 2, 1.2);
  hand(ug, 46);
  box(ug, -3, -3, W + 3, D + 3, ZT, ZT + 5, 2, 1);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const s = Math.round(sp.x * 100) / 100;
    if (s === last) return;
    last = s;
    const [a, i] = rings(s, 1, s + W, D - 1, 1.5, 1);
    put(plate, prism(P, front, a, i, ZP - 1, ZP + 1));
    let d = "";
    for (let y = 6; y <= D - 6; y += 4) d += seg(P(s + 4, y, ZP + 1), P(s + W - 4, y, ZP + 1));
    slots.setAttribute("d", d);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(s) {
    sp.t = s ?? REST;
    read.textContent = s == null ? "rest" : Math.round((W - s) * 10) + "mm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZP);
      aim(y > -30 && y < D + 30 && x > -30 && x < W + OUT + 40 ? clamp(x - W, 0, OUT) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "queenexcluder",
  means: "A two-box beehive: the slotted queen excluder slides out of the gap between the boxes toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[270, 202], [220, 190], [160, 170], null],
  mount,
});
