/**
 * Nursery: two walls of a room with a barred cot under a mobile, a rocking
 * chair, a round window and a toy chest. The pointer's way across the room
 * turns the mobile, moons and balls going round over the cot, and the chest's
 * lid opens as the pointer comes near it, until a bear and a ball look out.
 * The chair rocks with the pointer's way across.
 * The nearer of the two is bright. The slider is how quickly they follow.
 *
 * The pattern: a continuous aim, one spring per thing; the hit is the
 * pointer's distance to where each thing rests.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, rrect, seg,
  spring, stepS, disposer, mk, pointer, put, register, solid,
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
  const O = P(0, 0, 0);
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
  return { C, P, g, soft, line, pane, rod, box, fy, top, cyl, ball, shift };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const W = 104, D = 94, H = 72, LID = [0, 84], REST = [14, 0, 5], N = 5;
const CH = [66, 2, 100, 24, 17], M = [19, 46, 57];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, soft, line, pane, rod, box, fy, top, ball, cyl, shift } = kit(svg, 1.98, W, D, H);

  // the round window, with its cross
  const round = (r) => poly(circ(r, 48).map((q) => P(70 + q.u, 0, 47 + q.v)));
  line(g, round(15), "");
  line(g, round(12.6));
  rod(g, [[70, 0, 34.4], [70, 0, 59.6]], "nf lo");
  rod(g, [[57.4, 0, 47], [82.6, 0, 47]], "nf lo");

  // the cot: head, far rail and bars, mattress, then the near rail and the foot
  const bars = (x) => { for (let y = 22; y < 72; y += 6) rod(g, [[x, y, 10], [x, y, 33]], "nf"); };
  box(g, 4, 14, 34, 17, 0, 42, 1.2, 0.7);
  bars(5);
  box(g, 4, 17, 6.4, 75, 33, 35.4, 0.8, 0.5);
  box(g, 5, 17, 33, 75, 8, 11, 1, 0.6);
  box(g, 7, 18, 31, 74, 11, 16, 3, 1.2);
  box(g, 10, 20, 28, 32, 16, 19.4, 3, 1.4);
  box(g, 6.6, 42, 31.6, 74.4, 12, 17.4, 3, 1.2);
  bars(33);
  box(g, 31.6, 17, 34, 75, 33, 35.4, 0.8, 0.5);
  box(g, 4, 75, 34, 78, 0, 36, 1.2, 0.7);

  // the rocking chair, facing the room: every point tips about the middle of the runners' curve
  const chair = mk("g", {}, g), ZC = 38.5, parts = [];
  const tip = (a) => ([x, y, z]) => P(x, 27 + (y - 27) * Math.cos(a) - (z - ZC) * Math.sin(a), ZC + (y - 27) * Math.sin(a) + (z - ZC) * Math.cos(a));
  const wire = (pts, cls = "nf") => { const el = line(chair, "", cls); parts.push((T) => el.setAttribute("d", open(pts.map(T)))); };
  const slab = (x0, y0, x1, y1, z0, z1, r) => {
    const s = solid(chair), pts = [], i = 1.2;
    for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) pts.push([x, y, z]);
    const c = [[x0 + i, y1 - i, z1], [x1 - i, y1 - i, z1], [x1 - i, y0 + i, z1]];
    parts.push((T) => put(s, { sil: poly(soft(hull(pts.map(T)), r)), crease: open(fillet(c.map(T), [0, r, 0], 3)) }));
  };
  const side = (x) => {
    const a = [];
    for (let y = 8; y <= 46; y += 2) a.push([x, y, ZC - Math.sqrt(ZC * ZC - (y - 27) ** 2)]);
    wire(a, "nf sil");
    wire([[x, 18, 1], [x, 16, 24]]);
    wire([[x, 36, 1], [x, 36, 24]]);
    slab(x - 1.6, 14, x + 1.6, 39, 24, 26, 1.6);
  };
  side(44);
  for (let x = 46.5; x < 62; x += 3.5) wire([[x, 17, 14], [x, 10, 40]]);
  slab(43, 8.6, 62, 10.6, 38, 46, 3);
  slab(43, 16, 61, 37, 13, 16.6, 3);
  side(60);
  const drawChair = (d) => { const T = tip(rad(d)); for (const f of parts) f(T); };

  // a round rug, and a stack of rings on it
  for (const r of [22, 19]) line(g, poly(circ(r, 64).map((q) => P(66 + q.u, 66 + q.v, 0))), r > 20 ? "" : "nf lo");
  [9, 7.6, 6.2, 4.8].forEach((r, i) => cyl(g, 70, 66, r, i * 4, i * 4 + 4, 1.2));
  ball(g, 70, 66, 18, 3);

  // the toy chest: the lid, the toys, and the front that hides them
  const [x0, y0, x1, y1, z1] = CH;
  box(g, x0, y0, x1, y1, 0, z1, 1.2, 0);
  line(g, top(z1, x0 + 2, y0 + 2, x1 - 2, y1 - 2, 1), "");
  const toys = mk("g", {}, g);
  for (const x of [71.6, 80.4]) ball(toys, x, 12, 25.5, 2.4);
  ball(toys, 76, 12, 20, 6.4);
  ball(toys, 76, 12, 18.4, 2.4, "nf lo");
  for (const x of [73.6, 78.4]) ball(toys, x, 12, 22, 0.5, "");
  ball(toys, 90, 12, 20, 5.6);
  const fr = mk("g", {}, g);
  line(fr, pane([[x0, y1, z1], [x1, y1, z1], [x1, y1, 0], [x0, y1, 0]], 1.2), "");
  line(fr, pane([[x1, y1, z1], [x1, y0, z1], [x1, y0, 0], [x1, y1, 0]], 1.2), "");
  line(fr, fy(y1, x0 + 3, 3, x1 - 3, z1 - 3, 1));
  const lid = solid(g);

  // the mobile on its wall arm, over the cot
  const mob = mk("g", {}, g), [mx, my, mz] = M;
  rod(g, [[0, my, 60], [2, my, 66], [mx - 4, my, 68], [mx, my, 66], [mx, my, mz + 3]], "nf sil");
  const hoop = cyl(g, mx, my, 13, mz, mz + 1.6, 1.2);
  ball(g, mx, my, mz + 3, 1.6);
  const toysUp = Array.from({ length: N }, (_, i) => {
    const el = mk("g", {}, mob), z = mz - 7 - (i % 2) * 3;
    rod(el, [[0, 0, mz], [0, 0, z]]);
    if (i % 2) ball(el, 0, 0, z - 2, 3.4);
    else {
      const c = P(0, 0, z - 2), s = [];
      for (let k = 0; k <= 20; k++) { const a = rad(-130 + k * 13); s.push([c[0] + 8 * Math.cos(a), c[1] + 8 * Math.sin(a)]); }
      for (let k = 0; k <= 12; k++) { const a = rad(112 - k * 18.6); s.push([c[0] - 3.4 + 6 * Math.cos(a), c[1] + 6 * Math.sin(a)]); }
      line(el, poly(s), "");
    }
    return { el, i };
  });

  function drawMobile(a) {
    const at = toysUp.map((q) => ({ q, t: rad(a) + (q.i / N) * Math.PI * 2 }));
    at.sort((p, q) => Math.cos(p.t) + Math.sin(p.t) - Math.cos(q.t) - Math.sin(q.t));
    for (const { q, t } of at) { shift(q.el, mx + 12 * Math.cos(t), my + 12 * Math.sin(t), 0); mob.append(q.el); }
  }
  function drawLid(a) {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), L = y1 - y0 + 1.4;
    const q = (x, u, t) => P(x, y0 + u * c - t * s, z1 + u * s + t * c), A = x0 - 0.8, E = x1 + 0.8;
    const pts = [];
    for (const x of [A, E]) for (const u of [0, L]) for (const t of [0, 3]) pts.push(q(x, u, t));
    const up = a > 39, t = up ? 0 : 3;
    put(lid, { sil: poly(fillet(hull(pts), hull(pts).map(() => 2), 3)), crease: poly(fillet([q(A + 1.4, 1.4, t), q(E - 1.4, 1.4, t), q(E - 1.4, L - 1.4, t), q(A + 1.4, L - 1.4, t)], [2, 2, 2, 2], 3)) });
    // past the line of sight the lid shows its underside, and stands behind the toys
    if (up) toys.before(lid.g); else fr.after(lid.g);
    shift(toys, 0, 0, Math.min(0, (a - 80) * 0.22));
  }

  const sp = REST.map((v) => spring(v, opt(value))), last = REST.map(() => NaN), draw = [drawMobile, drawLid, drawChair];
  const B = register(stage, (dt) => {
    let m = false;
    sp.forEach((s, i) => { if (stepS(s, dt)) m = true; if (s.x !== last[i]) draw[i]((last[i] = s.x)); });
    return m;
  });
  bag.add(B.unregister);

  const A = P(...M), K = P(83, 13, 17);
  function aim(p) {
    let on = 0, t = REST;
    if (p) {
      const d = [A, K].map((c) => Math.hypot(p[0] - c[0], p[1] - c[1]));
      on = d[0] < d[1] ? 0 : 1;
      t = [clamp((p[0] - A[0]) * 0.9, -60, 160), clamp(LID[1] - Math.max(0, d[1] - 40) * 0.55, ...LID), clamp((p[0] - 200) * 0.2, -13, 13)];
    }
    sp.forEach((s, i) => { s.t = t[i]; });
    hoop.sil.classList.toggle("hi", on === 0);
    lid.sil.classList.toggle("hi", on === 1);
    read.textContent = p ? Math.round(t[on]) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => sp.forEach((s) => Object.assign(s, opt(v))), destroy: bag.dispose };
}

hairline({
  name: "nurseryroom",
  means: "A nursery cut open: the mobile over the cot turns with the pointer, and the toy chest opens as it comes near.",
  rules: [1, 3, 5, 6],
  range: [0.5, 1, 1.6],
  tour: [[291, 196], [150, 110], [225, 180], null],
  mount,
});
