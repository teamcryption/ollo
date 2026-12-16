/**
 * Courtroom: a court cut open at two walls. The judge's bench stands on its
 * dais under a panelled wall with the witness stand at its side, the jury
 * sits in two rows along the other wall, and the bar closes the well of the
 * court from the public, with a pair of gates in the middle. The nearer the
 * pointer comes to the gates, the wider they swing; the counsel's chairs
 * roll out from their tables with them. At rest the gates stand ajar,
 * bright. The read-out is the angle. The slider is how quickly it follows.
 *
 * The pattern: a continuous distance (one spring); the hit is on the floor.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rad, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** Camera and builders: a box, marks on either face or on a top, and a car driving along +y. */
function kit(svg, S, pts) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  return { C, P, g, line, box, fy, fx, top };
}

const W = 118, D = 116, H = 58, T = 4, BAR = 92, G0 = 44, G1 = 84, BH = 17, REST = 34, MID = [(G0 + G1) / 2, BAR];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, box, fy, fx, top } = kit(svg, 1.78, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]]);
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  // the two walls, one L in plan
  line(g, poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2), 3)), "sil");
  line(g, open(fillet([P(W - 1, -0.9, H), P(-0.9, -0.9, H), P(-0.9, D - 1, H)], [0, 2, 0], 3)));
  // tall windows over the jury; a panelled screen behind the judge
  line(g, [26, 52, 78].map((y) => fx(0, y, 30, y + 15, 52, 1.4) + seg(P(0, y + 7.5, 30), P(0, y + 7.5, 52)) + seg(P(0, y, 44), P(0, y + 15, 44))).join(""));
  line(g, [8, 96].map((x) => fy(0, x, 20, x + 14, 50, 1.2)).join(""));
  box(g, 30, 0, 88, 3, 0, 54, 1.2);
  line(g, [34, 73].map((x) => fy(3, x, 22, x + 11, 50, 1)).join("") + fy(3, 48, 22, 70, 50, 1));
  box(g, 27, 0, 91, 5, 54, 57, 1.2);

  // the dais, the judge's high-backed chair and the bench before it
  box(g, 26, 3, 92, 34, 0, 5, 1.6);
  box(g, 51, 8, 67, 11, 5, 42, 3, 1);
  line(g, fy(11, 53.5, 24, 64.5, 39, 2));
  box(g, 49, 9, 52, 19, 20, 22.5, 0.8, 0.6);
  box(g, 66, 9, 69, 19, 20, 22.5, 0.8, 0.6);
  box(g, 32, 20, 86, 31, 5, 24, 1.4);
  box(g, 30, 18, 88, 32.5, 24, 26.5, 1.4, 1);
  line(g, [35, 47.7, 60.4, 73].map((x) => fy(31, x, 8.5, x + 10, 21, 0.8)).join(""));
  // the gavel on its block, and a lamp
  box(g, 72, 23, 78, 29, 26.5, 28, 1.2, 0.6);
  line(g, seg(P(75, 26, 30), P(83, 26, 30)), "nf sil");
  box(g, 73, 23, 77, 29, 28, 32, 1.2, 0.7);

  // the witness stand, a step lower than the judge
  box(g, 97, 8, 114, 11, 0, 27, 2, 0.9);
  box(g, 98, 12, 113, 20, 0, 12, 1.4);
  box(g, 95, 24, 115, 28, 0, 17, 1.2);
  line(g, fy(28, 97.5, 3, 104, 14) + fy(28, 106, 3, 112.5, 14));
  line(g, open(fillet([P(105, 26, 17), P(105, 26, 23), P(105, 22, 25)], [0, 2, 0], 3)), "nf sil");

  // the jury: two rows of seats, the back one raised, behind a low front
  box(g, 0, 38, 14, 86, 0, 7, 1.2);
  const seat = (x, y, z) => { box(g, x, y, x + 2.4, y + 9, z, z + 17, 1.8, 0.7); box(g, x + 2, y, x + 8.6, y + 9, z + 4, z + 7, 1.2, 0.7); };
  for (let i = 0; i < 4; i++) seat(2, 40 + i * 11.4, 7);
  for (let i = 0; i < 4; i++) seat(15, 40 + i * 11.4, 0);
  box(g, 28, 37, 31, 87, 0, 13, 1.2);
  line(g, [39.5, 51.3, 63.1, 74.9].map((y) => fx(31, y, 2.6, y + 9.6, 10.6, 0.8)).join(""));

  // counsel's two tables, each with a chair that rolls back from it
  const tables = [42, 80], O = P(0, 0, 0);
  const chairs = tables.map((x) => {
    box(g, x + 2, 52, x + 5, 62, 0, 11, 0.8);
    box(g, x + 23, 52, x + 26, 62, 0, 11, 0.8);
    box(g, x, 50, x + 28, 64, 11, 13.4, 1.4);
    line(g, top(13.4, x + 5, 54, x + 12, 61, 0.6) + top(13.4, x + 17, 53, x + 23, 60, 0.6));
    const c = mk("g", {}, g);
    line(c, seg(P(x + 14, 68, 2), P(x + 14, 68, 7)) + seg(P(x + 10, 68, 1), P(x + 18, 68, 1)) + seg(P(x + 14, 64.5, 1), P(x + 14, 71.5, 1)), "nf sil");
    box(c, x + 8.5, 63, x + 19.5, 73, 7, 9.4, 2, 0.8);
    box(c, x + 8.5, 72, x + 19.5, 74.4, 10, 23, 1.2, 0.8);
    return c;
  });

  // the bar: a balustrade either side of the gates
  const rail = (a, b) => {
    box(g, a, BAR - 1.5, b, BAR + 1.5, 0, 3, 1, 0.6);
    for (let x = a + 3.4; x < b - 2; x += 5) line(g, poly(rrect(x - 0.9, 3, x + 0.9, BH - 2, 0.6, 2).map((q) => P(q.u, BAR, q.v))), "");
    box(g, a, BAR - 2, b, BAR + 2, BH - 2, BH + 0.6, 1.2, 0.7);
  };
  rail(1, G0 - 4);
  box(g, G0 - 4, BAR - 2.4, G0, BAR + 2.4, 0, BH + 5, 1.2, 0.8);
  rail(G1 + 4, W - 2);
  box(g, G1, BAR - 2.4, G1 + 4, BAR + 2.4, 0, BH + 5, 1.2, 0.8);
  // the gates swing out to the public's side, over the posts behind them
  const leaf = () => ({ sil: line(g, "", "sil hi"), cr: line(g, "") });
  const gates = [{ x: G0, s: 1, ...leaf() }, { x: G1, s: -1, ...leaf() }];
  const LW = (G1 - G0) / 2 - 0.5;
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a));
    for (const m of gates) {
      const at = (u, z) => P(m.x + m.s * u * c, BAR + u * s, z), pane = (u0, z0, u1, z1, r) => poly(rrect(u0, z0, u1, z1, r, 3).map((q) => at(q.u, q.v)));
      m.sil.setAttribute("d", pane(0.5, 2, LW, BH, 1.2));
      m.cr.setAttribute("d", pane(2.6, 4.4, LW / 2 - 0.6, BH - 2.4, 0.8) + pane(LW / 2 + 0.8, 4.4, LW - 2.2, BH - 2.4, 0.8));
    }
    const q = P(0, (a / 90) * 13 - 3, 0);
    chairs.forEach((m) => m.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`));
  }

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const A = spring(REST, opt(value));
  const B = register(stage, (dt) => { const m = stepS(A, dt); draw(A.x); return m; });
  bag.add(B.unregister);
  function aim(p) {
    const w = p && unproj(C, p[0], p[1], 0);
    A.t = w ? 90 * clamp(1.25 - Math.hypot(w[0] - MID[0], w[1] - MID[1]) / 68, 0, 1) : REST;
    read.textContent = w ? Math.round(A.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  draw(A.x);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(A, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "courtroomset",
  means: "A courtroom cut open: the gates in the bar swing wider as the pointer nears them, and counsel's chairs roll back.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 120], [170, 200], [150, 245], null],
  mount,
});
