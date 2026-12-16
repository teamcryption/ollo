/**
 * Startup garage: a garage cut open to show the company inside it. A desk with
 * two screens, a whiteboard, a server rack, parcels by the door, and the car
 * that still has its space. The slatted door rolls up to the pointer's height and
 * uncovers the room, or down and hides it. At rest it is a fifth open, its
 * bottom rail bright. The slider is how quickly the door follows.
 *
 * The pattern: a continuous height (one spring); the hit is the pointer's
 * height on the door's own fixed plane.
 */
const { Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, spring, stepS, disposer, flatDot, mk, place, pointer, put, register, solid } = HL;

const S = 1.66, X = 118, Y = 92, H = 70, DZ = 62, DY = 89, REST = 0.2;

/** The scene's kit: boxes, drums, wall panels and lines, all rounded, all opaque. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.2) => { const [a, b] = rings(x0, y0, x1, y1, r, Math.min(1, Math.min(x1 - x0, y1 - y0) * 0.3)); return prism(P, front, a, b, z0, z1); };
  const box = (to, ...a) => { const s = solid(to); put(s, boxD(...a)); return s; };
  const drum = (to, x, y, R, z0, z1) => { const s = solid(to), at = (r) => circ(r, 32).map((q) => ({ ...q, u: q.u + x, v: q.v + y })); put(s, prism(P, front, at(R), at(R > 3 ? R - 1 : R * 0.7), z0, z1)); return s; };
  const onX = (to, x, y0, z0, y1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(y0, z0, y1, z1, r, 6).map((q) => P(x, q.u, q.v))) }, to);
  const onY = (to, y, x0, z0, x1, z1, r = 1, cls = "") => mk("path", { class: cls, d: poly(rrect(x0, z0, x1, z1, r, 6).map((q) => P(q.u, y, q.v))) }, to);
  const path = (...runs) => runs.map((pts) => open(pts.map((q) => P(...q)))).join("");
  const line = (to, cls, ...runs) => mk("path", { class: cls, d: path(...runs) }, to);
  const solidOf = (to, pts, ...runs) => { mk("path", { class: "sil", d: poly(hull(pts.map((q) => P(...q)))) }, to); return line(to, "nf lo", ...runs); };
  const plant = (to, x, y, z, R, h) => {
    drum(to, x, y, R * 0.55, z, z + h * 0.3);
    for (const [a, l] of [[-0.75, 0.8], [0.75, 0.85], [-0.3, 1], [0.35, 0.95]]) {
      const [bx, by] = P(x, y, z + h * 0.3), L = h * l * S * 0.62, tx = bx + Math.sin(a) * L, ty = by - Math.cos(a) * L, nx = Math.cos(a) * L * 0.2, ny = Math.sin(a) * L * 0.2, mx = (bx + tx) / 2, my = (by + ty) / 2;
      mk("path", { d: `M${bx},${by}Q${mx - nx * 1.6},${my - ny * 1.6} ${tx},${ty}Q${mx + nx * 1.6},${my + ny * 1.6} ${bx},${by}Z` }, to);
    }
  };
  return { P, front, boxD, box, drum, onX, onY, path, line, solidOf, plant };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer(), C = Cam(45, 0.5, S);
  fit(C, [[-4, 116, -5], [X + 4, -4, -5], [X + 4, 116, -5], [-4, -4, H]], 200, 164);
  const { P, boxD, box, drum, onX, onY, path, line, solidOf, plant } = kit(C), g = mk("g", {}, svg);
  box(g, -4, -4, X + 4, 116, -5, 0, 3);
  box(g, -4, -4, 0, Y, 0, H, 0.8);
  box(g, 0, -4, X, 0, 0, H, 0.8);
  // the whiteboard: a flow of boxes, a rising line
  onY(g, 0.5, 30, 30, 80, 62, 1.5); onY(g, 0.5, 32.5, 32.5, 77.5, 59.5, 1, "nf lo");
  onY(g, 0.5, 37, 48, 47, 55, 1); onY(g, 0.5, 37, 36, 47, 43, 1);
  line(g, "nf lo", [[42, 0.5, 48], [42, 0.5, 43]]);
  line(g, "nf", [[53, 0.5, 37], [59, 0.5, 44], [64, 0.5, 42], [73, 0.5, 55]]);
  // a shelf with boxes on the left wall
  box(g, 0, 8, 9, 42, 48, 50, 0.5);
  box(g, 1, 11, 8, 22, 50, 60, 1); box(g, 1, 25, 8, 39, 50, 56, 1);
  // the server rack
  box(g, 90, 4, 112, 22, 0, 54, 1.5);
  for (const z of [6, 17, 28, 39]) { onY(g, 22, 92.5, z, 109.5, z + 9, 1, "lo"); place(flatDot(g, C, 1, "dot m"), P(106, 22, z + 4.5)); line(g, "nf lo", [[95, 22, z + 4.5], [102, 22, z + 4.5]]); }
  // the desk, two screens and a chair
  for (const [x, y] of [[12, 36], [60, 36], [12, 54], [60, 54]]) box(g, x, y, x + 2.5, y + 2.5, 0, 22, 0.8);
  box(g, 10, 34, 65, 58, 22, 25, 1.5);
  for (const x of [13, 39]) { box(g, x + 9, 38, x + 13, 42, 25, 30, 0.6); box(g, x, 39, x + 22, 41.5, 29, 46, 1); onY(g, 41.5, x + 2, 31, x + 20, 44, 0.8, "nf lo"); }
  onY(g, 41.5, 16, 34, 24, 41, 0.5, "nf lo"); line(g, "nf lo", [[42, 41.5, 34], [48, 41.5, 39], [52, 41.5, 37], [58, 41.5, 42]]);
  box(g, 18, 47, 33, 54, 25, 26.2, 1); box(g, 44, 47, 59, 54, 25, 26.2, 1);
  drum(g, 36, 70, 9, 0, 3); drum(g, 36, 70, 1.6, 3, 13); box(g, 27, 62, 45, 78, 13, 17, 3); box(g, 28, 77, 44, 80, 19, 36, 1.5);
  // parcels packed by the door, taped shut
  box(g, 5, 60, 23, 78, 0, 14); line(g, "nf lo", [[14, 60, 14], [14, 78, 14], [14, 78, 9]]);
  box(g, 7, 62, 20, 75, 14, 24); line(g, "nf lo", [[13.5, 62, 24], [13.5, 75, 24], [13.5, 75, 20]]);
  box(g, 52, 70, 68, 84, 0, 12); line(g, "nf lo", [[60, 70, 12], [60, 84, 12], [60, 84, 7]]);
  // the car, parked nose in
  box(g, 76, 26, 108, 84, 5, 18, 5);
  solidOf(g, [[78, 36, 18], [106, 36, 18], [106, 78, 18], [78, 78, 18], [81, 46, 30], [103, 46, 30], [103, 72, 30], [81, 72, 30]], [[81, 72, 30], [103, 72, 30], [103, 46, 30]]);
  mk("path", { class: "nf lo", d: poly([[104.6, 45, 20], [103, 48, 28], [103, 58, 28], [104.6, 58, 20]].map((q) => P(...q))) + poly([[104.6, 61, 20], [103, 61, 28], [103, 70, 28], [104.6, 73, 20]].map((q) => P(...q))) }, g);
  for (const y of [38, 72]) for (const r of [6.5, 3]) mk("path", { class: r > 5 ? "sil" : "lo", d: poly(circ(r, 32).map((q) => P(108, y + q.u, 6.5 + q.v))) }, g);
  // the doorway: curtain first, then posts and the roller box over it
  const door = mk("path", { class: "sil" }, g), slats = mk("path", { class: "nf lo" }, g), rail = mk("path", { class: "sil hi" }, g);
  box(g, -4, Y - 8, 4, Y, 0, DZ, 1);
  box(g, X - 4, Y - 8, X + 4, Y, 0, DZ, 1);
  box(g, -4, Y - 12, X + 4, Y, DZ, H + 2, 2);
  line(g, "nf lo", [[10, Y, 0], [10, 114, 0]], [[X - 10, Y, 0], [X - 10, 114, 0]]);

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) }), o = spring(REST, opt(value));
  let last = NaN;
  function draw(v) {
    if (v === last) return;
    last = v;
    const z = v * (DZ - 4), q = (x, h) => P(x, DY, h);
    door.setAttribute("d", poly([q(4, z), q(4, DZ), q(X - 4, DZ), q(X - 4, z)]));
    const runs = [];
    for (let h = z + 9; h < DZ; h += 5) runs.push([[4, DY, h], [X - 4, DY, h]]);
    slats.setAttribute("d", path(...runs));
    rail.setAttribute("d", boxD(4, DY - 1, X - 4, DY + 1, z, z + 3.5, 0.5).sil);
  }
  const B = register(stage, (dt) => { const m = stepS(o, dt); draw(o.x); return m; });
  bag.add(B.unregister);
  const a = P(0, DY, 0), ux = P(1, DY, 0), uz = P(0, DY, 1)[1] - a[1];
  function leave() { o.t = REST; read.textContent = "rest"; B.wake(); }
  function move([px, py]) {
    const x = clamp((px - a[0]) / (ux[0] - a[0]), 0, X), z = (py - a[1] - x * (ux[1] - a[1])) / uz;
    o.t = clamp((z - 2) / (DZ - 6), 0, 1);
    read.textContent = Math.round(o.t * 100) + "%";
    B.wake();
  }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(o, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "startupgarage",
  means: "A startup in a garage: the slatted door rolls up to the pointer and shows the desk, whiteboard, servers and car.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[151, 136], [151, 225], [180, 170], null],
  mount,
});
