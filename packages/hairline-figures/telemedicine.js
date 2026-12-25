/**
 * Telemedicine: a phone as tall as a door, a doctor with a stethoscope on
 * its screen, and the doctor's desk coming out of it towards you with a
 * medicine box, a bottle and a clipboard on top. The pointer is where the
 * desk should come to: it slides out along the floor to meet it. At rest the
 * desk is halfway out, the medicine box bright. The slider is how
 * far it can come.
 *
 * The pattern: one continuous slide on a spring; the hit is on the floor's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg, unproj, spring,
  stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, rounds, hulls, marks on a face or a top. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const boxD = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, a, i, z0, z1); };
  const box = (p, ...a) => { const s = solid(p); put(s, boxD(...a)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  // the rounded hull of any world points, and a ball or a bar with round ends
  const sh = (w, r = 1.6) => { const h = hull(w.map((q) => P(...q))); return poly(fillet(h, h.map(() => r), 3)); };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (a, b, r) => poly(hull(ball(a, r).concat(ball(b, r))));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  return { C, P, g, line, disc, boxD, box, cyl, sh, ball, pill, fx, top };
}

const HW = 27, PH = 94, REST = 42, OUT0 = 36, X1 = 94;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value, over = null;
  const { P, C, g, line, box, cyl, sh, pill, fx, top } = kit(svg, 2.02,
    [[-14, 34, -4], [X1, 34, -4], [X1, -34, -4], [-14, -34, -4], [-8, -HW, PH + 2]], 167);
  box(g, -14, -34, X1, 34, -4, 0, 8, 1.4);
  // the desk's two runners on the floor
  for (const y of [-19, 19]) line(g, top(0, 2, y - 1.2, X1 - 6, y + 1.2, 1.2));

  // the phone: a slab on its end, its face towards +x, the screen let into it
  const slab = (x, d) => rrect(-HW + d, 1 + d, HW - d, PH + 1 - d, 9 - d, 8).map((q) => P(x, q.u, q.v));
  line(g, poly(hull(slab(0, 0).concat(slab(-7, 0)))), "sil");
  line(g, seg(P(-3.5, HW, 64), P(-3.5, HW, 74)) + seg(P(-3.5, HW, 54), P(-3.5, HW, 60)));
  line(g, poly(slab(0, 0.9)));
  line(g, poly(slab(0, 3)), "nf");
  line(g, fx(0, -6, 87.5, 6, 90, 1.25));
  // the doctor, on the screen: shoulders, coat, neck, head, hair, stethoscope
  const at = (y, z) => P(0, y, z), f = (pts, r) => poly(fillet(pts.map((q) => at(...q)), pts.map(() => r), 5));
  const oval = (y, z, a, b, n = 36) => circ(1, n).map((q) => at(y + q.u * a, z + q.v * b));
  line(g, f([[-19, 22], [19, 22], [19, 47], [8, 54], [-8, 54], [-19, 47]], 9), "sil");
  line(g, poly(fillet([at(-4, 50), at(4, 50), at(4, 61), at(-4, 61)], [3, 3, 1, 1], 4)), "nf");
  line(g, poly(oval(0, 69, 8.4, 10.5)), "sil");
  line(g, open(fillet([at(-8.3, 68), at(-6.5, 75), at(2, 73.5), at(6.5, 76), at(8.3, 68)], [0, 5, 6, 5, 0], 5)), "nf");
  line(g, open([at(-4.5, 54), at(0, 45), at(4.5, 54)]), "nf");
  line(g, open(fillet([at(-8, 53.6), at(-9, 43), at(0, 37), at(9, 43), at(8, 53.6)], [0, 6, 5, 6, 0], 6)) + seg(at(0, 38.2), at(0, 33)), "nf sil");
  line(g, poly(oval(0, 30.6, 2.8, 2.8, 20)), "sil");

  // the desk: drawn where it stands fully in, moved by its group; its top runs back to the screen
  const desk = mk("g", {}, g), back = mk("g", {}, desk), front = mk("g", {}, desk);
  const body = line(back, "", "sil"), edge = line(back, "");
  const F = front, Z = 22;
  // the front: a top's edge, two drawers and the kneehole, seen end on, and a panel down the side
  line(F, fx(0, -20, 0, 20, Z - 3.5, 1.2));
  line(F, fx(0, 6, 2, 18, 9) + fx(0, 6, 10.5, 18, 17) + fx(0, -18, 2, 3, 17, 1.5));
  line(F, poly(rrect(-32, 2, -2.5, 17, 1.5, 4).map((q) => P(q.u, 20, q.v))));
  line(F, [5.5, 13.8].map((z) => seg(P(0, 10, z), P(0, 14, z))).join(""), "nf");
  // on it: a clipboard, a bottle of pills, the medicine box with its handle
  line(F, top(Z, -34, -15, -19, 12, 1.5));
  line(F, [-24, -27, -30].map((x) => seg(P(x, -10, Z), P(x, 8, Z))).join(""));
  cyl(F, -10, -9, 4.4, Z, Z + 11, 0.8);
  cyl(F, -10, -9, 5, Z + 11, Z + 15, 0.8);
  line(F, open(fillet([P(-12, 7, Z + 16), P(-12, 7, Z + 21), P(-12, 15, Z + 21), P(-12, 15, Z + 16)], [0, 3, 3, 0], 5)), "nf sil");
  const kit2 = box(F, -18, 1, -5, 20, Z, Z + 16, 2.4, 0.9);
  const c = [10.5, Z + 7.6], a = 2.2, b = 5.4, face = (u, v) => P(-5, c[0] + u, c[1] + v); // a pill capsule on the box
  line(F, poly(fillet([face(-b, -a), face(b, -a), face(b, a), face(-b, a)], Array(4).fill(2.1), 5)), "nf sil");
  line(F, open([face(0, -a), face(0, a)]), "nf sil");

  const s = spring(REST), O = P(0, 0, 0), XX = P(1, 0, 0);
  let last = NaN;
  function draw() {
    const x = s.x;
    if (x === last) return;
    last = x;
    front.setAttribute("transform", `translate(${((XX[0] - O[0]) * x).toFixed(2)} ${((XX[1] - O[1]) * x).toFixed(2)})`);
    // the top and the side behind the front run back to the glass
    body.setAttribute("d", sh([[0.4, -22, Z], [0.4, 22, Z], [0.4, 22, Z - 3.5], [0.4, 20, 0], [x, 20, 0], [x, 22, Z - 3.5], [x, 22, Z], [x, -22, Z], [x, -20, 0]], 1.4));
    edge.setAttribute("d", open([P(1, 22, Z - 3.5), P(x, 22, Z - 3.5), P(x, -22, Z - 3.5)]));
  }
  const B = register(stage, (dt) => { const m = stepS(s, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    s.t = over === null ? REST : clamp(over, OUT0, max);
    kit2.sil.classList.toggle("hi", over === null);
    body.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round((s.t / 84) * 100) + "%";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => { const [x, y] = unproj(C, p[0], p[1], 0); over = x > X1 + 20 || Math.abs(y) > 90 ? null : x; retarget(); },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { max = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "telemedicine",
  means: "A doctor on a giant phone: the desk with its medicine box slides out of the screen to the pointer.",
  rules: [1, 3, 5, 8],
  range: [60, 78, 84],
  tour: [[266, 276], [143, 214], [250, 230], null],
  mount,
});
