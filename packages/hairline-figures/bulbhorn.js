/**
 * Bulb horn: a brass horn clamped to a length of handlebar, a rubber bulb at
 * its back and a flared bell at its front. The nearer the pointer comes to the
 * bulb, the harder the bulb is squeezed: it pinches flat on a spring and the
 * read-out gives the note's loudness. At rest the bulb is a little pressed and
 * the bell's mouth is bright. The slider is the strongest squeeze.
 *
 * The pattern: a continuous squeeze (spring) from the pointer's distance on
 * the horn's own height plane, which never moves.
 */
const {
  Cam, clamp, fit, hull, poly, proj, seg, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const HZ = 26, BX = -44, REST = 0.14;
const add = (a, b, k) => a.map((x, i) => x + b[i] * k);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
function ringW(c, d, r, n = 28, su = 1, sv = 1) {
  d = nrm(d);
  const u = nrm(cross(d, Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), v = cross(u, d);
  return Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return add(add(c, u, r * su * Math.cos(t)), v, r * sv * Math.sin(t)); });
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let gain = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-58, -14, HZ - 14], [49, 16, HZ + 16], [49, -16, HZ - 16], [-58, 14, HZ + 14], [-3, -30, HZ - 15], [-3, 30, HZ - 15]], 200, 166);
  const P = proj(C), g = mk("g", {}, svg), X = [1, 0, 0], Y = [0, 1, 0];
  const pr = (pts) => pts.map((q) => P(...q));
  const D = (...rs) => poly(hull(pr(rs.flat())));

  // the handlebar, under the clamp, and the bracket up to the band
  mk("path", { d: D(ringW([-3, -28, HZ - 12], Y, 3.5), ringW([-3, 28, HZ - 12], Y, 3.5)), class: "sil" }, g);
  mk("path", { d: poly(pr(ringW([-3, 28, HZ - 12], Y, 3.5))), class: "nf lo" }, g);
  mk("path", { d: D(ringW([-3, 0, HZ - 9], [0, 0, 1], 2.4, 16), ringW([-3, 0, HZ - 3], [0, 0, 1], 2.4, 16)), class: "" }, g);
  // the bulb, squeezed by the spring
  const bulb = mk("path", { class: "sil" }, g);
  mk("path", { d: D(ringW([-32, 0, HZ], X, 5.2), ringW([-25, 0, HZ], X, 5.2)), class: "sil" }, g);
  mk("path", { d: poly(pr(ringW([-25, 0, HZ], X, 3.6))), class: "nf lo" }, g);
  mk("path", { d: D(ringW([-25, 0, HZ], X, 3), ringW([18, 0, HZ], X, 3.2)), class: "sil" }, g);
  mk("path", { d: D(ringW([-7, 0, HZ], X, 4.6), ringW([0, 0, HZ], X, 4.6)), class: "sil" }, g);
  mk("path", { d: D(ringW([15, 0, HZ], X, 3.4), ringW([30, 0, HZ], X, 5.6), ringW([41, 0, HZ], X, 10), ringW([48, 0, HZ], X, 16, 40)), class: "sil" }, g);
  const mouth = mk("path", { d: poly(pr(ringW([48, 0, HZ], X, 16, 40))), class: "nf" }, g);
  mk("path", { d: poly(pr(ringW([47.6, 0, HZ], X, 12.6, 40))), class: "nf lo" }, g);

  const amt = spring(REST);
  let last = NaN, over = false;
  function draw() {
    const s = Math.round(amt.x * 400) / 400;
    if (s === last) return;
    last = s;
    const L = 13 * (1 + 0.3 * s), rs = [];
    for (let k = 0; k <= 10; k++) {
      const a = (k / 10) * Math.PI, r = 13.5 * Math.sin(a) * (k > 6 ? 0.85 + 0.15 * Math.sin(a) : 1);
      rs.push(ringW([BX + 13 - L - L * Math.cos(a), 0, HZ], X, Math.max(r, 0.4), 24, 1 - 0.62 * s, 1 - 0.28 * s));
    }
    bulb.setAttribute("d", D(...rs));
  }
  const B = register(stage, (dt) => { const m = stepS(amt, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget(p) {
    over = false;
    if (p) {
      const [x, y] = unproj(C, p[0], p[1], HZ), d = Math.hypot(x - BX, y);
      if (d < 130) { over = true; amt.t = clamp(REST + (1 - REST) * gain * clamp(1 - (d - 12) / 85, 0.1, 1), 0, 1); }
    }
    if (!over) amt.t = REST;
    bulb.classList.toggle("hi", over);
    mouth.classList.toggle("hi", !over);
    read.textContent = over ? `${Math.round(70 + 45 * amt.t)} dB` : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => retarget(p), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  draw();
  return { set: (v) => { gain = v; }, destroy: bag.dispose };
}

hairline({
  name: "bulbhorn",
  means: "A brass bulb horn on a handlebar: the rubber bulb squeezes flatter the nearer the pointer comes.",
  rules: [1, 3, 5, 8],
  range: [0.3, 0.8, 1],
  tour: [[127, 129], [210, 160], [310, 195], null],
  mount,
});
