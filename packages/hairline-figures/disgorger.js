/**
 * Disgorger: a disgorging machine, a base plate with a post and a pivot pin,
 * and a champagne bottle clamped on the pin, neck down. The pointer's height
 * sets the angle: the bottle tips up on the pivot toward the pointer, on a
 * spring, and once its neck rises past the level the crown cap pops off
 * along the neck. At rest the bottle hangs neck down, bright. The slider is
 * how far the cap flies.
 *
 * The pattern: one part on a continuous input (spring), hit on fixed bands.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rad, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PZ = 50, REST = 135, TMIN = 25, TMAX = 160, N = 28;
const PROF = [[-16, 5.4], [-15, 6], [4, 6], [6.5, 5], [9, 3], [11, 2.5], [20, 2.5], [20.4, 2.9], [22, 2.9]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let travel = value;
  const C = Cam(45, 0.5, 2.9);
  fit(C, [[-26, -22, 0], [26, 14, 0], [26, -22, 0], [-26, 14, 0], [22, 0, 99], [-8, 0, 67], [-8, 0, 30]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };
  box(-26, -22, 26, 14, 4, 1.5, 0, 6);
  box(-5, -17, 5, -9, 2, 0.8, 6, PZ + 5);
  const pin = [];
  for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * Math.PI; pin.push(P(3.4 * Math.cos(a), -9, PZ + 3.4 * Math.sin(a)), P(3.4 * Math.cos(a), -1, PZ + 3.4 * Math.sin(a))); }
  mk("path", { class: "sil", d: poly(hull(pin)) }, g);
  const btl = solid(g), cap = solid(g);
  btl.sil.classList.add("hi");

  // a ring of the bottle, w along its axis, in the plane y = 0 tipped by th from upright
  function ringOf(th, w, r, t0 = 0, t1 = 2 * Math.PI, closed = true) {
    const s = Math.sin(rad(th)), c = Math.cos(rad(th)), out = [];
    for (let i = 0; i < N + (closed ? 0 : 1); i++) {
      const t = t0 + (i / N) * (t1 - t0), q = r * Math.cos(t);
      out.push(P(s * w + q * c, r * Math.sin(t), PZ + c * w - q * s));
    }
    return out;
  }
  function arc(pts, i0, i1, want) {
    const n = pts.length, fwd = (want - i0 + n) % n <= (i1 - i0 + n) % n, out = [];
    for (let i = i0; ; i = (i + (fwd ? 1 : n - 1)) % n) { out.push(pts[i]); if (i === i1) break; }
    return out;
  }
  let last = NaN;
  function draw(th) {
    if (th === last) return;
    last = th;
    const rs = PROF.map(([w, r]) => ringOf(th, w, r));
    const p0 = ringOf(th, PROF[0][0], 0)[0], p1 = ringOf(th, 22, 0)[0];
    const l = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]) || 1, ax = (p1[0] - p0[0]) / l, ay = (p1[1] - p0[1]) / l;
    const dn = (p) => -p[0] * ay + p[1] * ax, da = (p) => p[0] * ax + p[1] * ay;
    const ix = (a, f, sg) => a.reduce((b, p, i) => (sg * f(p) > sg * f(a[b]) ? i : b), 0);
    const Lp = rs.map((a) => a[ix(a, dn, 1)]), Rp = rs.map((a) => a[ix(a, dn, -1)]);
    const f = rs[0], e = rs[rs.length - 1];
    const out = Lp.concat(arc(e, ix(e, dn, 1), ix(e, dn, -1), ix(e, da, 1)), Rp.reverse(), arc(f, ix(f, dn, -1), ix(f, dn, 1), ix(f, da, -1)));
    btl.sil.setAttribute("d", poly(out));
    const s = Math.sin(rad(th)), c = Math.cos(rad(th)), t0 = Math.atan2(0.612, 0.612 * c - 0.5 * s);
    btl.cr.setAttribute("d", open(ringOf(th, 11.5, 2.5, t0 - Math.PI / 2, t0 + Math.PI / 2, false)) + open(ringOf(th, 4, 6, t0 - Math.PI / 2, t0 + Math.PI / 2, false)));
    const pop = clamp((70 - th) / 45, 0, 1) * travel;
    const a = ringOf(th, 22 + pop, 3.1), b = ringOf(th, 24.8 + pop, 3.1);
    cap.sil.setAttribute("d", poly(hull(a.concat(b))));
    cap.cr.setAttribute("d", "");
    // the cap goes in front of the bottle while the neck points toward us
    if (0.612 * s + 0.5 * c > 0) btl.g.after(cap.g); else cap.g.after(btl.g);
  }

  const sp = spring(REST);
  const loop = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(loop.unregister);
  draw(REST);

  // the hit: fixed screen bands, the pointer's height sets the angle
  const yT = P(0, 0, PZ + 40)[1], yB = P(0, 0, PZ - 22)[1], yMin = P(22, 0, 99)[1] - 14, yMax = P(26, 14, 0)[1] + 12;
  const xL = P(-26, 14, 0)[0] - 10, xR = P(26, -22, 0)[0] + 10;
  function want([sx, sy]) {
    if (sx < xL || sx > xR || sy < yMin || sy > yMax) return null;
    return lerp(TMIN, TMAX, clamp((sy - yT) / (yB - yT), 0, 1));
  }
  function aim(th) {
    if (th === null) { sp.t = REST; read.textContent = "rest"; }
    else { sp.t = th; read.textContent = Math.round(90 - th) + "°"; }
    loop.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: (p) => aim(want(p)), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { travel = v; last = NaN; draw(sp.x); }, destroy: bag.dispose };
}

hairline({
  name: "disgorger",
  means: "A disgorging machine: the bottle tips up on its pivot toward the pointer, and past level the crown cap pops off the neck.",
  rules: [1, 3, 5, 6, 8],
  range: [8, 18, 26],
  tour: [[230, 50], [192, 133], [210, 270], null],
  mount,
});
