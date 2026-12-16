/**
 * Geode cracker: a snap cutter for geodes. The round stone sits in a cradle
 * on a base, a loop of chain wraps its middle, and the chain runs to the cam
 * of a long lever with a rubber grip. The pointer pulls the lever down: the
 * lower the lever, the tighter the loop, and near the bottom a crack opens
 * on the stone. At rest the lever is up and its grip is bright. The slider
 * is how far the lever may travel.
 *
 * The pattern: a continuous angle on a spring, read on the lever's vertical
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, hull, open, poly, prism, proj, ringAt, rrect, run, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** An oriented rounded box: centre c, unit axes ex ey ez, half sizes; the crease sits on the +ez face. */
function obox(P, c, ex, ey, ez, hx, hy, hz, r, b = 1) {
  const at = (rg, w) => rg.map((q) => P(...[0, 1, 2].map((j) => c[j] + ex[j] * q.u + ey[j] * q.v + ez[j] * w)));
  const ring = rrect(-hx, -hy, hx, hy, r), inner = rrect(-hx + b, -hy + b, hx - b, hy - b, Math.max(0.3, r - b));
  const keep = (q) => dot3([0, 1, 2].map((j) => ex[j] * q.nu + ey[j] * q.nv), V) > 0;
  return { sil: poly(hull(at(ring, -hz).concat(at(ring, hz)))), crease: open(at(run(inner, keep), hz)) };
}

const R = 17, GZ = 27, PIV = [40, 0, 16], LEN = 96, UP = 34, LINKS = 18;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let travel = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-26, -24, 0], [100, 24, 0], [100, -24, 0], [-26, 24, 0], [-20, 0, GZ + R], [PIV[0] + LEN * Math.cos(UP * Math.PI / 180), 0, PIV[2] + LEN * Math.sin(UP * Math.PI / 180) + 6], [PIV[0] + LEN, 0, 10]], 200, 168);
  const P = proj(C);
  const front = (q) => q.nu * Math.SQRT1_2 + q.nv * Math.SQRT1_2 >= -1e-6;
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-26, -24, 100, 24, 6, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 5));
  put(solid(g), prism(P, front, disc(0, 0, 13), disc(0, 0, 11.4), 5, 11));
  const back = mk("g", {}, g);
  const ball = [];
  for (let i = -6; i <= 6; i++) { const a = (i / 6) * (Math.PI / 2); ball.push(...ringAt(P, disc(0, 0, R * Math.cos(a), 40), GZ + R * Math.sin(a))); }
  mk("path", { d: poly(hull(ball)), class: "sil" }, g);
  // the crack: a zigzag down the stone's near face, drawn only when the loop is tight
  const crack = mk("path", { class: "nf lo" }, g);
  const crackPts = [0.75, 0.45, 0.15, -0.15, -0.45].map((s, i) => {
    const a = Math.asin(s), w = (i % 2 ? 0.22 : -0.12), n = [Math.cos(a) * Math.cos(Math.PI / 4 + w), Math.cos(a) * Math.sin(Math.PI / 4 + w), s];
    return P(n[0] * R, n[1] * R, GZ + n[2] * R);
  });
  const fwd = mk("g", {}, g);
  const links = Array.from({ length: LINKS }, () => mk("ellipse", { class: "nf" }, g));
  const tail = Array.from({ length: 6 }, () => mk("ellipse", { class: "nf" }, fwd));
  put(solid(g), prism(P, front, ...rings(33, -9, 47, 9, 3, 1.2), 5, 22));
  const lever = solid(g), grip = solid(g), cam = solid(g);
  const th = spring(UP);
  let last = NaN, chainHi = false;
  const rad = Math.PI / 180;

  function link(el, p, big) { el.setAttribute("cx", p[0].toFixed(2)); el.setAttribute("cy", p[1].toFixed(2)); el.setAttribute("rx", (big ? 3.8 : 3).toFixed(1)); el.setAttribute("ry", "2.3"); }
  function draw(t) {
    if (t === last) return;
    last = t;
    const lo = 4, tight = clamp((UP - t) / (UP - lo), 0, 1);
    const ex = [Math.cos(t * rad), 0, Math.sin(t * rad)], ez = [-Math.sin(t * rad), 0, Math.cos(t * rad)];
    const at = (s, w = 0) => [0, 1, 2].map((j) => PIV[j] + ex[j] * s + ez[j] * w);
    put(lever, obox(P, at(LEN / 2 - 6), ex, [0, 1, 0], ez, LEN / 2, 3.5, 2.6, 2.2, 1));
    put(grip, obox(P, at(LEN - 12), ex, [0, 1, 0], ez, 14, 5, 4.4, 3.6, 1.2));
    put(cam, obox(P, PIV, [1, 0, 0], [0, 0, 1], [0, 1, 0], 7, 7, 11, 6.5, 1.4));
    // the loop: loose it hangs wide and low, tight it hugs the stone's middle
    const r = R + 4.5 - 3.6 * tight, z = GZ - 4 + 4 * tight;
    links.forEach((el, i) => {
      const a = (i / LINKS) * Math.PI * 2, x = r * Math.cos(a), y = r * Math.sin(a), facingUs = x + y > 0;
      (facingUs ? fwd : back).appendChild(el);
      link(el, P(x, y, z - (x < 0 ? 2 * (1 - tight) : 0)), i % 2 === 0);
    });
    const a1 = at(-6, 0);
    tail.forEach((el, i) => { const s = (i + 1) / 7, q = [lerp3(r, a1[0], s), 0, lerp3(z, a1[2], s) - 3 * (1 - tight) * Math.sin(s * Math.PI)]; link(el, P(...q), i % 2 === 1); });
    crack.setAttribute("d", tight > 0.82 ? open(crackPts.slice(0, 1 + Math.round((tight - 0.82) / 0.18 * 4))) : "");
  }
  const lerp3 = (a, b, s) => a + (b - a) * s;

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(th.x); return m; });
  bag.add(B.unregister);

  function setAngle(a) {
    const on = a !== null;
    th.t = on ? a : UP;
    const hiChain = on;
    if (hiChain !== chainHi || a === null) { chainHi = hiChain; links.concat(tail).forEach((el) => el.classList.toggle("hi", hiChain)); }
    grip.sil.classList.toggle("hi", !on);
    read.textContent = on ? `${Math.round(UP - a)}°` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      // the pointer on the lever's plane, y = 0: solve the projection for x and z
      const [ux, uy] = unproj(C, sx, sy, 0), x = (ux - uy), zf = Math.sqrt(1 - C.k * C.k);
      const z = ((P(x, 0, 0)[1] - sy) / C.S) / zf;
      if (x < PIV[0] + 12 || x > PIV[0] + LEN + 30) return setAngle(null);
      const lo = UP - (UP - 4) * Math.min(1, travel);
      setAngle(clamp(Math.atan2(z - PIV[2], x - PIV[0]) / rad, lo, UP));
    },
    leave: () => setAngle(null),
  }));
  draw(UP);
  setAngle(null);
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { travel = v; }, destroy: bag.dispose };
}

hairline({
  name: "geodecracker",
  means: "A geode cracker: the pointer pulls the long lever down, the chain loop tightens round the stone, and a crack opens near the end.",
  rules: [1, 3, 4, 8],
  range: [0.4, 1, 1.2],
  tour: [[290, 140], [309, 185], [325, 225], null],
  mount,
});
