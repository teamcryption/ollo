/**
 * Swimming pool: a pool let into its deck, a coping stone all round, a ladder
 * on the far side, rounded steps at one end and a slatted cover wound on a reel
 * at the other. The pointer sets where the cover ends: the slats run back or
 * out along the water to meet it, and the roll on the reel grows as they go. At
 * rest the cover is a little over half out, its leading slat bright. The slider
 * is how quickly it winds (a stiffer or softer spring).
 *
 * The pattern: a continuous edge (terrain's spring, along one axis); the hit is
 * on the deck's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 112, WD = 54, DEEP = 9, WZ = -5, SW = 6.5, EMIN = 7, EMAX = 80, REST = 68, M = 13, RX = -13;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[RX - 12, WD + M, -DEEP], [L + M, -M, -DEEP], [L + M, WD + M, -DEEP], [RX - 12, -M, 12]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the deck, the coping laid on it, and the basin cut through both
  const slab = rings(RX - 12, -M, L + M, WD + M, 5, 1.6);
  put(solid(g), prism(P, front, slab[0], slab[1], -DEEP, 0));
  const flat = (x0, y0, x1, y1, r, z, cls) => mk("path", { class: cls, d: poly(ringAt(x0, y0, x1, y1, r, z)) }, g);
  const ringAt = (x0, y0, x1, y1, r, z) => rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z));
  put(solid(g), prism(P, front, rrect(-5, -5, L + 5, WD + 5, 6, 6), rrect(-4.2, -4.2, L + 4.2, WD + 4.2, 5.4, 6), 0, 1.6));
  flat(0, 0, L, WD, 3, 1.6, "sil");
  // joints between the coping stones
  let j = "";
  for (let x = 14; x < L; x += 14) j += seg(P(x, -4.2, 1.6), P(x, -0.4, 1.6)) + seg(P(x, WD + 0.4, 1.6), P(x, WD + 4.2, 1.6));
  for (let y = 13.5; y < WD; y += 13.5) j += seg(P(L + 0.4, y, 1.6), P(L + 4.2, y, 1.6));
  mk("path", { class: "nf lo", d: j }, g);

  // the waterline on the two far walls; the near coping hides the rest of it
  const q = (WZ - 1.6) * -1 * 1.2247;                // what the near edges hide of the water, along x and y
  mk("path", { class: "nf", d: open([P(0.2, WD - q, WZ), P(0, 3, WZ), P(0.9, 0.9, WZ), P(3, 0, WZ), P(L - q, 0.2, WZ)]) }, g);
  // the steps, seen through the water: three rounds against the near end
  let st = "";
  for (const r of [18, 13, 8]) {
    const pts = [];
    for (let i = 0; i <= 30; i++) { const a = Math.PI / 2 + (i / 30) * Math.PI; pts.push(P(L - q + (r - 2) * Math.cos(a), 25 + r * Math.sin(a), WZ)); }
    st += open(pts);
  }
  mk("path", { class: "nf lo", d: st }, g);
  // ripples on the open water
  let rp = "";
  for (const [x, y, n] of [[8, 14, 2], [24, 34, 3], [36, 12, 2], [50, 26, 3], [58, 40, 3], [66, 14, 2], [16, 42, 3], [20, 22, 2], [40, 38, 3], [72, 28, 2], [52, 7, 3]]) {
    const pts = [];
    for (let i = 0; i <= n * 10; i++) pts.push(P(x + i * 0.45, y + 1.1 * Math.sin((i / 10) * Math.PI * 2), WZ));
    rp += open(pts);
  }
  mk("path", { class: "nf lo", d: rp }, g);

  // the cover: one sheet, its slats as joints, its leading slat a float of its own
  const sheet = mk("path", {}, g), joints = mk("path", { class: "nf lo" }, g), lead = solid(g);
  const web = mk("path", {}, g), fold = mk("path", { class: "nf lo" }, g);

  // the ladder on the far side: two bent rails and the treads between them
  const rail = (x) => {
    const pts = [P(x, -8, 1), P(x, -8, 13)];
    for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; pts.push(P(x, -2.5 + 5.5 * Math.cos(a), 13 + 5.5 * Math.sin(a))); }
    pts.push(P(x, 3, WZ));
    return open(pts);
  };
  mk("path", { class: "nf", d: [0.5, -2.5].map((z) => seg(P(85, 3, z), P(95, 3, z))).join("") }, g);
  mk("path", { class: "nf sil", d: rail(85) + rail(95) }, g);

  // the reel at the far end: two stands and the roll between them
  const roll = mk("path", { class: "sil" }, g), coil = mk("path", { class: "nf lo" }, g);
  const stand = (y) => { const [a, i] = rings(RX - 3, y - 1.6, RX + 3, y + 1.6, 1.2, 0.7); put(solid(g), prism(P, front, a, i, 0, 11)); };
  const RZ = 9.5, rollRing = (y, r) => circ(r, 32).map((k) => P(RX + k.u, y, RZ + k.v));

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(e) {
    if (Math.abs(e - last) < 0.01) return;
    last = e;
    const z = WZ + 1, y0 = 1.2, y1 = WD - 8.4;
    sheet.setAttribute("d", poly([P(0.4, y0, z), P(e, y0, z), P(e, y1, z), P(0.4, y1, z)]));
    let d = "";
    for (let x = e - SW; x > 1; x -= SW) d += seg(P(x, y0, z), P(x, y1, z));
    joints.setAttribute("d", d);
    const [a, i] = rings(e - 1, y0, e + 4, y1, 1.5, 0.9);
    put(lead, prism(P, front, a, i, WZ, WZ + 2.6));
    // the same length of cover is always somewhere: what leaves the water is on the roll
    const r = Math.sqrt(3.2 * 3.2 + (EMAX - e) * 0.85), f = rollRing(WD - 4, r);
    // the run of cover from the roll, over the coping and down to the water
    const hang = [[RX + r * 0.9, RZ - 1], [0.6, 2], [0.6, z]], row = (y) => hang.map(([x, h]) => P(x, y, h));
    web.setAttribute("d", poly(row(y0 + 3).concat(row(y1).reverse())));
    fold.setAttribute("d", seg(P(0.6, y0 + 3, 2), P(0.6, y1, 2)));
    roll.setAttribute("d", poly(hull(rollRing(4, r).concat(f))));
    const sc = [];
    for (let k = 0; k <= 60; k++) { const t = (k / 60) * Math.PI * 5 - e * 0.12, s = (k / 60) * (r - 1); sc.push(P(RX + s * Math.cos(t), WD - 4, RZ + s * Math.sin(t))); }
    coil.setAttribute("d", open(sc) + poly(f));
  }
  stand(0.5);
  g.append(roll, coil);
  stand(WD - 1);
  lead.sil.classList.add("hi");

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), on = x > RX - 20 && x < L + M + 8 && y > -M - 12 && y < WD + M + 8;
      sp.t = on ? clamp(x, EMIN, EMAX) : REST;
      read.textContent = on ? Math.round((100 * (EMAX - sp.t)) / (EMAX - EMIN)) + "%" : "rest";
      B.wake();
    },
    leave: () => { sp.t = REST; read.textContent = "rest"; B.wake(); },
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw(REST);
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "swimmingpool",
  means: "A swimming pool with a ladder and steps: its slatted cover winds back onto the reel, or out, to meet the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[140, 130], [200, 166], [250, 200], null],
  mount,
});
