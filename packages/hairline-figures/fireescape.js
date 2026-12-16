/**
 * Fire escape: a steel balcony slab on two wall brackets, a railing round its
 * open sides, and a drop ladder stowed in front of the railing. The pointer
 * is how far down the ladder should reach: it slides down its guides toward
 * the pointer on a spring. At rest it hangs a little lowered, its rails
 * bright. The slider is how quickly it follows.
 *
 * The pattern: one continuous value (terrain's spring) read from a fixed
 * screen band under the ladder, so the hit never moves with it.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X1 = 92, Y1 = 34, ZS = 74, RAIL = 30, LX0 = 54, LX1 = 70, LY = Y1 + 4, LL = 80, STOW = 44, REST = 12;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, ZS + RAIL], [X1, 0, ZS + RAIL], [0, Y1, ZS], [X1, LY, ZS], [LX0, LY, 0], [LX1, LY, 0], [LX1, LY, STOW + LL], [0, 0, 36], [X1, Y1, 70]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const rod = (a, b, r) => {
    const pts = [];
    for (const c of [a, b]) for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2, cs = r * Math.cos(t), sn = r * Math.sin(t);
      pts.push(P(c[0] + cs, c[1] + sn, c[2]), P(c[0] + cs, c[1], c[2] + sn), P(c[0], c[1] + cs, c[2] + sn));
    }
    return poly(hull(pts));
  };
  // brackets under the slab, from the wall line out to its front edge
  for (const x of [8, X1 - 8]) mk("path", { class: "sil", d: rod([x, 1, ZS - 34], [x, Y1 - 2, ZS - 1], 1.4) + rod([x, 1, ZS - 1], [x, Y1 - 2, ZS - 1], 1.4) }, g);
  const [sr, si] = rings(0, 0, X1, Y1, 3, 1.4);
  put(solid(g), prism(P, front, sr, si, ZS - 3, ZS));
  // railing: posts and a top rail round the three open sides
  const rp = [], top = (x, y) => P(x, y, ZS + RAIL), foot = (x, y) => P(x, y, ZS);
  const posts = [[1.5, 1.5], [1.5, Y1 - 1.5], [30, Y1 - 1.5], [LX0 - 4, Y1 - 1.5], [LX1 + 4, Y1 - 1.5], [X1 - 1.5, Y1 - 1.5], [X1 - 1.5, 1.5]];
  posts.forEach(([x, y]) => rp.push(seg(foot(x, y), top(x, y))));
  for (let i = 0; i < posts.length - 1; i++) for (const z of [ZS + RAIL, ZS + RAIL * 0.5]) rp.push(seg(P(...posts[i], z), P(...posts[i + 1], z)));
  mk("path", { class: "nf", d: rp.join("") }, g);
  // guides: two clips on the slab edge the ladder rails slide through
  const clips = mk("path", { class: "sil" }, g);
  clips.setAttribute("d", [LX0, LX1].map((x) => rod([x, Y1, ZS - 1.5], [x, LY, ZS - 1.5], 1.6)).join(""));
  const lad = mk("g", {}, g), rungs = mk("path", { class: "nf" }, lad), rails = mk("path", { class: "sil hi" }, lad);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = "";
  function draw() {
    const key = sp.x.toFixed(2);
    if (key === last) return;
    last = key;
    const zb = STOW - sp.x, r = [];
    for (let z = zb + 4; z < zb + LL - 2; z += 8) r.push(seg(P(LX0, LY, z), P(LX1, LY, z)));
    rungs.setAttribute("d", r.join(""));
    rails.setAttribute("d", rod([LX0, LY, zb + 1], [LX0, LY, zb + LL], 1.3) + rod([LX1, LY, zb + 1], [LX1, LY, zb + LL], 1.3));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const mid = (LX0 + LX1) / 2, [bx, by] = P(mid, LY, STOW), dz = P(mid, LY, 0)[1] - P(mid, LY, 1)[1];
  function aim(p) {
    const over = !!p && Math.abs(p[0] - bx) < 45 && p[1] > by - 40 && p[1] < by + (STOW + 20) * dz;
    sp.t = over ? clamp((p[1] - by) / dz, 0, STOW) : REST;
    read.textContent = over ? (sp.t / 20).toFixed(1) + " m" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "fireescape",
  means: "A fire escape balcony: its drop ladder slides down from the slab toward the pointer, through the guide clips on the edge.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[192, 214], [192, 300], [192, 265], null],
  mount,
});
