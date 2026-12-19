/**
 * Paint spray booth: a tall rounded booth with an exhaust stack on its roof,
 * filter slats down its side, and a pair of doors across its front opening.
 * The pointer is the car coming in: each door folds open on its hinge by how
 * near the pointer is to it, so the nearer door swings wider. At rest one
 * door stands ajar, bright. The slider is how far the doors may open.
 *
 * The pattern: a continuous gesture (spotlights' spring, on two hinges); the
 * hit is on the ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, fillet, poly, prism, proj, rings, rrect, seg, unproj, spring, stepS, rad,
  disposer, mk, pointer, put, register, solid,
} = HL;

const X0 = -40, X1 = 40, Y0 = -50, Y1 = 50, H = 80, OY = 34, OZ0 = 3, OZ1 = 68, W = 34;
const REST = [24, 6];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let maxA = 100 * value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[X0, Y0, 0], [X1 + W, Y1, 0], [X1 + W, Y0, 0], [X0, Y1, 0], [X0, Y0, H + 16], [X1, Y1, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(-26, -10, -8, 10, 4, 1.2);
  const [br, bi] = rings(X0, Y0, X1, Y1, 7, 2);
  put(solid(g), prism(P, front, br, bi, 0, H));
  put(solid(g), prism(P, front, sr, si, H, H + 16));
  // the opening on the front face, and filter slats on the side face
  mk("path", { class: "nf lo", d: poly(rrect(-OY, OZ0, OY, OZ1, 3, 4).map((q) => P(X1, q.u, q.v))) }, g);
  mk("path", { class: "nf lo", d: [24, 32, 40, 48, 56].map((z) => seg(P(X0 + 14, Y1, z), P(X1 - 14, Y1, z))).join("") }, g);
  const doors = [{ hy: -OY, s: 1 }, { hy: OY, s: -1 }].map((d, k) => ({
    ...d, k, grp: mk("g", {}, g), sp: spring(REST[k]), last: NaN,
  }));
  doors.forEach((d) => { d.sil = mk("path", { class: "sil" }, d.grp); d.cr = mk("path", { class: "nf lo" }, d.grp); });

  function draw(d) {
    const a = d.sp.x;
    if (a === d.last) return;
    d.last = a;
    const f = rad(a), tx = X1 + W * Math.sin(f), ty = d.hy + d.s * W * Math.cos(f);
    const q = [[X1, d.hy, OZ0], [tx, ty, OZ0], [tx, ty, OZ1], [X1, d.hy, OZ1]].map((p) => P(...p));
    d.sil.setAttribute("d", poly(fillet(q, [1.5, 1.5, 1.5, 1.5], 3)));
    const at = (t, z) => P(X1 + W * t * Math.sin(f), d.hy + d.s * W * t * Math.cos(f), z);
    d.cr.setAttribute("d", seg(at(0.86, 32), at(0.86, 42)) + poly([at(0.2, 44), at(0.72, 44), at(0.72, 62), at(0.2, 62)]));
  }

  const B = register(stage, (dt) => {
    let m = false;
    doors.forEach((d) => { if (stepS(d.sp, dt)) m = true; draw(d); });
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let w = null;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0);
      if (x > X0 - 10 && x < X1 + 90 && Math.abs(y) < Y1 + 40) w = [x, y];
    }
    const t = doors.map((d, k) => {
      if (!w) return REST[k];
      const dist = Math.hypot(w[0] - (X1 + 10), w[1] - d.hy * 0.5);
      return clamp(maxA * (1 - dist / 140), 8, maxA);
    });
    doors.forEach((d, k) => { d.sp.t = t[k]; });
    const top = t[0] >= t[1] ? 0 : 1;
    doors.forEach((d, k) => d.sil.classList.toggle("hi", k === top));
    read.textContent = w ? Math.round(t[top]) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  return { set: (v) => { maxA = 100 * v; }, destroy: bag.dispose };
}

hairline({
  name: "sprayboot",
  means: "A paint spray booth: its two front doors fold open on their hinges toward the pointer, the nearer door swinging wider.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.1],
  tour: [[274, 255], [200, 280], [300, 200], null],
  mount,
});
