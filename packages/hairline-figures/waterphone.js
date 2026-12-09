/**
 * Waterphone: a round stainless resonator, wider at its foot than its top,
 * with a slim neck rising from the middle and a ring of eighteen upright
 * bronze rods round the rim, longer as they go round. The pointer bows a rod:
 * the rod nearest it is struck, bright, and swings out and rings, the rods
 * beside it after it, fainter and later, each settling bowed toward the
 * bow. At rest the rods stand straight and the longest is bright. The
 * slider is how hard the rods are struck.
 *
 * The pattern: one of many round a ring; the pick is the rod whose resting
 * line is nearest the pointer on screen, and each rod rings on its own spring.
 */
const {
  Cam, circ, fit, facing, hull, open, poly, prism, proj, ringAt, run, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 18, R0 = 36, R1 = 30, RR = 26, ZB = 12, NECK = 46, FAV = N - 1;
const LEN = Array.from({ length: N }, (_, i) => 14 + (i / (N - 1)) * 34);
const FALL = [1, 0.6, 0.35, 0.18];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amp = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-R0, -R0, 0], [R0, R0, 0], [R0, -R0, 0], [-R0, R0, 0], [0, 0, NECK + 3], [-18, -18, ZB + 48]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the resonator: its foot wider than its top, so the hull of two rings, then a crease round the top
  const bowl = solid(g), foot = circ(R0, 56), top = circ(R1, 56), inner = circ(R1 - 1.6, 56);
  put(bowl, { sil: poly(hull(ringAt(P, foot, 0).concat(ringAt(P, top, ZB)))), crease: open(ringAt(P, run(inner, front), ZB)) });
  mk("path", { class: "nf lo", d: poly(ringAt(P, circ(10, 32), ZB)) }, bowl.g);

  const rods = LEN.map((L, i) => {
    const a = (i / N) * Math.PI * 2 + 0.6, c = Math.cos(a), s = Math.sin(a);
    const base = [RR * c, RR * s, ZB], tan = [-s, c];
    const el = mk("path", { class: "nf sil" }, g);
    // a struck rod rings: damping cut from 18 to 5, so it sways a few times before it settles
    return { i, L, base, tan, el, sp: spring(0, { c: 5 }), at: Infinity, kick: 0, hold: 0, last: NaN, depth: base[0] + base[1] };
  });
  // paint far to near, with the neck between the rods behind it and the rods before it
  const neck = solid(g);
  put(neck, prism(P, front, circ(4, 32), circ(2.8, 32), ZB, NECK));
  const cap = solid(g);
  put(cap, prism(P, front, circ(6, 32), circ(4.6, 32), NECK, NECK + 3));
  rods.slice().sort((p, q) => p.depth - q.depth).forEach((r) => (r.depth < 0 ? g.insertBefore(r.el, neck.g) : g.appendChild(r.el)));

  const tipAt = (r, o) => [r.base[0] + r.tan[0] * o, r.base[1] + r.tan[1] * o, ZB + r.L];
  function draw(r) {
    if (r.sp.x === r.last) return;
    r.last = r.sp.x;
    const mid = [r.base[0] + r.tan[0] * r.sp.x * 0.35, r.base[1] + r.tan[1] * r.sp.x * 0.35, ZB + r.L * 0.55];
    r.el.setAttribute("d", open([P(...r.base), P(...mid), P(...tipAt(r, r.sp.x))]));
  }

  const B = register(stage, (dt, now) => {
    let m = false;
    for (const r of rods) {
      if (now >= r.at) { if (r.kick !== null) r.sp.x = r.kick; r.sp.t = r.hold; r.at = Infinity; }
      if (r.at !== Infinity || stepS(r.sp, dt)) m = true;
      draw(r);
    }
    return m;
  });
  bag.add(B.unregister);

  /** The rod whose resting line is nearest the pointer on screen; -1 off the instrument. */
  const lines = rods.map((r) => [P(...r.base), P(...tipAt(r, 0))]);
  function hit([sx, sy]) {
    let best = -1, bd = 12;
    lines.forEach(([a, b], k) => {
      const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((sx - a[0]) * dx + (sy - a[1]) * dy) / (dx * dx + dy * dy)));
      const d = Math.hypot(sx - a[0] - dx * t, sy - a[1] - dy * t);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    rods.forEach((r, k) => {
      const d = a < 0 ? 99 : Math.min(Math.abs(k - a), N - Math.abs(k - a));
      const f = d < FALL.length ? FALL[d] : 0;
      r.hold = amp * f; r.at = now + Math.min(d, 4) * 45; r.kick = f ? -amp * f : null;
      r.el.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "rod " + String(a + 1).padStart(2, "0");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amp = v; }, destroy: bag.dispose };
}

hairline({
  name: "waterphone",
  means: "A waterphone: the bronze rod nearest the pointer is struck and rings, and the rods beside it ring after it, fainter.",
  rules: [1, 2, 3, 5],
  range: [2, 5, 8],
  tour: [[149, 173], [235, 117], [213, 197], null],
  mount,
});
