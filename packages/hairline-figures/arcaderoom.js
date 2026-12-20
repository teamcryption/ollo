/**
 * Arcade: a two-wall hall with three upright cabinets, a racing rig and a big
 * claw machine. The claw runs along its rail to the pointer and drops on its
 * cable to the pointer's height, a bear in its fingers, down among
 * the other prizes. At rest it hangs near the top, bright. The slider is how far it drops.
 *
 * The pattern: a continuous aim on two springs; the hit is on the machine's
 * fixed middle plane.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, disposer, mk, place, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const shape = (M, pts, r = 2) => poly(fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 5));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a flat outline given a thickness: each edge from the near copy or the far one, by the side it faces
  const slab = (Mn, Mf, pts, r = 2) => {
    const at = (M) => fillet(pts.map((q) => M(q[0], q[1])), pts.map(() => r), 4);
    const a = at(Mn), b = at(Mf), v = [a[0][0] - b[0][0], a[0][1] - b[0][1]];
    const area = a.reduce((s, q, i) => { const n = a[(i + 1) % a.length]; return s + q[0] * n[1] - n[0] * q[1]; }, 0);
    let crease = "";
    const out = a.flatMap((q, i) => {
      const j = (i + 1) % a.length, n = ((a[j][1] - q[1]) * v[0] - (a[j][0] - q[0]) * v[1]) * Math.sign(area);
      if (n > 0) return [q, a[j]];
      crease += seg(q, a[j]);
      return [b[i], b[j]];
    });
    return { sil: poly(out), crease };
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, X, Y, Z, line, rect, oval, shape, box, cyl, slab };
}

/** The springs of one moving thing; goal(p) gives their targets, or the rest with no pointer. */
function drive({ stage, svg, read, value, rest, goal, draw, say }) {
  const bag = disposer();
  let reach = value, last = null, was = "";
  const sp = rest.map((v) => spring(v));
  const paint = () => { const v = sp.map((s) => s.x), k = v.join(); if (k !== was) { was = k; draw(v); } };
  const B = register(stage, (dt) => {
    let m = false;
    for (const s of sp) if (stepS(s, dt)) m = true;
    paint();
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const t = p ? goal(p, reach, sp.map((s) => s.t)) : rest;
    t.forEach((v, i) => { sp[i].t = v; });
    read.textContent = p ? say(t) : "rest";
    B.wake();
  }
  paint();
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const X0 = 38, X1 = 94, Y0 = 3, Y1 = 41, BED = 20, LID = 78, TOP = 88, MY = 31;
/** An open line with its two middle corners rounded. */
const bend = ([a, b, c, d], r) => { const f = fillet([a, b, c, d], [0.1, r, r, 0.1], 5); return [a, ...f.slice(6, 18), d]; };
/** A cabinet from the side: kick plate, control shelf, leaning screen, marquee. */
const SIDE = [[2, 0], [21, 0], [21, 19], [28, 23], [28, 26], [18, 29], [13, 47], [21, 52], [21, 60], [2, 60]];

function mount({ stage, svg, read }, value) {
  const { P, front, g, X, Y, line, rect, oval, box, cyl, slab, shape } = kit(svg, 1.66, 110, 104, 92);

  const knob = (o, r) => line(g, poly(circ(r, 16).map((q) => [o[0] + q.u, o[1] + q.v])), "");

  // the claw machine: base, back posts, the prizes, the claw, then the near post and the lid
  box(g, X0, Y0, X1, Y1, 0, BED, 2.4, 1.4);
  line(g, rect(Y(Y1), X0 + 5, 3, X0 + 21, 14, 1.4), "nf");
  line(g, rect(Y(Y1), X0 + 7.5, 5, X0 + 18.5, 12, 1));
  box(g, 68, Y1, 86, Y1 + 6, 10, 14, 1.4);
  cyl(g, 73, Y1 + 3, 0.8, 14, 19, 0);
  knob(P(73, Y1 + 3, 20), 3);
  cyl(g, 81, Y1 + 3, 1.8, 14, 15.2, 0);
  for (const [x, y] of [[X0, Y0], [X1 - 3, Y0], [X0, Y1 - 3]]) box(g, x, y, x + 3, y + 3, BED, LID, 0.8, 0);
  const orb = (p, x, y, z, r, cls = "") => { const o = P(x, y, z); return line(p, poly(circ(r * 1.66, 28).map((q) => [o[0] + q.u, o[1] + q.v])), cls); };
  // bears sit between balls: ears, head, muzzle
  const bear = (x, y, z, p = g) => {
    orb(p, x, y, z, 5.4);
    const o = P(x, y, z + 8);
    for (const s of [-1, 1]) line(p, poly(circ(3.4, 16).map((q) => [o[0] + s * 6 + q.u, o[1] - 6 + q.v])));
    orb(p, x, y, z + 8, 4.8);
    line(p, poly(circ(3, 16).map((q) => [o[0] + q.u, o[1] + 3 + q.v * 0.8])), "nf lo");
    for (const s of [-1, 1]) place(mk("circle", { r: 0.9, class: "dot m" }, p), [o[0] + s * 3.2, o[1] - 2]);
  };
  const toy = (x, y, r) => { orb(g, x, y, BED + r, r); const o = P(x, y, BED + r), k = r * 1.66; line(g, open([-1, -0.5, 0, 0.5, 1].map((t) => [o[0] + t * k * 0.96, o[1] + 3 * (1 - t * t)]))); };
  toy(48, 10, 5); toy(62, 10, 5.5); toy(76, 10, 5); toy(88, 11, 4.5);
  bear(47, 23, BED + 5); toy(59, 23, 5.5); toy(71, 23, 5); bear(84, 23, BED + 5);
  const claw = mk("g", {}, g);
  
  const rail = mk("g", {}, g);
  box(rail, X1 - 3, Y1 - 3, X1, Y1, BED, LID, 0.8, 0);
  box(g, X0 - 1, Y0 - 1, X1 + 1, Y1 + 1, LID, TOP, 2.4, 1.4);
  for (let x = X0 + 5; x < X1; x += 9.2) place(mk("circle", { r: 1.7, class: "dot off" }, g), P(x, Y1 + 1, (LID + TOP) / 2));

  const cable = line(claw, "", "nf"), far = line(claw, "", "nf hi"), held = mk("g", {}, claw), head = solid(claw), near = line(claw, "", "nf hi");
  bear(0, 0, 0, held);
  const o0 = P(0, 0, 0);
  head.sil.classList.add("hi");
  function draw([x, d]) {
    const z = LID - 8 - d, w = 9.5, b = P(x, MY, z - 17.5);
    held.setAttribute("transform", "translate(" + (b[0] - o0[0]).toFixed(2) + " " + (b[1] - o0[1]).toFixed(2) + ")");
    cable.setAttribute("d", seg(P(x - 0.6, MY, LID), P(x - 0.6, MY, z + 5)) + seg(P(x + 0.6, MY, LID), P(x + 0.6, MY, z + 5)));
    put(head, prism(P, front, disc(x, MY, 4.6), disc(x, MY, 3.4), z, z + 6));
    // each finger bends out from the head, round the bear and in to its tip
    const leg = (t) => { const c = Math.cos(t), s = Math.sin(t); return open(bend([[3, 1], [w, -3], [w, -14], [w * 0.45, -21]].map(([r, h]) => P(x + r * c, MY + r * s, z + h)), 8)); };
    far.setAttribute("d", leg(-2.9) + leg(-1.6));
    near.setAttribute("d", leg(0.1) + leg(1.7));
  }

  // three upright cabinets on the other wall
  [22, 48, 74].forEach((y, i) => {
    const b = y + 21, s = solid(g), at = (k, v) => P(SIDE[k][0], v, SIDE[k][1]);
    put(s, slab(Y(b), Y(y), SIDE, 1.4));
    line(g, [2, 3, 4, 5, 6, 7, 8].map((k) => seg(at(k, y + 0.6), at(k, b))).join("") + poly(SIDE.map(([u, v]) => P(u, b, v))));
    const M = (v, t) => P(18 - 5 * t, v, 29 + 18 * t);
    line(g, rect(M, y + 2.6, 0.1, b - 2.6, 0.92, 0.04), "");
    // what is playing: a wall of bricks and a bat, a maze, a pair of hills
    const n = [[[5, 0.75, 16, 0.85], [5, 0.58, 10, 0.68], [8, 0.2, 13, 0.27]], [[5, 0.22, 9, 0.5], [12, 0.22, 16, 0.5], [5, 0.65, 16, 0.78]], [[5, 0.2, 8, 0.4], [9, 0.2, 12, 0.6], [13, 0.2, 16, 0.8]]][i];
    line(g, n.map(([p, q, r, t]) => poly([M(y + p, q), M(y + r, q), M(y + r, t), M(y + p, t)])).join(""));
    line(g, seg(P(23, y + 6, 27.5), P(23, y + 6, 32)), "nf sil");
    knob(P(23, y + 6, 33), 2.6);
    for (const v of [12, 16]) place(mk("circle", { r: 1.4, class: "dot off" }, g), P(23, y + v, 27.6));
    line(g, rect(X(21), y + 6, 5, y + 15, 14, 1));
  });

  // the racing rig: a deck, the screen pod, the wheel on its column, the bucket seat
  box(g, 44, 66, 104, 92, 0, 4, 3, 1.4);
  box(g, 45, 66, 53, 92, 4, 34, 2, 1);
  line(g, rect(X(53), 68.5, 15, 89.5, 31.5, 1.4), "");
  line(g, open([P(53, 72, 15.5), P(53, 78, 25), P(53, 80, 25), P(53, 86, 15.5)]) + seg(P(53, 69, 25), P(53, 89, 25)));
  box(g, 58, 77, 63, 81, 4, 17, 1, 0);
  line(g, oval(X(65), 79, 18, 7.4), "nf sil");
  line(g, oval(X(65), 79, 18, 5.6) + seg(P(65, 73.4, 18), P(65, 84.6, 18)));
  box(g, 76, 69, 95, 89, 4, 11, 3, 1.4);
  const back = [[70, 8], [88, 8], [90, 14], [89, 27], [85, 30], [84, 38], [74, 38], [73, 30], [69, 27], [68, 14]];
  put(solid(g), slab(X(100), X(94), back, 2.4));
  line(g, shape(X(100), back, 2.4));
  line(g, rect(X(100), 74.5, 31.5, 83.5, 35.5, 1) + seg(P(100, 74, 12), P(100, 74, 26)) + seg(P(100, 84, 12), P(100, 84, 26)));

  const o = P(0, MY, 0), kx = P(1, MY, 0)[0] - o[0], ky = P(1, MY, 0)[1] - o[1], kz = o[1] - P(0, MY, 1)[1];
  return drive({
    stage, svg, read, value, rest: [57, 9], draw, say: ([, d]) => Math.round(d * 3) + " cm",
    goal: (p, k) => {
      const x = clamp((p[0] - o[0]) / kx, X0 + 11, X1 - 20), z = (o[1] + x * ky - p[1]) / kz;
      return [x, clamp(LID - 25 - z, 3, 17) * k];
    },
  });
}

hairline({
  name: "arcaderoom",
  means: "An arcade hall: the claw, a bear in its grip, runs to the pointer in its glass machine and drops toward the prizes.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.1],
  tour: [[250, 180], [215, 140], [232, 165], null],
  mount,
});
