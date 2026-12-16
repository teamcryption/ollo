/**
 * Nougat cutter: a slab of nougat on a board and a wire harp over it, two
 * bars along its long sides with the wires strung between them. The pointer
 * lowers the harp by how far across the board it is: the wires sink into
 * the slab and the cuts show on its top and its near face. At rest the harp
 * is just biting the top, its near bar bright. The slider is the reach.
 *
 * The pattern: one continuous value; the pick is the pointer's x against the
 * board's resting corners on screen, which never move.
 */
const {
  Cam, clamp, facing, fit, lerp, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, D = 36, BZ = 4, SZ = 17, TOPW = SZ + 10, NW = 9, REST = 0.45;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-6, -8, 0], [W + 6, D + 8, 0], [W + 6, -8, 0], [-6, D + 8, 0], [-4, -8, TOPW + 3], [W + 4, D + 8, TOPW + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the board, the far bar, the slab, the cuts and wires, the near bar
  block(-6, -8, W + 6, D + 8, 5, 1.6, 0, BZ);
  const far = solid(g);
  block(0, 0, W, D, 3, 1.2, BZ, SZ);
  const cuts = mk("path", { class: "nf lo" }, g);
  const wires = mk("path", { class: "nf" }, g);
  const near = solid(g);
  near.sil.classList.add("hi");
  const xs = [];
  for (let k = 0; k < NW; k++) xs.push(6 + k * ((W - 12) / (NW - 1)));

  const sp = spring(REST, { eps: 0.002 });
  let drawn = NaN;
  function draw() {
    if (sp.x === drawn) return;
    drawn = sp.x;
    const z = lerp(TOPW, BZ + 0.6, clamp(sp.x, 0, 1));
    block(-4, -8, W + 4, -4, 1.6, 0.6, z - 1, z + 3, far);
    block(-4, D + 4, W + 4, D + 8, 1.6, 0.6, z - 1, z + 3, near);
    let c = "", w = "";
    for (const x of xs) {
      if (z < SZ) {
        c += seg(P(x, 0, SZ), P(x, D, SZ)) + seg(P(x, D, SZ), P(x, D, z));
        w += seg(P(x, D, z), P(x, D + 4, z));
      } else w += seg(P(x, -4, z), P(x, D + 4, z));
    }
    cuts.setAttribute("d", c);
    wires.setAttribute("d", w);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  /** How far across the board the pointer is, against its resting corners on screen. */
  const xL = P(-6, D + 8, 0)[0], xR = P(W + 6, -8, 0)[0], yT = P(-6, -8, TOPW + 3)[1] - 10, yB = P(W + 6, D + 8, 0)[1] + 10;
  let over = null;
  function retarget() {
    const f = over === null ? REST : over * reach;
    sp.t = f;
    const depth = clamp(SZ - lerp(TOPW, BZ + 0.6, f), 0, SZ - BZ);
    read.textContent = over === null ? "rest" : (depth / 4).toFixed(1) + " cm";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { over = sx > xL - 10 && sx < xR + 10 && sy > yT && sy < yB ? clamp((sx - xL) / (xR - xL), 0, 1) : null; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; if (over !== null) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "nougatcutter",
  means: "A nougat slab under a wire harp: the pointer lowers the harp and its wires sink through the slab, cutting it into bars.",
  rules: [1, 3, 5, 8],
  range: [0.7, 0.9, 1],
  tour: [[130, 195], [236, 175], [300, 205], null],
  mount,
});
