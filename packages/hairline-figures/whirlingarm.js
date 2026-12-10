/**
 * Whirling arm: an early test rig, a pillar on a round foot with a long arm
 * on its hub, a test wing at the far tip and a counterweight at the short
 * end. The pointer is where the arm swings to: it turns on a spring to point
 * the wing at it, and the farther out the pointer, the faster the set speed.
 * At rest the arm lies askew, the wing bright. The slider is the spring.
 *
 * The pattern: a continuous aim (officechairs' turned rings); the hit is on
 * the ground plane, which never moves; the far end is painted first.
 */
const {
  Cam, circ, clamp, fit, facing, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZA = 44, RA = 74, REST = -0.55;
const turn = (ring, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: q.u * c - q.v * s, v: q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.4);
  const ext = [];
  for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ext.push([RA * Math.cos(a), RA * Math.sin(a), ZA + 4], [18 * Math.cos(a), 18 * Math.sin(a), 0]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const pillar = mk("g", {}, g);
  put(solid(pillar), prism(P, front, circ(18, 56), circ(16.6, 56), 0, 4));
  put(solid(pillar), prism(P, front, circ(4.5, 28), circ(3.6, 28), 4, ZA - 4));
  put(solid(pillar), prism(P, front, circ(7.5, 32), circ(6.3, 32), ZA - 4, ZA));
  const armG = mk("g", {}, g), wingG = mk("g", {}, g), wtG = mk("g", {}, g);
  const arm = solid(armG), wing = solid(wingG), wt = solid(wtG);
  wing.sil.classList.add("hi");
  const ARM = rings(-26, -1.6, RA - 12, 1.6, 1.2, 0.5), WING = rings(RA - 22, -7, RA, 7, 2.5, 1), WT = rings(-31, -5, -21, 5, 2, 0.8);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null, flip = null;

  function draw() {
    const a = sp.x;
    if (Math.abs(a - drawn) < 1e-4) return;
    drawn = a;
    put(arm, prism(P, front, turn(ARM[0], a), turn(ARM[1], a), ZA, ZA + 2.4));
    put(wing, prism(P, front, turn(WING[0], a), turn(WING[1], a), ZA - 0.5, ZA + 1.5));
    put(wt, prism(P, front, turn(WT[0], a), turn(WT[1], a), ZA - 5, ZA + 5));
    // the wing's end is nearer the viewer when it points to +x +y
    const wingNear = Math.cos(a) + Math.sin(a) > 0;
    if (wingNear !== flip) {
      flip = wingNear;
      if (wingNear) { g.prepend(wtG); g.append(armG, wingG); } else { g.prepend(wingG); g.append(armG, wtG); }
    }
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    if (over) sp.t = sp.t + wrap(Math.atan2(over[1], over[0]) - sp.t);
    else sp.t = sp.t + wrap(REST - sp.t);
    read.textContent = over ? Math.round(20 + 100 * clamp(Math.hypot(...over) / RA, 0, 1)) + " rpm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      over = r > RA + 30 || r < 8 ? null : [x, y];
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
  name: "whirlingarm",
  means: "A whirling arm test rig: the long arm swings its test wing toward the pointer; farther out sets a faster spin.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[336, 248], [200, 163], [64, 248], null],
  mount,
});
