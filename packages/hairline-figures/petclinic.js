/**
 * Vet clinic: a two-wall surgery. A bank of six barred kennels stands on one
 * wall, a lamp hangs over the steel table where a dog waits, and a weighing
 * scale stands by. The kennel doors nearest the pointer swing open, one after
 * another and less with distance, the chosen one bright. At rest one is ajar.
 * The slider is how far the opening spreads.
 *
 * The pattern: riffle's choice with a staggered tween; the hit is on the
 * kennels' front plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's few kinds of part, all through one camera. */
function kit(C, S) {
  const P = proj(C), front = facing(C), Q = (p) => P(p[0], p[1], p[2]);
  const path = (g, cls, d) => mk("path", { class: cls, d }, g);
  const soft = (pts, r) => { const h = pts.map(Q); return poly(fillet(h, h.map(() => r), 3)); };
  const box = (g, x0, y0, z0, x1, y1, z1, r = 1.2) => {
    const b = Math.min(0.9, Math.min(x1 - x0, y1 - y0) * 0.25), [o, i] = rings(x0, y0, x1, y1, r, b), s = solid(g);
    put(s, prism(P, front, o, i, z0, z1)); return s;
  };
  const drum = (g, x, y, z0, z1, r, n = 40) => {
    const at = (q) => circ(q, n).map((k) => ({ ...k, u: k.u + x, v: k.v + y })), s = solid(g);
    put(s, prism(P, front, at(r), at(r - Math.min(0.9, r * 0.3)), z0, z1)); return s;
  };
  const face = (g, pts, cls = "", r = 2) => path(g, cls, soft(pts, r));
  const onX = (g, y, x0, z0, x1, z1, cls, r) => face(g, [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], cls, r);
  const onY = (g, x, y0, z0, y1, z1, cls, r) => face(g, [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]], cls, r);
  const line = (g, cls, ...pts) => path(g, "nf " + cls, open(pts.map(Q)));
  const rodD = (a, b, r) => poly(hull([a, b].flatMap((p) => { const [x, y] = Q(p); return circ(r * S, 20).map((k) => [x + k.u, y + k.v]); })));
  const rod = (g, a, b, r, cls = "sil") => path(g, cls, rodD(a, b, r));
  const ringD = (c, u, v, r, n = 36) => poly(Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, k = r * Math.cos(t), m = r * Math.sin(t);
    return P(c[0] + k * u[0] + m * v[0], c[1] + k * u[1] + m * v[1], c[2] + k * u[2] + m * v[2]);
  }));
  const ring = (g, c, u, v, r, cls = "") => path(g, cls, ringD(c, u, v, r));
  const room = (g, W, D, H) => {
    box(g, -4, -4, -5, W + 2, D + 2, 0, 2);
    box(g, -4, -4, 0, 0, D, H, 0.8); box(g, 0, -4, 0, W, 0, H, 0.8);
  };
  return { P, front, Q, path, soft, box, drum, face, onX, onY, line, rod, rodD, ring, ringD, room };
}

const W = 114, D = 96, H = 58, KX = 28, KZ = 5, CW = 27, CH = 23, YK = 22;
const REST = [0, 0.1, 0, 0, 0.55, 0], FAV = 4, OPEN = 1.95;

