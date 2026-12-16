/**
 * Influencer setup: a phone in a ring light on a tripod, filming a product
 * table in front of a printed paper backdrop. The paper unrolls from its bar
 * until its end reaches the pointer: down the stand, round the bend, and out
 * along the floor under the table. The print comes down with it. At rest the
 * end lies just on the floor. The slider is how much paper is on the roll.
 *
 * The pattern: a continuous length (one spring); the hit is the pointer on the
 * backdrop's fixed plane, then on the floor.
 */
const { Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS, disposer, mk, pointer, put, register, solid } = HL;

const S = 1.62, TOP = 98, BY = 12, BEND = 9, X0 = 16, X1 = 102, MIN = 30, REST = 118;
const HANG = TOP - BEND, ARC = BEND * Math.PI / 2;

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
  let max = value;
  fit(C, [[0, 144, -5], [116, 0, -5], [116, 144, -5], [X0 - 6, BY, TOP + 10], [X1 + 6, BY, TOP + 10]], 200, 164);
  const { P, boxD, box, drum, onY, line } = kit(C), g = mk("g", {}, svg);
  box(g, 0, 0, 116, 144, -5, 0, 5);
  // two stands with their feet, and the paper between them
  for (const x of [X0 - 6, X1 + 6]) {
    line(g, "nf", [[x, 2, 0.5], [x, BY, 10], [x, 24, 0.5]]);
    drum(g, x, BY, 1.6, 0, TOP + 4);
  }
  const paper = mk("path", { class: "sil" }, g), print = mk("path", { class: "nf" }, g), boards = mk("path", { class: "nf lo" }, g), end = mk("path", { class: "nf sil hi" }, g);
  // the roll on its bar
  const roll = mk("path", { class: "sil" }, g), face = mk("path", {}, g), core = mk("path", { class: "lo" }, g), disc = (x, r) => circ(r, 32).map((q) => P(x, BY - 3 + q.u, TOP + 2 + q.v));
  // the product table: a round plinth, two bottles and a jar
  drum(g, 58, 44, 17, 0, 20); drum(g, 58, 44, 19, 20, 23);
  box(g, 46, 34, 57, 44, 23, 41, 2); drum(g, 51.5, 39, 2.5, 41, 46);
  drum(g, 66, 40, 5, 23, 36); drum(g, 66, 40, 2.2, 36, 41);
  drum(g, 60, 53, 5.5, 23, 29); drum(g, 60, 53, 6, 29, 32);
  // the tripod, and the ring light with the phone in the middle of it
  const tx = 56, ty = 120, tz = 74, ring = (y, a, b) => poly(circ(a, 48).map((q) => P(tx + q.u, y, tz + q.v))) + poly(circ(b, 48).reverse().map((q) => P(tx + q.u, y, tz + q.v)));
  const leg = (x, y) => mk("path", { class: "sil", d: boxLeg(x, y) }, g), ball = (p, r) => circ(r, 12).map((q) => [p[0] + q.u * S, p[1] + q.v * S]);
  const boxLeg = (x, y) => poly(hull([...ball(P(tx, ty, 34), 1.5), ...ball(P(x, y, 1), 1.3)]));
  leg(tx + 4, ty - 18); leg(tx - 18, ty + 8); leg(tx + 15, ty + 13);
  drum(g, tx, ty, 2.4, 30, 37); drum(g, tx, ty, 1.4, 37, 58);
  mk("path", { class: "sil", d: ring(ty - 2, 23, 17) }, g); mk("path", { class: "sil", d: ring(ty + 2, 23, 17) }, g);
  mk("path", { class: "nf lo", d: poly(circ(20, 48).map((q) => P(tx + q.u, ty + 2, tz + q.v))) }, g);
  box(g, tx - 1.5, ty - 1, tx + 1.5, ty + 2, 57, 62, 0.5);
  box(g, tx - 7, ty - 1, tx + 7, ty + 2, tz - 13, tz + 13, 1); onY(g, ty + 2, tx - 5.5, tz - 11, tx + 5.5, tz + 11, 1.2, "nf lo");
  mk("path", { class: "nf lo", d: open([[-3, -6], [-3, 1], [-2, 3.5], [0, 4.5], [2, 3.5], [3, 1], [3, -6]].map(([u, v]) => P(tx + u, ty + 2, tz + v))) }, g);

  // a place on the paper: x across, d along it from the roll
  const at = (x, d) => {
    if (d <= HANG) return P(x, BY, TOP - d);
    const a = (d - HANG) / BEND;
    return d < HANG + ARC ? P(x, BY + BEND * (1 - Math.cos(a)), BEND * (1 - Math.sin(a))) : P(x, BY + BEND + d - HANG - ARC, 0);
  };
  const mid = (X0 + X1) / 2, arch = (r) => [[mid - r, 64], ...Array.from({ length: 25 }, (_, i) => [mid - r * Math.cos(i * Math.PI / 24), 80 + r * Math.sin(i * Math.PI / 24)]), [mid + r, 64]];
  const L = spring(REST);
  let last = NaN;
  function draw(l) {
    if (l === last) return;
    last = l;
    const steps = [0, HANG];
    for (let i = 1; i <= 8; i++) steps.push(HANG + ARC * i / 8);
    const ds = [...steps.filter((d) => d < l - 4), l], a = ds.map((d) => at(X0, d)), b = ds.map((d) => at(X1, d)).reverse();
    const pts = [...a, ...b], n = a.length;
    paper.setAttribute("d", poly(fillet(pts, pts.map((_, i) => (i === n - 1 || i === n ? 3 : 0.01)))));
    end.setAttribute("d", open([at(X0 + 2.5, l), at(X1 - 2.5, l)]));
    // the print, measured from the paper's end: what is still on the roll is not drawn
    const show = (run) => { const out = []; let cur = []; for (const [x, s] of run) { if (l - s > 1) cur.push(at(x, l - s)); else { if (cur.length > 1) out.push(open(cur)); cur = []; } } if (cur.length > 1) out.push(open(cur)); return out.join(""); };
    print.setAttribute("d", [12, 22, 32].map((r) => show(arch(r))).join(""));
    const along = Array.from({ length: 20 }, (_, i) => 4 + i * 58 / 19);
    boards.setAttribute("d", show([[X0, 62], [X1, 62]]) + [1, 2, 3, 4].map((k) => show(along.map((s) => [X0 + (X1 - X0) * k / 5, s]))).join(""));
    const r = 4 + 5 * (170 - l) / 140;
    roll.setAttribute("d", poly(hull([...disc(X0 - 2, r), ...disc(X1 + 2, r)])));
    face.setAttribute("d", poly(disc(X1 + 2, r))); core.setAttribute("d", poly(disc(X1 + 2, 2)));
  }
  const B = register(stage, (dt) => { const m = stepS(L, dt); draw(L.x); return m; });
  bag.add(B.unregister);
  const o = P(0, BY, 0), ux = P(1, BY, 0), uz = P(0, BY, 1)[1] - o[1];
  function leave() { L.t = Math.min(REST, max); read.textContent = "rest"; B.wake(); }
  function move([px, py]) {
    const x = clamp((px - o[0]) / (ux[0] - o[0]), X0, X1), z = (py - o[1] - x * (ux[1] - o[1])) / uz, y = unproj(C, px, py, 0)[1];
    L.t = clamp(z > BEND ? TOP - z : HANG + ARC + y - BY - BEND, MIN, max);
    read.textContent = Math.round(L.t * 2) + " cm";
    B.wake();
  }
  draw(REST); leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; L.t = Math.min(L.t, v); B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "photobackdrop",
  means: "A phone and ring light film a product table: the printed backdrop unrolls down and out until its end meets the pointer.",
  rules: [1, 3, 6, 8],
  range: [120, 156, 161],
  tour: [[227, 241], [294, 96], [205, 253], null],
  mount,
});
