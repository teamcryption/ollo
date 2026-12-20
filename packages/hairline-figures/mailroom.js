/**
 * Mail room: a wall of pigeonholes with a letter in every hole, a desk with a
 * franking machine and a scale, and a trolley of parcels. The letters round
 * the pointer slide home into their holes while the far ones wait further
 * out; at rest they stand out unevenly. The slider is how many go in.
 *
 * The pattern: a field with a falloff, one spring per letter; the hit is on
 * the face of the pigeonholes, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's camera and its few builders: boxes, marks on a face, round things. */
function kit(svg, S, W, D, H, walls = true, pts = []) {
  const T = walls ? 4 : 0, C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], ...(walls ? [[-T, -T, H], [-T, D, H], [W, -T, H]] : [[0, 0, 0]]), ...pts], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (q, r) => fillet(q, q.map(() => r), 3), W3 = (q) => q.map((p) => P(...p));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const pane = (q, r = 1.4) => poly(soft(W3(q), r));
  const rod = (p, q, cls = "nf") => line(p, open(W3(q)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const ox = (x, y, z, r) => circ(r, 40).map((q) => P(x, y + q.u, z + q.v));
  const oy = (y, x, z, r) => circ(r, 40).map((q) => P(x + q.u, y, z + q.v));
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => {
    const at = (R) => circ(R, 40).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p);
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const ball = (p, x, y, z, r, cls = "") => {
    const c = P(x, y, z);
    return line(p, poly(circ(r * S, 40).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: pane([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]], 2.4),
      crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
    });
  }
  return { C, P, front, g, line, pane, rod, box, fy, fx, ox, oy, cyl, ball };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const NY = 5, NZ = 4, CW = 17.6, CH = 11.4, Y0 = 8, Z0 = 27, FX = 13, FAV = 12, FAR = 21, HOME = 1.2;
const REST = [2, 6, 1.4, 4, 2, 1.4, 3, 8, 1.6, 5, 5, 1.8, 17, 3, 1.5, 1.5, 7, 2, 4, 1.6];

function mount({ stage, svg, read }, value) {
  const bag = disposer(), W = 104, D = 104;
  let reach = value;
  const { P, g, line, pane, rod, box, fy, fx, oy, cyl } = kit(svg, 1.92, W, D, 78);

  // the desk on the other wall: franking machine, scale, and a shelf of parcels
  box(g, 38, 0, 98, 11, 52, 54, 0.8, 0.5);
  box(g, 42, 1, 58, 10, 54, 66, 1, 0.7); rod(g, [[50, 1, 66], [50, 10, 66], [50, 10, 54]], "nf lo");
  box(g, 61, 1, 74, 10, 54, 61, 1, 0.7);
  box(g, 79, 1, 93, 10, 54, 69, 1, 0.7); rod(g, [[86, 1, 69], [86, 10, 69], [86, 10, 54]], "nf lo");
  box(g, 36, 2, 39, 25, 0, 23, 0.8, 0.5);
  box(g, 76, 2, 98, 25, 0, 23, 1.2, 0.8);
  for (const z of [2, 9, 16]) { line(g, fy(25, 78, z, 96, z + 5.6)); rod(g, [[84, 25, z + 3.6], [90, 25, z + 3.6]]); }
  box(g, 34, 0, 100, 27, 23, 25.6, 1.4, 0.9);
  box(g, 41, 5, 63, 20, 25.6, 33, 1.6, 0.9);
  box(g, 41, 5, 55, 18, 33, 42, 1.8, 1);
  line(g, fy(18, 43.5, 35, 52.5, 40, 0.8));
  line(g, pane([[59, 9, 33.3], [59, 18, 33.3], [72, 18, 31], [72, 9, 31]], 0.8), "");
  box(g, 78, 7, 94, 21, 25.6, 29, 1.6, 0.9); box(g, 80, 8, 92, 18, 29, 30.4, 1, 0.5);
  box(g, 82, 9, 90, 17, 30.4, 37, 0.8, 0.6);

  // the cupboard, the pigeonholes over it, and a letter to a hole
  box(g, 0, 6, 17, 98, 0, 23, 1.6, 0.9);
  for (const y of [8.4, 31, 53.6, 76.2]) { line(g, fx(17, y, 3, y + 19.6, 20, 1)); rod(g, [[17, y + 6.6, 17], [17, y + 13, 17]]); }
  box(g, 0, Y0 - 2, FX, Y0 + NY * CW + 2, Z0 - 2.4, Z0 + NZ * CH + 2, 1.2, 0.8);
  const cells = [];
  for (let r = 0; r < NZ; r++) for (let c = 0; c < NY; c++) {
    const y = Y0 + c * CW, z = Z0 + r * CH;
    cells.push({ y: y + CW / 2, z: z + CH / 2, hole: line(g, fx(FX, y + 1, z + 0.8, y + CW - 1, z + CH - 0.8, 1), "") });
  }
  cells.forEach((c, i) => {
    Object.assign(c, { i, sp: spring(REST[i], opt(1)), last: NaN, s: solid(g) });
    c.flap = line(c.s.g, "");
  });
  function draw(c) {
    if (c.sp.x === c.last) return;
    c.last = c.sp.x;
    const x = FX + c.sp.x, z = c.z - 2.2, a = c.y - 6.4, b = c.y + 6.4;
    // an envelope, flat side up, pushed in from the front: its top, its edge, its flap
    c.s.sil.setAttribute("d", pane([[FX, a, z], [x, a, z], [x, a, z - 1.8], [x, b, z - 1.8], [FX, b, z - 1.8], [FX, b, z]], 0.5));
    c.s.cr.setAttribute("d", open([P(x, a, z), P(x, b, z), P(FX, b, z)]));
    const k = Math.min(1, (x - FX) / 8);
    c.flap.setAttribute("d", open([P(x, a, z), P(x - 8 * k, c.y - 6.4 * (1 - k), z), P(x - 8 * k, c.y + 6.4 * (1 - k), z), P(x, b, z)]));
  }

  // the trolley: a deck on castors, a push bar, and parcels
  for (const [x, y] of [[54, 86], [84, 86]]) { line(g, poly(oy(y, x, 3, 3)), ""); line(g, poly(oy(y, x, 3, 1))); };
  box(g, 49, 51, 89, 86, 5, 8, 2, 1);
  rod(g, [[51, 54, 8], [51, 54, 37], [51, 84, 37], [51, 84, 8]], "nf sil");
  rod(g, [[51, 54, 24], [51, 84, 24]], "nf");
  box(g, 54, 54, 72, 70, 8, 24, 1.2, 0.8); rod(g, [[63, 54, 24], [63, 70, 24], [63, 70, 8]], "nf lo");
  box(g, 74, 56, 87, 72, 8, 17, 1.2, 0.8);
  box(g, 56, 72, 84, 85, 8, 19, 1.2, 0.8); rod(g, [[70, 72, 19], [70, 85, 19], [70, 85, 8]], "nf lo");

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of cells) { if (stepS(c.sp, dt)) m = true; draw(c); }
    return m;
  });
  bag.add(B.unregister);

  // the point under the pointer on the pigeonholes' face, as [y, z]
  const O = P(FX, 0, 0), ay = P(FX, 1, 0), az = P(FX, 0, 1);
  const onX = (p) => { const y = (p[0] - O[0]) / (ay[0] - O[0]); return [y, (p[1] - O[1] - (ay[1] - O[1]) * y) / (az[1] - O[1])]; };
  let last = null;
  function aim(p) {
    last = p;
    let near = cells[FAV], bd = Infinity;
    if (p) {
      const [y, z] = onX(p), u = clamp(y, Y0 + 2, Y0 + NY * CW - 2), v = clamp(z, Z0 + 2, Z0 + NZ * CH - 2);
      for (const c of cells) {
        c.d = Math.hypot((u - c.y) / CW, (v - c.z) / CH);
        if (c.d < bd) { bd = c.d; near = c; }
      }
    }
    for (const c of cells) {
      c.sp.t = !p ? REST[c.i] : c === near ? HOME : lerp(HOME, FAR, clamp((c.d / reach - 0.9) / 1.5, 0, 1));
      for (const el of [c.hole, c.s.sil]) el.classList.toggle("hi", c === near);
    }
    const n = cells.filter((c) => c.sp.t < 3).length;
    read.textContent = p ? n + (n > 1 ? " letters" : " letter") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "mailroom",
  means: "A mail room: letters near the pointer slide home into their pigeonholes while the far ones wait outside.",
  rules: [1, 3, 4, 5],
  range: [0.6, 1, 1.7],
  tour: [[193, 78], [100, 175], [150, 130], null],
  mount,
});
