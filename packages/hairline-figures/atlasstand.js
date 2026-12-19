/**
 * Atlas stand: a library stand on a plinth, two posts, a sloped top with a
 * lip for the open atlas, and a map shelf between the posts. The pointer is
 * where the reader stands: the shelf slides out toward it and the top tilts
 * steeper the further right it is. At rest the shelf is a little out and the
 * top bright. The slider is how far the shelf may travel.
 *
 * The pattern: a continuous aim (springs); the hit is the ground plane.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 60, D = 40, H = 48, OUT = 30, SZ = 22;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-6, -6, 0], [W + 6, D + OUT + 4, 0], [W + 6, -6, 0], [-6, D + OUT, 0], [0, -4, H + 32], [W, -4, H + 32]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-4, -4, W + 4, D + 4, 4, 1.4), 0, 4));
  const post = (x) => put(solid(g), prism(P, front, ...rings(x, D / 2 - 3, x + 6, D / 2 + 3, 1.6, 0.6), 4, H));
  post(4);
  const shelf = solid(g), pull = mk("path", { class: "nf lo" }, shelf.g);
  post(W - 10);
  const top = solid(g), lip = mk("path", { class: "nf lo" }, top.g);
  const [tr, ti] = rings(-3, -3, W + 3, D + 3, 3, 1.3);

  const out = spring(8), tilt = spring(14);
  let dOut = NaN, dTilt = NaN;
  function draw() {
    if (!(Math.abs(out.x - dOut) < 1e-3)) {
      dOut = out.x;
      const y = 4 + dOut;
      put(shelf, prism(P, front, ...rings(12, y, W - 12, y + D - 8, 1.6, 0.8), SZ, SZ + 3));
      pull.setAttribute("d", seg(P(W / 2 - 6, y + D - 8, SZ + 1.5), P(W / 2 + 6, y + D - 8, SZ + 1.5)));
    }
    if (!(Math.abs(tilt.x - dTilt) < 1e-3)) {
      dTilt = tilt.x;
      const s = Math.tan((dTilt * Math.PI) / 180), z = (v) => H + 4 + s * (D / 2 - v);
      const at = (ring, dz) => ring.map((q) => P(q.u, q.v, z(q.v) + dz));
      top.sil.setAttribute("d", poly(hull(at(tr, 0).concat(at(tr, 3)))));
      top.cr.setAttribute("d", open(at(run(ti, front), 3)));
      lip.setAttribute("d", seg(P(2, D + 1, z(D + 1) + 3), P(2, D + 1, z(D + 1) + 6)) + seg(P(2, D + 1, z(D + 1) + 6), P(W - 2, D + 1, z(D + 1) + 6)) + seg(P(W - 2, D + 1, z(D + 1) + 6), P(W - 2, D + 1, z(D + 1) + 3)));
    }
  }
  const B = register(stage, (dt) => { const m = stepS(out, dt) | stepS(tilt, dt); draw(); return !!m; });
  bag.add(B.unregister);

  function aim(p) {
    if (p) {
      out.t = clamp((p[1] - D / 2) * reach, 0, OUT);
      tilt.t = 6 + 18 * clamp(p[0] / W, 0, 1);
    } else { out.t = 8; tilt.t = 14; }
    shelf.sil.classList.toggle("hi", !!p);
    top.sil.classList.toggle("hi", !p);
    read.textContent = p ? Math.round(out.t) + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (q) => { const [x, y] = unproj(C, q[0], q[1], 0); aim(x > -30 && x < W + 30 && y > -30 && y < D + OUT + 30 ? [x, y] : null); },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "atlasstand",
  means: "An atlas stand: the map shelf slides out toward the pointer and the sloped top tilts with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[149, 276], [230, 262], [314, 267], null],
  mount,
});
