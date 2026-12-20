/**
 * Garden office: a flat-roofed timber cabin on a lawn, glass along its front,
 * with a desk, a screen and a chair inside, stepping stones to the door and a
 * tree beside it. Four folding glass doors hang from one end of the opening;
 * they concertina together as the pointer goes toward that end, and draw out
 * across the front as it goes back. The desk chair rolls out and the side
 * window's blind goes up with them. The slider is how quickly they follow.
 *
 * The pattern: one continuous input on one spring; the hit is on the plane of
 * the glass front, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The camera and a few builders: boxes, round things, panes and lines. */
function kit(svg, S, ext) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0), ax = P(1, 0, 0), az = P(0, 0, 1);
  const W3 = (pts) => pts.map((q) => P(...q));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const pane = (pts, r = 1.2) => poly(fillet(W3(pts), pts.map(() => r * S), 3));
  const rod = (pts) => open(W3(pts));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8, s = solid(p)) => {
    const [a, i] = rings(x0, y0, x1, y1, r, b || 0.5);
    put(s, prism(P, front, a, b ? i : null, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const at = (R) => circ(R, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y })), s = solid(p);
    put(s, prism(P, front, at(r), b ? at(r - b) : null, z0, z1));
    return s;
  };
  // the point under the pointer on the wall plane y = y, as [x, z]
  const onY = (p, y) => {
    const x = (p[0] - O[0]) / (ax[0] - O[0]) + y;
    return [x, (p[1] - O[1] - (ax[1] - O[1]) * (x + y)) / (az[1] - O[1])];
  };
  return { C, P, g, W3, line, pane, rod, box, fy, fx, top, cyl, onY };
}
const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
const X1 = 84, YF = 42, FL = 4, H = 52, A0 = 5, A1 = 79, N = 4, LW = (A1 - A0) / N, REST = 24, LO = 6, HI = 85;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { g, P, line, pane, rod, box, fy, fx, top, cyl, onY } = kit(svg, 1.96, [[-10, 92, -4], [108, 92, -4], [108, -10, -4], [-6, -6, H + 7], [-10, 92, 0]]);
  const ball = (p, x, y, z, rx, rz, lobes) => {
    const c = P(x, y, z), pts = [];
    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2, k = 1 + 0.07 * Math.abs(Math.sin(a * lobes * 0.5));
      pts.push([c[0] + rx * k * Math.cos(a), c[1] + rz * k * Math.sin(a)]);
    }
    return line(p, poly(pts), "sil");
  };

  // the lawn, the timber deck, the stepping stones down to the edge
  box(g, -12, -12, 110, 94, -4, 0, 12, 1.6);
  box(g, -3, -3, X1 + 3, YF + 15, 0, FL, 1.2, 0.8);
  for (let y = YF + 3; y < YF + 15; y += 3) line(g, rod([[-2, y, FL], [X1 + 2, y, FL]]));
  for (const [x, y] of [[50, 65], [55, 75], [49, 85]]) box(g, x - 7, y - 3.6, x + 7, y + 3.6, 0, 1.2, 3, 0.8);

  // the room behind the glass: floor, back wall, side wall, a shelf, the desk
  line(g, pane([[0, YF, FL], [X1, YF, FL], [X1, YF, H], [0, YF, H]], 0.4), "sil");
  line(g, rod([[A0, YF, FL], [A0, 8, FL], [A1 - 34, 8, FL]]) + rod([[A0, 8, FL], [A0, 8, H - 32]]));
  box(g, 7, 14, 8.6, 40, FL, FL + 13, 0.5, 0);
  box(g, 8, 15, 23, 25, FL, FL + 13, 0.8, 0.5);
  box(g, 8, 38.4, 23, 40, FL, FL + 13, 0.5, 0);
  for (const z of [4.4, 8.8]) line(g, rod([[23, 15.6, FL + z], [23, 24.4, FL + z]]));
  box(g, 6, 13, 24.6, 41, FL + 13, FL + 15, 1, 0.6);
  box(g, 9, 29, 13, 35, FL + 15, FL + 16, 0.8, 0);
  box(g, 10, 24, 12, 40, FL + 18, FL + 29, 0.8, 0.5);
  line(g, fx(12, 25.4, FL + 19.4, 38.6, FL + 27.6, 0.6));
  cyl(g, 17, 18, 2, FL + 15, FL + 19, 0.5);
  // the chair pulled up to it, its back toward the room
  const chair = mk("g", {}, g);
  for (const [x, y] of [[5, 0], [-3, 4.6], [-3, -4.6], [0, 5]]) line(chair, rod([[35 + x, 29 + y, FL], [35, 29, FL + 3]]), "nf");
  cyl(chair, 35, 29, 1.2, FL + 2, FL + 9, 0);
  box(chair, 30, 23, 40, 35, FL + 9, FL + 12, 3, 0.9);
  box(chair, 39, 23.4, 41.6, 34.6, FL + 14, FL + 25, 1.2, 0.6);
  // a potted plant by the far wall
  cyl(g, 60, 26, 4.6, FL, FL + 8, 0.9);
  for (const [a, h] of [[-6, 17], [6, 16], [0, 22]]) line(g, pane([[60, 26, FL + 7], [60 + a - 3, 26, FL + h - 5], [60 + a * 1.3, 26, FL + h], [60 + a + 3, 26, FL + h - 5]], 1.6), "");

  // the near side wall: boards and a tall window; the posts at the front's ends
  line(g, pane([[X1, -0.5, FL], [X1, YF, FL], [X1, YF, H], [X1, -0.5, H]], 0.4), "sil");
  let boards = "";
  for (let y = 4; y < YF; y += 6) boards += rod([[X1, y, FL], [X1, y, H]]);
  line(g, boards);
  line(g, fx(X1, 12, FL + 12, 31, H - 8, 1), "");
  line(g, fx(X1, 13.6, FL + 13.6, 20.8, H - 9.6, 0.6) + fx(X1, 22.2, FL + 13.6, 29.4, H - 9.6, 0.6));
  const blind = line(g, "", ""), slats = line(g, "");
  box(g, -0.4, YF - 2, A0, YF + 0.6, FL, H, 0.6, 0);
  box(g, A1, YF - 2, X1 + 0.4, YF + 0.6, FL, H, 0.6, 0);

  // the doors, hung from the near end, then the roof over them
  const leaves = Array.from({ length: N }, () => { const q = mk("g", {}, g); return { f: line(q, "", "nf sil"), i: line(q, "") }; });
  box(g, -6, -6, X1 + 6, YF + 4, H, H + 5, 1.6, 1.2);
  box(g, 14, 6, 40, 26, H + 5, H + 7.4, 1.2, 1.4);

  // the tree on the lawn, a planter by the deck
  cyl(g, 102, 8, 1.8, 0, 16, 0);
  ball(g, 102, 8, 27, 23, 27, 9);
  line(g, rod([[102, 8, 16], [102, 8, 27]]) + rod([[102, 8, 20], [105, 4.6, 25]]));
  box(g, -2, 62, 22, 71, 0, 8, 1.4, 1);
  for (const x of [3, 10, 17]) ball(g, x, 66.5, 11.5, 9.4, 8.6, 7);

  const sp = spring(REST, opt(value));
  let last = NaN;
  function draw(a) {
    const t = (a * Math.PI) / 180, c = LW * Math.cos(t), s = LW * Math.sin(t) * 0.82;
    const e = clamp((a - LO) / (HI - LO), 0, 1), o = P(0, 0, 0), q = P(13 * e, 0, 0), z0 = lerp(FL + 12, H - 14, e);
    chair.setAttribute("transform", `translate(${(q[0] - o[0]).toFixed(2)} ${(q[1] - o[1]).toFixed(2)})`);
    blind.setAttribute("d", fx(X1, 12, z0, 31, H - 8, 1));
    let lines = "";
    for (let z = H - 11; z > z0 + 1.5; z -= 3) lines += rod([[X1, 13, z], [X1, 30, z]]);
    slats.setAttribute("d", lines);
    leaves.forEach((l, k) => {
      const i = k, xa = A1 - i * c, xb = A1 - (i + 1) * c, ya = YF + 1 + (i % 2 ? s : 0), yb = YF + 1 + (i % 2 ? 0 : s);
      const at = (u, z) => [xa + (xb - xa) * u, ya + (yb - ya) * u, z], m = 0.1;
      l.f.setAttribute("d", pane([at(0.01, FL + 0.6), at(0.99, FL + 0.6), at(0.99, H - 0.8), at(0.01, H - 0.8)], 0.5));
      l.i.setAttribute("d", pane([at(m, FL + 3), at(1 - m, FL + 3), at(1 - m, H - 3), at(m, H - 3)], 0.4));
    });
  }
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last) draw((last = sp.x));
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    sp.t = p ? lerp(LO, HI, clamp((onY(p, YF)[0] - A0 - 4) / (A1 - A0 - 20), 0, 1)) : REST;
    leaves.forEach((l, k) => l.f.classList.toggle("hi", k === N - 1));
    read.textContent = p ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(sp, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "gardenroom",
  means: "A garden office: its folding glass doors concertina to one end with the pointer, opening the desk to the lawn.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[138, 161], [190, 170], [228, 181], null],
  mount,
});
