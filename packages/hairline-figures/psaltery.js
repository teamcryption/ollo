/**
 * Psaltery: the trapezoid box psaltery, a shallow sound box with slanted
 * ends, a carved rose in its top, a long bridge along each slanted end and
 * eleven strings running across, hitch pins at one end and tuning pins at
 * the other. The pointer picks a string by where it is on the top: the
 * string bends toward the pointer as if held by a quill, and when let go it
 * rings out and settles. At rest one string is held a little, bright. The
 * slider is how deep the pluck is.
 *
 * The pattern: one of many in a single stack, picked on the top's plane,
 * which never moves. Each string is a spring left under-damped on purpose
 * (k 900, c 5): a plucked string rings, so it must overshoot and decay.
 */
const {
  Cam, clamp, facing, fillet, fit, lerp, open, poly, prism, proj, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 11, YS = Array.from({ length: N }, (_, i) => -25 + 5 * i), FAV = 6, ZT = 7.5;
const HZ = [784, 698, 659, 587, 523, 494, 440, 392, 349, 330, 294];
const w = (y) => 42 + 16 * (y / 30);

/** A closed outline as ring samples {u, v, nu, nv}, normals pointing out. */
function toRing(pts) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  return pts.map((p, i) => {
    const a = pts[(i - 1 + pts.length) % pts.length], b = pts[(i + 1) % pts.length];
    let nu = b[1] - a[1], nv = -(b[0] - a[0]);
    const n = Math.hypot(nu, nv) || 1; nu /= n; nv /= n;
    if (nu * (p[0] - cx) + nv * (p[1] - cy) < 0) { nu = -nu; nv = -nv; }
    return { u: p[0], v: p[1], nu, nv };
  });
}
const trap = (b) => { const t = 30 - b; return [[-w(-t) + b, -t], [w(-t) - b, -t], [w(t) - b, t], [-w(t) + b, t]]; };

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.85);
  fit(C, [[-58, 30, 0], [58, 30, 0], [-26, -30, 0], [26, -30, 0], [0, -30, 10], [0, 30, -1]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const outer = fillet(trap(0), [6, 6, 6, 6]), inner = fillet(trap(1.6), [4.6, 4.6, 4.6, 4.6]);
  put(solid(g), prism(P, front, toRing(outer), toRing(inner), 0, 6));
  // the rose, carved in the top
  for (const r of [8, 5]) mk("path", { class: "nf lo", d: poly(Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2; return P(r * Math.cos(a), 1 + r * Math.sin(a), 6); })) }, g);
  // the two long bridges along the slanted ends: a top line and its thickness
  for (const sg of [-1, 1]) {
    const e = (y, z) => P(sg * (w(y) - 10), y, z);
    mk("path", { class: "nf lo", d: open([e(-28, 6), e(28, 6)]) }, g);
    mk("path", { class: "nf", d: open([e(-28, 8), e(28, 8)]) }, g);
  }
  const strings = YS.map((y, i) => {
    const x0 = -(w(y) - 6), x1 = w(y) - 6;
    for (const x of [x0, x1]) { const q = P(x, y, 6.3); mk("circle", { class: "dot off", r: 1.2, cx: q[0], cy: q[1] }, g); }
    const el = mk("path", { class: "nf lo" }, g);
    return { i, y, x0, x1, el, sp: spring(i === FAV ? 1.6 : 0, { k: 900, c: 5 }), last: "" };
  });

  function draw(s) {
    const key = s.sp.x.toFixed(2);
    if (key === s.last) return;
    s.last = key;
    const xp = lerp(s.x0, s.x1, 0.32);
    s.el.setAttribute("d", open([P(s.x0, s.y, ZT), P(s.x0 + 4, s.y, ZT + 0.6), P(xp, s.y + s.sp.x, ZT + 0.8), P(s.x1 - 4, s.y, ZT + 0.6), P(s.x1, s.y, ZT)]));
  }

  const B = register(stage, (dt) => {
    let moving = false;
    for (const s of strings) { if (stepS(s.sp, dt)) moving = true; draw(s); }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZT);
    return Math.abs(y) < 29 && Math.abs(x) < w(y) - 2 ? clamp(Math.round((y + 25) / 5), 0, N - 1) : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    strings.forEach((s, k) => {
      s.sp.t = a < 0 ? (k === FAV ? 1.6 : 0) : k === a ? 4 * amp : 0;
      s.el.setAttribute("class", k === (a < 0 ? FAV : a) ? "nf hi" : "nf lo");
    });
    read.textContent = a < 0 ? "rest" : HZ[a] + " Hz";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; const a = act; act = -2; setActive(a); }, destroy: bag.dispose };
}

hairline({
  name: "psaltery",
  means: "A trapezoid psaltery: the string under the pointer bends as if held by a quill, and rings out when let go.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[263, 118], [222, 138], [191, 153], null],
  mount,
});
