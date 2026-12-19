/**
 * Scissor gate: a concertina lattice of pickets and crossed bars hung from a
 * top track between a wall post and a sliding end stile. The pointer is where
 * the stile should be: the lattice draws out or folds up on a spring, every
 * cell widening alike, the crossings pinned. At rest it stands half drawn, its
 * handle bright. The slider is how quickly the gate follows.
 *
 * The pattern: a continuous position (terrain's spring, on one width); the hit
 * is on the plane at the gate's mid-height, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 7, H = 58, W0 = 34, W1 = 150, REST = 88, TR = 158;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-9, -6, 0], [-9, 6, H + 8], [TR + 4, -6, 0], [TR + 4, 6, H + 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(-9, -6, 0, 6, 1.5, 0.8); put(solid(g), prism(P, front, r, i, 0, H + 8)); }
  { const [r, i] = rings(0, -3.5, TR, 3.5, 1.2, 0.6); put(solid(g), prism(P, front, r, i, H + 2, H + 6)); }
  const back = mk("path", {}, g), pickets = mk("path", {}, g), fore = mk("path", {}, g);
  const pins = mk("path", { class: "nf lo" }, g);
  const stile = solid(g), handle = solid(g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  /** A flat bar from a to b in the gate's plane at depth y, rounded at its ends. */
  const bar = (a, b, y, hw) => {
    const dx = b[0] - a[0], dz = b[1] - a[1], n = Math.hypot(dx, dz), nx = (-dz / n) * hw, nz = (dx / n) * hw;
    const q = [P(a[0] + nx, y, a[1] + nz), P(b[0] + nx, y, b[1] + nz), P(b[0] - nx, y, b[1] - nz), P(a[0] - nx, y, a[1] - nz)];
    return poly(fillet(q, [hw * 0.9, hw * 0.9, hw * 0.9, hw * 0.9], 3));
  };

  function draw() {
    const W = sp.x;
    if (Math.abs(W - drawn) < 0.01) return;
    drawn = W;
    const w = W / N;
    let db = "", df = "", dp = "", dn = "";
    for (let i = 0; i < N; i++) {
      const x0 = i * w, x1 = x0 + w;
      db += bar([x0, 3], [x1, H - 1], -1.2, 1.1);
      df += bar([x0, H - 1], [x1, 3], 1.2, 1.1);
      const m = P(x0 + w / 2, 1.8, H / 2 + 1);
      dn += `M${m[0] - 0.9},${m[1]}h1.8`;
    }
    for (let i = 1; i < N; i++) dp += bar([i * w, 1], [i * w, H + 1], 0, 0.9);
    back.setAttribute("d", db); fore.setAttribute("d", df); pickets.setAttribute("d", dp); pins.setAttribute("d", dn);
    { const [r, i] = rings(W, -3, W + 4, 3, 1.2, 0.6); put(stile, prism(P, front, r, i, 0, H + 1)); }
    { const [r, i] = rings(W + 4, -1.5, W + 6.5, 1.5, 0.8, 0.4); put(handle, prism(P, front, r, i, H / 2 - 7, H / 2 + 7)); }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    handle.sil.classList.toggle("hi", over === null);
    stile.sil.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(over) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], H / 2);
      over = Math.abs(y) > 40 || x < -20 || x > TR + 30 ? null : clamp(x, W0, W1);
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
  name: "scissorgate",
  means: "A scissor gate: the lattice of crossed bars draws out or folds up so its end stile follows the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[263, 205], [82, 114], [336, 241], null],
  mount,
});
