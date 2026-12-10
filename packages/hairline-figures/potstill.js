/**
 * Pot still: an onion-bellied pot on a brick furnace with a firebox mouth,
 * a short neck, and a swan neck arching over to a worm tub. The pointer over
 * the pot is the fire: the nearer the middle, the hotter, and vapour fills
 * the swan neck dot by dot from the pot, on a spring. At rest the still is
 * warm, a few dots in, and the firebox mouth is bright; heated, the pot is.
 * The slider is the spring.
 *
 * The pattern: a continuous level (terrain's spring, on one value, shown as
 * a run of dots); the hit is on a fixed plane through the pot's middle.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PROF = [[14, 14], [18, 19], [26, 21.5], [34, 19.5], [42, 13], [47, 7]], TX = 64, TR = 13, TH = 34, K = 10, REST = 0.3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-21, -21, 0], [21, 21, 0], [TX + TR, TR, 0], [TX + TR, -TR, 0], [-21, 21, 0], [6, 0, 74]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the furnace, with its firebox mouth on the near face
  const fur = solid(g);
  put(fur, prism(P, front, ...rings(-20, -20, 20, 20, 4, 1.2), 0, 14));
  const mouth = mk("path", { class: "nf lo", d: poly(fillet([[-7, 2], [7, 2], [7, 8], [3, 11], [-3, 11], [-7, 8]], [0.5, 0.5, 2, 2, 2, 2], 4).map(([x, z]) => P(x, 20, z))) }, fur.g);
  // the pot: an onion of rings, a seam band, and its neck
  const pot = solid(g);
  pot.sil.setAttribute("d", poly(hull(PROF.flatMap(([z, r]) => ringAt(P, circ(r, 36), z)))));
  pot.cr.setAttribute("d", open(ringAt(P, run(circ(20.6, 36), front), 30)));
  put(solid(g), prism(P, front, circ(5, 20), circ(4.2, 20), 46, 54));
  // the worm tub, open at the top
  const tub = solid(g);
  const at = (r) => circ(r, 36).map((q) => ({ ...q, u: q.u + TX }));
  tub.sil.setAttribute("d", poly(hull(ringAt(P, at(TR), 0).concat(ringAt(P, at(TR), TH)))));
  tub.cr.setAttribute("d", poly(ringAt(P, at(TR - 1.2), TH)));
  // the swan neck: a tube along a curve, outlined on screen
  const bz = (t) => { const a = [0, 0, 54], c = [12, 0, 80], b = [TX - 4, 0, TH - 2]; return a.map((v, j) => (1 - t) ** 2 * v + 2 * (1 - t) * t * c[j] + t * t * b[j]); };
  const cl = Array.from({ length: 33 }, (_, i) => P(...bz(i / 32))), W = 2.6 * 2.3, side = (s) => cl.map((p, i) => {
    const q = cl[Math.min(i + 1, 32)], o = cl[Math.max(i - 1, 0)], dx = q[0] - o[0], dy = q[1] - o[1], n = Math.hypot(dx, dy);
    return [p[0] - (s * W * dy) / n, p[1] + (s * W * dx) / n];
  });
  mk("path", { class: "sil", d: poly(fillet(side(1).concat(side(-1).reverse()), Array(66).fill(0.6), 1)) }, g);
  const dots = Array.from({ length: K }, (_, i) => { const p = P(...bz(0.08 + (i / (K - 1)) * 0.84)); return mk("ellipse", { class: "dot off", cx: p[0], cy: p[1], rx: 2, ry: 2 }, g); });

  const h = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let lit = -1;
  function draw(v) {
    const n = Math.round(clamp(v, 0, 1) * K);
    if (n === lit) return;
    lit = n;
    dots.forEach((d, i) => d.setAttribute("class", i < n ? "dot m" : "dot off"));
  }
  const B = register(stage, (dt) => { const m = stepS(h, dt); draw(h.x); return m; });
  bag.add(B.unregister);

  function set(v) {
    const on = v !== null;
    h.t = on ? v : REST;
    pot.sil.classList.toggle("hi", on);
    mouth.setAttribute("class", on ? "nf lo" : "nf hi");
    read.textContent = on ? Math.round(20 + 80 * v) + " °C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { const [x, y] = unproj(C, sx, sy, 30), d = Math.hypot(x, y); set(d > 40 ? null : clamp(1.15 - d / 34, 0.1, 1)); },
    leave: () => set(null),
  }));
  set(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { h.k = 100 * v; h.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "potstill",
  means: "A pot still on its furnace: the pointer over the onion pot heats it, and vapour fills the swan neck dot by dot.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[161, 141], [140, 162], [178, 124], null],
  mount,
});
