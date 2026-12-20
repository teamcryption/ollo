/**
 * Moving day: a gabled house front, a removals van backed up with its ramp
 * down, a queue of boxes across the lawn and the sofa waiting by the door.
 * As the pointer moves from the house toward the van the boxes shuffle along
 * the path, turn, and roll up the ramp into the van one after another. At
 * rest the first box is on the ramp, bright. The slider is how far they go.
 *
 * The pattern: one continuous input moving a train along a path (a spring).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, run, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, limbs, extruded profiles, outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const grp = (p = g) => mk("g", {}, p);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const at = (q) => ({ ...q, u: q.u + x, v: q.v + y }), s = solid(p);
    put(s, prism(P, front, circ(r, 28).map(at), circ(r - b, 28).map(at), z0, z1));
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const soft = (d, r) => fillet(pts(d), d.map(() => r), 4);
  const face = (p, d, r = 1.5, cls = "lo") => line(p, poly(soft(d, r)), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // the outline round two or more world points, each a disc of radius r on screen
  const limb = (d, r) => poly(hull(d.flatMap((q) => { const c = P(...q); return circ(r * S, 20).map((e) => [c[0] + e.u, c[1] + e.v]); })));
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  return { C, P, S, front, g, grp, line, box, post, pts, soft, face, fy, fx, top, limb, shift };
}

const N = 5, SZ = [16, 14, 16.5, 15, 16], HT = [13, 11, 12, 13, 12], TOP = [12, 1, 11, 0, 12], XV = 106, YQ = 111, FL = 12, RUN = 120, REST = 0.06;
const SLOT = [190, 173, 156, 139, 119];

/** The middle of a box's foot after s along the path: the lawn, the turn, the ramp, the van's floor. */
function along(s) {
  const a = XV - 14;
  if (s < a) return [14 + s, YQ, 0];
  const y = YQ - (s - a);
  return [XV, y, y > 102 ? 0 : y < 72 ? FL : (FL * (102 - y)) / 30];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const K = kit(svg, 1.5, [[-6, 124, -5], [132, -30, -5], [132, 124, -5], [-6, 54, 20], [30, 0, 84], [118, -10, 58]], 168), { P, g, grp, line, box, pts, face, fy, fx, limb, shift } = K;
  box(g, -8, -32, 134, 126, -5, 0, 8, 2);
  const block = (p, d, cls = "sil") => line(p, poly(hull(pts(d))), cls);

  // the house: a gable end toward the viewer, its roof overhanging
  const X1 = 64, Y1 = 50, E = 44, R = 70, M = X1 / 2;
  box(g, 46, 14, 54, 22, 50, 80, 1, 0.6);
  face(g, [[0, Y1, 0], [0, Y1, E], [M, Y1, R], [M, 0, R], [X1, 0, E], [X1, 0, 0], [X1, Y1, 0]], 0.5, "sil");
  line(g, seg(P(X1 - 0.8, Y1, 1), P(X1 - 0.8, Y1, E - 2)), "nf lo");
  const slope = (x0, z0, x1, z1) => [-4, Y1 + 4].flatMap((y) => [[x0, y, z0], [x1, y, z1], [x0, y, z0 + 3.4], [x1, y, z1 + 3.4]]);
  block(g, slope(-4, E - 3.2, M, R)); block(g, slope(X1 + 4, E - 3.2, M, R));
  line(g, seg(P(M + 1.5, Y1 + 2.6, R + 2), P(X1 + 2, Y1 + 2.6, E + 1)));
  const win = (x0, z0, x1, z1) => { line(g, fy(Y1, x0, z0, x1, z1), ""); line(g, seg(P((x0 + x1) / 2, Y1, z0), P((x0 + x1) / 2, Y1, z1)) + seg(P(x0, Y1, (z0 + z1) / 2), P(x1, Y1, (z0 + z1) / 2))); };
  win(8, 29, 22, 42); win(42, 29, 56, 42); win(36, 8, 56, 22);
  line(g, poly(circ(4.4, 24).map((q) => P(M + q.u, Y1, 54 + q.v))), "");
  // the front door stands under a small hood, two steps down to the path
  line(g, fy(Y1, 9, 3, 23, 25), ""); line(g, fy(Y1, 11.5, 13, 20.5, 22.5) + poly(circ(0.9, 10).map((q) => P(20.6 + q.u, Y1, 10 + q.v))));
  box(g, 5, Y1, 27, Y1 + 7, 25.5, 28, 1, 0.6);
  box(g, 5, Y1, 27, Y1 + 10, 0, 1.6, 1, 0.6); box(g, 7, Y1, 25, Y1 + 5, 1.6, 3.2, 1, 0.6);
  line(g, open(pts([[8, 62, 0], [8, 102, 0]])) + open(pts([[24, 62, 0], [24, 102, 0]])));

  // the sofa on the lawn, facing out; it slides up once the queue has gone
  const sofa = grp();
  box(sofa, 38, 62, 74, 69, 2, 19, 3, 1.2);
  box(sofa, 43, 67, 69, 81, 2, 10, 2, 1);
  line(sofa, seg(P(56, 69, 10), P(56, 81, 10)) + seg(P(56, 81, 10), P(56, 81, 5)));
  box(sofa, 37, 63, 43, 82, 2, 14, 2.4, 1); box(sofa, 69, 63, 75, 82, 2, 14, 2.4, 1);

  // the van, backed up: cab away from us, the load box open at the rear
  const VX0 = 90, VX1 = 122, VY = 70, VT = 55;
  const wheel = (y) => { const d = (x, r) => circ(r, 28).map((q) => P(x, y + q.u, 7.5 + q.v)); line(g, poly(hull(d(VX1 - 5, 7.5).concat(d(VX1 + 0.6, 7.5)))), ""); line(g, poly(d(VX1 + 0.6, 3.6))); };
  block(g, [VX0 + 1, VX1 - 1].flatMap((x) => [[x, -26, 5], [x, -26, 20], [x, -19, 38], [x, 4, 38], [x, 4, 5]]));
  face(g, [[VX1 - 1, -22, 22], [VX1 - 1, -16.5, 35], [VX1 - 1, -5, 35], [VX1 - 1, -5, 22]], 1.5);
  line(g, seg(P(VX1 - 1, -3, 8), P(VX1 - 1, -3, 35)) + seg(P(VX1 - 1, -9, 18), P(VX1 - 1, -6, 18)));
  box(g, VX0 + 2, -20, VX1 - 1.5, VY - 2, 5, FL - 2.5, 1, 0.5);
  wheel(-12);
  box(g, VX0, 0, VX1, VY, FL - 2.5, FL, 1, 0.5);
  box(g, VX0, 0, VX1, 3, FL, VT, 1, 0.5);
  box(g, VX0, 0, VX0 + 2, VY, FL, VT, 0.8, 0.4);
  const ramp = solid(g);
  ramp.sil.setAttribute("d", poly(hull(pts([94, 118].flatMap((x) => [[x, VY, FL], [x, VY, FL - 2.5], [x, 102, 0], [x, 100, 0]])))));
  ramp.cr.setAttribute("d", [1, 2, 3, 4, 5].map((i) => seg(P(96, VY + i * 5, FL * (1 - (i * 5) / 32)), P(116, VY + i * 5, FL * (1 - (i * 5) / 32)))).join(""));
  const load = grp();
  box(g, VX1 - 2, 0, VX1, VY, FL, VT, 0.8, 0.4);
  line(g, fx(VX1, 6, 24, 64, 46, 3));
  line(g, seg(P(VX1, 6, 35), P(VX1, 64, 35)));
  wheel(50);
  box(g, VX0 - 1, -2, VX1 + 1, VY + 1, VT, VT + 3.5, 1.4, 0.9);

  // the load, drawn once about the origin: boxes with their tape, a second box, a plant or a lamp on top
  const carton = (p, w, h, z, dx = 0) => {
    const o = w / 2, el = box(p, dx - o, -o, dx + o, o, z, z + h, 1, 0.7);
    line(el.g, open(pts([[dx - o, 0, z + h], [dx + o, 0, z + h], [dx + o, 0, z + h - 4]])));
    return el.sil;
  };
  const boxes = SZ.map((w, k) => {
    const el = grp(load), h = HT[k], sils = [carton(el, w, h, 0)];
    if (TOP[k] > 1) sils.push(carton(el, TOP[k], TOP[k] - 2, h, k ? -1 : 1));
    else if (TOP[k]) {
      for (const [x, y, z] of [[-6, 2, 17], [5, -4, 19], [0, 0, 22], [5, 5, 15], [-3, 7, 14]]) {
        line(el, poly(fillet(pts([[0, 0, h + 5], [x * 0.5 - 2, y * 0.5 + 2, h + z * 0.62], [x, y, h + z], [x * 0.5 + 2, y * 0.5 - 2, h + z * 0.62]]), [0.5, 6, 1, 6], 4)), "");
      }
      line(el, poly(hull(circ(3, 20).map((q) => P(q.u, q.v, h)).concat(circ(4.4, 20).map((q) => P(q.u, q.v, h + 7))))), "");
    } else {
      line(el, limb([[0, 0, h + 1], [0, 0, h + 16]], 0.7), "");
      line(el, poly(hull(circ(6, 24).map((q) => P(q.u, q.v, h + 13)).concat(circ(3.4, 24).map((q) => P(q.u, q.v, h + 21))))), "");
    }
    return { el, sils };
  });
  const where = (t, k) => Math.min(97 - k * 22 + t * RUN, SLOT[k]);
  let last = NaN;
  function draw(t) {
    if (t === last) return;
    last = t;
    const list = boxes.map((b, k) => ({ b, q: along(where(t, k)) }));
    list.forEach(({ b, q }) => shift(b.el, ...q));
    const u = clamp((t - 0.7) / 0.3, 0, 1), f = u * u * (3 - 2 * u);
    shift(sofa, 8 * f, 27 * f, 0);
    list.sort((a, b) => a.q[0] + a.q[1] - b.q[0] - b.q[1]).forEach(({ b }) => load.appendChild(b.el));
  }
  const sp = spring(REST);
  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(Math.round(sp.x * 1e4) / 1e4); return m; });
  bag.add(L.unregister);

  const xa = P(0, Y1, 0)[0], xb = P(VX1, 30, 0)[0];
  function aim(p) {
    const on = p && p[0] > 45 && p[0] < 355 && p[1] > 25 && p[1] < 305;
    sp.t = on ? clamp((p[0] - xa) / (xb - xa), 0, 1) * max : REST;
    const n = boxes.filter((_, k) => where(sp.t, k) > XV - 14 + YQ - 69).length, lit = on ? Math.min(n, N - 1) : 0;
    boxes.forEach((b, k) => b.sils.forEach((s) => s.classList.toggle("hi", k === lit)));
    read.textContent = on ? n + (n === 1 ? " box" : " boxes") : "rest";
    L.wake();
  }
  draw(REST);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "movinghouse",
  means: "Moving day: the boxes shuffle across the lawn from the house and roll up the ramp into the van; the sofa comes last.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1],
  tour: [[160, 180], [215, 190], [312, 133], null],
  mount,
});
