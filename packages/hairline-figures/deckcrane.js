/**
 * Deck crane: a ship's crane on a round pedestal standing on a patch of deck,
 * a slewing house on its ring, a tapered jib from the house's front and a
 * hook block on its rope. The pointer on the deck is where the load should
 * go: the house slews to face it and the jib luffs, steep for a near spot,
 * low for a far one. At rest the jib is topped up over the port quarter and
 * the hook block is bright. The slider is the jib's length.
 *
 * The pattern: one part turning to face the pointer (aim); the hit is on the
 * deck's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, open, poly, prism, proj, rad, rings, spring, stepS, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const HZ = 44, REST_A = 200, REST_E = 62, ROPE = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  const ext = [[-34, -34, 0], [34, 34, 0], [34, -34, 0], [-34, 34, 0]];
  for (let a = 0; a < 360; a += 30) for (const e of [18, 70]) { const h = 10 + 72 * Math.cos(rad(e)); ext.push([h * Math.cos(rad(a)), h * Math.sin(rad(a)), HZ + 8 + 72 * Math.sin(rad(e))]); }
  fit(C, ext, 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(34, 56), circ(32.4, 56), 0, 3));
  put(solid(g), prism(P, front, circ(8, 32), circ(6.6, 32), 3, 38));
  put(solid(g), prism(P, front, circ(11, 36), circ(9.6, 36), 38, 41));
  const house = solid(g), jibG = mk("g", {}, g), jib = mk("path", { class: "sil" }, jibG), jcr = mk("path", { class: "nf lo" }, jibG);
  const rope = mk("path", { class: "dash nf" }, g), hook = solid(g);
  const sa = spring(REST_A), se = spring(REST_E), sl = spring(value);
  let last = "";

  /** A tapered round bar from a to b, radius r0 to r1. */
  function tube(a, b, r0, r1) {
    const d = [0, 1, 2].map((j) => b[j] - a[j]), n = Math.hypot(...d), e = d.map((x) => x / n);
    let s = [e[1], -e[0], 0]; const sn = Math.hypot(...s) || 1; s = s.map((x) => x / sn);
    const w = [s[1] * e[2] - s[2] * e[1], s[2] * e[0] - s[0] * e[2], s[0] * e[1] - s[1] * e[0]];
    const ring = (c, r) => Array.from({ length: 20 }, (_, i) => { const t = (i / 20) * Math.PI * 2; return P(...[0, 1, 2].map((j) => c[j] + r * (Math.cos(t) * s[j] + Math.sin(t) * w[j]))); });
    const q = (c, r) => P(...[0, 1, 2].map((j) => c[j] + 0.6 * r * w[j]));
    return [poly(hull(ring(a, r0).concat(ring(b, r1)))), open([q(a, r0), q(b, r1)])];
  }
  function draw() {
    const key = [sa.x, se.x, sl.x].map((v) => v.toFixed(2)).join();
    if (key === last) return;
    last = key;
    const a = rad(sa.x), e = rad(se.x), ca = Math.cos(a), sn = Math.sin(a), L = sl.x;
    const [o, i] = rings(-13, -10, 11, 10, 4, 1.3);
    const rot = (q) => ({ ...q, u: q.u * ca - q.v * sn, v: q.u * sn + q.v * ca, nu: q.nu * ca - q.nv * sn, nv: q.nu * sn + q.nv * ca });
    put(house, prism(P, front, o.map(rot), i.map(rot), 41, 60));
    const h = [10 * ca, 10 * sn, HZ + 8], d = [Math.cos(e) * ca, Math.cos(e) * sn, Math.sin(e)];
    const tip = [0, 1, 2].map((j) => h[j] + L * d[j]);
    const [js, jc] = tube(h, tip, 4.2, 2.2);
    jib.setAttribute("d", js); jcr.setAttribute("d", jc);
    // the jib goes behind the house when it points away from us
    if (ca + sn < -0.2) house.g.before(jibG); else house.g.after(jibG);
    const hz = Math.max(6, tip[2] - ROPE);
    rope.setAttribute("d", open([P(tip[0], tip[1], tip[2] - 2), P(tip[0], tip[1], hz + 5)]));
    const [ro, ri] = rings(tip[0] - 3, tip[1] - 3, tip[0] + 3, tip[1] + 3, 1.5, 0.8);
    put(hook, prism(P, front, ro, ri, hz, hz + 5));
  }
  const B = register(stage, (dt) => { const m = [stepS(sa, dt), stepS(se, dt), stepS(sl, dt)].some(Boolean); draw(); return m; });
  bag.add(B.unregister);

  let on = null;
  function aim(p) {
    let ang = REST_A, el = REST_E;
    if (p) {
      const [wx, wy] = unproj(C, p[0], p[1], 0);
      ang = (Math.atan2(wy, wx) * 180) / Math.PI;
      if (ang < -60) ang += 360;
      ang = clamp(ang, -60, 270);
      el = clamp(78 - Math.hypot(wx, wy) * 0.5, 18, 70);
    }
    sa.t = ang; se.t = el;
    const act = !!p;
    if (act !== on) { on = act; jib.classList.toggle("hi", act); hook.sil.classList.toggle("hi", !act); }
    read.textContent = act ? String(Math.round(((ang % 360) + 360) % 360)).padStart(3, "0") + "°" : "rest";
    B.wake();
  }
  aim(null);
  draw();
  bag.add(pointer(stage, { move: (p) => aim(p), leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sl.t = v; B.wake(); }, destroy: bag.dispose };
}

hairline({
  name: "deckcrane",
  means: "A ship's deck crane on its pedestal: the house slews to face the pointer and the jib luffs, steep near, low far.",
  rules: [1, 3, 5, 8],
  range: [52, 64, 72],
  tour: [[272, 150], [140, 250], [260, 270], null],
  mount,
});
