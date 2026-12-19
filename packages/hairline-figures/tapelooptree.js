/**
 * Tape loop tree: a stand on a base, a pole with a sliding guide arm, and a
 * tape loop running from a roller at the foot up over the arm's roller. The
 * pointer's height raises the arm on a spring; the slack run of tape bows out
 * when the arm is low and pulls straight as it rises. At rest the loop hangs
 * slack and the top roller is bright. The slider is how quickly it follows.
 *
 * The pattern: a continuous height (terrain's spring); the hit is a fixed
 * screen band, so the moving arm never lifts out from under the pointer.
 */
const {
  Cam, circ, clamp, fit, facing, hull, lerp, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XR = 26, RO = 6, ZL = 13, HMIN = 40, HMAX = 98, REST = 58, TOP = 106, LEN = 82;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-16, -14, 0], [36, 14, 0], [-16, 14, 0], [36, -14, 0], [0, 0, TOP], [XR + RO + 18, 0, 40], [XR + RO, 4, HMAX + RO]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-16, -14, 36, 14, 4, 1.5);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  put(solid(g), prism(P, front, circ(2.6, 24), null, 4, TOP));
  put(solid(g), prism(P, front, circ(4, 24), circ(3, 24), TOP, TOP + 2));
  const sleeve = solid(g), arm = solid(g);
  const [pr, pi] = rings(XR - 2, -8, XR + 2, -4, 1, 0.5);
  put(solid(g), prism(P, front, pr, pi, 4, ZL));
  const tape = mk("path", { class: "nf sil" }, g);
  const roller = (z) => {
    const ring = (y, r) => Array.from({ length: 28 }, (_, i) => {
      const t = (i / 28) * Math.PI * 2;
      return P(XR + r * Math.cos(t), y, z + r * Math.sin(t));
    });
    return { sil: poly(hull(ring(-4, RO).concat(ring(4, RO)))), crease: poly(ring(4, RO - 1.8)) };
  };
  put(solid(g), roller(ZL));
  const top = solid(g);
  top.sil.classList.add("hi");
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    const h = sp.x;
    if (Math.abs(h - drawn) < 0.01) return;
    drawn = h;
    const [sr, si] = rings(-4.5, -4.5, 4.5, 4.5, 2, 0.8);
    put(sleeve, prism(P, front, sr, si, h - 5, h + 5));
    const [ar, ai] = rings(0, -7.5, XR, -3.5, 1.2, 0.6);
    put(arm, prism(P, front, ar, ai, h - 2, h + 2));
    put(top, roller(h));
    const bow = clamp((LEN - (h - ZL)) * 0.42, 0, 18), pts = [];
    for (let i = 0; i <= 12; i++) { const a = Math.PI - (i / 12) * Math.PI; pts.push(P(XR + RO * Math.cos(a), 0, h + RO * Math.sin(a))); }
    for (let i = 1; i < 16; i++) { const s = i / 16; pts.push(P(XR + RO + bow * Math.sin(Math.PI * s), 0, lerp(h, ZL, s))); }
    for (let i = 0; i <= 12; i++) { const a = -(i / 12) * Math.PI; pts.push(P(XR + RO * Math.cos(a), 0, ZL + RO * Math.sin(a))); }
    tape.setAttribute("d", poly(pts));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const y0 = P(XR, 0, 0)[1], dz = y0 - P(XR, 0, 1)[1];
  const xL = P(-16, 14, 0)[0] - 10, xR = P(36, -14, 0)[0] + 40;
  let over = null;
  function retarget() {
    sp.t = over ?? REST;
    read.textContent = over === null ? "rest" : Math.round(over - ZL) + " cm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const z = (y0 - p[1]) / dz;
      over = p[0] > xL && p[0] < xR && z > -12 && z < TOP + 16 ? clamp(z, HMIN, HMAX) : null;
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
  name: "tapelooptree",
  means: "A tape loop tree: the pointer raises the guide arm and the slack loop pulls tight.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[227, 170], [227, 90], [227, 64], null],
  mount,
});
