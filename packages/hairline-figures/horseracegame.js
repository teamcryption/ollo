/**
 * Horse race game: a tin racing toy, a long rounded box with four slots
 * along its top, a flat tin horse and jockey running in each slot, a dashed
 * finish line, and a crank on the near end. The pointer is the winning post:
 * the crank turns and every horse races along its slot toward the pointer,
 * the horse in the pointer's lane leading and the others trailing by how far
 * their lane is from it; the read-out gives the leader's distance run. At rest
 * the field is strung out, the leader bright. The slider is how quickly they
 * run.
 *
 * The pattern: a continuous chase (terrain's spring, one per horse); the hit
 * is on the box's top plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X = 64, Y = 26, TZ = 14, LANES = [-15, -5, 5, 15], X0 = -54, X1 = 28, FIN = 54, GAP = 11;
const REST = [-30, -12, -44, -22], LEAD = 1, TRACK = 800;
const HORSE = fillet([[0, 0], [1.6, 0], [2.4, 4.5], [10, 4.5], [11, 0], [12.6, 0], [13, 5.5], [13.6, 8.5], [16.5, 11], [18, 10], [18.6, 11.8], [16, 14.2], [14, 14.2], [12, 10.6], [9.4, 10.4], [9, 14], [6.4, 14], [6, 10.3], [3, 10], [0.6, 10.6], [-1.8, 8], [0.4, 7.4]], new Array(22).fill(0.5), 2).map(([u, z]) => [u * 1.4, z * 1.4]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-X, -Y, 0], [X, Y, 0], [X, -Y, 0], [-X, Y, 0], [X0, -15, TZ + 21], [X1 + 26, 15, TZ + 21], [X + 12, 0, 18], [X + 12, 0, -2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-X, -Y, X, Y, 6, 1.6);
  const box = solid(g);
  put(box, prism(P, front, bo, bi, 0, TZ));
  mk("path", { class: "nf lo", d: LANES.map((y) => poly(ringAt(P, rrect(-58, y - 1.3, 58, y + 1.3, 1.2, 3), TZ))).join("") }, box.g);
  mk("path", { class: "nf dash", d: seg(P(FIN, -21, TZ), P(FIN, 21, TZ)) }, box.g);
  const horses = LANES.map((y, i) => {
    const grp = mk("g", {}, g);
    return { i, y, back: mk("path", { class: "lo" }, grp), plate: mk("path", { class: "sil" }, grp), sp: spring(REST[i], { k: 100 * value, c: 18 * Math.sqrt(value) }), last: NaN };
  });
  // the crank on the near end: a boss, the shaft, the arm and its knob
  const crank = mk("g", {}, g);
  const ring = (cx, cy, cz, r, ax) => Array.from({ length: 20 }, (_, k) => { const t = (k / 20) * Math.PI * 2; return ax === "x" ? [cx, cy + r * Math.cos(t), cz + r * Math.sin(t)] : [cx + r * Math.cos(t), cy + r * Math.sin(t), cz]; });
  const rod = (a, b, r, ax) => poly(hull(ring(...a, r, ax).concat(ring(...b, r, ax)).map((p) => P(...p))));
  mk("path", { class: "sil", d: rod([X - 1, 0, 7], [X + 5, 0, 7], 2, "x") }, crank);
  const arm = mk("path", { class: "sil" }, crank), knob = mk("path", { class: "sil" }, crank);
  let lastA = NaN;

  function draw(h) {
    const x = h.sp.x;
    if (Math.abs(x - h.last) < 1e-3) return;
    h.last = x;
    const pts = (y) => HORSE.map(([u, z]) => P(x + u, y, TZ + z));
    h.back.setAttribute("d", poly(pts(h.y - 1.4)));
    h.plate.setAttribute("d", poly(pts(h.y)));
  }
  function drawCrank() {
    const a = horses.reduce((s, h) => s + h.sp.x, 0) * 0.06;
    if (Math.abs(a - lastA) < 1e-3) return;
    lastA = a;
    const e = [X + 6, 8 * Math.cos(a), 7 + 8 * Math.sin(a)];
    arm.setAttribute("d", rod([X + 6, 0, 7], e, 1.4, "x"));
    knob.setAttribute("d", rod(e, [X + 12, e[1], e[2]], 1.9, "x"));
  }
  const L = register(stage, (dt) => {
    let m = false;
    for (const h of horses) { if (stepS(h.sp, dt)) m = true; draw(h); }
    drawCrank();
    return m;
  });
  bag.add(L.unregister);

  function set(over) {
    let a = LEAD;
    if (over) { let bd = Infinity; LANES.forEach((y, i) => { const d = Math.abs(over[1] - y); if (d < bd) { bd = d; a = i; } }); }
    for (const h of horses) {
      h.sp.t = over ? clamp(clamp(over[0], X0, X1) - Math.abs(h.i - a) * GAP, X0, X1) : REST[h.i];
      h.plate.classList.toggle("hi", h.i === a);
    }
    const lead = horses[a].sp.t;
    read.textContent = over ? Math.round(((lead - X0) / (X1 - X0)) * TRACK) + " m" : "rest";
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], TZ); set(Math.abs(x) > X + 20 || Math.abs(y) > Y + 22 ? null : [x, y]); },
    leave: () => set(null),
  }));
  bag.add(() => svg.replaceChildren());
  set(null);
  return {
    set: (v) => { for (const h of horses) { h.sp.k = 100 * v; h.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "horseracegame",
  means: "A tin horse race game: the crank turns and the horses race along their slots toward the pointer, its lane leading.",
  rules: [1, 2, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[207, 175], [145, 110], [255, 220], null],
  mount,
});
