/**
 * Ekman grab: a box-corer for lake mud, a square body with two clamshell
 * jaws hinged under it, two top flaps and the messenger rod with its eye.
 * The pointer is the trip: as it nears, the spring-loaded jaws swing shut
 * under the box and the top flaps lift open, the nearer the further; the
 * read-out gives the gap left between the jaw tips. At rest the jaws hang
 * cocked open and the near jaw is bright.
 * The slider is how quickly the grab follows (a stiffer or softer spring).
 *
 * The pattern: one continuous value on a spring, from the pointer's distance
 * on the body top's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, fillet, hull, lerp, poly, prism, proj, rad, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 70, BOT = 30, J0 = 62, F0 = 2, F1 = 78, R = 80;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-36, -16, 6], [36, 16, 6], [-16, -16, TOP], [16, 16, TOP], [0, 0, 96], [-16, 16, 85], [16, -16, 85]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blob = (pts) => { const h = hull(pts.map((q) => P(...q))); return poly(fillet(h, h.map(() => 2.4))); };
  /** Rotates [x, z] about the hinge [hx, hz] by a, in the xz plane, turning sign sg. */
  const turn = (x, z, hx, hz, a, sg) => {
    const dx = x - hx, dz = z - hz, c = Math.cos(a), s = Math.sin(a);
    return [hx + dx * c - sg * dz * s, hz + sg * dx * s + dz * c];
  };
  const arc = [[0, BOT]];
  for (let i = 0; i <= 6; i++) { const a = rad(-15 * i); arc.push([16 * Math.cos(a), BOT + 16 * Math.sin(a)]); }
  const jawPts = (s, th) => {
    const out = [];
    for (const [x, z] of arc) { const [u, w] = turn(s * x, z, s * 16, BOT, th, s); out.push([u, -14, w], [u, 14, w]); }
    return out;
  };
  const flapPts = (s, ph) => {
    const out = [];
    for (const [x, z] of [[s * 16, TOP], [s * 16, TOP + 1.6], [s * 2.8, TOP], [s * 2.8, TOP + 1.6]]) {
      const [u, w] = turn(x, z, s * 16, TOP, ph, -s); out.push([u, -15, w], [u, 15, w]);
    }
    return out;
  };
  // far jaw, body, near jaw; far flap, rod and eye, near flap
  const jawF = mk("path", { class: "sil" }, g);
  const [br, bi] = rings(-16, -16, 16, 16, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, BOT, TOP));
  const [hr, hi] = rings(-17, -17, 17, 17, 3.4, 1.2);
  put(solid(g), prism(P, front, hr, hi, BOT + 18, BOT + 21));
  const jawN = mk("path", { class: "sil" }, g);
  const flapF = mk("path", { class: "sil" }, g);
  put(solid(g), prism(P, front, circ(2.2, 20), circ(1.4, 20), TOP, 90));
  put(solid(g), prism(P, front, circ(4.2, 28), circ(3, 28), 90, 96));
  const flapN = mk("path", { class: "sil" }, g);

  const sp = spring(0, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = false, gap = 0;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const th = rad(lerp(J0, 0, t)), ph = rad(lerp(F0, F1, t));
    jawF.setAttribute("d", blob(jawPts(-1, th)));
    jawN.setAttribute("d", blob(jawPts(1, th)));
    flapF.setAttribute("d", blob(flapPts(-1, ph)));
    flapN.setAttribute("d", blob(flapPts(1, ph)));
  }
  const tipGap = (t) => 2 * turn(0, BOT - 16, 16, BOT, rad(lerp(J0, 0, t)), 1)[0];
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    jawN.classList.toggle("hi", true);
    jawF.classList.toggle("hi", over);
    gap = Math.max(0, Math.round(tipGap(sp.t) * 0.35));
    read.textContent = over ? gap + " cm" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP), d = Math.hypot(x, y);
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
  name: "ekmangrab",
  means: "An Ekman grab: its spring-loaded jaws snap shut under the box and the top flaps lift open as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[150, 115], [200, 99], [250, 112], null],
  mount,
});
