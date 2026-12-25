/**
 * Hospital lift: a wide bed lift in a wall, its car seen through the doorway,
 * floor dots over the lintel and a call panel beside it, and a hospital bed
 * on casters waiting in front. The pointer's distance from the lift sets how
 * near the bed rolls; the two door leaves slide apart ahead of it. At rest
 * the doors stand a little open, bright. The slider is the widest opening.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, seg, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const OX0 = 26, OX1 = 74, OZ = 56, WH = 74, REST = 0.25;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxO = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[0, -6, 0], [100, -6, 0], [0, 84, 0], [100, 84, 0], [0, -6, WH], [100, -6, WH]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const rect = (x0, x1, z0, z1, y) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);

  box(g, -2, -8, 102, 86, -3, 0, 4, 1.6); // the floor
  // the car, seen through the doorway: back wall, floor edges and a rail
  mk("path", { d: rect(OX0, OX1, 0, OZ, -4) }, g);
  mk("path", { class: "nf lo", d: rect(OX0 + 2, OX1 - 2, 0, OZ, -12) + seg(P(OX0 + 2, -12, 0), P(OX0 + 2, -4, 0)) + seg(P(OX0 + 2, -12, 22), P(OX1 - 2, -12, 22)) }, g);
  const doors = [mk("path", { class: "sil hi" }, g), mk("path", { class: "sil hi" }, g)];
  // the wall: two piers and a lintel, with floor dots and a call panel
  box(g, 0, -6, OX0, 0, 0, WH, 2, 1);
  const lin = box(g, OX0 - 1, -6, OX1 + 1, 0, OZ, WH, 1.5, 1);
  const pr = box(g, OX1, -6, 100, 0, 0, WH, 2, 1);
  const cls = ["dot off", "dot off", "dot m", "dot off"];
  cls.forEach((c, i) => { const [sx, sy] = P(OX0 + 15 + i * 6, 0, OZ + 9); mk("circle", { class: c, cx: sx, cy: sy, r: 1.6 }, lin.g); });
  mk("path", { class: "nf lo", d: rect(OX1 + 6, OX1 + 11, 26, 38, 0) }, pr.g);
  for (const z of [30, 34]) { const [sx, sy] = P(OX1 + 8.5, 0, z); mk("circle", { class: "dot off", cx: sx, cy: sy, r: 1.2 }, pr.g); }

  // the bed: casters, frame, mattress, pillow, foot and head boards
  const bed = mk("g", {}, g);
  const parts = [];
  const add = (x0, y0, x1, y1, z0, z1, r, b) => { const [a, i] = rings(x0, y0, x1, y1, r, b); parts.push({ s: solid(bed), a, i, z0, z1 }); };
  for (const [x, y] of [[34, 4], [62, 4], [34, 44], [62, 44]]) add(x - 1.5, y - 1.5, x + 1.5, y + 1.5, 0, 12, 1, 0.4);
  add(32, 0, 66, 4, 8, 22, 1.5, 0.8);
  add(31, 2, 67, 46, 12, 15, 2, 1);
  add(32, 4, 66, 45, 15, 20, 3, 1.2);
  add(36, 34, 62, 43, 20, 23, 3, 1);
  add(31, 44, 67, 48, 8, 30, 1.5, 0.8);

  const O = spring(REST);
  let last = NaN, on = false;
  function draw(o) {
    if (o === last) return;
    last = o;
    const w = (OX1 - OX0) / 2, gap = w * clamp(o * 1.4, 0, 1) * 0.92, m = (OX0 + OX1) / 2;
    doors[0].setAttribute("d", rect(OX0, m - gap, 0, OZ, -3));
    doors[1].setAttribute("d", rect(m + gap, OX1, 0, OZ, -3));
    const dy = 34 * (1 - o);
    for (const p of parts) put(p.s, prism(P, front, p.a.map((q) => ({ ...q, v: q.v + dy })), p.i.map((q) => ({ ...q, v: q.v + dy })), p.z0, p.z1));
    if (on) read.textContent = Math.round(gap * 2 * 4.5) + "cm";
  }

  const B = register(stage, (dt) => { const mv = stepS(O, dt); draw(O.x); return mv; });
  bag.add(B.unregister);

  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -4 || x > 104 || y < -6 || y > 90) return leave();
    on = true;
    O.t = clamp(1 - (y - 4) / 70, 0, maxO);
    B.wake();
  }
  function leave() { on = false; O.t = REST; read.textContent = "rest"; B.wake(); }
  draw(REST);
  read.textContent = "rest";
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { maxO = v; O.t = Math.min(O.t, v); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "hospitallift",
  means: "A bed lift: the pointer's nearness to the lift rolls the hospital bed up, and the door leaves slide apart ahead of it.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1],
  tour: [[134, 259], [196, 228], [244, 204], null],
  mount,
});
