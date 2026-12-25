/**
 * Wall plastering: a bare wall standing on a floor, half of it skimmed with
 * a coat of plaster whose leading edge is scalloped, the coat marked with
 * the arcs a trowel leaves. A steel trowel with its grip rides the leading
 * edge, and a bucket of plaster waits on the floor. The pointer on the wall
 * pulls the coat's edge along to it, and the trowel follows to the pointer's
 * height; the arcs fill in behind it. At rest the wall is skimmed to just
 * past half, the trowel bright. The slider is the size of each sweep.
 *
 * The pattern: a continuous reach (spring) read on the wall's face plane,
 * which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 120, D = 6, H = 72, M = 5, FD = 46, RX = 70, RZ = 40, BX = W - 16, BY = D + 26;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let rad = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-8, -8, -4], [W + 8, D + FD, -4], [W + 8, -8, -4], [-8, D + FD, -4], [0, 0, H], [W, 0, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [fr, fi] = rings(-8, -8, W + 8, D + FD, 4, 1.6);
  put(solid(g), prism(P, front, fr, fi, -4, 0));
  mk("path", { class: "nf lo", d: [14, 28].map((y) => seg(P(-6, D + y, 0), P(W + 6, D + y, 0))).join("") }, g);
  const [wr, wi] = rings(0, 0, W, D, 2, 1);
  put(solid(g), prism(P, front, wr, wi, 0, H));

  const coat = mk("path", { class: "sil" }, g);
  const arcs = mk("path", { class: "nf lo" }, g);
  const tang = mk("path", { class: "nf" }, g);
  const blade = mk("path", { class: "sil hi" }, g);
  const grip = solid(g);

  const bk = solid(g);
  const at = (ring, cx, cy) => ring.map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));
  put(bk, prism(P, front, at(circ(10, 16), BX, BY), at(circ(8.6, 16), BX, BY), 0, 14));
  mk("path", { class: "nf lo", d: open([-5, -2, 1, 4, 7].map((d, i) => P(BX + d, BY + (i % 2 ? 2 : -1), 14.5 + (i % 2))) ) }, bk.g);

  const X = spring(RX), Z = spring(RZ);
  let last = "";
  function draw() {
    const x = X.x, z = Z.x, key = x.toFixed(2) + "," + z.toFixed(2) + "," + rad;
    if (key === last) return;
    last = key;
    const yc = D + 0.6, pts = [P(M, yc, 4), P(M, yc, H - 4)];
    for (let k = 0; k <= 18; k++) {
      const v = H - 4 - (k / 18) * (H - 8);
      pts.push(P(x + 3 * Math.abs(Math.sin((v / (H - 8)) * Math.PI * 3)), yc, v));
    }
    coat.setAttribute("d", poly(pts));
    let a = "";
    for (let v = 6 + rad; v < H - 4 - rad * 0.2; v += rad * 1.7) {
      for (let u = M + rad + 2; u + rad < x - 1; u += rad * 1.6) {
        const arc = [];
        for (let i = 0; i <= 8; i++) { const t = Math.PI * (1.15 + (i / 8) * 0.7); arc.push(P(u + rad * Math.cos(t), yc, v + rad * Math.sin(t) + rad * 0.5)); }
        a += open(arc);
      }
    }
    arcs.setAttribute("d", a);
    const yb = D + 2.4, xc = x + 6;
    blade.setAttribute("d", poly(rrect(x - 4, z - 6, x + 16, z + 6, 2, 3).map((q) => P(q.u, yb, q.v))));
    tang.setAttribute("d", seg(P(xc, yb, z), P(xc, D + 7, z)));
    const [gr, gi] = rings(xc - 7, D + 7, xc + 7, D + 10.5, 1.6, 0.7);
    put(grip, prism(P, front, gr, gi, z - 1.8, z + 1.8));
  }

  const B = register(stage, (dt) => {
    const m = stepS(X, dt) | stepS(Z, dt);
    draw();
    return !!m;
  });
  bag.add(B.unregister);

  /** The point of the wall's face (y = D) under the pointer, as [x, z]. */
  function face([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c, z = (Y * C.k - (sy - C.oy) / C.S) / zf;
    return x < 0 || x > W || z < 0 || z > H ? null : [x, z];
  }

  function aim(p) {
    const f = p && face(p);
    X.t = f ? clamp(f[0], M + 16, W - M - 18) : RX;
    Z.t = f ? clamp(f[1], 12, H - 12) : RZ;
    read.textContent = f ? ((X.t - M) / (W - 2 * M) * 4 * 2.6).toFixed(1) + " m²" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { rad = v; last = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "plastering",
  means: "A wall half skimmed with plaster: the trowel pulls the coat's scalloped edge to the pointer, leaving sweep arcs behind it.",
  rules: [1, 3, 5, 9],
  range: [5, 8, 11],
  tour: [[194, 140], [262, 190], [168, 92], null],
  mount,
});
