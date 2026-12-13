/**
 * Star trap: a square stage deck with an octagonal trap in it, closed by
 * eight wedge leaves hinged at the rim. The pointer pushes up from below:
 * nearer the middle the leaves burst further open, and the leaves on the
 * pointer's side open most. At rest the leaves lie a little sprung, unevenly,
 * one bright. The slider is how quickly they follow.
 *
 * The pattern: a continuous value per leaf on a spring, falling off with the
 * angle to the pointer; the hit is on the deck's plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 8, R = 46, MAX = 72, REST = [6, 2, 11, 3, 0, 8, 4, 14], FAV = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-66, -66, -10], [66, 66, -10], [66, -66, -10], [-66, 66, -10], [0, 0, R * 0.93 * Math.sin(rad(MAX)) + 2]], 200, 168);
  const P = proj(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-66, -66, 66, 66, 9, 2.2);
  put(solid(g), prism(P, facing(C), sr, si, -10, 0));
  const off = Math.PI / N;
  const corner = (i) => [R * Math.cos(off + (i / N) * Math.PI * 2), R * Math.sin(off + (i / N) * Math.PI * 2)];
  mk("path", { class: "nf lo", d: poly(Array.from({ length: N }, (_, i) => P(...corner(i), 0))) }, g);

  const leaves = Array.from({ length: N }, (_, i) => {
    const A = corner(i), Bp = corner(i + 1), M = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2];
    return { i, A, B: Bp, M, bm: Math.atan2(M[1], M[0]), h: Math.hypot(...M), sp: spring(REST[i], { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN };
  });
  for (const l of [...leaves].sort((p, q) => p.M[0] + p.M[1] - (q.M[0] + q.M[1]))) {
    l.back = mk("path", { class: "lo" }, g);
    l.el = mk("path", { class: "sil" }, g);
  }

  function draw(l) {
    if (Math.abs(l.sp.x - l.drawn) < 1e-3) return;
    l.drawn = l.sp.x;
    const t = rad(l.sp.x), k = 1 - Math.cos(t), z = l.h * Math.sin(t) * 0.93;
    const tri = (dz) => fillet([P(l.A[0], l.A[1], dz), P(l.B[0], l.B[1], dz), P(l.M[0] * k * 0.93 + l.M[0] * 0.07, l.M[1] * k * 0.93 + l.M[1] * 0.07, z + dz)], [1.5, 1.5, 1.5]);
    l.back.setAttribute("d", poly(tri(-1.6)));
    l.el.setAttribute("d", poly(tri(0)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const l of leaves) { if (stepS(l.sp, dt)) m = true; draw(l); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let top = null;
    for (const l of leaves) {
      if (over) {
        const f = clamp(1 - over.r / (R + 36), 0, 1), d = Math.cos(l.bm - over.b);
        l.sp.t = REST[l.i] + (MAX - REST[l.i]) * f * (0.55 + 0.45 * d);
        if (!top || l.sp.t > top.sp.t) top = l;
      } else l.sp.t = REST[l.i];
    }
    for (const l of leaves) l.el.classList.toggle("hi", over ? l === top : l.i === FAV);
    read.textContent = over ? Math.round(top.sp.t) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > R + 36 ? null : { r, b: Math.atan2(y, x) };
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const l of leaves) { l.sp.k = 100 * v; l.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "startrap",
  means: "A star trap in a stage deck: the pointer pushes up from below and the wedge leaves burst open around it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[202, 164], [180, 172], [222, 156], null],
  mount,
});
