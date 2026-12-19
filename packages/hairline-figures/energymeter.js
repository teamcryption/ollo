/**
 * Energy meter: a disc meter case with a terminal cover at its foot and the
 * aluminium disc turning under its collar on top. The nearer the pointer, the
 * faster the disc spins: the speed follows on a spring and falls to a floor at
 * the figure's edge. At rest the disc is still, its mark bright.
 * The slider is the meter's gain.
 *
 * The pattern: a continuous input (terrain's spring) driving an ambient turn.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 64, D = 44, H = 52, R = 18, CX = W / 2, CY = D / 2 - 2, REST_A = 0.7;
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.45);
  fit(C, [[0, 0, 0], [W, D + 14, 0], [W, 0, 0], [0, D + 14, 0], [0, 0, H + 8], [W, D, H + 8]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [cr, ci] = rings(0, 0, W, D, 5, 1.6);
  put(solid(g), prism(P, front, cr, ci, 0, H));
  // terminal cover at the foot, nearer than the case
  const [tr, ti] = rings(8, D - 2, W - 8, D + 12, 3, 1.2);
  put(solid(g), prism(P, front, tr, ti, 0, 14));
  // the collar, the disc and its spindle
  put(solid(g), prism(P, front, disc(CX, CY, R + 4, 48), disc(CX, CY, R + 2.6, 48), H, H + 2.5));
  const dsk = solid(g);
  put(dsk, prism(P, front, disc(CX, CY, R, 48), disc(CX, CY, R - 1.2, 48), H + 2.5, H + 4));
  const spoke = mk("path", { class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(CX, CY, 2.4, 16), null, H + 4, H + 7));
  const mark = mk("circle", { r: 2.6, class: "dot" }, g);

  const sp = spring(0);
  let ang = REST_A, last = NaN;
  function draw() {
    if (ang === last) return;
    last = ang;
    const z = H + 4, at = (a, r) => P(CX + r * Math.cos(a), CY + r * Math.sin(a), z);
    spoke.setAttribute("d", seg(at(ang + Math.PI, R - 4), at(ang, R - 4)) + seg(at(ang + Math.PI / 2, R - 4), at(ang - Math.PI / 2, R - 4)));
    const m = at(ang, R - 4);
    mark.setAttribute("cx", m[0]); mark.setAttribute("cy", m[1]);
  }
  const B = register(stage, (dt) => {
    const moving = stepS(sp, dt);
    if (sp.x > 0.002) ang += sp.x * dt * 9 * gain;
    draw();
    return moving || sp.x > 0.002;
  });
  bag.add(B.unregister);

  const c0 = P(CX, CY, H + 4);
  function set(near) {
    sp.t = near;
    dsk.sil.classList.toggle("hi", near > 0);
    read.textContent = near > 0 ? `${(near * 2.4 * gain).toFixed(1)} kWh` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const d = Math.hypot(p[0] - c0[0], p[1] - c0[1]);
      set(d > 190 ? 0 : clamp(1 - d / 150, 0.12, 1));
    },
    leave: () => set(0),
  }));
  bag.add(() => svg.replaceChildren());
  set(0);
  draw();
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "energymeter",
  means: "A disc energy meter: the aluminium disc on top spins faster as the pointer comes nearer.",
  rules: [3, 5, 7, 8],
  range: [0.5, 1, 2],
  tour: [[216, 105], [290, 160], [130, 220], null],
  mount,
});
