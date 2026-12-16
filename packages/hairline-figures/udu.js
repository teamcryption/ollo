/**
 * Udu drum: a round clay water-pot drum with a short neck and flared lip on
 * top and a second mouth, a collared side hole, low on its belly. The pointer
 * is how hard the pot is struck: across it from left to right the side hole
 * swells open and its collar pushes out, and the pitch rises with it. At rest
 * the side hole sits half open and the top lip is bright. The slider is how
 * quickly the hole follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value on a spring; the hit is the pointer's screen
 * x over the pot's rest box, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, run, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PROF = [[0, 9], [3, 17], [8, 23.5], [15, 27], [23, 26.5], [31, 22.5], [38, 16], [43, 9]];
const HA = rad(82), HZ = 18, REST = 0.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 3.15);
  fit(C, [[-27, -27, 0], [27, 27, 0], [27, -27, 0], [-27, 27, 0], [0, 0, 58], [0, 36, HZ]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const body = solid(g), ring = circ(1, 48);
  const scaled = (r) => ring.map((q) => ({ ...q, u: q.u * r, v: q.v * r }));
  body.sil.setAttribute("d", poly(hull([].concat(...PROF.map(([z, r]) => ringAt(P, scaled(r), z))))));
  body.cr.setAttribute("d", open(ringAt(P, run(scaled(14.6), front), 39)));
  const neck = solid(g);
  neck.sil.setAttribute("d", poly(hull(ringAt(P, scaled(7), 42).concat(ringAt(P, scaled(7.4), 53), ringAt(P, scaled(9.6), 57)))));
  neck.cr.setAttribute("d", poly(ringAt(P, scaled(8.2), 57)));
  // the side hole: a collar standing out of the belly along its normal
  const n = [Math.cos(HA), Math.sin(HA), 0], u = [-Math.sin(HA), Math.cos(HA), 0];
  const R0 = 26.6;
  const disk = (off, r) => Array.from({ length: 28 }, (_, i) => {
    const t = (i / 28) * Math.PI * 2, a = r * Math.cos(t), b = r * Math.sin(t), o = R0 + off;
    return P(o * n[0] + a * u[0], o * n[1] + a * u[1], HZ + b);
  });
  const collar = solid(g), mouth = mk("path", { class: "nf lo" }, collar.g);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN, over = false;
  function draw() {
    const w = clamp(sp.x, 0, 1);
    if (Math.abs(w - last) < 1e-4) return;
    last = w;
    const rh = lerp(4.5, 8, w), L = lerp(1.5, 6, w);
    collar.sil.setAttribute("d", poly(hull(disk(-2, rh + 1.6).concat(disk(L, rh + 1.6)))));
    collar.cr.setAttribute("d", poly(disk(L, rh + 1.6)));
    mouth.setAttribute("d", poly(disk(L, rh)));
    read.textContent = over ? Math.round(lerp(90, 170, clamp(sp.t, 0, 1))) + " Hz" : "rest";
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const x0 = P(-27, 27, 0)[0], x1 = P(27, -27, 0)[0];
  function retarget(p) {
    over = !!p && p[0] > x0 - 15 && p[0] < x1 + 15 && p[1] > 20 && p[1] < 300;
    sp.t = over ? clamp((p[0] - x0) / (x1 - x0), 0, 1) : REST;
    neck.sil.classList.toggle("hi", !over);
    collar.sil.classList.toggle("hi", over);
    last = NaN; draw();
    B.wake();
  }
  bag.add(pointer(stage, { move: retarget, leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "udu",
  means: "An udu clay drum: struck harder as the pointer crosses it, its collared side hole swells open and the pitch rises.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[144, 192], [250, 180], [200, 110], null],
  mount,
});
