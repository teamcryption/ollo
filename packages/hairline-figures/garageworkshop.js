/**
 * Garage workshop: two walls of a garage with a bench and a board of tools on
 * one, a window on the other, tyres in the corner, and a car standing on a
 * scissor lift. The pointer's height raises the lift: the arms close up and
 * the car rides above the floor. At rest it is a little way up, bright. The
 * slider is how high the lift can go.
 *
 * The pattern: one part on a slide, driven by the pointer's height (a spring).
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders: boxes, posts, lying barrels, and outlines on a wall or a top. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), O = P(0, 0, 0);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const post = (p, x, y, r, z0, z1, b = 1) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const pts = (d) => d.map((q) => P(...q));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // a circle standing on the plane y = y, or on x = x
  const oy = (y, x, z, r) => circ(r, 28).map((q) => P(x + q.u, y, z + q.v));
  const ox = (x, y, z, r) => circ(r, 28).map((q) => P(x, y + q.u, z + q.v));
  // the [x, z] under a screen point on the standing plane y = y
  const onY = (p, y) => {
    const x = (p[0] - C.ox) / C.S / Math.SQRT1_2 + y, q = P(x, y, 0), u = P(x, y, 1);
    return [x, (p[1] - q[1]) / (u[1] - q[1])];
  };
  const shift = (el, x, y, z) => {
    const q = P(x, y, z);
    el.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
  };
  return { C, P, front, g, line, box, post, pts, fy, fx, top, oy, ox, onY, shift };
}

const W = 118, D = 90, H = 74, T = 4, LO = 5, REST = 15, ARM = 50, MID = 72;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const { P, g, line, box, post, pts, fy, fx, oy, onY, shift } = kit(svg, 1.84, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]]);
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  box(g, -T, -T, W, 0, 0, H, 1, 0.8);
  box(g, -T, -T, 0, D, 0, H, 1, 0.8);
  // the window over the car, and its bars
  line(g, fy(0, 30, 45, 100, 66), "");
  line(g, fy(0, 32, 47, 98, 64) + [49, 65, 81].map((x) => seg(P(x, 0, 47), P(x, 0, 64))).join(""));

  // the tool board: saw, hammer, two spanners, screwdrivers
  line(g, fx(0, 20, 33, 86, 66), "");
  const on = (q, cls = "") => line(g, poly(pts(q.map(([y, z]) => [0, y, z]))), cls);
  on([[81, 57], [81, 62], [74, 62], [56, 58.5], [56, 56.5], [74, 56.5]]);
  line(g, fx(0, 75.5, 58, 79.5, 60.5));
  on([[49.5, 40], [49.5, 57], [53, 57], [53, 62], [41, 62], [41, 57], [46.5, 57], [46.5, 40]]);
  for (const [y, z] of [[34, 38], [26, 43]]) {
    on([[y - 1.2, z], [y - 1.2, z + 15], [y - 3.2, z + 17], [y - 3.2, z + 21], [y - 1.2, z + 19], [y + 1.2, z + 19], [y + 3.2, z + 21], [y + 3.2, z + 17], [y + 1.2, z + 15], [y + 1.2, z]]);
  }
  for (const y of [78, 71, 64]) { line(g, fx(0, y - 1.6, 45, y + 1.6, 52), ""); line(g, seg(P(0, y, 45), P(0, y, 37)), "nf"); }

  // the bench: a drawer chest, a leg, the top, a vice and a tool box
  box(g, 0, 20, 14, 46, 0, 19);
  line(g, [2, 7.5, 13].map((z) => fx(14, 22, z, 44, z + 4.4)).join(""));
  box(g, 10, 82, 14, 86, 0, 19, 1, 0.5);
  box(g, 0, 17, 16, 88, 19, 22.5);
  box(g, 3, 24, 12, 42, 22.5, 30);
  line(g, fx(12, 30, 25.5, 36, 27.5));
  box(g, 6, 68, 13, 76, 22.5, 26, 1, 0.5);
  box(g, 8, 69, 15, 75, 26, 30, 1, 0.5);

  for (let k = 0; k < 3; k++) { post(g, 107, 12, 9.5, k * 6, k * 6 + 6, 1.6); }
  line(g, poly(ringAt(P, disc(107, 12, 4.4), 18)));

  // the lift: base, crossed arms, and the platform with the car on it
  box(g, 44, 26, 100, 60, 0, 2, 2, 1);
  const arms = [30, 56].flatMap((y) => [1, -1].map((s) => ({ y, s, el: line(g, "", "sil") })));
  const car = mk("g", {}, g);
  const deck = box(car, 36, 24, 108, 62, 0, 2.6, 2, 1.2);
  const Y0 = 28, Y1 = 58, Z = 2.6, round = (q, r) => fillet(q, q.map(() => r), 4);
  const wheel = (x, y) => {
    line(car, poly(hull(oy(y - 5, x, Z + 6.6, 6.6).concat(oy(y, x, Z + 6.6, 6.6)))), "");
    line(car, poly(oy(y, x, Z + 6.6, 3.4)) );
  };
  wheel(92, Y0 + 5); wheel(52, Y0 + 5);
  const prof = round([[37, 6], [107, 6], [107, 15], [102, 17.5], [40, 19], [37, 17]], 2.5);
  const at = (q, y) => q.map(([x, z]) => P(x, y, Z + z));
  const body = line(car, poly(hull(at(prof, Y0).concat(at(prof, Y1)))), "sil");
  line(car, open([P(38.5, Y1 - 1, Z + 17.6), P(101, Y1 - 1, Z + 16.2), P(105.5, Y1 - 2, Z + 14), P(105.5, Y0 + 2, Z + 14)]) + seg(P(38, Y1, Z + 10.5), P(106, Y1, Z + 10.5)));
  const foot = rrect(43, Y0 + 1.5, 90, Y1 - 1.5, 3), roof = rrect(51, Y0 + 4, 76, Y1 - 4, 3);
  const cab = line(car, poly(hull(ringAt(P, foot, Z + 18).concat(ringAt(P, roof, Z + 30)))), "sil");
  const glass = (q) => line(car, poly(round(pts(q), 2)), "lo");
  glass([[46.5, Y1 - 1.8, Z + 19.4], [63, Y1 - 1.8, Z + 19.2], [63, Y1 - 3.8, Z + 28.4], [52.5, Y1 - 3.8, Z + 28.4]]);
  glass([[65.5, Y1 - 1.8, Z + 19.2], [86, Y1 - 1.8, Z + 18.8], [75.5, Y1 - 3.8, Z + 28.4], [65.5, Y1 - 3.8, Z + 28.4]]);
  glass([[89, Y1 - 4, Z + 19], [89, Y0 + 4, Z + 19], [77.5, Y0 + 6, Z + 28.6], [77.5, Y1 - 6, Z + 28.6]]);
  for (const y of [Y0 + 6, Y1 - 6]) line(car, fx(107, y - 3.4, Z + 10.4, y + 3.4, Z + 14, 1.7), "lo");
  line(car, fx(107, Y0 + 11, Z + 7.6, Y1 - 11, Z + 10.4, 1));
  wheel(92, Y1 + 0.6); wheel(52, Y1 + 0.6);

  const sp = spring(REST);
  let last = NaN;
  function draw(h) {
    if (h === last) return;
    last = h;
    shift(car, 0, 0, h);
    const z0 = 3.4, z1 = h - 1, half = Math.sqrt(ARM * ARM - (z1 - z0) ** 2) / 2;
    for (const a of arms) a.el.setAttribute("d", poly(hull(oy(a.y, MID - a.s * half, z0, 1.5).concat(oy(a.y, MID + a.s * half, z1, 1.5)))));
  }
  draw(REST);
  const L = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(L.unregister);
  body.classList.add("hi"); cab.classList.add("hi"); deck.sil.classList.add("hi");
  function aim(p) {
    sp.t = p ? clamp(LO + (onY(p, Y1)[1] - 12) * 0.75, LO, max) : REST;
    read.textContent = p ? Math.round(sp.t * 5) + " cm" : "rest";
    L.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; }, destroy: bag.dispose };
}

hairline({
  name: "garageworkshop",
  means: "A garage with a bench and a tool board: the pointer's height raises the scissor lift and the car rides up with it.",
  rules: [1, 3, 5, 8],
  range: [26, 36, 38],
  tour: [[200, 130], [230, 220], [220, 150], null],
  mount,
});
