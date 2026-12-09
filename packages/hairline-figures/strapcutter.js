/**
 * Strap cutter: a wooden bar with a handle block and its blade at one end and
 * a fence riding along it, laid on a piece of hide whose edge runs against the
 * fence. The pointer sets the width: the fence slides along the bar to follow
 * it, on a spring, the hide's edge with it, and the dashed cut line stays
 * under the blade. At rest the fence sits a third of the way out, bright.
 * The slider is the widest strap the bar allows.
 *
 * The pattern: a continuous slide along one axis, read on the ground plane,
 * which never moves.
 */
const { Cam, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const BL = 18, END = 122, FW = 8, MIN = 26, REST = 52;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let top = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-14, -8, 0], [END + 2, 56, 0], [END + 2, -8, 0], [-14, 56, 0], [0, 12, 20], [END, 20, 16]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r, b, s = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const hide = solid(g);
  mk("path", { class: "nf dash", d: seg(P(BL + 1.5, -8, 1.5), P(BL + 1.5, 56, 1.5)) }, g);
  block(0, 12, BL, 36, 1.5, 18, 4, 1.4); // handle block
  const bar1 = solid(g);
  block(BL - 1, 31, BL + 3, 40, 1.5, 7, 0.8, 0.4); // the blade, its own corners kept tight
  const fence = solid(g), bar2 = solid(g);
  fence.sil.classList.add("hi");

  let last = NaN;
  function draw(f) {
    const F = Math.round(f * 100) / 100;
    if (F === last) return;
    last = F;
    block(-14, -8, F + 1, 56, 0, 1.5, 6, 2, hide);
    block(BL - 2, 21, F + 1, 27, 8, 14, 2, 0.8, bar1);
    block(F, 10, F + FW, 42, 1.5, 21, 3, 1.2, fence);
    block(F + FW - 1, 21, END, 27, 8, 14, 2, 0.8, bar2);
  }
  const sp = spring(REST);
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  let cur = null;
  function set(x) {
    cur = x;
    sp.t = x === null ? REST : clamp(x - FW / 2, MIN, Math.min(END - FW - 4, BL + top));
    read.textContent = x === null ? "rest" : Math.round(sp.t - BL) + " mm";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); set(x > -20 && x < END + 12 && y > -16 && y < 64 ? x : null); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = v; set(cur); }, destroy: bag.dispose };
}

hairline({
  name: "strapcutter",
  means: "A strap cutter on a hide: the fence slides along the bar to follow the pointer, setting the strap's width from the blade.",
  rules: [1, 3, 5, 8],
  range: [40, 80, 100],
  tour: [[209, 219], [357, 209], [39, 138], null],
  mount,
});
