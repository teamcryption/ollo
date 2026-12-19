/**
 * Albarello: a waisted apothecary jar on a round stand, its lid with a knob
 * sitting in the mouth. The pointer, on the ground around the jar, is where
 * the lid should open toward: the lid lifts and tips its top toward the pointer, hinged on its near edge, tilting to
 * face the pointer, more the nearer it is. At rest the lid sits ajar, bright.
 * The slider is how quickly the lid follows.
 *
 * The pattern: a continuous aim (spotlights), the hit on the ground plane.
 */
const {
  Cam, circ, clamp, fit, facing, hull, open, poly, prism, proj, ringAt, run, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const PROF = [[0, 13], [2, 14.5], [6, 16], [12, 15.2], [20, 12.6], [30, 11.4], [40, 12.6], [48, 15.2], [53, 16], [57, 14], [60, 11], [64, 11.6]];
const TOP = 64, LR = 13, LT = 3, RS = 34, REST = [8, -6], RL = 3;

function rAt(z) {
  let i = 0;
  while (i < PROF.length - 2 && PROF[i + 1][0] < z) i++;
  const p0 = PROF[Math.max(i - 1, 0)][1], p1 = PROF[i][1], p2 = PROF[i + 1][1], p3 = PROF[Math.min(i + 2, PROF.length - 1)][1];
  const t = (z - PROF[i][0]) / (PROF[i + 1][0] - PROF[i][0]);
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}
function chain(parts) {
  const out = [...parts[0]];
  for (const q of parts.slice(1)) {
    const a = out[out.length - 1], d0 = Math.hypot(q[0][0] - a[0], q[0][1] - a[1]), d1 = Math.hypot(q[q.length - 1][0] - a[0], q[q.length - 1][1] - a[1]);
    out.push(...(d1 < d0 ? [...q].reverse() : q));
  }
  return out;
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.35);
  fit(C, [[-RS, -RS, -4], [RS, RS, -4], [RS, -RS, -4], [-RS, RS, -4], [0, 0, TOP + 40]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, circ(RS, 72), circ(RS - 2, 72), -4, 0));
  // the body: a lathe, its outline from each ring's left and right extremes
  const L = [], R = [];
  for (let z = 0; z <= TOP; z += 1) {
    const pts = ringAt(P, circ(rAt(z), 48), z);
    let mn = pts[0], mx = pts[0];
    for (const p of pts) { if (p[0] < mn[0]) mn = p; if (p[0] > mx[0]) mx = p; }
    L.push(mn); R.push(mx);
  }
  const rT = rAt(TOP);
  const back = ringAt(P, run(circ(rT, 48), (s) => !front(s)), TOP), foot = ringAt(P, run(circ(rAt(0), 48), front), 0);
  mk("path", { class: "sil", d: poly(chain([L, back, [...R].reverse(), foot])) }, g);
  mk("path", { class: "lo nf", d: open(ringAt(P, run(circ(rT - 1.4, 48), front), TOP)) }, g);
  mk("path", { class: "lo nf", d: poly(ringAt(P, circ(8.5, 40), TOP)) }, g);
  const lid = mk("path", { class: "sil hi" }, g), lidCr = mk("path", { class: "lo nf" }, g), knob = mk("path", { class: "sil" }, g);

  const opts = { k: 100 * value, c: 18 * Math.sqrt(value) };
  const tx = spring(REST[0], opts), ty = spring(REST[1], opts), lf = spring(RL, opts);
  let lastKey = "";
  function draw() {
    const key = tx.x.toFixed(3) + "," + ty.x.toFixed(3) + "," + lf.x.toFixed(3);
    if (key === lastKey) return;
    lastKey = key;
    const al = Math.hypot(tx.x, ty.x) || 1e-6, dx = tx.x / al, dy = ty.x / al, c = Math.cos((al * Math.PI) / 180), sn = Math.sin((al * Math.PI) / 180);
    const X = (u, v, z) => {
      const s = u * dx + v * dy, pu = u - s * dx, pv = v - s * dy, sr = s - LR;
      const s2 = sr * c + z * sn + LR, z2 = -sr * sn + z * c;
      return P(pu + s2 * dx + dx * lf.x * 0.6, pv + s2 * dy + dy * lf.x * 0.6, TOP + lf.x + z2);
    };
    const ring = (r, z, n = 40) => circ(r, n).map((q) => X(q.u, q.v, z));
    lid.setAttribute("d", poly(hull(ring(LR, 0).concat(ring(LR, LT)))));
    lidCr.setAttribute("d", poly(ring(LR - 1.6, LT)));
    knob.setAttribute("d", poly(hull(ring(2.4, LT, 16).concat(ring(4, LT + 3, 16), ring(3, LT + 5, 16)))));
  }
  const B = register(stage, (dt) => { const a = stepS(tx, dt), b = stepS(ty, dt), d = stepS(lf, dt); draw(); return a || b || d; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) return null;
    const [x, y] = unproj(C, p[0], p[1], 0), d = Math.hypot(x, y);
    if (d > 85) return null;
    const a = clamp(1 - (d - 16) / 60, 0, 1), t = 8 + 18 * a;
    return d < 1 ? [t, 0, 4 + 14 * a] : [(x / d) * t, (y / d) * t, 4 + 14 * a];
  }
  function retarget(o) {
    const [x, y, l] = o ?? [...REST, RL];
    tx.t = x; ty.t = y; lf.t = l;
    read.textContent = o ? Math.round(Math.hypot(x, y)) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: (p) => retarget(aim(p)), leave: () => retarget(null) }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return { set: (v) => { for (const s of [tx, ty, lf]) { s.k = 100 * v; s.c = 18 * Math.sqrt(v); } }, destroy: bag.dispose };
}

hairline({
  name: "albarello",
  means: "A waisted apothecary jar: its lid hinges up and tilts toward the pointer, further the nearer it comes.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 272], [134, 258], [262, 252], null],
  mount,
});
