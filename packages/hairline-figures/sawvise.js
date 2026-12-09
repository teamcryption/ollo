/**
 * Saw vise: a pair of long jaws on a pivot hub atop a post and foot, gripping
 * a saw blade whose teeth stand just above them, with the clamp handle on the
 * near jaw. The pointer sets the filing angle: as it moves back across the
 * vise, the jaws tilt away on their pivot, blade and all. At rest the jaws
 * lean a little and the teeth are bright. The slider is how quickly the jaws
 * follow (a stiffer or softer spring).
 *
 * The pattern: a continuous tilt (terrain's spring, on an angle); the hit is
 * on the plane at the jaws' height, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 44, L = 54, MAX = 30, REST = 10;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-L, -20, 0], [L, 20, 0], [-L, -18, PZ + 18], [L, 4, PZ + 22], [-L, 14, PZ + 6], [L, 14, PZ + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-22, -16, 22, 16, 4, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  put(solid(g), prism(P, front, circ(4.5, 24), circ(3.6, 24), 5, PZ - 5));
  const hub = Array.from({ length: 2 }, (_, j) => circ(3.6, 20).map((q) => P(j ? 10 : -10, q.u, PZ - 3 + q.v)));
  mk("path", { class: "sil", d: poly(hull(hub[0].concat(hub[1]))) }, g);
  const farJ = solid(g), blade = solid(g), teeth = mk("path", { class: "nf" }, g), nearJ = solid(g), handle = mk("path", { class: "sil" }, g);
  const sp = spring(rad(REST), { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const f = sp.x;
    if (Math.abs(f - drawn) < 1e-4) return;
    drawn = f;
    const c = Math.cos(f), s = Math.sin(f), W = (x, y, z) => P(x, y * c - z * s, PZ + y * s + z * c);
    const slab = (x0, x1, y0, y1, z0, z1, r) => {
      const ring = rrect(y0, z0, y1, z1, r, 3), pts = [];
      for (const x of [x0, x1]) for (const q of ring) pts.push(W(x, q.u, q.v));
      return poly(hull(pts));
    };
    farJ.sil.setAttribute("d", slab(-L, L, -5, -0.5, 0, 12, 1.6));
    blade.sil.setAttribute("d", slab(-L + 8, L - 4, -0.4, 0.4, 3, 18, 0.3));
    const tz = [];
    for (let x = -L + 8; x <= L - 4; x += 3) tz.push(W(x, 0, 18), W(x + 1.5, 0, 20));
    teeth.setAttribute("d", open(tz));
    nearJ.sil.setAttribute("d", slab(-L, L, 0.5, 5, 0, 12, 1.6));
    nearJ.cr.setAttribute("d", open([W(-L + 2, 4, 11), W(L - 2, 4, 11)]));
    const hc = Array.from({ length: 2 }, (_, j) => circ(1.6, 12).map((q) => W(24 + q.u, j ? 13 : 5, 6 + q.v)));
    handle.setAttribute("d", poly(hull(hc[0].concat(hc[1]))));
  }
  nearJ.cr.setAttribute("class", "nf lo");

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    sp.t = rad(over === null ? REST : over);
    farJ.sil.classList.toggle("hi", over !== null);
    nearJ.sil.classList.toggle("hi", over !== null);
    teeth.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], PZ + 6);
      over = Math.abs(x) > L + 20 || Math.abs(y) > 60 ? null : clamp((20 - y) / 50, 0, 1) * MAX;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "sawvise",
  means: "A saw vise: the long jaws holding the blade tilt on their pivot as the pointer moves back across them.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 150], [223, 111], [290, 100], null],
  mount,
});
