/**
 * Cyr wheel: one big metal hoop standing on its edge on a round stage, the
 * way a performer leaves it. The pointer is where it falls: the hoop spins to
 * face it and leans toward it like a coin settling, more the farther out the
 * pointer is, clamped well short of falling. At rest it stands with a slight
 * lean, and the taped mark it stands on is bright. The read-out is the lean.
 * The slider is how far the hoop may lean.
 *
 * The pattern: a continuous aim (terrain's spring, on a heading and a lean);
 * the hit is on the stage's plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rad, unproj, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 50, T = 3.2, RS = 74, A0 = rad(68), L0 = rad(9), LMAX = rad(23);
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-RS, -RS, -7], [RS, RS, -7], [RS, -RS, -7], [-RS, RS, -7], [0, 0, 2 * R], [-30, -30, 2 * R - 8], [30, 30, 2 * R - 8]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RS, 72), circ(RS - 2, 72), -7, 0));
  const mark = flatDot(g, C, 2.4, "dot");
  place(mark, P(0, 0, 0));
  const back = mk("path", { class: "nf lo" }, g), hoop = mk("path", { class: "sil" }, g);
  const ah = spring(A0), lean = spring(L0);
  let lmax = LMAX * value, over = null, lastKey = "";

  /** The hoop's ring of radius r, its foot on the stage's centre, offset off along its axis. */
  function ring(r, off) {
    const a = ah.x, f = lean.x, n = [Math.cos(a), Math.sin(a)], h = [-n[1], n[0]];
    const up = [n[0] * Math.sin(f), n[1] * Math.sin(f), Math.cos(f)];
    const ax = [n[0] * Math.cos(f), n[1] * Math.cos(f), -Math.sin(f)];
    const pts = [];
    for (let i = 0; i < 72; i++) {
      const t = (i / 72) * Math.PI * 2, q = (j) => R * up[j] + r * (Math.cos(t) * [h[0], h[1], 0][j] + Math.sin(t) * up[j]) + off * ax[j];
      pts.push(P(q(0), q(1), q(2)));
    }
    return pts;
  }

  function draw() {
    const key = ah.x.toFixed(4) + "," + lean.x.toFixed(4);
    if (key === lastKey) return;
    lastKey = key;
    // the tube's far side peeks out behind the front ring
    const away = Math.cos(ah.x) + Math.sin(ah.x) > 0 ? -1 : 1;
    back.setAttribute("d", poly(ring(R, away * T)));
    hoop.setAttribute("d", poly(ring(R, 0)) + poly(ring(R - T, 0).reverse()));
  }

  const B = register(stage, (dt) => { const a = stepS(ah, dt), b = stepS(lean, dt); draw(); return a || b; });
  bag.add(B.unregister);

  function retarget() {
    if (over) {
      const [x, y] = over, d = Math.hypot(x, y);
      if (d > 4) ah.t = ah.t + wrap(Math.atan2(y, x) - ah.t);
      lean.t = clamp(d / RS, 0, 1) * lmax;
    } else { ah.t = ah.t + wrap(A0 - ah.t); lean.t = L0; }
    hoop.classList.toggle("hi", !!over);
    mark.setAttribute("class", over ? "dot off" : "dot");
    read.textContent = over ? Math.round((lean.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y), k = Math.min(1, RS / r);
      over = r > RS + 30 ? null : [x * k, y * k];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { lmax = LMAX * v; retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "cyrwheel",
  means: "A Cyr wheel standing on a stage: the hoop spins to face the pointer and leans toward it like a settling coin.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.3],
  tour: [[225, 253], [290, 170], [130, 200], null],
  mount,
});
