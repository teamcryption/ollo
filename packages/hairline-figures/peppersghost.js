/**
 * Pepper's ghost: a small stage with a sheet of glass hinged on its floor and
 * a lit figure block hidden in the pit in front. The pointer, across the
 * stage, tilts the glass back; as it leans, the ghost of the figure rises
 * behind it, dashed, as a reflection is. The read-out gives the tilt in
 * degrees. At rest the glass leans a little and the hidden figure is bright.
 * The slider is how quickly the glass follows (a stiffer or softer spring).
 */
const {
  Cam, fit, poly, proj, prism, rings, rrect, fillet, unproj, clamp, lerp, rad, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HW = 34, ZS = 8, GH = 44, REST = 14, MAX = 58;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-48, -40, 0], [48, 40, 0], [0, -HW, ZS + GH], [0, HW, ZS + GH], [-GH * Math.sin(rad(MAX)), -HW, ZS], [-30, HW, ZS + 40]], 200, 166);
  const P = proj(C), all = () => true;
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-48, -40, 18, 40, 4, 1.6);
  put(solid(g), prism(P, all, br, bi, 0, ZS));
  const ghost = mk("path", { class: "nf dash" }, g);
  const pane = mk("path", { class: "nf sil" }, g);
  const edge = mk("path", { class: "nf lo" }, g);
  // the pit in front of the stage, and the hidden figure standing in it
  const [pr, pi] = rings(22, -26, 48, 26, 3, 1.2);
  put(solid(g), prism(P, all, pr, pi, 0, ZS - 2));
  const fig = solid(g);
  const [fr, fi] = rings(30, -7, 40, 7, 3, 1.2);
  put(fig, prism(P, all, fr, fi, ZS - 2, ZS + 16));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const th = sp.x;
    if (Math.abs(th - drawn) < 1e-3) return;
    drawn = th;
    const dx = -GH * Math.sin(rad(th)), dz = GH * Math.cos(rad(th));
    const quad = (o) => [P(o, -HW, ZS), P(o, HW, ZS), P(o + dx, HW, ZS + dz), P(o + dx, -HW, ZS + dz)];
    pane.setAttribute("d", poly(fillet(quad(0), [1.5, 1.5, 3, 3], 4)));
    edge.setAttribute("d", poly(fillet(quad(-1.6), [1.5, 1.5, 3, 3], 4)));
    // the ghost stands behind the glass and climbs as the glass leans back
    const lift = (ZS + 2) + 30 * (th / MAX), gx = -26;
    const ring = rrect(-7, lift, 7, lift + 18, 3, 4).map((q) => P(gx, q.u, q.v));
    ghost.setAttribute("d", poly(ring));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    sp.t = over === null ? REST : over;
    fig.sil.classList.toggle("hi", over === null);
    pane.classList.toggle("hi", over !== null);
    read.textContent = over === null ? "rest" : Math.round(over) + "°";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], ZS);
      over = Math.abs(y) > 60 || x < -80 || x > 70 ? null : lerp(4, MAX, clamp((40 - x) / 80, 0, 1));
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "peppersghost",
  means: "Pepper's ghost: the pointer tilts the glass on the stage back, and the dashed ghost of the hidden figure rises behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[165, 150], [208, 172], [280, 207], null],
  mount,
});