function mount({ stage, svg, read }, value) {
  const bag = disposer(), S = 2.08, C = Cam(45, 0.5, S);
  fit(C, [[-4, -4, H], [W + 2, -4, 0], [-4, D + 2, 0], [W + 2, D + 2, -5]], 200, 164);
  const K = kit(C, S), { P } = K, g = mk("g", {}, svg);
  K.room(g, W, D, H);
  // left wall: a medicine cabinet with two glass doors
  K.box(g, 0, 34, 32, 9, 74, 52); K.onY(g, 9, 36, 34, 53, 50, "", 1.5); K.onY(g, 9, 55, 34, 72, 50, "", 1.5);
  for (const y of [40, 45, 50, 59, 64, 69]) K.rod(g, [9, y, 37], [9, y, y % 2 ? 41 : 43], 1.1, "");
  // the kennels
  K.box(g, KX - 2, 0, 0, KX + 3 * CW + 2, YK, KZ + 2 * CH + 2);
  const cells = [];
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) {
    const x0 = KX + i * CW + 1.5, x1 = x0 + CW - 3, z0 = KZ + (1 - j) * CH + 1, z1 = z0 + CH - 3;
    K.onX(g, YK, x0, z0, x1, z1, "", 2);
    K.line(g, "lo", [x0 + 1, YK, z0 + 6], [x1 - 6, YK, z0 + 6], [x1 - 6, YK, z1 - 1]); K.line(g, "lo", [x1 - 6, YK, z0 + 6], [x1 - 0.8, YK, z0 + 1]);
    cells.push({ k: cells.length, i, j, x0, x1, z0, z1, tw: tween(0), to: 0, drawn: NaN });
  }
  // the doors, far to near: opened ones hide what they swing across
  for (const c of cells.slice().sort((p, q) => p.i - q.i || q.j - p.j)) { c.leaf = mk("path", { class: "sil" }, g); c.bars = mk("path", { class: "nf" }, g); }
  // the scale: platform, post and dial
  K.box(g, 84, 56, 0, 106, 80, 3.5, 3); K.drum(g, 95, 58, 3.5, 27, 1.6, 16);
  K.ring(g, [95, 57, 31], [1, 0, 0], [0, 0, 1], 6.6, "sil"); K.ring(g, [95, 59, 31], [1, 0, 0], [0, 0, 1], 6.6, "sil"); K.line(g, "", [95, 59, 31], [97.5, 59, 34.5]);
  // the table
  K.box(g, 26, 58, 0, 58, 76, 2.5, 4); K.box(g, 37, 63, 2.5, 47, 71, 17, 2); K.box(g, 14, 54, 17, 70, 80, 20.5, 5);
  // the dog, standing along the table
  const y = 67, L = (x, dy, dx = 0) => K.rod(g, [x + dx, y + dy, 33], [x, y + dy, 22], 1.9);
  K.rod(g, [27, y, 37], [20, y, 45], 1.4); L(30, -3.5); L(50, -3.5);
  K.rod(g, [31, y, 36.5], [50, y, 37], 5.4); L(30, 3.5, 1); L(50, 3.5);
  K.rod(g, [52, y, 40], [56, y, 47], 3.7); K.rod(g, [58, y, 49], [65, y + 1, 47], 2.9); K.rod(g, [56, y, 50], [57.5, y, 50], 5);
  K.rod(g, [54, y + 4, 53], [52.5, y + 5, 46], 2); K.rod(g, [66.8, y + 1, 48.4], [67, y + 1, 48.4], 0.9, "");
  // the lamp on its arm, from the left wall
  K.rod(g, [1, 18, 46], [16, 24, 54], 1.1); K.rod(g, [16, 24, 54], [22, 30, 46], 1.1);
  K.path(g, "sil", poly(hull(circ(4, 24).map((q) => P(22 + q.u, 30 + q.v, 46)).concat(circ(10, 36).map((q) => P(22 + q.u, 30 + q.v, 39))))));

  function draw(c, now) {
    const v = tval(c.tw, now);
    if (Math.abs(v - c.drawn) < 1e-3) return;
    c.drawn = v;
    const a = v * OPEN, at = (u, z) => [c.x0 + u * Math.cos(a), YK + 0.6 + u * Math.sin(a), z], w = c.x1 - c.x0;
    c.leaf.setAttribute("d", K.soft([at(0, c.z0), at(w, c.z0), at(w, c.z1), at(0, c.z1)], 2));
    let d = "";
    for (let i = 1; i < 6; i++) d += seg(K.Q(at((w * i) / 6, c.z0)), K.Q(at((w * i) / 6, c.z1)));
    c.bars.setAttribute("d", d);
  }
  const B = register(stage, (dt, now) => { let m = false; for (const c of cells) { draw(c, now); if (!tdone(c.tw, now)) m = true; } return m; });
  bag.add(B.unregister);
  let over = null, wide = value;
  function retarget() {
    const now = performance.now();
    let n = 0;
    for (const c of cells) {
      const d = over ? Math.hypot(c.i - over.i, (c.j - over.j) * 0.9) : 0;
      c.to = over ? clamp(1 - d * 0.27 / wide, 0.06, 1) : REST[c.k];
      if (c.to > 0.3) n++;
      tset(c.tw, c.to, now, d * 60);
      const on = c === (over ?? cells[FAV]);
      c.leaf.classList.toggle("hi", on); c.bars.classList.toggle("hi", on);
    }
    read.textContent = over ? n + " doors" : "rest";
    B.wake();
  }
  const o = P(0, YK, 0), ex = P(1, YK, 0), ez = P(0, YK, 1);
  bag.add(pointer(stage, {
    move: (p) => {
      const x = (p[0] - o[0]) / (ex[0] - o[0]), z = (p[1] - o[1] - x * (ex[1] - o[1])) / (ez[1] - o[1]);
      over = x < -50 || x > W + 14 || z < -45 || z > H + 12 ? null : cells[(z > KZ + CH ? 0 : 3) + clamp(Math.floor((x - KX) / CW), 0, 2)];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { wide = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "petclinic",
  means: "A vet's surgery: the barred kennel doors swing open near the pointer while a dog waits on the table.",
  rules: [1, 2, 4, 5],
  range: [0.6, 1, 1.6],
  tour: [[294, 150], [213, 164], [290, 190], null],
  mount,
});
