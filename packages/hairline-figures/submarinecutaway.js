/**
 * Submarine cutaway: the near half of a submarine's hull is open from bow to
 * stern, showing two decks: bunks and the control room above, the engine and
 * the torpedoes below. Two curved side panels run along the opening and slide
 * away from the pointer, so what lies under it shows; the periscope goes up
 * with them. The slider is how quickly they follow.
 *
 * The pattern: one continuous input, a spring per moving edge; the hit is on
 * the plane of the cut, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, seg,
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
const R = 22, ZC = 26, XA = -52, XB = 56, D = 11, HW = 36, REST = [-42, 24, 8];
const STERN = [[-52, 22], [-63, 19], [-74, 13], [-84, 5]], BOW = [0, 0.2, 0.4, 0.58, 0.74, 0.87, 0.95, 1].map((t) => [56 + 24 * t, 22 * Math.sqrt(1 - t * t)]);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const arc = (x, a, b, r = R, n = 24) => Array.from({ length: n + 1 }, (_, i) => {
    const t = ((a + ((b - a) * i) / n) * Math.PI) / 180;
    return [x, r * Math.cos(t), ZC + r * Math.sin(t)];
  });
  const { g, P, W3, line, pane, rod, box, fy, fx, cyl, onY } = kit(svg, 2.02, [[-90, 0, 40], [80, 0, 26], [56, 22, 26], [56, 0, 4], [-52, -20, 44], [10, 0, 90], [40, 18, 10]]);
  const skin = (list) => poly(hull(W3(list.flatMap(([x, r]) => arc(x, 0, 360, r, 40)))));

  // the propeller behind the tapered stern, then the fin on it
  for (const a of [20, 110, 200, 290]) {
    const t = (a * Math.PI) / 180, c = Math.cos(t), s = Math.sin(t);
    line(g, poly(circ(1, 20).map((q) => [(8 + q.u * 7) * c - q.v * 3 * s, (8 + q.u * 7) * s + q.v * 3 * c]).map(([y, z]) => P(-87, y, ZC + z))), "");
  }
  line(g, skin([[-90, 2.4], [-82, 3.4]]), "");
  line(g, skin(STERN), "sil");
  line(g, pane([[-82, 0, ZC + 6], [-64, 0, ZC + 18], [-70, 0, ZC + 34], [-80, 0, ZC + 34]], 1.6), "sil");
  line(g, pane([[-80, 5, ZC], [-64, 16, ZC], [-69, 30, ZC], [-78, 30, ZC]], 1.6), "sil");

  // the far half of the hull, cut flat, and its rooms: floor, back wall, side wall
  line(g, poly(hull(W3([...arc(XA, 90, 270), ...arc(XB, 90, 270)]))), "sil");
  const Z = [[6.5, 25], [27.5, 45.5]];
  const room = (x0, x1, k) => {
    const [z0, z1] = Z[k];
    line(g, fy(0, x0, z0, x1, z1, 1.6), "");
    line(g, rod([[x0, 0, z0], [x0, -D, z0], [x1 - D, -D, z0]]) + rod([[x0, -D, z0], [x0, -D, z1 - 9.2]]));
  };
  room(-49, -14, 1); room(-11.5, 54, 1); room(-49, 2, 0); room(4.5, 54, 0);
  // two bunks, one over the other
  for (const z of [29.5, 37]) {
    box(g, -44, -8, -19, -1, z, z + 2.6, 1.2, 0.7);
    box(g, -43, -7, -38, -2, z + 2.6, z + 4, 1, 0.6);
  }
  line(g, rod([[-19.6, -1, 27.5], [-19.6, -1, 42]]) + rod([[-43.4, -1, 27.5], [-43.4, -1, 42]]), "nf");
  // the control room: the console with its screens, the periscope's column, a seat
  box(g, -8, -10, 1, -2, 27.5, 35, 1, 0.7);
  for (const x of [-7, -2.6]) line(g, fy(-2, x, 29.5, x + 3.2, 33, 0.6));
  cyl(g, 8, -5, 1.7, 27.5, 45, 0);
  line(g, rod([[4.6, -5, 34], [11.4, -5, 34]]), "nf sil");
  cyl(g, 19, -4, 3.2, 32, 33.6, 0.7);
  box(g, 25, -8, 36, -2, 27.5, 34, 1, 0.7);
  // the engine, on its bed, and two torpedoes on their rack
  box(g, -44, -9, -10, -1, 6.5, 9, 1, 0.6);
  box(g, -42, -8, -14, -2, 9, 16, 1.2, 0.8);
  for (let i = 0; i < 4; i++) cyl(g, -38.4 + i * 6.8, -5, 2.5, 16, 20, 0.6);
  line(g, rod([[-14, -4, 12], [0, -4, 12]]), "nf sil");
  for (const z of [10.5, 18]) {
    const at = (x, r) => circ(r, 20).map((q) => P(x, -4 + q.u, z + q.v));
    line(g, poly(hull([...at(8, 2.6), ...at(44, 2.6), ...at(48, 1.2)])), "");
    line(g, poly(at(38, 2.6).slice(0, 20)) );
  }

  // the two panels, then the rounded bow that stands in front of them
  const panels = [0, 1].map(() => ({ sil: line(g, "", "sil"), cr: line(g, ""), edge: line(g, "", "nf sil") }));
  line(g, skin(BOW), "sil");
  line(g, rod(arc(59, -51, 110)));
  line(g, pane([[62, 14, ZC + 2], [71, 10, ZC + 2], [71, 24, ZC + 2], [65, 27, ZC + 2]], 1.6), "sil");

  // the sail on top, with the periscope rising out of it
  const scope = [solid(g), solid(g)];
  box(g, -8, -6, 24, 6, 46.5, 62, 5.5, 1.4);
  for (const x of [2, 8]) line(g, poly(circ(1.5, 16).map((q) => P(x, 6, 55 + q.v).map((v, i) => v + (i ? q.u * 0.6 : q.u * 1.6)))));

  const sp = REST.map((v) => spring(v, opt(value))), last = [NaN, NaN, NaN];
  function draw(i, v) {
    if (i === 2) {
      box(g, 6.6, -1.6, 9.8, 1.6, 62, 62 + v, 1.5, 0, scope[0]);
      box(g, 5.6, -2.4, 13, 2.4, 62 + v, 66 + v, 1.8, 0.7, scope[1]);
      scope.forEach((s) => g.append(s.g));
      return;
    }
    const a = i ? v : XA, b = i ? XB : v, e = i ? v + 1.8 : v - 1.8;
    panels[i].sil.setAttribute("d", poly(W3([...arc(a, -51, 90), ...arc(b, 90, -51)])));
    panels[i].cr.setAttribute("d", rod(arc(e, -51, 90)) + rod([[a + 2, 0, ZC + R - 1.4], [b - 2, 0, ZC + R - 1.4]]));
    panels[i].edge.setAttribute("d", rod(arc(v, -51, 90)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    sp.forEach((s, i) => {
      if (stepS(s, dt)) m = true;
      if (s.x !== last[i]) draw(i, (last[i] = s.x));
    });
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let t = REST, near = 0;
    if (p) {
      const x = clamp(onY(p, 0)[0], XA, XB), c = clamp(x, XA + 4 + HW, XB - 4 - HW);
      t = [clamp(x - HW, XA + 4, c), clamp(x + HW, c, XB - 4), 20];
      near = x > 2 ? 1 : 0;
    }
    sp.forEach((s, i) => { s.t = t[i]; });
    panels.forEach((q, i) => q.edge.classList.toggle("hi", i === near));
    read.textContent = p ? Math.round((t[1] - t[0]) / 2) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => sp.forEach((s) => Object.assign(s, opt(v))), destroy: bag.dispose };
}

hairline({
  name: "submarinecutaway",
  means: "A submarine cut open along its side: the hull panels slide away from the pointer and the periscope goes up.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[136, 124], [250, 181], [284, 209], null],
  mount,
});
