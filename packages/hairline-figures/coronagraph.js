/**
 * Coronagraph: a telescope tube on a fork mount over a round pier, with an
 * occulting disc held out in front of its aperture on a thin rod, the disc
 * that hides the sun so the corona shows. The pointer is the sun: the fork
 * and tube swivel on a spring to track it round the pier. At rest the tube
 * points off to the right, the occulting disc bright.
 * The slider is how quickly it tracks.
 *
 * The pattern: a continuous aim (spotlights' spring, on an angle); the hit is
 * on the ground plane, which never moves.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 64, EL = 24, BACK = 28, FRONT = 38, ROD = 56, RT = 8.5, REST = -30;
const W = [0.612, 0.612, 0.5];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };

/** A round rod from a to b, radius r0 to r1: its hull and the end that faces the camera. */
function rod(P, a, b, r0, r1 = r0, n = 28) {
  const d = nrm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const u = nrm(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, d);
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t), sn = Math.sin(t);
    return P(c[0] + r * (cs * u[0] + sn * v[0]), c[1] + r * (cs * u[1] + sn * v[1]), c[2] + r * (cs * u[2] + sn * v[2]));
  });
  const A = ring(a, r0), B = ring(b, r1), toCam = d[0] * W[0] + d[1] * W[1] + d[2] * W[2];
  return { sil: poly(hull(A.concat(B))), cap: poly(toCam > 0 ? B : A), toCam };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.15);
  const ext = [[-24, -24, 0], [24, 24, 0], [24, -24, 0], [-24, 24, 0]];
  for (let a = 0; a < 360; a += 30) { const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180); ext.push([60 * c, 60 * s, 96], [36 * c, 36 * s, 48]); }
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(24, 48), circ(22, 48), 0, 4));
  put(solid(g), prism(P, front, circ(9, 40), circ(7.6, 40), 4, 48));
  put(solid(g), prism(P, front, circ(13, 44), circ(11.4, 44), 48, 53));
  const part = (cls) => { const grp = mk("g", {}, g); return { grp, sil: mk("path", { class: cls }, grp), cap: mk("path", { class: "nf lo" }, grp) }; };
  const armA = part("sil"), armB = part("sil"), tube = part("sil"), stem = part("sil"), disc = part("sil hi");
  const az = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  const set2 = (p, r) => { p.sil.setAttribute("d", r.sil); p.cap.setAttribute("d", r.cap); };
  function draw() {
    const a = Math.round(az.x * 20) / 20;
    if (a === last) return;
    last = a;
    const t = (a * Math.PI) / 180, e = (EL * Math.PI) / 180;
    const d = [Math.cos(t) * Math.cos(e), Math.sin(t) * Math.cos(e), Math.sin(e)], q = [-Math.sin(t), Math.cos(t)];
    const at = (k) => [d[0] * k, d[1] * k, H + d[2] * k];
    const arms = [1, -1].map((s) => [s * (RT + 2) * q[0], s * (RT + 2) * q[1]]);
    set2(armA, rod(P, [arms[0][0], arms[0][1], 53], [arms[0][0], arms[0][1], H], 2.2));
    set2(armB, rod(P, [arms[1][0], arms[1][1], 53], [arms[1][0], arms[1][1], H], 2.2));
    const tr = rod(P, at(-BACK), at(FRONT), RT);
    set2(tube, tr);
    set2(stem, rod(P, at(FRONT), at(ROD), 0.9, 0.9, 10));
    set2(disc, rod(P, at(ROD - 1), at(ROD + 1), 5.5, 5.5, 32));
    const [far, near] = arms[0][0] + arms[0][1] < arms[1][0] + arms[1][1] ? [armA, armB] : [armB, armA];
    const mid = tr.toCam > 0 ? [tube, stem, disc] : [disc, stem, tube];
    for (const p of [far, ...mid, near]) g.append(p.grp);
  }

  const B = register(stage, (dt) => { const m = stepS(az, dt); draw(); return m; });
  bag.add(B.unregister);

  let on = false;
  function set(p) {
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r > 6) {
        on = r < 170;
        const to = on ? (Math.atan2(y, x) * 180) / Math.PI : REST;
        az.t = az.x + ((((to - az.x) % 360) + 540) % 360) - 180;
      }
    } else { on = false; az.t = az.x + ((((REST - az.x) % 360) + 540) % 360) - 180; }
    read.textContent = on ? `${Math.round(((az.t % 360) + 360) % 360)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: set, leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  set(null);
  draw();
  return {
    set: (v) => { az.k = 100 * v; az.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "coronagraph",
  means: "A coronagraph on a fork mount, an occulting disc held out before its tube: the tube swivels round the pier to track the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 200], [120, 220], [200, 90], null],
  mount,
});
