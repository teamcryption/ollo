/**
 * Server cage: a mesh cage of posts, rails and wire panels round three server
 * racks on a raised floor, with a mesh door in the front wall and its lock.
 * The pointer is someone at the cage: in front of the door, it swings open on
 * its hinge toward them, wider the further round the hinge they stand; over
 * the cage it stays shut. At rest the door is shut and the lock is bright.
 * The slider is how far the door may open.
 *
 * The pattern: a continuous angle on a spring (terrain's clock); the hit is on
 * the floor's plane, which never moves.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const X0 = -42, X1 = 42, Y0 = -30, Y1 = 30, H = 52, HX = -12, DW = 26, RACKS = [-25, 0, 25];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-52, -40, -3], [52, 58, -3], [52, -40, -3], [-52, 58, -3], [X0, Y0, H + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-52, -40, 52, 58, 9, 1.8);
  put(solid(g), prism(P, front, sr, si, -3, 0));
  // a wire panel between two ground points: its frame bright-ish, its mesh dim
  const panel = (a, b, cls = "nf sil") => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 7));
    let m = "";
    for (let i = 1; i < n; i++) { const t = i / n, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t; m += seg(P(x, y, 0), P(x, y, H)); }
    for (let z = 8; z < H; z += 8) m += seg(P(a[0], a[1], z), P(b[0], b[1], z));
    return [poly([P(a[0], a[1], 0), P(b[0], b[1], 0), P(b[0], b[1], H), P(a[0], a[1], H)]), m];
  };
  const wall = (a, b) => { const [f, m] = panel(a, b); mk("path", { class: "nf lo", d: m }, g); mk("path", { class: "nf sil", d: f }, g); };
  const post = (x, y) => put(solid(g), prism(P, front, rings(x - 1.6, y - 1.6, x + 1.6, y + 1.6, 1.2, 0.5)[0], null, 0, H + 1.5));
  post(X0, Y0);
  wall([X0, Y1], [X0, Y0]); wall([X0, Y0], [X1, Y0]);
  post(X1, Y0); post(X0, Y1);
  // the racks, far to near, each with slots and lamps on its front
  for (const x of RACKS) {
    const [rr, ri] = rings(x - 9, -16, x + 9, 10, 2, 1);
    put(solid(g), prism(P, front, rr, ri, 0, 42));
    let s = "";
    for (let z = 6; z < 40; z += 5) s += seg(P(x - 7, 10, z), P(x + 3, 10, z));
    mk("path", { class: "nf lo", d: s }, g);
    for (let z = 8; z < 40; z += 10) place(mk("circle", { class: "dot off", r: 0.9 }, g), P(x + 6, 10, z));
  }
  wall([X1, Y0], [X1, Y1]);
  wall([X0, Y1], [HX, Y1]); wall([HX + DW, Y1], [X1, Y1]);
  post(HX, Y1); post(HX + DW, Y1); post(X1, Y1);
  const doorMesh = mk("path", { class: "nf lo" }, g), door = mk("path", { class: "nf sil" }, g);
  const lock = mk("circle", { class: "dot", r: 1.6 }, g);
  const sp = spring(0, { k: 100, c: 18 });
  let drawn = NaN;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    const b = [HX + (DW - 1) * Math.cos(a), Y1 + (DW - 1) * Math.sin(a)];
    const [f, m] = panel([HX + 0.6 * Math.cos(a), Y1 + 0.6 * Math.sin(a)], b);
    door.setAttribute("d", f);
    doorMesh.setAttribute("d", m);
    place(lock, P(HX + (DW - 4) * Math.cos(a), Y1 + (DW - 4) * Math.sin(a) + 0.6, 26));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    const over = !!p;
    sp.t = over ? clamp(Math.atan2(p[1] - (Y1 - 6), p[0] - HX), 0, 1.9 * Math.min(1, value)) : 0;
    door.classList.toggle("hi", over);
    lock.setAttribute("class", over ? "dot m" : "dot");
    read.textContent = over ? Math.round((sp.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      retarget(x < -60 || y < -50 || x > 60 || y > 70 ? null : [x, y]);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { value = v; }, destroy: bag.dispose };
}

hairline({
  name: "datacenterlock",
  means: "A mesh server cage round three racks: from the pointer in front of it, the cage door swings open on its hinge toward you.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[109, 221], [150, 250], [204, 280], null],
  mount,
});
