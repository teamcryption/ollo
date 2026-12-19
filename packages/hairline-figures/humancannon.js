/**
 * Human cannon: a big circus cannon, a tapered barrel with a flared muzzle
 * on a carriage between two spoked wheels, a trail resting on the ground.
 * The pointer elevates the barrel on a spring, higher the higher it is, and
 * the performer's capsule rises out of the muzzle as it climbs. At rest the
 * barrel lies low with the capsule just peeking and the fuse dot bright. The
 * slider is the barrel's highest elevation.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the hit reads
 * the pointer's height in the frame, which never moves.
 */
const {
  Cam, clamp, fit, hull, lerp, poly, prism, proj, rad, rings, seg, spring, stepS, facing,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PV = [-4, 0, 25], EL0 = 16, WR = 13, WY = 13, WX = -4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let emax = value;
  const C = Cam(45, 0.5, 3.5);
  // a ring across the barrel, `off` along it at elevation e
  const ring = (e, off, r, n = 28) => {
    const c = Math.cos(rad(e)), s = Math.sin(rad(e));
    return Array.from({ length: n }, (_, i) => {
      const t = (i / n) * Math.PI * 2, a = r * Math.cos(t), b = r * Math.sin(t);
      return [PV[0] + c * off - s * b, PV[1] + a, PV[2] + s * off + c * b];
    });
  };
  fit(C, [[-46, -WY, 0], [30, WY, 0], [-46, WY, 0], [30, -WY, 0], ...ring(EL0, 38, 9), ...ring(78, 54, 5), ...ring(78, -20, 9)], 200, 166);
  const P = proj(C), front = facing(C), pp = (pts) => pts.map((p) => P(...p));
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // a wheel in the x–z plane at y, spokes on the face at yf
  const wheel = (y, yf) => {
    const circ = (yy, r) => Array.from({ length: 36 }, (_, i) => { const t = (i / 36) * Math.PI * 2; return P(WX + r * Math.cos(t), yy, WR + r * Math.sin(t)); });
    const s = solid(g);
    s.sil.setAttribute("d", poly(hull(circ(y - 1.4, WR).concat(circ(y + 1.4, WR)))));
    let d = poly(circ(yf, WR - 2.4)) + poly(circ(yf, 2.6));
    for (let k = 0; k < 8; k++) { const t = (k / 8) * Math.PI * 2; d += seg(P(WX + 2.6 * Math.cos(t), yf, WR + 2.6 * Math.sin(t)), P(WX + (WR - 2.4) * Math.cos(t), yf, WR + (WR - 2.4) * Math.sin(t))); }
    s.cr.setAttribute("d", d);
  };

  box(-46, -4, -18, 4, 2, 0.8, 0, 6);
  wheel(-WY, -WY + 1.4);
  box(-20, -9, 10, 9, 4, 1.2, 5, 20);
  const barrel = solid(g), bore = mk("path", { class: "nf lo" }, barrel.g);
  const fuse = mk("circle", { class: "dot", r: 2.2 }, g);
  const capsule = solid(g);
  wheel(WY, WY + 1.4);

  const el = spring(EL0);
  let last = NaN;
  function draw() {
    const e = el.x;
    if (e === last) return;
    last = e;
    const lip = ring(e, 38, 9.2);
    barrel.sil.setAttribute("d", poly(hull(pp([...ring(e, -21, 4.5), ...ring(e, -16, 9.5), ...ring(e, 33, 7.6), ...ring(e, 34, 9.2), ...lip]))));
    barrel.cr.setAttribute("d", poly(pp(lip)) + poly(pp(ring(e, 33, 7.6))));
    bore.setAttribute("d", poly(pp(ring(e, 38, 6.4))));
    const ext = lerp(2.5, 17, clamp((e - EL0) / (75 - EL0), 0, 1));
    capsule.sil.setAttribute("d", poly(hull(pp([...ring(e, 38, 5), ...ring(e, 38 + ext - 3, 5), ...ring(e, 38 + ext, 2.6)]))));
    capsule.cr.setAttribute("d", poly(pp(ring(e, 38 + ext - 3, 4.2))));
    const f = P(...ring(e, -11, 10, 4)[1]);
    fuse.setAttribute("cx", f[0]); fuse.setAttribute("cy", f[1]);
  }
  const B = register(stage, (dt) => { const m = stepS(el, dt); draw(); return m; });
  bag.add(B.unregister);

  let act = null;
  function set(t) {
    act = t;
    el.t = t == null ? EL0 : lerp(EL0, emax, t);
    capsule.sil.classList.toggle("hi", t != null);
    fuse.setAttribute("class", t == null ? "dot" : "dot off");
    read.textContent = t == null ? "rest" : Math.round(el.t) + "°";
    B.wake();
  }
  // the hit: the pointer's height in the frame, which never moves; higher elevates further
  const base = P(...PV)[1];
  function hit([sx, sy]) {
    if (sx < 40 || sx > 360 || sy < 10 || sy > 310) return null;
    return clamp((base + 40 - sy) / 150, 0, 1);
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { emax = v; if (act != null) set(act); }, destroy: bag.dispose };
}

hairline({
  name: "humancannon",
  means: "A circus cannon on spoked wheels: the pointer elevates the barrel and the performer's capsule rises out of the muzzle.",
  rules: [1, 3, 5, 8],
  range: [45, 60, 75],
  tour: [[106, 201], [304, 191], [230, 60], null],
  mount,
});
