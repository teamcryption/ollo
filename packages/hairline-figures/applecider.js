/**
 * Cider making: a wooden screw press under an apple tree, its slatted basket
 * heaped with apples, a juice tub at its foot, a barrel on chocks and a
 * crate of apples waiting. The pointer's height winds the screw on a spring:
 * the crank turns, the plate comes down, the heap flattens and the tub fills.
 * At rest it is a little wound, the crank bright. The slider is how stiff
 * the screw turns.
 *
 * The pattern: one continuous depth (spring) read from the pointer's screen y.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, poly, prism, proj, rings, ringAt, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const CX = 78, CY = 54, BR = 18, RIM = 36, BEAM = 78, REST = 0, DROP = 29;
const HEAP = [[-11, -6, 0], [-4, -11, 0], [5, -11, 0], [11, -5, 0], [-12, 3, 0], [-5, -3, 1], [3, -4, 1], [12, 4, 0], [-7, 10, 0], [5, 3, 1], [-1, 4, 1], [2, 12, 0], [8, 10, 0], [-5, -4, 7], [3, -5, 7], [-3, 4, 7], [5, 3, 7], [0, 0, 12]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const S = 1.75, C = Cam(45, 0.5, S);
  fit(C, [[0, 10, -5], [60, 0, -5], [140, 20, -5], [12, 100, -5], [130, 96, -5], [CX, CY, 124], [8, 20, 100]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5) => { const [o, i] = rings(x0, y0, x1, y1, r, 0.9), e = solid(g); put(e, prism(P, front, o, i, z0, z1)); return e; };
  const L = (list, cls = "nf lo") => mk("path", { class: cls, d: list.map(([a, b]) => seg(P(...a), P(...b))).join("") }, g);
  const disc = (x, y, r, n = 48) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const drum = (x, y, r, z0, z1, e = solid(g)) => { put(e, prism(P, front, disc(x, y, r), disc(x, y, r - 1.2), z0, z1)); return e; };
  const at = (p, r) => poly(Array.from({ length: 24 }, (_, j) => [p[0] + r * Math.cos(j * Math.PI / 12), p[1] + r * Math.sin(j * Math.PI / 12)]));
  const ball = (x, y, z, r) => mk("path", { d: at(P(x, y, z), r * S) }, g);

  put(solid(g), prism(P, front, rrect(0, 0, 136, 100, 34, 14), rrect(1, 1, 135, 99, 33, 14), -5, 0));
  // the tree: trunk, one scalloped crown, apples in it
  const tx = 24, ty = 22;
  mk("path", { class: "sil", d: poly(hull([...ringAt(P, disc(tx, ty, 7, 20), 0), ...ringAt(P, disc(tx, ty, 4.5, 20), 50)])) }, g);
  const c = P(tx, ty, 78), crown = [];
  for (let j = 0; j < 144; j++) { const a = (j / 144) * Math.PI * 2, w = 1 + 0.13 * Math.abs(Math.sin(a * 4.5)); crown.push([c[0] + 48 * w * Math.cos(a), c[1] + 41 * w * Math.sin(a)]); }
  mk("path", { class: "sil", d: poly(crown) }, g);
  for (const [u, v] of [[-30, -6], [-12, -24], [10, -28], [26, -10], [-16, 4], [4, -6], [-28, 20], [-4, 24], [17, 14]]) {
    mk("path", { d: at([c[0] + u, c[1] + v], 5) }, g);
    mk("path", { class: "nf lo", d: seg([c[0] + u, c[1] + v - 5], [c[0] + u + 2, c[1] + v - 9]) }, g);
  }

  // the barrel, lying on chocks beyond the press
  const hoop = (x, r, n = 36) => Array.from({ length: n }, (_, j) => { const a = (j / n) * Math.PI * 2; return P(x, 18 + r * Math.cos(a), 17 + r * Math.sin(a)); });
  box(100, 8, 104, 28, 0, 6); box(116, 8, 120, 28, 0, 6);
  mk("path", { class: "sil", d: poly(hull([...hoop(94, 11), ...hoop(102, 13.4), ...hoop(110, 14), ...hoop(118, 13.4), ...hoop(126, 11)])) }, g);
  mk("path", { class: "nf lo", d: poly(hoop(126, 9.8)) + seg(P(126, 13, 17 + 8), P(126, 13, 17 - 8)) + seg(P(126, 18, 26), P(126, 18, 8)) + seg(P(126, 23, 17 + 8), P(126, 23, 17 - 8)) }, g);
  const half = (x, r) => Array.from({ length: 19 }, (_, j) => { const a = -0.5 + (j / 18) * 2.3; return P(x, 18 + r * Math.cos(a), 17 + r * Math.sin(a)); });
  for (const [x, r] of [[101, 13.2], [119, 13.2]]) { const h = half(x, r); mk("path", { class: "nf lo", d: h.slice(1).map((p, i) => seg(h[i], p)).join("") }, g); }

  // the press: bed on feet, posts, basket, heap, plate, screw, beam, crank
  box(42, 40, 48, 68, 0, 8); box(108, 40, 114, 68, 0, 8); box(40, 34, 116, 74, 8, 14, 3);
  box(44, CY - 5, 52, CY + 5, 14, BEAM);
  drum(CX, CY, BR, 14, RIM);
  L(disc(CX, CY, BR).filter(front).filter((_, i) => i % 2 === 1).map((q) => [[q.u, q.v, 14.5], [q.u, q.v, RIM - 1]]));
  const heap = HEAP.map(([u, v, z]) => ({ u, v, z, e: ball(CX + u, CY + v, RIM + z, 4.4) }));
  const plate = solid(g), screw = mk("path", { class: "sil" }, g), thread = mk("path", { class: "nf lo" }, g);
  box(40, CY - 7, 116, CY + 7, BEAM, BEAM + 9, 2);
  const screwT = mk("path", { class: "sil" }, g), threadT = mk("path", { class: "nf lo" }, g);
  box(104, CY - 5, 112, CY + 5, 14, BEAM);
  const crank = mk("path", { class: "sil hi" }, g), hub = solid(g);

  // the tub under the spout, and a crate of apples
  mk("path", { class: "sil", d: poly(hull([[84, 74, 12], [90, 74, 12], [85, 82, 10], [89, 82, 10], [84, 74, 9], [90, 74, 9]].map((p) => P(...p)))) }, g);
  const tub = drum(87, 86, 11.5, 0, 13);
  const juice = mk("path", { class: "lo" }, tub.g);
  box(22, 72, 46, 92, 0, 12); L([[[23, 92, 4], [45, 92, 4]], [[23, 92, 8], [45, 92, 8]], [[46, 73, 4], [46, 91, 4]], [[46, 73, 8], [46, 91, 8]]]);
  for (const [x, y, z] of [[27, 76, 12], [34, 76, 12], [41, 76, 12], [27, 82, 12], [34, 82, 13], [41, 82, 12], [27, 88, 12], [34, 88, 12], [41, 88, 12], [31, 80, 18], [38, 81, 18], [34, 86, 17]]) ball(x, y, z, 4);

  const d = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const z = BEAM - 12 - DROP * t, top = BEAM + 42 - DROP * t;
    heap.forEach((h) => h.e.setAttribute("d", at(P(CX + h.u, CY + h.v, RIM + h.z * (1 - 0.85 * t) - 3 * t), 4.4 * S)));
    drum(CX, CY, BR - 2.5, z, z + 5, plate);
    const rod = (z0, z1, r = 4) => poly(hull([...ringAt(P, disc(CX, CY, r, 20), z0), ...ringAt(P, disc(CX, CY, r, 20), z1)]));
    const turns = (z0, z1) => { let s = ""; for (let k = Math.ceil((z0 - z - 1) / 4); z + 1 + k * 4 < z1; k++) { const p = P(CX, CY, z + 1 + k * 4); s += seg([p[0] - 6.6, p[1] + 1], [p[0] + 6.6, p[1] + 5]); } return s; };
    screw.setAttribute("d", rod(z + 5, BEAM)); thread.setAttribute("d", turns(z + 6, BEAM - 3));
    screwT.setAttribute("d", rod(BEAM + 9, top)); threadT.setAttribute("d", turns(BEAM + 13, top - 3));
    const a = -0.5 + t * Math.PI * 1.5, ux = Math.cos(a), uy = Math.sin(a), bar = [];
    for (const s of [-34, 34]) for (const w of [-2, 2]) for (const h of [0, 4]) bar.push(P(CX + s * ux - w * uy, CY + s * uy + w * ux, top + h));
    crank.setAttribute("d", poly(hull(bar)));
    drum(CX, CY, 5.5, top - 1, top + 7, hub);
    juice.setAttribute("d", poly(ringAt(P, disc(87, 86, lerp(5, 10, t)), 13)));
  }
  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(d.x); return m; });
  bag.add(B.unregister);

  const yT = P(CX, CY, BEAM + 30)[1], yB = P(CX, CY, 8)[1], xL = P(0, 100, 0)[0], xR = P(136, 0, 0)[0];
  function aim(p) {
    const on = p && p[0] > xL && p[0] < xR && p[1] > yT - 40 && p[1] < yB + 60;
    d.t = on ? clamp((p[1] - yT) / (yB - yT), 0, 1) : REST;
    read.textContent = on ? Math.round(d.t * 24) + " l" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { d.k = 100 * v; d.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "applecider",
  means: "A cider press under an apple tree: lower the pointer to wind the screw down, flatten the apples and fill the tub.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[210, 90], [210, 160], [210, 223], null],
  mount,
});
