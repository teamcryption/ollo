/**
 * Batch plant: a concrete mixing tower on four legs, its mixer house on top,
 * and an inclined skip hoist running up to it from the ground. The pointer
 * along the incline is where the skip should be: it climbs or drops along the
 * rails on a spring, its cable following. At rest the skip waits low on the
 * rails, bright. The slider is how high up the incline it may climb.
 *
 * The pattern: a continuous position on one part (a spring along a rail); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, fillet, hull, lerp, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const A = [120, 15, 0], B = [34, 15, 78], LEN = Math.hypot(86, 78), REST = 0.18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, over = null;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-2, -2, 0], [126, -2, 0], [126, 32, 0], [-2, 32, 0], [0, 0, 92], [32, 32, 92]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2.5, b = 1.2) => { const s = solid(par); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const add = (a, d, k) => a.map((v, i) => v + d[i] * k);
  function bar(s, a, b, w, h) {
    const d0 = b.map((v, i) => v - a[i]), L = Math.hypot(...d0), d = d0.map((v) => v / L);
    const nl = Math.hypot(d[1], d[0]), n = [d[1] / nl, -d[0] / nl, 0];
    const u = [n[1] * d[2] - n[2] * d[1], n[2] * d[0] - n[0] * d[2], n[0] * d[1] - n[1] * d[0]];
    const pts = [];
    for (const e of [a, b]) for (const sn of [-1, 1]) for (const su of [-1, 1]) pts.push(P(...add(add(e, n, sn * w / 2), u, su * h / 2)));
    const hl = hull(pts);
    s.sil.setAttribute("d", poly(fillet(hl, hl.map(() => 1.5))));
    s.cr.setAttribute("d", "");
  }
  const railAt = (y) => [[A[0], y, A[2]], [B[0], y, B[2]]];
  // the tower: far legs, chute, near legs, body, mixer house
  box(g, 0, 0, 5, 5, 0, 36, 1.5, 0.6);
  box(g, 25, 0, 30, 5, 0, 36, 1.5, 0.6);
  box(g, 0, 25, 5, 30, 0, 36, 1.5, 0.6);
  box(g, 10, 10, 20, 20, 22, 36, 2, 1);
  box(g, 25, 25, 30, 30, 0, 36, 1.5, 0.6);
  box(g, 0, 0, 30, 30, 34, 74, 4, 1.6);
  box(g, 3, 3, 27, 27, 74, 90, 3, 1.4);
  // the incline: far support and rail, skip and cable, near support and rail
  box(g, 76, 5, 80, 9, 0, 37, 1.5, 0.6);
  bar(solid(g), ...railAt(8), 3, 3);
  const cable = mk("path", { class: "nf lo" }, g), skip = solid(g);
  skip.sil.classList.add("hi");
  box(g, 76, 21, 80, 25, 0, 37, 1.5, 0.6);
  bar(solid(g), ...railAt(22), 3, 3);

  const sp = spring(REST);
  let last = NaN;
  function draw(s) {
    if (s === last) return;
    last = s;
    const c = [lerp(A[0], B[0], s), 15, lerp(A[2], B[2], s)];
    put(skip, prism(P, front, ...rings(c[0] - 8, 8.5, c[0] + 8, 21.5, 2.5, 1.2), c[2] + 1.5, c[2] + 14));
    cable.setAttribute("d", seg(P(32, 15, 88), P(c[0] - 6, 15, c[2] + 12)));
  }

  const Bk = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(Bk.unregister);

  function retarget() {
    sp.t = over === null ? REST : clamp(over, 0.04, Math.min(0.94, Math.max(REST, reach)));
    read.textContent = over === null ? "rest" : Math.round((sp.t * LEN) / 4) + " m";
    Bk.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x > -10 && x < 140 && y > -30 && y < 60 ? clamp((A[0] - x) / (A[0] - B[0]), 0, 1) : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "batchplant",
  means: "A concrete batch plant: the skip hoist climbs its incline toward the pointer, up to the mixer tower.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[250, 268], [197, 241], [140, 212], null],
  mount,
});
