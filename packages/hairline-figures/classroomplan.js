/**
 * Classroom: two walls of a room with a wide board in two leaves, a teacher's
 * desk with a globe under it, tall windows, and six pupils' desks facing the
 * board. Chairs pull out from their desks near the pointer, the nearest one
 * farthest and bright, and the board's front leaf slides along with the
 * pointer. At rest the chairs stand at uneven distances. The slider is how
 * quickly they follow.
 *
 * The pattern: a falloff over a grid (terrain), one spring per chair; the hit
 * is on the plane of the seats at rest.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's camera and its few builders: boxes, marks on a wall, round things. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const soft = (pts, r) => fillet(pts, pts.map(() => r), 3);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const W3 = (pts) => pts.map((q) => P(...q));
  const pane = (pts, r = 1.4) => poly(soft(W3(pts), r));
  const rod = (p, pts, cls = "nf") => line(p, open(W3(pts)), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => {
    const at = (R) => circ(R, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p);
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  const ball = (p, x, y, z, r, cls = "") => {
    const c = P(x, y, z);
    return line(p, poly(circ(r * S, 40).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
  };
  // the point under the pointer on the wall plane y = y, as [x, z]
  const O = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const onY = (p, y) => {
    const x = (p[0] - O[0]) / (ax[0] - O[0]) + y;
    return [x, (p[1] - O[1] - (ax[1] - O[1]) * (x + y)) / (az[1] - O[1])];
  };
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const s = solid(g), b = 0.9, i = T - b;
  put(s, {
    sil: poly(soft(W3([[-T, -T, H], [W, -T, H], [W, -T, 0], [W, 0, 0], [0, 0, 0], [0, D, 0], [-T, D, 0], [-T, D, H]]), 2.4)),
    crease: open(fillet(W3([[W - b, b - T, H], [W - b, i - T, H], [i - T, i - T, H], [i - T, D - b, H], [b - T, D - b, H]]), [0, 2, 2, 2, 0], 3)),
  });
  return { C, P, g, soft, line, pane, rod, box, fy, fx, top, cyl, ball, onY, shift };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const W = 112, D = 114, H = 66, X = [14, 47, 80], Y = [37, 75], DW = 24, DD = 12, OUT = 13;
const REST = [1, 3, 0, 0, 9, 2], FAV = 4, BX = [20, 104], LEAF = 42, SLIDE = 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, rod, box, fx, fy, top, cyl, ball, onY, shift } = kit(svg, 1.84, W, D, H);

  // three tall windows on the left wall
  for (const y of [14, 46, 78]) {
    line(g, fx(0, y, 20, y + 24, 58, 1), "");
    line(g, fx(0, y + 2, 22, y + 22, 56, 0.8));
    rod(g, [[0, y + 12, 22], [0, y + 12, 56]], "nf lo");
    rod(g, [[0, y + 2, 44], [0, y + 22, 44]], "nf lo");
  }

  // the board: a back leaf with a drawing on it, and the front leaf that slides over it
  box(g, BX[0] - 2, 0, BX[1] + 2, 2, 24, 58, 1, 0.6);
  line(g, fy(2, BX[0], 27, BX[1], 56, 0.8), "");
  line(g, poly([P(27, 2, 33), P(45, 2, 33), P(27, 2, 49)]));
  line(g, poly(circ(7, 36).map((q) => P(56 + q.u, 2, 41 + q.v))));
  rod(g, [[72, 2, 51], [72, 2, 33], [98, 2, 33]], "nf lo");
  rod(g, Array.from({ length: 17 }, (_, i) => [73 + i * 1.4, 2, 34 + 15 * Math.sin(i * 0.19) ** 2]), "nf lo");
  const leaf = mk("g", {}, g);
  box(leaf, BX[0], 2, BX[0] + LEAF, 4, 26.4, 56.6, 0.8, 0.5);
  line(leaf, fy(4, BX[0] + 2, 28.6, BX[0] + LEAF - 2, 54.4, 0.6));
  for (const [z, x] of [[49, 30], [44, 34], [39, 24], [34, 29]]) rod(leaf, [[BX[0] + 6, 4, z], [BX[0] + 6 + x, 4, z]], "nf lo");
  box(g, BX[0] - 2, 2, BX[1] + 2, 6, 23, 25, 0.8, 0.5);

  // the teacher's desk, a globe and a pile of books on it
  box(g, 44, 10, 80, 23, 0, 16, 1.2, 0.7);
  line(g, fy(23, 47, 3, 59, 13.6), "");
  line(g, fy(23, 65, 3, 77, 13.6), "");
  box(g, 42, 8, 82, 25, 16, 18, 1.2, 0.7);
  cyl(g, 50, 16, 3, 18, 19, 0);
  ball(g, 50, 16, 24.6, 5, "sil");
  const gc = P(50, 16, 24.6);
  line(g, open(Array.from({ length: 13 }, (_, i) => [gc[0] - 9 * Math.cos(i * Math.PI / 12), gc[1] + 3.4 * Math.sin(i * Math.PI / 12)])));
  box(g, 66, 12, 77, 20, 18, 20.6, 0.8, 0.5);
  box(g, 67, 13, 76, 20, 20.6, 23, 0.8, 0.5);

  // the pupils' desks, each with a chair on the near side, row by row
  const chairs = [];
  Y.forEach((y, r) => X.forEach((x, c) => {
    for (const [a, b] of [[1.6, 1.4], [DW - 1.6, 1.4], [1.6, DD - 1.4], [DW - 1.6, DD - 1.4]]) rod(g, [[x + a, y + b, 0], [x + a, y + b, 15]], "nf sil");
    box(g, x, y, x + DW, y + DD, 13.6, 17, 1.2, 0.7);
    if ((r + c) % 2) box(g, x + 6, y + 3, x + 14, y + 9, 17, 18.2, 0.6, 0.4);
    const el = mk("g", {}, g), a = x + 6, b = x + DW - 6, s = y + DD - 1;
    for (const [u, v] of [[a + 1, s + 1], [b - 1, s + 1], [a + 1, s + 10], [b - 1, s + 10]]) rod(el, [[u, v, 0], [u, v, 9]], "nf sil");
    const seat = box(el, a, s, b, s + 11, 9, 11, 2, 0.8);
    for (const u of [a + 1.6, b - 1.6]) rod(el, [[u, s + 10.4, 10], [u, s + 11, 16]], "nf sil");
    const back = box(el, a, s + 9.8, b, s + 11.8, 15, 23, 0.9, 0.5);
    chairs.push({ el, hi: [seat.sil, back.sil], cx: x + DW / 2, cy: s + 7 });
  }));

  const sp = [...REST, SLIDE].map((v) => spring(v, opt(value))), last = sp.map(() => NaN);
  const B = register(stage, (dt) => {
    let m = false;
    sp.forEach((s, i) => {
      if (stepS(s, dt)) m = true;
      if (s.x === last[i]) return;
      last[i] = s.x;
      if (i < 6) shift(chairs[i].el, 0, s.x, 0); else shift(leaf, s.x, 0, 0);
    });
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], 10);
    const d = chairs.map((c) => (q ? Math.hypot(q[0] - c.cx, q[1] - c.cy) : 0));
    const on = p ? d.indexOf(Math.min(...d)) : FAV;
    chairs.forEach((c, i) => {
      sp[i].t = p ? OUT * clamp(1.3 - d[i] / 70, 0, 1) : REST[i];
      for (const s of c.hi) s.classList.toggle("hi", i === on);
    });
    sp[6].t = p ? clamp(onY(p, 4)[0] - BX[0] - LEAF / 2, 0, BX[1] - BX[0] - LEAF) : SLIDE;
    const n = sp.filter((s, i) => i < 6 && s.t > OUT * 0.45).length;
    read.textContent = p ? n + (n === 1 ? " seat" : " seats") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => sp.forEach((s) => Object.assign(s, opt(v))), destroy: bag.dispose };
}

hairline({
  name: "classroomplan",
  means: "A classroom cut open: chairs pull out from the desks near the pointer, and the board's front leaf slides along.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[158, 227], [242, 228], [290, 120], null],
  mount,
});
