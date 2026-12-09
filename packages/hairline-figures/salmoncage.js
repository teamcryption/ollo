/**
 * Salmon cage: a round floating pen, its float ring with a handrail on
 * stanchions, a net bag hanging below it and a feed spreader in the middle.
 * The pointer, on the water's plane, sets where the feed lands: the spreader
 * throws an arc of pellets toward it, and the net hangs deeper the farther out
 * the pointer is. The net's foot is the bright mark. The slider is the
 * deepest the net can hang.
 *
 * The pattern: a continuous aim and depth (spotlights), three springs; the hit
 * is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, place, pointer, put, prism, register, solid,
} = HL;

const RO = 58, RI = 52, RN = 44, RAIL = 11, DMIN = 20, NP = 7;
const REST = [16, -26], REST_D = 32;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let dmax = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-RO, -RO, RAIL], [RO, RO, RAIL], [RO, -RO, RAIL], [-RO, RO, RAIL], [RN, RN, -60], [-RN, -RN, -60], [RN, -RN, -60], [-RN, RN, -60]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the net, behind everything: it is a mesh, so its far lines show through it
  const netSide = mk("path", { class: "nf lo" }, g), mesh = mk("path", { class: "nf lo" }, g), foot = mk("path", { class: "nf hi" }, g);
  // the float ring: an annulus plate, its hole cut by winding the inner ring the other way
  const area = (q) => q.reduce((s, p, i) => { const n = q[(i + 1) % q.length]; return s + p[0] * n[1] - n[0] * p[1]; }, 0);
  const outer = hull(circ(RO, 64).map((q) => P(q.u, q.v, 0)).concat(circ(RO, 64).map((q) => P(q.u, q.v, 3))));
  let inner = circ(RI, 64).map((q) => P(q.u, q.v, 3));
  if (Math.sign(area(inner)) === Math.sign(area(outer))) inner = inner.reverse();
  mk("path", { class: "sil", d: poly(outer) + poly(inner) }, g);
  // stanchions and the handrail
  let posts = "";
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, x = (RO - 3) * Math.cos(a), y = (RO - 3) * Math.sin(a); posts += seg(P(x, y, 3), P(x, y, RAIL)); }
  mk("path", { class: "nf lo", d: posts }, g);
  mk("path", { class: "nf sil", d: poly(circ(RO - 3, 64).map((q) => P(q.u, q.v, RAIL))) }, g);
  // the feed spreader: a small float with a rotor cap
  { const [r, i] = rings(-6, -6, 6, 6, 6, 1.2); put(solid(g), prism(P, front, r, i, -2, 4)); }
  { const [r, i] = rings(-2.5, -2.5, 2.5, 2.5, 2.5, 0.6); put(solid(g), prism(P, front, r, i, 4, 9)); }
  const pellets = Array.from({ length: NP }, (_, i) => mk("circle", { r: i === NP - 1 ? 1.6 : 1.1, class: i === NP - 1 ? "dot" : "dot m" }, g));

  const tx = spring(REST[0]), ty = spring(REST[1]), dep = spring(REST_D);
  let last = "", over = null;
  function draw() {
    const key = [tx.x, ty.x, dep.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const D = dep.x, top = circ(RI, 48), bot = circ(RN, 48);
    netSide.setAttribute("d", poly(hull(top.map((q) => P(q.u, q.v, 0)).concat(bot.map((q) => P(q.u, q.v, -D))))));
    let m = "";
    for (let i = 0; i < 48; i += 3) for (const s of [-3, 3]) { const b = bot[(i + s + 48) % 48]; m += seg(P(top[i].u, top[i].v, 0), P(b.u, b.v, -D)); }
    for (const f of [0.5]) m += poly(circ(lerp(RI, RN, f), 48).map((q) => P(q.u, q.v, -D * f)));
    mesh.setAttribute("d", m);
    foot.setAttribute("d", poly(bot.map((q) => P(q.u, q.v, -D))));
    pellets.forEach((el, i) => {
      const t = (i + 1) / NP;
      place(el, P(tx.x * t, ty.x * t, 9 + 16 * t * (1 - t) * 2 - 9 * t * t));
    });
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt), c = stepS(dep, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function retarget() {
    let x = REST[0], y = REST[1], d = REST_D;
    if (over) {
      const r = Math.hypot(...over) || 1, reach = clamp(r, 12, RI - 10);
      x = (over[0] / r) * reach; y = (over[1] / r) * reach;
      d = lerp(DMIN, dmax, clamp(r / RO, 0, 1));
    }
    tx.t = x; ty.t = y; dep.t = d;
    read.textContent = over ? `${Math.round(d / 3)} m` : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => { const q = unproj(C, p[0], p[1], 0); over = Math.hypot(...q) > RO + 36 ? null : q; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { dmax = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "salmoncage",
  means: "A floating fish pen: the spreader throws feed toward the pointer, and the net hangs deeper the farther out it is.",
  rules: [1, 3, 5, 8],
  range: [36, 48, 60],
  tour: [[193, 67], [228, 170], [207, 195], null],
  mount,
});
