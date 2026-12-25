/**
 * Leather workshop: whole hides hang from a rail along one wall; a bench
 * under the tool rack stands on the other, with a strap being cut on it; a
 * stitching clam grips a panel in the middle and rolled skins lie on the
 * floor. The pointer runs along the rail: the hide it is on hangs clear and
 * bright, and the others slide away to the two ends, staggered from it. At
 * rest they hang unevenly, one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the hide
 * whose resting place is nearest the pointer's screen x.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  spring, stepS, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's slab, camera and few builders: boxes, rounds, tubes, marks on a face; walls on request. */
function kit(svg, S, W, D, H, walls, top = H) {
  const T = 4, C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, top], ...(walls ? [[-T, D, H], [W, -T, H]] : [])], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const boxIn = (s, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (p, ...a) => boxIn(solid(p), ...a);
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cylIn = (s, x, y, r, z0, z1, b = 0.8) => { put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const cyl = (p, ...a) => cylIn(solid(p), ...a);
  const ring = (x, y, r, z) => poly(disc(x, y, r).map((q) => P(q.u, q.v, z)));
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const tubeD = (pts, r) => poly(hull(pts.flatMap((a, k) => ball(a, r[k] ?? r))));
  const tube = (p, pts, r, cls = "sil") => line(p, tubeD(pts, r), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const loop = (ax, x, y, z, r) => circ(r, 40).map((q) => (ax === "x" ? P(x, y + q.u, z + q.v) : P(x + q.u, y, z + q.v)));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, path, box, boxIn, cyl, cylIn, disc, ring, tube, tubeD, fy, fx, loop };
}

const N = 5, XS = [24, 41, 60, 76, 98], FAV = 2, ZR = 76;
// half of a hide's outline from the neck down: across, and down from the rail
const HALF = [[3.5, 3], [5, 8], [13, 9], [14.5, 15], [9.5, 19], [8.6, 30], [10, 37], [15.5, 42], [13.5, 48], [6.5, 45], [1.6, 47]];
const ROUND = [1, 1.5, 2, 2, 3, 6, 3, 2, 2, 2.4, 0.8];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, path, box, cyl, ring, tube, fx, loop } = kit(svg, 1.8, 120, 100, 84, true);
  let stag = value;
  // the hides' rail on its brackets
  for (const x of [8, 110]) box(g, x, 0, x + 3, 12, ZR - 2, ZR + 2, 0.6, 0.4);
  tube(g, [[6, 11, ZR + 1], [115, 11, ZR + 1]], 1.4);
  const out = fillet([...HALF.map(([u, v]) => [u, v]), ...HALF.slice().reverse().map(([u, v]) => [-u, v])], [...ROUND, ...ROUND.slice().reverse()], 4);
  const hides = XS.map((x, k) => {
    const h = mk("g", {}, g), y = 9 + k * 1.2, at = (u, v) => P(u * 1.22, y, ZR - (v > 0 ? v * 1.2 : v));
    const sil = line(h, poly(out.map(([u, v]) => at(u, v))), "sil");
    line(h, poly(out.map(([u, v]) => at(u * 0.86, 27 + (v - 27) * 0.9))));
    line(h, open([[0, 9], [0.5, 20], [-0.3, 32], [0, 43]].map(([u, v]) => at(u, v))));
    line(h, poly([[-3, 5.4], [-3, -1], [3, -1], [3, 5.4]].map(([u, v]) => at(u, v))), "");
    return { k, h, sil, x: tween(x), last: NaN };
  });

  // the tool rack: a strap on the wall with a round knife, a mallet, awls and a punch in it
  for (const [y, w, z0] of [[46, 1.5, 48], [62, 1.9, 44], [74, 1.2, 50], [81, 1.2, 50], [88, 1.2, 50]]) line(g, fx(0.5, y - w, z0, y + w, 68, 1.2), "");
  line(g, poly([...Array(17)].map((_, i) => { const a = Math.PI * i / 16; return P(0.5, 46 + 7.5 * Math.cos(a), 48 - 8.5 * Math.sin(a)); })), "sil");
  line(g, fx(0.5, 56, 37, 68, 47, 2.4), "sil");
  for (const y of [74, 81]) path(g, [[0.5, y, 50], [0.5, y, 41]], "nf");
  line(g, poly([[86, 50], [90, 50], [89, 40], [87, 40]].map(([y, z]) => P(0.5, y, z))), "");
  box(g, 0, 37, 3, 96, 57, 62, 0.8, 0.6);
  // the bench: a thick top on legs, a hide panel on it with a strap cut from its edge, and a marble block
  for (const y of [40, 92]) box(g, 1, y, 5, y + 4, 0, 22, 0.8, 0.5);
  for (const y of [40, 92]) box(g, 18, y, 22, y + 4, 0, 22, 0.8, 0.5);
  box(g, 0, 37, 25, 98, 22, 26, 1.6);
  box(g, 5, 54, 21, 92, 26, 27.4, 2.4, 0.9);
  path(g, [[17, 56, 27.4], [17, 90, 27.4]], "nf");
  box(g, 6, 40, 19, 50, 26, 31, 1.2);

  // skins rolled up on the floor by the far wall's end
  const roll = (x, z, r, y0, y1) => {
    line(g, poly(hull(loop("y", x, y0, z, r).concat(loop("y", x, y1, z, r)))), "sil");
    line(g, open([...Array(50)].map((_, i) => { const a = i / 49 * 4.4 * Math.PI, q = r * (1 - i / 62); return P(x + q * Math.cos(a), y1, z + q * Math.sin(a)); })));
  };
  roll(88, 6, 6, 18, 48); roll(101, 6, 6, 20, 50); roll(94.5, 16.4, 6, 19, 49);

  // the stitching clam: a saddler's bench, and two bowed jaws closing on a panel with a strap over them
  for (const [x, y] of [[42, 62], [42, 76], [88, 62], [88, 76]]) tube(g, [[x, y, 1], [x + (x < 60 ? 2 : -2), y + (y < 70 ? 1 : -1), 13]], 1.7);
  box(g, 38, 58, 94, 80, 13, 18, 4, 1.4);
  const bow = [[68, 18], [61, 30], [62, 41], [70, 53], [78, 53], [86, 41], [87, 30], [80, 18]];
  box(g, 73, 59, 75, 79, 50, 66, 0.8, 0.4);
  line(g, open([61.5, 64.5, 67.5, 70.5, 73.5, 76.5].map((y) => P(75, y, 62))), "nf dash");
  const face = (y, r) => fillet(bow, [1, 9, 12, 1.6, 1.6, 12, 9, 1], 5).map(([x, z]) => P(x, y, z));
  line(g, poly(hull(face(62).concat(face(76)))), "sil");
  line(g, open(face(76).slice(0)));
  line(g, poly(fillet([[74, 51], [67.5, 39], [67, 31], [71, 21], [77, 21], [81, 31], [80.5, 39]], [1, 9, 8, 2, 2, 8, 9], 5).map(([x, z]) => P(x, 76, z))), "");

  const B = register(stage, (_dt, now) => {
    let m = false;
    const a = P(0, 0, 0);
    for (const h of hides) {
      const x = tval(h.x, now);
      if (!tdone(h.x, now)) m = true;
      if (x === h.last) continue;
      const b = P(h.last = x, 0, 0);
      h.h.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`);
    }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 0);
    if (x < -90 || x > 130 || y < -90 || y > 110) return -1;
    let a = 0;
    XS.forEach((v, k) => { if (Math.abs(P(v, 11, 50)[0] - sx) < Math.abs(P(XS[a], 11, 50)[0] - sx)) a = k; });
    return a;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now(), mid = [22, 54, 61, 70, 101][a] ?? 0;
    for (const h of hides) {
      const left = 22 + h.k * 5, right = 101 - (N - 1 - h.k) * 5;
      const x = a < 0 ? XS[h.k] : h.k < a ? Math.min(left, mid - 32) : h.k > a ? Math.max(right, mid + 32) : mid;
      tset(h.x, x, now, a < 0 ? 0 : Math.abs(h.k - a) * stag);
      h.sil.classList.toggle("hi", h.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : Math.round(mid * 2.5) + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "leatherworkshop",
  means: "A leather workshop: the hide under the pointer hangs clear on the rail, and the others slide away to its two ends.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 70],
  tour: [[205, 101], [245, 122], [292, 149], null],
  mount,
});
