/**
 * Berlese funnel: a soil-fauna extractor on a stand, a wide funnel with its
 * mesh over a collecting jar, and a lamp hood on an arm that slides down the
 * stand's post. The pointer is the heat: as it nears, the hood lowers over the
 * funnel, the nearer the lower, and the read-out gives the soil's warmth. At
 * rest the hood hangs high and the funnel's rim is bright.
 * The slider is how quickly the hood follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value on a spring, from the pointer's distance
 * on the funnel rim's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, open, poly, prism, proj, rings, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const RIM = 56, HT0 = 100, DROP = 20, R = 80;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-32, -24, 0], [24, 24, 0], [24, -24, 0], [-32, 24, 0], [-26, 0, 112], [0, 0, HT0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const cone = (el, foot, z0, top, z1, inner, zc) => {
    el.sil.setAttribute("d", poly(hull(ringAt(P, foot, z0).concat(ringAt(P, top, z1)))));
    el.cr.setAttribute("d", open(ringAt(P, run(inner, front), zc)));
  };
  // base plate, the post in the far corner, the jar
  const [br, bi] = rings(-32, -24, 24, 24, 6, 1.4);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const [pr, pi] = rings(-29, -3, -23, 3, 2.4, 0.8);
  put(solid(g), prism(P, front, pr, pi, 4, 112));
  put(solid(g), prism(P, front, circ(11, 40), circ(9.8, 40), 4, 24));
  // the funnel's clamp arm, then the funnel: a cone with an open rim and a mesh ring
  const [ar, ai] = rings(-26, -1.8, -18, 1.8, 1.2, 0.5);
  put(solid(g), prism(P, front, ar, ai, RIM - 7, RIM - 3));
  const fun = solid(g);
  cone(fun, circ(3, 20), 22, circ(24, 64), RIM, circ(3, 20), 22);
  fun.cr.setAttribute("d", "");
  const rim = mk("path", { class: "nf", d: poly(ringAt(P, circ(24, 64), RIM)) }, g);
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(22.4, 64), RIM)) }, g);
  mk("path", { class: "nf lo dash", d: poly(ringAt(P, circ(13, 48), RIM - 9)) }, g);
  // the hood's arm and the hood, moved together
  const harm = solid(g), hood = solid(g);
  const [hr, hi] = rings(-26, -1.8, 0, 1.8, 1.2, 0.5);

  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const zt = lerp(HT0, HT0 - DROP, t), zb = zt - 15;
    put(harm, prism(P, front, hr, hi, zt, zt + 3));
    cone(hood, circ(22, 64), zb, circ(7, 32), zt, circ(5.8, 32), zt);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    rim.classList.toggle("hi", !over);
    hood.sil.classList.toggle("hi", over);
    read.textContent = over ? Math.round(22 + sp.t * 23) + "°C" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], RIM), d = Math.hypot(x, y);
      over = d < R;
      sp.t = over ? clamp((R - d) / (R * 0.6), 0, 1) : 0;
      retarget();
    },
    leave: () => { over = false; sp.t = 0; retarget(); },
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
  name: "berlesefunnel",
  means: "A Berlese funnel on its stand: the lamp hood slides down over the funnel as the pointer nears, warming the soil.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 175], [206, 158], [250, 150], null],
  mount,
});
