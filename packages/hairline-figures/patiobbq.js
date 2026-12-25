/**
 * Patio barbecue: a paved corner with a board fence on two sides, a hooded
 * grill on its trolley, and a round table laid for lunch with stools round it
 * and a parasol standing through its middle. The parasol's rim follows the
 * pointer: close to the pole it folds down, further out it opens wide. The
 * slider is how quickly it follows.
 *
 * The pattern: one continuous input on one spring; the hit is on a fixed
 * level plane at the canopy's height.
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
const CX = 72, CY = 46, HUB = 84, LEN = 41, REST = 31, LO = 12, HI = 80, NR = 8, SZ = 104;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, g, P, W3, line, pane, rod, box, fy, fx, top, cyl } = kit(svg, 1.94, [[-2, SZ, -4], [SZ, SZ, -4], [SZ, -2, -4], [-2, -2, 38], [CX, CY, HUB + 6], [CX + 24, CY - 24, 80]]);

  // the paving on its slab
  box(g, -3, -3, SZ, SZ, -4, 0, 2.4, 1.2);
  let joints = "";
  for (let i = 1; i < 5; i++) {
    const v = (i * SZ) / 5;
    joints += rod([[v, 4, 0], [v, SZ - 1.4, 0]]) + rod([[4, v, 0], [SZ - 1.4, v, 0]]);
  }
  line(g, joints);
  // the board fence along the two far sides, with its rail and its posts
  const board = (k, along) => {
    const a = 3 + k * 10, z = 33 + (k % 2) * 2.4;
    if (along) box(g, a, 0, a + 8.8, 2, 0, z, 0.8, 0.5); else box(g, 0, a, 2, a + 8.8, 0, z, 0.8, 0.5);
  };
  for (let k = 0; k < 10; k++) { board(k, true); board(k, false); }
  box(g, 2, 2, SZ - 2, 3.4, 24, 27, 0.5, 0);
  box(g, 2, 2, 3.4, SZ - 2, 24, 27, 0.5, 0);

  // the grill on its trolley: side shelf, legs, shelf, gas bottle, firebox with its knobs, hood
  for (const [x, y] of [[12, 62], [12, 88], [26, 62], [26, 88]]) box(g, x - 1, y - 1, x + 1, y + 1, 0, 17, 0.5, 0);
  box(g, 10, 60, 28, 90, 5, 6.6, 0.8, 0);
  cyl(g, 19, 75, 4.6, 6.6, 14.6, 0.8);
  box(g, 11, 47, 27, 60, 22, 24, 1, 0.6);
  box(g, 15, 49, 23, 57, 24, 25, 1.6, 0.7);
  box(g, 9, 59, 29, 91, 15, 24, 1.4, 0.9);
  for (const y of [66, 75, 84]) line(g, poly(circ(1.9, 16).map((q) => P(29, y + q.u, 19.4 + q.v))), "");
  const hood = [[10, 24], [10, 31], [12.6, 36], [17, 38.6], [21, 38], [25.6, 34], [28, 29], [28, 24]];
  const shell = hull(W3(hood.flatMap(([x, z]) => [[x, 60, z], [x, 90, z]])));
  line(g, poly(fillet(shell, shell.map(() => 1.6), 3)), "sil");
  line(g, rod(hood.map(([x, z]) => [x, 89.2, z])));
  line(g, rod([[29.6, 65, 30], [29.6, 85, 30]]), "nf sil");

  // the stools behind the table, the table and its places, the stools in front
  const stool = (a) => {
    const x = CX + 28 * Math.cos(a), y = CY + 28 * Math.sin(a);
    for (const [u, v] of [[-4, 4], [4, 4], [4, -4]]) line(g, rod([[x + u, y + v, 0], [x + u * 0.6, y + v * 0.6, 14]]), "nf sil");
    cyl(g, x, y, 7, 13, 15.4, 1);
  };
  stool(Math.PI * 0.97); stool(-Math.PI * 0.47);
  cyl(g, CX, CY, 9, 0, 3, 1);
  cyl(g, CX, CY, 1.8, 3, 22, 0);
  cyl(g, CX, CY, 21, 22, 24.4, 1.2);
  for (let i = 0; i < 4; i++) {
    const a = Math.PI * (0.03 + i / 2), r = (R) => poly(circ(R, 28).map((q) => P(CX + 13.4 * Math.cos(a) + q.u, CY + 13.4 * Math.sin(a) + q.v, 24.6)));
    line(g, r(5), "");
    line(g, r(3.2));
  }
  stool(Math.PI * 0.03); stool(Math.PI * 0.53);

  // the parasol: the pole through the table, the canopy, its ribs, the finial
  cyl(g, CX, CY, 1.3, 24.4, HUB, 0);
  const canopy = line(g, "", "sil"), ribs = line(g, ""), hem = line(g, "", "nf");
  cyl(g, CX, CY, 1.5, HUB - 0.6, HUB + 4, 0);
  const sp = spring(REST, opt(value));
  let last = NaN;
  function draw(deg) {
    const t = (deg * Math.PI) / 180, r = Math.max(5, LEN * Math.sin(t)), z = HUB - LEN * Math.cos(t), drop = 4.2, sag = 0.9 + 0.1 * Math.sin(t);
    // the hem: straight between two rib tips when tight, pulled in between them when folded
    const rim = [];
    for (let i = 0; i <= NR * 4; i++) {
      const a = ((i / 4 + 0.5) * Math.PI * 2) / NR, f = Math.abs((i % 4) / 4 - 0.5) * 2, k = (0.86 + 0.14 * f) * (i % 4 ? sag : 1);
      rim.push([CX + r * k * Math.cos(a), CY + r * k * Math.sin(a), z, a]);
    }
    const low = rim.map(([x, y, h]) => [x, y, h - drop]), tip = [CX, CY, HUB];
    const faces = (a) => Math.cos(a - Math.PI / 4) * 0.866 * Math.cos(t) + 0.5 * Math.sin(t) > 0.02;
    canopy.setAttribute("d", poly(fillet(hull(W3([tip, ...rim, ...low])), Array(90).fill(1.4), 2)));
    ribs.setAttribute("d", rim.filter((q, i) => i % 4 === 0 && i < NR * 4 && faces(q[3])).map((q) => seg(P(...tip), P(q[0], q[1], q[2]))).join(""));
    const seen = rim.slice(0, -1), k0 = seen.findIndex((q, i) => Math.cos(q[3] - Math.PI / 4) > 0.37 && Math.cos(seen.at(i - 1)[3] - Math.PI / 4) <= 0.37);
    hem.setAttribute("d", rod([...seen.slice(k0), ...seen.slice(0, k0)].filter((q) => Math.cos(q[3] - Math.PI / 4) > 0.37).map((q) => q.slice(0, 3))));
  }
  const B = register(stage, (dt) => {
    const m = stepS(sp, dt);
    if (sp.x !== last) draw((last = sp.x));
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 58);
      sp.t = lerp(LO, HI, clamp((Math.hypot(x - CX, y - CY) - 3) / 26, 0, 1));
    } else sp.t = REST;
    read.textContent = p ? Math.round(sp.t) + "°" : "rest";
    B.wake();
  }
  canopy.classList.add("hi");
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => Object.assign(sp, opt(v)), destroy: bag.dispose };
}

hairline({
  name: "patiobbq",
  means: "A fenced patio with a grill and a laid table: the parasol opens as the pointer moves out from its pole.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[245, 118], [160, 190], [274, 125], null],
  mount,
});
