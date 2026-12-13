/**
 * Barker's mill: a tall feed column with a funnel on top, standing on a pivot
 * over a round trough, and two hollow arms at its foot whose bent nozzle tips
 * throw the water out sideways. The nearer the pointer comes to the column,
 * the faster the arms spin; away, they spin down and stop. At rest the arms
 * stand still at a slant and the funnel rim is bright. The slider is the top
 * speed.
 *
 * The pattern: a continuous speed (a spring on the turning rate) with a
 * falloff that reaches a floor; the hit is on the ground plane.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, ringAt, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RB = 44, ZA = 9, ZB = 13, LA = 34, COL = 3.4, ZT = 70, ZF = 84, RF = 14, REST = 0.45;
const TUBE = rings(3, -2.2, LA, 2.2, 1.6, 0.7), NOZ = rings(LA - 4.2, -1.5, LA, 8, 1.6, 0.7);
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-RB, -RB, 0], [RB, RB, 0], [RB, -RB, 0], [-RB, RB, 0], [0, 0, ZF], [-RF, RF, ZF], [RF, -RF, ZF]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RB, 96), circ(RB - 2, 96), 0, 5));
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(RB - 6, 96), 5)) }, g);
  put(solid(g), prism(P, front, circ(2.2, 16), null, 5, ZA));
  // the arms: a tube and a nozzle each, as four solids re-sorted by depth while they turn
  const parts = [];
  for (let k = 0; k < 2; k++) for (const [fp, lc, z0, z1] of [[TUBE, [LA / 2, 0], ZA, ZB], [NOZ, [LA - 2, 4], ZA + 0.6, ZB - 0.6]]) {
    const s = solid(g);
    parts.push({ k, fp, lc, z0, z1, s, key: 0 });
  }
  const mid = mk("g", {}, g);
  put(solid(mid), prism(P, front, circ(4.6, 24), circ(3.6, 24), ZA - 1, ZB + 1.5));
  put(solid(mid), prism(P, front, circ(COL, 24), null, ZB + 1.5, ZT));
  const fun = solid(mid);
  put(fun, { sil: poly(hull(ringAt(P, circ(COL, 32), ZT).concat(ringAt(P, circ(RF, 64), ZF)))), crease: poly(ringAt(P, circ(RF - 1.6, 64), ZF)) });
  const centre = { s: { g: mid }, key: 0 };

  const w = spring(0, { k: 100, c: 18 });
  let ang = REST, drawn = NaN, order = "";
  function draw() {
    if (Math.abs(ang - drawn) < 1e-4) return;
    drawn = ang;
    for (const p of parts) {
      const a = ang + p.k * Math.PI, c = Math.cos(a), s = Math.sin(a);
      put(p.s, prism(P, front, turn(p.fp[0], a), turn(p.fp[1], a), p.z0, p.z1));
      p.key = (p.lc[0] * c - p.lc[1] * s) + (p.lc[0] * s + p.lc[1] * c) + (p.fp === NOZ ? 0.5 : 0);
    }
    const all = [...parts, centre].sort((p, q) => p.key - q.key);
    const o = all.map((p) => parts.indexOf(p)).join(",");
    if (o !== order) { order = o; g.append(...all.map((p) => p.s.g)); }
  }
  const L = register(stage, (dt) => {
    const m = stepS(w, dt);
    if (Math.abs(w.x) > 0.02) ang += w.x * dt;
    draw();
    return m || Math.abs(w.x) > 0.02;
  });
  bag.add(L.unregister);

  function retarget(r) {
    const over = r !== null;
    if (over) {
      const f = r < 18 ? 1 : Math.max(0.12, 1 - (r - 18) / 80);
      w.t = (1 + 11 * f) * value;
      read.textContent = Math.round((w.t * 60) / (Math.PI * 2)) + " rpm";
    } else { w.t = 0; read.textContent = "rest"; }
    fun.sil.classList.toggle("hi", !over);
    for (const p of parts) p.s.sil.classList.toggle("hi", over);
    L.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], ZA), r = Math.hypot(x, y); retarget(r < RB + 40 ? r : null); },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { value = v; }, destroy: bag.dispose };
}

hairline({
  name: "barkermill",
  means: "Barker's mill: water falls down the column and the hollow arms spin, faster the nearer the pointer comes to the column.",
  rules: [1, 3, 5, 7],
  range: [0.5, 1, 1.3],
  tour: [[223, 214], [120, 215], [300, 250], null],
  mount,
});
