/**
 * Plug timer: a square plug-in timer lying on its back, a dial in the middle
 * and twelve segment pins round it, one per two hours. The pointer picks the
 * pin under it: the pin pushes down, its neighbours half way, staggered from
 * it, and the dial's pointer turns to that hour. At rest three pins are down
 * (a set period) and the pin at the dial's pointer is bright.
 * The slider is the stagger.
 *
 * The pattern: a ring of keys (pianokeys), hit on a fixed plane by angle.
 */
const {
  Cam, circ, fit, facing, poly, prism, proj, rings, rrect, seg, spring, stepS, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SZ = 88, M = SZ / 2, TOP = 16, N = 12, R0 = 32, R1 = 41, PH = 11, REST_PIN = 4;
const REST_DOWN = [0, 0, 0, 1, 1, 1, 0, 0, 0, 0, 0, 0];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
function rot(ring, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: M + q.u * c - q.v * s, v: M + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[0, 0, 0], [SZ, SZ, 0], [SZ, 0, 0], [0, SZ, 0], [0, 0, TOP + PH], [SZ, SZ, TOP + PH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(0, 0, SZ, SZ, 12, 2);
  put(solid(g), prism(P, front, br, bi, 0, TOP));
  // the parts on top, painted far to near
  const parts = [];
  const pins = Array.from({ length: N }, (_, k) => {
    const a = (k / N) * Math.PI * 2, rm = (R0 + R1) / 2;
    const p = { k, a, ring: rot(rrect(R0, -3.2, R1, 3.2, 1.6, 4), a), inner: rot(rrect(R0 + 0.8, -2.4, R1 - 0.8, 2.4, 0.8, 4), a),
      dep: Math.cos(a) * rm + Math.sin(a) * rm, z: tween(REST_DOWN[k]), last: NaN };
    parts.push(p);
    return p;
  });
  parts.push({ dial: true, dep: 0 });
  parts.sort((a, b) => a.dep - b.dep);
  let hand, dialG;
  for (const p of parts) {
    if (p.dial) {
      put(solid(g), prism(P, front, disc(M, M, 26, 48), disc(M, M, 24.6, 48), TOP, TOP + 3));
      put(solid(g), prism(P, front, disc(M, M, 6, 24), disc(M, M, 5, 24), TOP + 3, TOP + 6));
      hand = mk("path", { class: "nf" }, g);
    } else p.s = solid(g);
  }

  const ha = spring(pins[REST_PIN].a);
  let lastH = NaN;
  function drawPin(p, d) {
    if (d === p.last) return;
    p.last = d;
    put(p.s, prism(P, front, p.ring, p.inner, TOP, TOP + PH - 8.5 * d));
  }
  function drawHand() {
    if (ha.x === lastH) return;
    lastH = ha.x;
    const at = (r) => P(M + r * Math.cos(ha.x), M + r * Math.sin(ha.x), TOP + 3);
    hand.setAttribute("d", seg(at(8), at(23)));
  }
  const B = register(stage, (dt, now) => {
    let moving = stepS(ha, dt);
    for (const p of pins) { drawPin(p, tval(p.z, now)); if (!tdone(p.z, now)) moving = true; }
    drawHand();
    return moving;
  });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const sel = a < 0 ? REST_PIN : a;
    pins.forEach((p, k) => {
      const dd = Math.min(Math.abs(k - a), N - Math.abs(k - a));
      const z = a < 0 ? REST_DOWN[k] : dd === 0 ? 1 : dd === 1 ? 0.55 : REST_DOWN[k];
      const ds = from < 0 ? 0 : Math.min(Math.abs(k - from), N - Math.abs(k - from));
      tset(p.z, z, now, ds * stag);
      p.s.sil.classList.toggle("hi", k === sel);
    });
    const t = pins[sel].a;
    ha.t = t + Math.round((ha.t - t) / (Math.PI * 2)) * Math.PI * 2;
    read.textContent = a < 0 ? "rest" : String(a * 2).padStart(2, "0") + " h";
    B.wake();
  }
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP + PH), r = Math.hypot(x - M, y - M);
    if (r < 16 || r > 62) return -1;
    const a = Math.atan2(y - M, x - M);
    return ((Math.round((a / (Math.PI * 2)) * N) % N) + N) % N;
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "plugtimer",
  means: "A plug-in timer: the segment pin under the pointer pushes down, its neighbours half way, and the dial turns to that hour.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[221, 179], [258, 168], [135, 172], null],
  mount,
});
