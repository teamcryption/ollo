/**
 * Main deck loader: an aircraft cargo loader, a long chassis on four wheels
 * with a cab at the back, and a deck platform on a scissor lift with a bridge
 * plate at its front. The deck rises on a spring to the height of the pointer,
 * up to the main deck door. At rest it is part-way up. The slider is how
 * quickly it follows.
 *
 * The pattern: a continuous lift on one number; the hit is a fixed screen band
 * read against the rest pose, never the deck on screen.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rings, rrect, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], Z0 = 24, Z1 = 70, REST = 0.35;

/** A rounded box: centre c, axes E (three unit vectors), half sizes hs, corner r, crease inset b. */
function obox(P, s, c, E, hs, r, b) {
  const pt = (u, v, w) => P(...[0, 1, 2].map((j) => c[j] + E[0][j] * u + E[1][j] * v + E[2][j] * w));
  const ring = rrect(-hs[0], -hs[1], hs[0], hs[1], r, 4);
  s.sil.setAttribute("d", poly(hull(ring.map((q) => pt(q.u, q.v, hs[2])).concat(ring.map((q) => pt(q.u, q.v, -hs[2]))))));
  const w = E[2][0] * V[0] + E[2][1] * V[1] + E[2][2] * V[2] >= 0 ? hs[2] : -hs[2];
  const inner = rrect(-hs[0] + b, -hs[1] + b, hs[0] - b, hs[1] - b, Math.max(r - b, 0.5), 4);
  const faces = (q) => [0, 1, 2].reduce((a, j) => a + (E[0][j] * q.nu + E[1][j] * q.nv) * V[j], 0) > 0;
  s.cr.setAttribute("d", open(run(inner, faces).map((q) => pt(q.u, q.v, w))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-80, -26, 0], [58, 26, 0], [58, -26, 0], [-80, 26, 0], [-60, -24, Z1 + 4], [52, 24, Z1 + 4], [-60, 24, Z1 + 4], [52, -24, Z1 + 4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(parent), prism(P, front, o, i, z0, z1)); };
  const wheel = (x, y) => {
    const ring = (yy) => circ(8.5, 28).map((q) => P(x + q.u, yy, 8.5 + q.v));
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(ring(y - 2.5).concat(ring(y + 2.5)))));
    s.cr.setAttribute("d", poly(circ(5, 24).map((q) => P(x + q.u, y + 2.5, 8.5 + q.v))));
  };
  wheel(-52, -23); wheel(34, -23);
  block(-80, -20, 58, 20, 6, 2, 6, 18);
  block(-78, -20, -60, 2, 5, 1.8, 18, 40);
  wheel(-52, 23); wheel(34, 23);
  const links = [-19, 19].flatMap(() => [solid(g), solid(g)]);
  const deck = solid(g), bridge = solid(g);
  deck.sil.classList.add("hi");

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    const z = Z0 + (Z1 - Z0) * sp.x;
    [-19, 19].forEach((y, k) => [[-38, 20], [20, -38]].forEach(([xa, xb], j) => {
      const dx = xb - xa, dz = z - 19, n = Math.hypot(dx, dz), e = [dx / n, 0, dz / n];
      obox(P, links[k * 2 + j], [(xa + xb) / 2, y, (19 + z) / 2], [e, [0, 1, 0], [-e[2], 0, e[0]]], [n / 2, 1.4, 1.6], 1.2, 0.5);
    }));
    obox(P, deck, [-14, 0, z + 1.8], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [44, 22, 1.8], 4, 1.6);
    obox(P, bridge, [36, 0, z + 1.6], [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [6, 16, 1], 2, 0.8);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const lo = P(-14, 0, Z0)[1], hi = P(-14, 0, Z1)[1], xs = [P(-80, 26, 0)[0], P(58, -26, 0)[0]];
  function lift(h, txt) {
    sp.t = h;
    read.textContent = txt ?? (0.8 + h * 4.8).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      if (sx < xs[0] - 10 || sx > xs[1] + 10 || sy < hi - 40 || sy > lo + 60) return lift(REST, "rest");
      lift(clamp((lo + 20 - sy) / (lo - hi), 0, 1));
    },
    leave: () => lift(REST, "rest"),
  }));
  bag.add(() => svg.replaceChildren());
  read.textContent = "rest";
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "mainloader",
  means: "An aircraft main deck loader: the deck platform rides its scissor lift up to the height of the pointer, up to the cargo door.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[196, 122], [230, 170], [196, 101], null],
  mount,
});
