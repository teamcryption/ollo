/**
 * Shake table: a low steel platform riding on four bearings over a reaction
 * base, pushed by one actuator from a reaction wall, with a three-storey model
 * frame bolted on it, slabs on four posts. The pointer sets where the table
 * slides along its axis: the table follows on a spring, each storey follows
 * the one under it, so the frame sways and settles. At rest the table sits a
 * little off centre, the roof slab bright. The slider is how far the storeys
 * drift.
 *
 * The pattern: a continuous aim (spotlights' spring), chained storey to
 * storey; the hit is on the table's fixed plane, never the moving table.
 */
const {
  Cam, clamp, facing, fit, hull, poly, prism, proj, rings, rrect, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const DX = 16, REST = -7, ZT = 18, ZP = 23, ST = 17, SL = 2.6, BX = 13, BY = 11, DRIFT = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-66, -26, 0], [52, 26, 0], [52, -26, 0], [-66, 26, 0], [-DX - BX - DRIFT * 3, -BY, ZP + 3 * ST + SL], [DX + BX + DRIFT * 3, BY, ZP + 3 * ST + SL]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the fixed parts: reaction base, wall, bearings
  put(solid(g), prism(P, front, ...rings(-50, -26, 52, 26, 6, 1.6), 0, 6));
  put(solid(g), prism(P, front, ...rings(-66, -18, -56, 18, 3, 1), 0, 30));
  for (const [x, y] of [[-30, -14], [30, -14], [-30, 14], [30, 14]]) put(solid(g), prism(P, front, ...rings(x - 4, y - 4, x + 4, y + 4, 3.8, 1), 6, ZT));
  // the moving parts, far to near: rod, table, then storey by storey
  const rod = solid(g), table = solid(g);
  const storeys = [0, 1, 2].map(() => ({ posts: [0, 1, 2, 3].map(() => mk("path", { class: "sil" }, g)), slab: solid(g) }));
  storeys[2].slab.sil.classList.add("hi");

  const tx = spring(REST), fl = [0, 1, 2].map(() => spring(REST));
  const post = rrect(-1.3, -1.3, 1.3, 1.3, 0.6, 3), CORNERS = [[-BX + 2, -BY + 2], [BX - 2, -BY + 2], [-BX + 2, BY - 2], [BX - 2, BY - 2]];
  let lastKey = "";

  function draw() {
    const xs = [tx.x], key = [tx.x, ...fl.map((f) => f.x)].map((v) => v.toFixed(2)).join(",") + amp;
    if (key === lastKey) return;
    lastKey = key;
    fl.forEach((f, k) => xs.push(xs[k] + clamp((f.x - (k ? fl[k - 1].x : tx.x)) * amp, -DRIFT, DRIFT)));
    put(rod, prism(P, front, ...rings(-56, -3, tx.x - 40, 3, 2.5, 0.8), ZT - 2, ZT + 3));
    put(table, prism(P, front, ...rings(tx.x - 40, -22, tx.x + 40, 22, 4, 1.4), ZT, ZP));
    storeys.forEach((s, k) => {
      const x0 = xs[k], x1 = xs[k + 1], z0 = ZP + k * ST, z1 = ZP + (k + 1) * ST;
      s.posts.forEach((el, i) => {
        const [cx, cy] = CORNERS[i], pts = [];
        for (const q of post) pts.push(P(cx + x0 + q.u, cy + q.v, z0), P(cx + x1 + q.u, cy + q.v, z1 - SL));
        el.setAttribute("d", poly(hull(pts)));
      });
      put(s.slab, prism(P, front, ...rings(x1 - BX, -BY, x1 + BX, BY, 2, 0.8), z1 - SL, z1));
    });
  }

  const B = register(stage, (dt) => {
    let m = stepS(tx, dt);
    fl.forEach((f, k) => { f.t = k ? fl[k - 1].x : tx.x; if (stepS(f, dt)) m = true; });
    draw();
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the table's top plane at rest, read along x only
  function aim([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZP);
    if (Math.abs(y) > 40 || x < -70 || x > 66) return null;
    return clamp(x, -DX, DX);
  }
  function set(t) {
    tx.t = t ?? REST;
    read.textContent = t == null ? "rest" : (0.1 + Math.abs(t - REST) * 0.02).toFixed(2) + " g";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(aim(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; lastKey = ""; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "shaketable",
  means: "A shake table with a three-storey model: the table slides toward the pointer and each storey sways after the one below.",
  rules: [1, 3, 5, 8],
  range: [0, 1, 1.6],
  tour: [[226, 194], [172, 166], [212, 186], null],
  mount,
});
