/**
 * Optical telegraph: a small tapered signal tower with a mast on its roof, and
 * on the mast a long crossbar, the regulator, with an indicator arm pivoting
 * at each end. The pointer sets the signal: its direction from the mast's
 * pivot tilts the regulator to one of four positions and its distance swings
 * the arms through seven, the regulator first and the arms just after. At
 * rest the regulator lies level, bright, its arms one up and one down. The
 * slider is the delay between the regulator and its arms.
 *
 * The pattern: a discrete choice (two 700ms tweens per signal); the hit is the
 * pointer's angle and distance from the pivot, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, ringAt, rings, rrect, run, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PIV = 76, R = 22, LI = 12, ROOF = 37, H = 34, F = 16, T = 12;
const EU = [Math.SQRT1_2, -Math.SQRT1_2]; // the semaphore's plane: screen-right and up
const D = Math.PI / 180, REST_R = 0, REST_K = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let step = 60 * value;
  const C = Cam(45, 0.5, 2.8);
  const W = (a, b) => [a * EU[0], a * EU[1], PIV + b];
  const ext = [[-F, -F, 0], [F, F, 0], [F, -F, 0], [-F, F, 0]];
  for (let i = 0; i < 16; i++) ext.push(W(36 * Math.cos(i * Math.PI / 8), 36 * Math.sin(i * Math.PI / 8)));
  fit(C, ext, 200, 164);
  const P = proj(C), front = facing(C);
  const Q = (a, b) => P(...W(a, b));
  const g = mk("g", {}, svg);

  // the tower: a tapered body, a door on its near face, the roof slab, the mast
  const foot = rrect(-F, -F, F, F, 3.5, 4), top = rrect(-T, -T, T, T, 2.5, 4), inner = rrect(1.2 - T, 1.2 - T, T - 1.2, T - 1.2, 1.6, 4);
  put(solid(g), { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, H)))), crease: open(ringAt(P, run(inner, front), H)) });
  const fx = (z) => F - ((F - T) * z) / H + 0.05;
  mk("path", { class: "nf lo", d: poly([P(fx(0), -3.5, 0), P(fx(13), -3.5, 13), P(fx(15), 0, 15), P(fx(13), 3.5, 13), P(fx(0), 3.5, 0)]) }, g);
  const [rr, ri] = rings(-T - 2, -T - 2, T + 2, T + 2, 2.5, 1.2);
  put(solid(g), prism(P, front, rr, ri, H, ROOF));
  const [mr] = rings(-1.6, -1.6, 1.6, 1.6, 1.6, 0.5);
  put(solid(g), prism(P, front, mr, null, ROOF, PIV + 2));

  // the regulator, then an arm at each end, then their pivots
  const reg = mk("path", { class: "sil" }, g), arms = [mk("path", { class: "sil" }, g), mk("path", { class: "sil" }, g)];
  const pins = [mk("path", { class: "dot off" }, g), mk("path", { class: "dot off" }, g), mk("path", { class: "dot m" }, g)];
  /** A plank in the plane from (a, b), at angle t, running from -back to len, w wide. */
  const plank = (a, b, t, back, len, w) => {
    const c = Math.cos(t), s = Math.sin(t), pa = -s * w / 2, pb = c * w / 2;
    const pts = [[-back, -1], [len, -1], [len, 1], [-back, 1]].map(([l, side]) => Q(a + c * l + pa * side, b + s * l + pb * side));
    return poly(fillet(pts, [0.9, 0.9, 0.9, 0.9]));
  };
  const dotAt = (el, p, r) => el.setAttribute("d", `M${p[0] - r},${p[1]}a${r},${r} 0 1 0 ${2 * r},0a${r},${r} 0 1 0 ${-2 * r},0`);
  const rot = tween(REST_R * 45 * D), phi = tween((-135 + 45 * REST_K) * D);
  let rT = REST_R * 45 * D, drawn = "", over = null;

  function draw(t, f) {
    const key = t.toFixed(4) + "," + f.toFixed(4);
    if (key === drawn) return;
    drawn = key;
    reg.setAttribute("d", plank(0, 0, t, R + 2, R + 2, 4));
    [1, -1].forEach((s, i) => {
      const a = s * R * Math.cos(t), b = s * R * Math.sin(t);
      arms[i].setAttribute("d", plank(a, b, t + (s < 0 ? Math.PI : 0) + f, 3, LI, 3.2));
      dotAt(pins[i], Q(a, b), 1.1);
    });
    dotAt(pins[2], Q(0, 0), 1.4);
  }

  const B = register(stage, (_dt, now) => {
    draw(tval(rot, now), tval(phi, now));
    return !tdone(rot, now) || !tdone(phi, now);
  });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    let r = REST_R, k = REST_K;
    if (over) {
      const pv = Q(0, 0), dx = over[0] - pv[0], dy = pv[1] - over[1];
      r = ((Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) % 4) + 4) % 4;
      k = clamp(Math.floor((Math.hypot(dx, dy) - 6) / 13), 0, 6);
    }
    const base = r * 45 * D;
    rT = base + Math.PI * Math.round((rT - base) / Math.PI);
    tset(rot, rT, now, 0);
    tset(phi, (-135 + 45 * k) * D, now, step);
    reg.classList.toggle("hi", !over);
    arms.forEach((a) => a.classList.toggle("hi", !!over));
    read.textContent = over ? "signal " + (r * 7 + k + 1) : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const pv = Q(0, 0);
      over = Math.hypot(p[0] - pv[0], p[1] - pv[1]) > 110 ? null : p;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { step = 60 * v; }, destroy: bag.dispose };
}

hairline({
  name: "opticaltelegraph",
  means: "An optical telegraph tower: the pointer's angle and reach set the regulator and its two arms to a signal.",
  rules: [1, 2, 4, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[141, 61], [101, 100], [290, 150], null],
  mount,
});
