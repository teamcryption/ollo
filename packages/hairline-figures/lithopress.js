/**
 * Litho press: a heavy press, a long rail bed with a sliding bed on it
 * carrying a printing stone, and a gantry of two posts and a beam with a
 * scraper bar hung under it and a lever on its side. The pointer sets where
 * along the rails the bed is cranked: the bed follows on a spring, and the
 * lever drops the scraper onto the stone while the pointer is there. At
 * rest the scraper and its lever are raised, bright. The slider is how late the scraper
 * drops after the bed starts.
 *
 * The pattern: a continuous slide (terrain's spring, on one axis); the hit
 * is on a fixed plane through the rails, never on the moving bed.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, seg, unproj, spring, stepS, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 150, D = 30, RZ = 8, BL = 54, GX = 80, BED0 = 40, UP = 27, DOWN = 21.5, BEAM = 38;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let delay = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, -6, 0], [L, D + 6, 0], [L, -6, 0], [0, D + 6, 0], [GX, -6, BEAM + 12], [GX, D + 6, BEAM + 12]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1);
  put(solid(g), box(GX - 5, -7, GX + 5, -1, 0, BEAM, 2, 0.8));
  const rails = solid(g);
  put(rails, box(0, 0, L, D, 0, RZ, 6, 1.8));
  mk("path", { class: "nf lo", d: seg(P(4, 5, RZ), P(L - 4, 5, RZ)) + seg(P(4, D - 5, RZ), P(L - 4, D - 5, RZ)) }, rails.g);
  const bed = solid(g), stone = solid(g);
  const scraper = solid(g), beam = solid(g), post = solid(g);
  put(beam, box(GX - 6, -8, GX + 6, D + 8, BEAM, BEAM + 6, 3, 1.2));
  put(post, box(GX - 5, D + 1, GX + 5, D + 7, 0, BEAM, 2, 0.8));
  const lever = mk("path", { class: "nf" }, post.g);

  const bx = spring(BED0), sz = tween(UP);
  let last = "";
  function draw() {
    const x = bx.x, z = tval(sz, performance.now()), key = x.toFixed(2) + "|" + z.toFixed(2);
    if (key === last) return;
    last = key;
    put(bed, box(x, 2, x + BL, D - 2, RZ, RZ + 4, 3, 1.2));
    put(stone, box(x + 6, 5, x + BL - 6, D - 5, RZ + 4, RZ + 11, 2, 1));
    put(scraper, box(GX - 2, 4, GX + 2, D - 4, z, z + 4, 1.4, 0.6));
    const t = (z - DOWN) / (UP - DOWN), a = (-0.6 + t * 1.1), pv = [GX, D + 8, BEAM - 6];
    lever.setAttribute("d", seg(P(...pv), P(pv[0] + 22 * Math.cos(a), pv[1], pv[2] + 22 * Math.sin(a))));
  }

  const B = register(stage, (dt, now) => {
    const m = stepS(bx, dt);
    draw();
    return m || !tdone(sz, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, RZ);
    if (x < -10 || x > L + 10 || y < -12 || y > D + 12) return null;
    return clamp(x - BL / 2, 0, L - BL);
  }

  let on = null;
  function move(p) {
    const x = hit(p), now = performance.now();
    if (x === null) return leave();
    bx.t = x;
    tset(sz, DOWN, now, on ? 0 : delay);
    on = true;
    scraper.sil.classList.remove("hi"); lever.classList.remove("hi");
    stone.sil.classList.add("hi");
    read.textContent = Math.round(x) + " cm";
    B.wake();
  }
  function leave() {
    on = false;
    bx.t = BED0;
    tset(sz, UP, performance.now(), 0);
    scraper.sil.classList.add("hi"); lever.classList.add("hi");
    stone.sil.classList.remove("hi");
    read.textContent = "rest";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { delay = v; }, destroy: bag.dispose };
}

hairline({
  name: "lithopress",
  means: "A litho press: the bed with its stone cranks along the rails toward the pointer and the lever drops the scraper.",
  rules: [1, 3, 5, 8],
  range: [0, 45, 90],
  tour: [[152, 143], [200, 167], [248, 191], null],
  mount,
});
