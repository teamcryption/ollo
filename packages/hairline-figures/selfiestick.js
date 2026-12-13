/**
 * Selfie stick: a foam grip with a shutter button, standing on its three
 * fold-out tripod legs, a telescoping pole of four nested tubes, and a phone
 * clamp on top, its two jaws open. The pointer is how high the shot goes: the
 * tubes slide out, or back in, on a spring until the clamp sits nearest it,
 * the nearer tubes first. At rest the pole is half out and the button is
 * bright.
 * The slider is how quickly the pole follows (a stiffer or softer spring).
 *
 * The pattern: a continuous value (one spring on the extension); the hit
 * reads a fixed table of pole heights, never the pose on screen.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, spring, stepS,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const V = [0.612, 0.612, 0.5], G0 = 7, G1 = 27, SEG = 17, EX = 14, RADS = [2.5, 2.05, 1.65, 1.25], EMIN = 0.12, REST = 0.5;
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((x) => x / n); };
function tube(P, a, b, r, n = 12) {
  const d = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
  const u = unit(cross(d, Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1])), v = cross(u, d);
  const ring = (c) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  const ra = ring(a), rb = ring(b), dv = d[0] * V[0] + d[1] * V[1] + d[2] * V[2];
  return { sil: poly(hull(ra.concat(rb))), crease: poly(dv > 0 ? rb : ra) };
}
const topOf = (e) => G1 + 4 * EX * e;
const disc = (r, n = 24) => circ(r, n);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-24, -24, 0], [24, 24, 0], [0, -18, topOf(1) + 16], [0, 18, topOf(1) + 16], [0, 24, 0], [0, -24, 0], [24, -24, 0], [-24, 24, 0]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const LEGS = [200, 80, 320].map((d) => (d * Math.PI) / 180), legEnd = (a) => [24 * Math.cos(a), 24 * Math.sin(a), 0];
  put(solid(g), tube(P, [0, 0, G0 + 1], legEnd(LEGS[0]), 1.2));
  const segs = RADS.map(() => solid(g)).reverse();
  put(solid(g), prism(P, front, disc(3.4), disc(2.8), G0, G1 - 3));
  put(solid(g), prism(P, front, disc(3.9), disc(3.3), G1 - 3, G1));
  const btn = flatDot(g, C, 1.1, "dot");
  place(btn, P(2.6, 2.6, G1 - 8));
  for (const a of LEGS.slice(1)) put(solid(g), tube(P, [0, 0, G0 + 1], legEnd(a), 1.2));
  const head = mk("g", {}, g);
  const jawFar = solid(head), clampBar = solid(head), jawNear = solid(head), knob = solid(head);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;

  function draw() {
    if (Math.abs(sp.x - drawn) < 1e-4) return;
    drawn = sp.x;
    const e = sp.x;
    // tube k slides out of tube k - 1; the innermost (k = 3) carries the clamp
    for (let k = 0; k < 4; k++) {
      const top = G1 + (k + 1) * EX * e + 1;
      put(segs[3 - k], prism(P, front, disc(RADS[k]), disc(RADS[k] - 0.45), Math.max(G0 + 1, top - SEG), top));
    }
    const t = topOf(e) + 1, ring = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
    put(knob, ring(-2.2, -2.2, 2.2, 2.2, 2, 0.6, t, t + 3));
    put(jawFar, ring(-2.4, -17.5, 2.4, -14, 1.2, 0.5, t + 3, t + 16));
    put(clampBar, ring(-2.4, -17.5, 2.4, 17.5, 1.6, 0.6, t + 3, t + 7));
    put(jawNear, ring(-2.4, 14, 2.4, 17.5, 1.2, 0.5, t + 3, t + 16));
    knob.g.after(clampBar.g);
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  const px = P(0, 0, 0)[0];
  function retarget(p) {
    let best = null, bd = Infinity;
    if (p && Math.abs(p[0] - px) < 80) for (let i = 0; i <= 40; i++) {
      const e = EMIN + ((1 - EMIN) * i) / 40, dd = Math.abs(P(0, 0, topOf(e) + 10)[1] - p[1]);
      if (dd < bd) { bd = dd; best = e; }
    }
    const on = best !== null && bd < 60;
    sp.t = on ? clamp(best, EMIN, 1) : REST;
    for (const s of [clampBar, jawFar, jawNear]) s.sil.classList.toggle("hi", on);
    btn.setAttribute("class", on ? "dot off" : "dot");
    read.textContent = on ? Math.round((topOf(sp.t) + 16) * 0.9) + " cm" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "selfiestick",
  means: "A selfie stick on its tripod legs: the tubes slide out, or back in, until the phone clamp sits nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 60], [200, 163], [200, 110], null],
  mount,
});
