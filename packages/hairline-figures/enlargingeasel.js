/**
 * Enlarging easel: a baseboard with a fixed corner frame and two masking
 * blades, one running across and one running back, that frame the print.
 * The pointer on the board is where the free corner of the print goes:
 * each blade slides on its own spring, and the dashed print area follows.
 * At rest the frame is a landscape print, its free corner bright.
 * The slider is how far the blades can open.
 *
 * The pattern: one continuous point from the pointer (two springs), read on
 * the fixed plane of the board's top.
 */
const {
  Cam, clamp, facing, fit, flatDot, place, poly, prism, proj, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 76, D = 60, BZ = 4, F = 9, REST = [54, 38];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[0, 0, 0], [W, D, 0], [W, 0, 0], [0, D, 0], [0, 0, BZ + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, z0, z1, r) => { const [a, b] = rings(x0, y0, x1, y1, r, 0.6); put(el, prism(P, front, a, b, z0, z1)); };

  box(solid(g), 0, 0, W, D, 0, BZ, 4);
  box(solid(g), 0, 0, W, F, BZ, BZ + 3, 1.5);
  box(solid(g), 0, F, F, D, BZ, BZ + 3, 1.5);
  const print = mk("path", { class: "dash nf" }, g);
  const bx = solid(g), by = solid(g);
  const dot = flatDot(g, C, 2.2, "dot");

  let last = "";
  function draw(x, y) {
    const key = x.toFixed(2) + "," + y.toFixed(2);
    if (key === last) return;
    last = key;
    print.setAttribute("d", poly([[F + 2, F + 2], [x, F + 2], [x, y], [F + 2, y]].map(([u, v]) => P(u, v, BZ))));
    box(bx, x, F, x + 4, D - 2, BZ, BZ + 2, 1);
    box(by, F, y, W - 2, y + 4, BZ + 2, BZ + 4, 1);
    place(dot, P(x, y, BZ + 4));
  }
  const sx = spring(REST[0]), sy = spring(REST[1]);
  draw(REST[0], REST[1]);
  const B = register(stage, (dt) => { const a = stepS(sx, dt), b = stepS(sy, dt); draw(sx.x, sy.x); return a || b; });
  bag.add(B.unregister);

  function hit([px, py]) {
    const [x, y] = unproj(C, px, py, BZ);
    if (x < -6 || x > W + 6 || y < -6 || y > D + 6) return null;
    return [clamp(x, 24, W - 8), clamp(y, 20, D - 8)];
  }
  function aim(at) {
    const on = !!at;
    sx.t = on ? 24 + (at[0] - 24) * reach : REST[0];
    sy.t = on ? 20 + (at[1] - 20) * reach : REST[1];
    dot.setAttribute("class", on ? "dot off" : "dot");
    bx.sil.classList.toggle("hi", on); by.sil.classList.toggle("hi", on);
    read.textContent = on ? Math.round((sx.t - F - 2) / 2) + "×" + Math.round((sy.t - F - 2) / 2) : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(hit(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "enlargingeasel",
  means: "An enlarging easel: the two masking blades slide to put the print's free corner under the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1],
  tour: [[193, 144], [204, 168], [213, 219], null],
  mount,
});
