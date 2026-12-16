/**
 * Home office: two walls of a room with a desk, a monitor and a book shelf on
 * one, and a wide window with a roller blind over a low bookcase on the other.
 * The pointer on the floor rolls the swivel chair out from the desk to it, and
 * the blind goes up as the chair comes out; on the window the blind's bottom
 * bar follows the pointer instead. The slider is how quickly they follow.
 *
 * The pattern: two continuous inputs, one spring each; the hit is on the
 * window's wall and on the plane of the seat, and neither moves.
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
const W = 104, D = 100, H = 68, LO = 27, HI = 56, OUT = 46, REST = [3, 30];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, pane, rod, box, fy, fx, top, cyl, onY, shift } = kit(svg, 1.98, W, D, H);

  // the window, its panes, and the blind on its roller
  line(g, fy(0, 34, 24, 92, 61, 1), "");
  line(g, fy(0, 37, 27, 62, 58, 1));
  line(g, fy(0, 64, 27, 89, 58, 1));
  box(g, 32, 0, 94, 4, 22, 24, 0.8, 0.5);
  const blind = line(g, "", ""), folds = line(g, ""), bar = line(g, "", "");
  box(g, 33, 0, 93, 4.5, 58, 62.5, 1.4, 0.8);

  // the low bookcase under it, with a few books and a plant
  box(g, 40, 0, 98, 15, 0, 17, 1.4, 0.9);
  for (const x of [42, 70]) {
    line(g, fy(15, x, 2, x + 26, 14.5), "");
    for (let i = 0; i < 5; i++) line(g, fy(15, x + 2 + i * 3.6, 2.4, x + 5 + i * 3.6, 9 + ((i * 7 + x) % 4), 0.4), "");
  }

  // the shelf over the desk
  box(g, 0, 22, 10, 84, 45, 47, 0.8, 0.5);
  [[26, 4, 11], [30.4, 3.4, 13], [34.2, 4.6, 10], [39.2, 3.4, 12], [43, 4, 9]].forEach(([y, w, h]) => box(g, 1, y, 8.5, y + w, 47, 47 + h, 0.6, 0.4));
  cyl(g, 5, 72, 4, 47, 54, 0.8);
  line(g, pane([[5, 72, 54], [5, 65, 60], [5, 69, 60], [5, 72, 66], [5, 75, 60], [5, 79, 60]], 1.6), "");

  // the desk: an end panel, a drawer pedestal, the top, the monitor and the keyboard
  box(g, 1, 20, 25, 22.4, 0, 22, 0.8, 0.5);
  box(g, 1, 66, 24, 84, 0, 22, 1.2, 0.7);
  for (const z of [2, 8.6, 15.2]) { line(g, fx(24, 68, z, 82, z + 5.4), ""); rod(g, [[24, 73, z + 3.2], [24, 77, z + 3.2]], "nf lo"); }
  box(g, 0, 18, 27, 86, 22, 24.4, 1.4, 0.8);
  cyl(g, 8, 50, 4.4, 24.4, 25.2, 0);
  box(g, 7, 48.5, 8.6, 51.5, 25, 31, 0.6, 0);
  box(g, 8, 34, 10.4, 66, 28, 43.5, 1, 0.5);
  line(g, fx(10.4, 35.8, 29.8, 64.2, 41.8, 0.8));
  line(g, top(24.4, 15, 40, 21, 58, 1), "");
  cyl(g, 16, 76, 2.4, 24.4, 29, 0.6);

  // the chair faces the desk: a star base, a column, a seat, the back on the near side
  line(g, top(0, 32, 26, 98, 80, 12));
  const el = mk("g", {}, g), X = 36, Y = 50;
  for (let i = 0; i < 5; i++) {
    const a = 0.5 + (i / 5) * Math.PI * 2;
    rod(el, [[X, Y, 3.4], [X + 9 * Math.cos(a), Y + 9 * Math.sin(a), 1.4]], "nf sil");
  }
  cyl(el, X, Y, 1.6, 2.4, 13, 0);
  const seat = box(el, X - 9, Y - 10, X + 9, Y + 10, 13, 16.6, 4, 1.3);
  box(el, X + 8.6, Y - 1.8, X + 10.4, Y + 1.8, 14, 24, 0.8, 0);
  const back = box(el, X + 8, Y - 10, X + 11.4, Y + 10, 21, 40, 1.7, 0.7);

  const sp = [spring(REST[0], opt(value)), spring(REST[1], opt(value))], last = [NaN, NaN];
  const B = register(stage, (dt) => {
    let m = false;
    sp.forEach((s, i) => {
      if (stepS(s, dt)) m = true;
      if (s.x === last[i]) return;
      last[i] = s.x;
      if (i === 0) return shift(el, s.x, 0, 0);
      blind.setAttribute("d", pane([[36, 2, 60], [90, 2, 60], [90, 2, s.x], [36, 2, s.x]], 0.4));
      // faint stripes woven into the cloth, coming down with it
      folds.setAttribute("d", [4, 8, 12, 16, 20, 24, 28].filter((k) => s.x + k < 57).map((k) => seg(P(36, 2, s.x + k), P(90, 2, s.x + k))).join(""));
      bar.setAttribute("d", fy(2, 35.6, s.x - 1.4, 90.4, s.x + 1, 0.8));
    });
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let win = false, t = REST;
    if (p) {
      const [x, z] = onY(p, 0);
      win = x > 30 && z > 22;
      const out = clamp(unproj(C, p[0], p[1], 16)[0] - X, 0, OUT);
      t = win ? [0, clamp(z, LO, HI)] : [out, LO + ((HI - LO) * out) / OUT];
    }
    sp.forEach((s, i) => { s.t = t[i]; });
    for (const s of [seat, back]) s.sil.classList.toggle("hi", !win);
    bar.classList.toggle("hi", win);
    read.textContent = p ? Math.round(win ? (t[1] - LO) * 4 : t[0] * 2.5) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => sp.forEach((s) => Object.assign(s, opt(v))), destroy: bag.dispose };
}

hairline({
  name: "homeofficeroom",
  means: "A home office cut open: the desk chair rolls out to the pointer and the roller blind goes up with it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[236, 214], [280, 110], [205, 200], null],
  mount,
});
