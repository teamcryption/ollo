/**
 * Oil ghani: a tapered wooden mortar with its pestle leaning in the mouth, a
 * long sweep beam pinned low on the mortar with a yoke at its far end, and a
 * rope from the pestle's head down to the beam. The pointer is where the
 * bullock walks: the beam sweeps round the mortar toward it on a spring, and
 * the pestle leans after it. At rest the beam points to the front left,
 * bright. The read-out is the turning speed for that walk. The slider is how
 * quickly the beam follows.
 *
 * The pattern: a continuous aim (spotlights) on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, proj, ringAt, run, seg, unproj, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const RF = 20, RT = 26, H = 42, BL = 100, REST = Math.PI * 0.56;

function tube(P, a, b, r0, r1, n = 20) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const ref = Math.abs(e[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [e[1] * ref[2] - e[2] * ref[1], e[2] * ref[0] - e[0] * ref[2], e[0] * ref[1] - e[1] * ref[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, r) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  });
  return poly(hull(ring(a, r0).concat(ring(b, r1))));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  const ext = [];
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ext.push([(BL + 10) * Math.cos(a), (BL + 10) * Math.sin(a), 22]); }
  fit(C, ext.concat([[0, 0, 96], [0, 0, 0]]), 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const arm = mk("g", {}, g);
  const rope = mk("path", { class: "nf lo" }, arm), beam = mk("path", { class: "sil" }, arm), yoke = mk("path", { class: "sil" }, arm);
  const mg = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(ringAt(P, circ(RF, 48), 0).concat(ringAt(P, circ(RT, 48), H)))) }, mg);
  mk("path", { class: "nf lo", d: open(ringAt(P, run(circ(RF + 2.2, 48), front), 8)) }, mg);
  mk("path", { class: "nf", d: poly(ringAt(P, circ(RT - 2.5, 48), H)) }, mg);
  const pestle = mk("path", { class: "sil" }, g), cap = mk("path", { class: "nf lo" }, g);
  const th = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const t = th.x;
    if (t === last) return;
    last = t;
    const c = Math.cos(t), s = Math.sin(t), px = -s, py = c;
    const b0 = [RF * c, RF * s, 14], b1 = [BL * c, BL * s, 22];
    beam.setAttribute("d", tube(P, b0, b1, 3.4, 3));
    yoke.setAttribute("d", tube(P, [b1[0] - 11 * px, b1[1] - 11 * py, 24], [b1[0] + 11 * px, b1[1] + 11 * py, 24], 2.2, 2.2));
    const top = [16 * c, 16 * s, 94];
    pestle.setAttribute("d", tube(P, [-5 * c, -5 * s, H - 3], top, 5, 4));
    cap.setAttribute("d", seg(P(10 * c, 10 * s, 80), P(10 * c + 3 * px, 10 * s + 3 * py, 80)));
    rope.setAttribute("d", seg(P(...top), P(62 * c, 62 * s, 20)));
    // the beam behind the mortar is painted before it, in front of it after
    if (c + s < -0.2) g.insertBefore(arm, mg); else g.appendChild(arm);
  }

  const B = register(stage, (dt) => { const m = stepS(th, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(target, rpm) {
    const t = target ?? REST;
    th.t = t + 2 * Math.PI * Math.round((th.t - t) / (2 * Math.PI));
    beam.classList.toggle("hi", true);
    read.textContent = rpm == null ? "rest" : rpm + " rpm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0), r = Math.hypot(x, y);
      if (r < 8 || r > BL + 45) return aim(null);
      aim(Math.atan2(y, x), Math.round(clamp(14 - r / 12, 4, 12)));
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  aim(null);
  return { set: (v) => { th.k = 100 * v; th.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "oilghani",
  means: "An oil ghani: the sweep beam swings round the mortar toward the pointer, and the pestle leans after it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[300, 200], [200, 240], [110, 200], null],
  mount,
});
