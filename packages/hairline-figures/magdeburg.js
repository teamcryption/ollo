/**
 * Magdeburg hemispheres: two bronze half-spheres meeting at a wide flange,
 * a ring handle on each pole, resting on a low plinth. The farther the
 * pointer is from the seam, the harder the pull: the two halves part along
 * their axis on a spring, showing the hollow rim. At rest they stand a hair
 * apart, the far flange bright. The slider is how far they can part.
 *
 * The pattern: a slight explode (rule 05) driven continuously; the hit is the
 * pointer's screen x against the seam's rest point, which never moves.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rrect,
  disposer, mk, pointer, put, register, solid, spring, stepS,
} = HL;

const R = 22, FL = 27, Z0 = 6, CZ = Z0 + FL, REST = 5, L = 74, ROT = Math.atan2(-0.6, 1);
const AX = Math.cos(ROT), AY = Math.sin(ROT);
// the plinth's footprint, turned to lie along the hemispheres' axis
const turn = (ring) => ring.map((q) => ({ u: q.u * AX - q.v * AY, v: q.u * AY + q.v * AX, nu: q.nu * AX - q.nv * AY, nv: q.nu * AY + q.nv * AX }));
const at = (a, w, z) => [a * AX - w * AY, a * AY + w * AX, z];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value, f = null;
  const C = Cam(45, 0.5, 1.75);
  const box = [at(-L, -22, 0), at(L, 22, 0), at(L, -22, 0), at(-L, 22, 0), at(-36, 0, CZ + FL), at(36, 0, CZ + FL)];
  fit(C, box, 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, turn(rrect(-L, -22, L, 22, 8, 4)), turn(rrect(-L + 2, -20, L - 2, 20, 6, 4)), 0, Z0));
  // a circle across the axis at axial place x, and a loop standing along it
  const yz = (x, r, n = 40) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...at(x, r * Math.cos(t), CZ + r * Math.sin(t))); });
  const xz = (x, r, n = 28) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return P(...at(x + r * Math.cos(t), 0, CZ + r * Math.sin(t))); });
  const half = (s) => ({ s, grp: mk("g", {}, g) });
  const far = half(-1), near = half(1);
  for (const h of [far, near]) {
    const mkP = (cls) => mk("path", { class: cls }, h.grp);
    if (h.s < 0) { h.loop = mkP("nf"); h.stem = mkP(""); h.dome = mkP("sil"); h.fl = mkP("sil hi"); h.rim = mkP("nf lo"); }
    else { h.fl = mkP("sil"); h.dome = mkP("sil"); h.stem = mkP(""); h.loop = mkP("nf"); }
  }

  function drawHalf(h, gap) {
    const s = h.s, xs = s * gap / 2, dome = [];
    for (let i = 0; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2) * 0.97; dome.push(...yz(xs + s * R * Math.sin(t), R * Math.cos(t), 36)); }
    h.dome.setAttribute("d", poly(hull(dome)));
    h.fl.setAttribute("d", poly(hull(yz(xs, FL).concat(yz(xs + s * 2.5, FL)))));
    if (h.rim) h.rim.setAttribute("d", poly(yz(xs, R - 1)));
    const pole = xs + s * R;
    h.stem.setAttribute("d", poly(hull(yz(pole - s, 3, 16).concat(yz(pole + s * 5, 3, 16)))));
    h.loop.setAttribute("d", poly(xz(pole + s * 11, 6.5)));
  }

  const sp = spring(REST);
  let last = NaN;
  function draw() {
    if (sp.x === last) return;
    last = sp.x;
    drawHalf(far, sp.x);
    drawHalf(near, sp.x);
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const cx = P(0, 0, CZ)[0], sc = box.map((q) => P(...q));
  const x0 = Math.min(...sc.map((q) => q[0])) - 20, x1 = Math.max(...sc.map((q) => q[0])) + 20;
  const y0 = Math.min(...sc.map((q) => q[1])) - 20, y1 = Math.max(...sc.map((q) => q[1])) + 20;
  function retarget() {
    const gap = f === null ? REST : REST + f * (reach - REST);
    sp.t = clamp(gap, REST, 34);
    read.textContent = f === null ? "rest" : `${Math.round(sp.t)} cm`;
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      f = sx < x0 || sx > x1 || sy < y0 || sy > y1 ? null : clamp(Math.abs(sx - cx) / 110, 0, 1);
      retarget();
    },
    leave: () => { f = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return { set: (v) => { reach = v; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "magdeburg",
  means: "Magdeburg hemispheres on a plinth: the farther the pointer from the seam, the wider the two halves pull apart.",
  rules: [1, 3, 5, 8],
  range: [16, 26, 34],
  tour: [[271, 161], [120, 170], [300, 190], null],
  mount,
});
