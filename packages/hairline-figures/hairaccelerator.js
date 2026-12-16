/**
 * Hair accelerator: a wheeled stand whose arm carries a ring of six heat
 * lamps, each pointing in at the centre. The pointer is where the ring should
 * face: it tilts toward it, more the farther out the pointer is, and orbits so
 * its first lamp turns to the pointer, on springs. At rest the ring leans a
 * little, the first lamp bright. The slider is the most the ring may tilt.
 *
 * The pattern: a continuous aim (spotlights), picked on a fixed plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ZC = 92, R = 34, RI = 28.5, PX = -44, NL = 6, REST = [0.26, -0.1], RPSI = 0.5;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lim = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[PX - 24, PX - 24, 0], [PX + 24, PX + 24, 0], [R + 6, R + 6, ZC - 12], [R + 4, -R - 4, ZC], [-R - 4, R + 4, ZC], [0, 0, ZC + 26], [0, 0, ZC - 26]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  for (let k = 0; k < 5; k++) {
    const a = ((20 + k * 72) * Math.PI) / 180, x = PX + 20 * Math.cos(a), y = PX + 20 * Math.sin(a);
    put(solid(g), prism(P, front, disc(x, y, 3, 16), disc(x, y, 1.9, 16), 0, 5));
  }
  put(solid(g), prism(P, front, disc(PX, PX, 23, 48), disc(PX, PX, 21, 48), 5, 9));
  /** A tube or can from a (radius ra) to b (radius rb). */
  function can(a, b, ra, rb) {
    const d = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = nrm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(d, u), pts = [];
    for (const [c, r] of [[a, ra], [b, rb]]) for (let i = 0; i < 16; i++) {
      const t = (i / 16) * Math.PI * 2;
      pts.push(P(c[0] + r * (Math.cos(t) * u[0] + Math.sin(t) * v[0]), c[1] + r * (Math.cos(t) * u[1] + Math.sin(t) * v[1]), c[2] + r * (Math.cos(t) * u[2] + Math.sin(t) * v[2])));
    }
    return poly(hull(pts));
  }
  mk("path", { class: "sil", d: can([PX, PX, 9], [PX, PX, ZC + 4], 2.4, 2.4) }, g);
  const arm = mk("path", { class: "sil" }, g), back = mk("path", {}, g), band = mk("path", { class: "sil" }, g);
  const lamps = Array.from({ length: NL }, (_, k) => ({ k, el: mk("path", { class: k === 0 ? "sil hi" : "sil" }, g) }));
  const tx = spring(REST[0]), ty = spring(REST[1]), psi = spring(RPSI);
  let last = "";

  function draw() {
    const key = tx.x.toFixed(4) + ty.x.toFixed(4) + psi.x.toFixed(4);
    if (key === last) return;
    last = key;
    const tau = Math.hypot(tx.x, ty.x), b = Math.atan2(ty.x, tx.x), ax = [-Math.sin(b), Math.cos(b), 0], ct = Math.cos(tau), st = Math.sin(tau);
    const rot = (v) => { const c = cross(ax, v), dd = ax[0] * v[0] + ax[1] * v[1]; return [0, 1, 2].map((j) => v[j] * ct + c[j] * st + ax[j] * dd * (1 - ct)); };
    const at = (r, t, h = 0) => { const q = rot([r * Math.cos(t), r * Math.sin(t), h]); return [q[0], q[1], ZC + q[2]]; };
    const loop = (r, h, rev) => { const s = Array.from({ length: 56 }, (_, i) => P(...at(r, (i / 56) * Math.PI * 2, h))); return poly(rev ? s.reverse() : s); };
    back.setAttribute("d", loop(R, -2.5) + loop(RI, -2.5, true));
    band.setAttribute("d", loop(R, 0) + loop(RI, 0, true));
    arm.setAttribute("d", can([PX, PX, ZC + 4], at(R + 1, (225 * Math.PI) / 180, -1), 2, 2));
    const ls = lamps.map((l) => {
      const t = psi.x + (l.k * 2 * Math.PI) / NL, p = at((R + RI) / 2, t, 2.5), q = at((R + RI) / 2 - 9, t, 4);
      l.el.setAttribute("d", can(p, q, 3, 4.6));
      return { l, dz: 0.61 * (p[0] + p[1]) + 0.5 * p[2] };
    });
    ls.sort((a, c) => a.dz - c.dz).forEach(({ l }) => g.append(l.el));
  }

  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt), c = stepS(psi, dt); draw(); return a || b || c; });
  bag.add(B.unregister);

  function aim(pt) {
    let t = [REST[0], REST[1]], deg = 0;
    if (pt) {
      const [x, y] = unproj(C, pt[0], pt[1], ZC), r = Math.hypot(x, y), be = Math.atan2(y, x);
      const tau = clamp(r * 0.012, 0.04, (lim * Math.PI) / 180);
      t = [tau * Math.cos(be), tau * Math.sin(be)];
      deg = Math.round((tau * 180) / Math.PI);
      psi.t += Math.atan2(Math.sin(be - psi.t), Math.cos(be - psi.t));
    } else psi.t += Math.atan2(Math.sin(RPSI - psi.t), Math.cos(RPSI - psi.t));
    tx.t = t[0]; ty.t = t[1];
    read.textContent = pt ? deg + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { lim = v; }, destroy: bag.dispose };
}

hairline({
  name: "hairaccelerator",
  means: "A hair accelerator: a ring of heat lamps on a wheeled stand that orbits and tilts to face the pointer.",
  rules: [1, 3, 5, 8],
  range: [15, 30, 40],
  tour: [[92, 116], [248, 139], [308, 116], null],
  mount,
});
