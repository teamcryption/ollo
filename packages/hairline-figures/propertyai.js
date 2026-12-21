/**
 * AI property valuation: a gabled house with its chimney, door and windows
 * on a round-cornered plinth, a scanning arch straddling it on two posts,
 * and a row of five value bars at the plinth's end. The pointer's place
 * along the plinth drives the arch: it rides over the house, its scan line
 * crossing the walls and roof, and the bars climb with the share scanned.
 * At rest the arch stands a third of the way along, bright. The slider is
 * how tall the bars may grow.
 *
 * The pattern: one continuous value (where), on a spring; the pointer is
 * read on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S0 = -30, S1 = 21, REST = 0.35, HK = [8, 13, 19, 26, 34], BY = [-21, -11, -1, 9, 19];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let tall = value / 100;
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-42, -32, 0], [42, 32, 0], [42, -32, 0], [-42, 32, 0], [S0, -24, 48], [34, -22, 44]], 200, 160);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.7, el = solid(g)) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, a, i, z0, z1)); return el; };
  const pane = (x0, x1, z0, z1, y) => open([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1), P(x0, y, z0)]);

  box(-42, -32, 42, 32, 0, 6, 6, 2);
  const farPost = solid(g);
  // the house: walls with a door and windows, chimney, gable roof along x
  const house = mk("g", {}, g);
  const walls = box(-18, -14, 14, 14, 6, 26, 1.4, 0.7, solid(house));
  mk("path", { class: "nf lo", d: pane(-14, -6, 13, 20, 14) + pane(4, 11, 13, 20, 14) + pane(-3, 2, 6, 18, 14) + open([P(14, -8, 13), P(14, 8, 13), P(14, 8, 20), P(14, -8, 20), P(14, -8, 13)]) }, walls.g);
  box(-10, -9, -5, -4, 28, 40, 0.8, 0.4, solid(house));
  const o = 2.5, e = [[-18 - o, -14 - o, 26], [14 + o, -14 - o, 26], [14 + o, 14 + o, 26], [-18 - o, 14 + o, 26]], rr = [[-18 - o, 0, 37], [14 + o, 0, 37]];
  const roof = solid(house);
  roof.sil.setAttribute("d", poly(hull(e.concat(rr).map((p) => P(...p)))));
  roof.cr.setAttribute("d", seg(P(...rr[0]), P(...rr[1])) + open([e[1], rr[1], e[2]].map((p) => P(...p))));
  const scan = mk("path", { class: "nf hi" }, g);
  const nearPost = solid(g), beam = solid(g);
  beam.sil.classList.add("hi");

  const bars = BY.map(() => solid(g));
  const sp = spring(REST);
  let last = NaN, order = 0;
  function draw(p) {
    if (p === last) return;
    last = p;
    const s = S0 + (S1 - S0) * p;
    box(s - 2.2, -26, s + 2.2, -22, 6, 42, 1.2, 0.6, farPost);
    box(s - 2.2, 22, s + 2.2, 26, 6, 42, 1.2, 0.6, nearPost);
    box(s - 2.6, -26, s + 2.6, 26, 42, 47, 1.6, 0.8, beam);
    const want = s > 15 ? 1 : 0;
    if (want !== order) { order = want; if (want) house.after(farPost.g); else house.before(farPost.g); }
    // the scan line where the arch's plane cuts the near wall and roof
    const inX = s > -18 && s < 14, inR = s > -18 - o && s < 14 + o;
    scan.setAttribute("d", (inX ? seg(P(s, 14, 6), P(s, 14, 26)) : "") + (inR ? seg(P(s, 14 + o, 26), P(s, 0, 37)) : ""));
    bars.forEach((b, k) => { const h = 3 + clamp(p * 1.25 - k * 0.12, 0, 1) * HK[k] * tall; box(29, BY[k], 35, BY[k] + 6, 6, 6 + h, 1.4, 0.7, b); });
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  function aim(p, live) {
    sp.t = p;
    read.textContent = live ? Math.round(p * 100) + "%" : "rest";
    B.wake();
  }
  aim(REST, false);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const [x, y] = unproj(C, sx, sy, 6);
      if (x < -48 || x > 48 || y < -40 || y > 40) return aim(REST, false);
      aim(clamp((x - S0) / (S1 - S0), 0, 1), true);
    },
    leave: () => aim(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { tall = v / 100; last = NaN; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "propertyai",
  means: "A house on a plinth under a scanning arch: the pointer drives the arch across the house and the value bars beside it climb.",
  rules: [1, 3, 5, 8],
  range: [40, 100, 100],
  tour: [[200, 160], [230, 190], [170, 150], null],
  mount,
});
