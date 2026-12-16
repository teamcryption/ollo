/**
 * Sett splitter: a cast bed with a post at its back, a granite sett on the
 * bed, and a long lever hinged on the post with the splitting blade hung
 * under it. The pointer's height drops the lever on a spring until the blade
 * meets the stone; the read-out gives the lever's angle. At rest the lever is
 * raised, bright. The slider is how far it may drop.
 *
 * The pattern: one part turned about its hinge (lever).
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid, rad,
} = HL;

const HX = -39, HZ = 46, L = 84, BD = 26, BL = 19, REST = 24, V = [0.612, 0.612, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** A rounded plate: corner o, in-plane edges a and b, thickness edge c. */
function slab(P, o, a, b, c, r = 2, ins = 1.2) {
  const la = Math.hypot(...a), lb = Math.hypot(...b), ua = a.map((x) => x / la), ub = b.map((x) => x / lb);
  const at = (ring, off) => ring.map((q) => P(...[0, 1, 2].map((j) => o[j] + ua[j] * q.u + ub[j] * q.v + off[j])));
  const rr = Math.min(r, la / 2, lb / 2), ring = rrect(0, 0, la, lb, rr, 4);
  const inner = rrect(ins, ins, la - ins, lb - ins, Math.max(0.3, rr - ins), 4);
  return { sil: poly(hull(at(ring, [0, 0, 0]).concat(at(ring, c)))), crease: poly(at(inner, dot3(c, V) > 0 ? c : [0, 0, 0])) };
}

function mount({ stage, svg, read }, value) {
  let drop = value, p = -1;
  const bag = disposer();
  const C = Cam(45, 0.5, 2.65);
  fit(C, [[-48, -18, 0], [34, 18, 0], [34, -18, 0], [-48, 18, 0], [HX + L * Math.cos(rad(REST)), 0, HZ + L * Math.sin(rad(REST)) + 5], [HX + L, 0, HZ]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, a, i, z0, z1)); };
  box(-48, -18, 34, 18, 6, 2, 0, 10);
  box(HX - 5, -6, HX + 5, 6, 2.5, 1, 10, HZ + 3);
  box(-23, -9, -4, 9, 1.5, 1, 10, 27);
  const blade = solid(g), lever = solid(g);
  lever.sil.classList.add("hi");

  const ph = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), bx = HX + BD * c, bz = HZ + BD * s;
    const [r0, r1] = rings(bx - 2.5, -9, bx + 2.5, 9, 1, 0.8);
    put(blade, prism(P, front, r0, r1, bz - BL, bz));
    put(lever, slab(P, [HX - 3 * c, -3.5, HZ - 3 * s], [L * c, 0, L * s], [0, 7, 0], [-s * 4.5, 0, c * 4.5], 3));
  }
  const B = register(stage, (dt) => { const m = stepS(ph, dt); draw(ph.x); return m; });
  bag.add(B.unregister);

  const y0 = P(HX + L, 0, HZ + 40)[1], y1 = P(HX + L, 0, 0)[1] + 30, cx = P(0, 0, 0)[0];
  function press(t) {
    p = t;
    ph.t = t < 0 ? REST : REST - REST * drop * t;
    read.textContent = t < 0 ? "rest" : Math.round(ph.t) + "°";
    B.wake();
  }
  press(-1);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => { if (Math.abs(sx - cx) > 150) press(-1); else press(clamp((sy - y0) / (y1 - y0), 0, 1)); },
    leave: () => press(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { drop = v; if (p >= 0) press(p); }, destroy: bag.dispose };
}

hairline({
  name: "settsplitter",
  means: "A sett splitter: the pointer's height drops the long lever on its post until the blade under it splits the stone.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.8, 1],
  tour: [[288, 90], [288, 123], [288, 240], null],
  mount,
});
