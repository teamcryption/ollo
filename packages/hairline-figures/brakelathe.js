/**
 * Brake lathe: a bench cabinet with a headstock, an arbor running out of it
 * and a brake drum clamped on, hub and lug holes on its face and a nut on the
 * end. On the near edge, a carriage on a slide carries the tool post, its bit
 * touching the drum. The pointer is where to cut: the carriage feeds along
 * the drum toward it on a spring and the drum turns as it goes; the bit and
 * the groove it cuts are bright. The read-out is the feed in millimetres.
 *
 * The pattern: a continuous feed (terrain's spring, on one position); the hit
 * is on the cabinet's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, open, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const AZ = 52, RD = 20, X0 = -7, X1 = 19, TOP = 28, REST = 3, LO = -4, HI = 16;
const V = [0.612, 0.612, 0.5];
const yz = (P, x, r, n = 40, c = [0, AZ]) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(x, c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)); });
const tube = (P, xa, xb, r, n) => poly(hull(yz(P, xa, r, n).concat(yz(P, xb, r, n))));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-48, -26, 0], [48, 36, 0], [48, -26, 0], [-48, 36, 0], [-48, -20, 66], [30, 0, AZ + RD], [HI + 4, 30, 58]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(-48, -26, 48, 36, 5, 1.8);
  put(solid(g), prism(P, front, cr, ci, 0, TOP));
  const [hr, hi] = rings(-48, -20, -24, 20, 5, 1.6);
  put(solid(g), prism(P, front, hr, hi, TOP, 66));
  mk("path", { class: "sil", d: tube(P, -24, X0, 3.2, 20) }, g);
  // the drum, its face, the lug holes, the hub and the arbor nut
  mk("path", { class: "sil", d: tube(P, X0, X1, RD, 56) }, g);
  mk("path", { class: "nf lo", d: poly(yz(P, X1, RD - 2.2, 56)) }, g);
  const groove = mk("path", { class: "nf hi" }, g);
  const lugs = [0, 1, 2, 3, 4].map(() => mk("path", { class: "nf" }, g));
  mk("path", { class: "sil", d: tube(P, X1, X1 + 3, 9, 32) }, g);
  mk("path", { class: "sil", d: tube(P, X1 + 3, X1 + 9, 5, 6) }, g);
  // the slide rail, then the carriage, the tool post and the bit
  const [sr, si] = rings(-22, 24, 40, 32, 1.5, 0.7);
  put(solid(g), prism(P, front, sr, si, TOP, TOP + 3));
  const tool = mk("g", {}, g);
  const carr = solid(tool), post = solid(tool), clampP = solid(tool), bit = solid(tool);
  bit.sil.classList.add("hi");
  const feed = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    if (Math.abs(feed.x - last) < 1e-3) return;
    last = feed.x;
    const x = feed.x, spin = x * 0.32;
    const ring = (x0, y0, x1, y1, r, b, z0, z1, s) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); };
    ring(x - 8, 22, x + 8, 34, 2, 0.8, TOP + 3, TOP + 11, carr);
    ring(x - 4, 25, x + 4, 32, 1.5, 0.6, TOP + 11, AZ + 1, post);
    ring(x - 5.5, 23.5, x + 5.5, 33, 1.5, 0.6, AZ + 1, AZ + 4, clampP);
    ring(x - 1.4, RD - 0.3, x + 1.4, 25, 0.5, 0.25, AZ - 2.2, AZ + 0.8, bit);
    const tc = Math.atan2(V[2], V[1]), seen = Array.from({ length: 33 }, (_, i) => tc - Math.PI / 2 + (Math.PI * i) / 32);
    groove.setAttribute("d", open(seen.map((t) => P(x, RD * Math.cos(t), AZ + RD * Math.sin(t)))));
    lugs.forEach((el, k) => {
      const t = spin + (k / 5) * Math.PI * 2;
      el.setAttribute("d", poly(yz(P, X1, 1.9, 14, [13.5 * Math.cos(t), AZ + 13.5 * Math.sin(t)])));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(feed, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    feed.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round((over - LO) * 4) + " mm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (q) => {
      const [x, y] = unproj(C, q[0], q[1], TOP);
      over = Math.abs(x) > 90 || Math.abs(y) > 90 ? null : clamp(x, LO, HI);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { feed.k = 100 * v; feed.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "brakelathe",
  means: "A bench brake lathe: the tool carriage feeds along the drum toward the pointer as the drum turns, read in millimetres.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[181, 179], [229, 227], [200, 200], null],
  mount,
});
