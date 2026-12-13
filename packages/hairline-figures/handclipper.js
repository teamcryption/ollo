/**
 * Hand clipper: a barber's manual clipper lying flat, a toothed comb blade at
 * its head with a shorter cutting blade riding on it, a rounded housing over
 * their backs with the pivot screw, and two long handles opening in a V, the
 * upper one ending in a finger curl. The pointer, held between the handles,
 * sets how far they are squeezed: the upper handle swings toward the lower on
 * a spring and the cutting blade shifts across the comb with it. At rest the
 * handles stand half open, bright. The slider is the widest opening.
 *
 * The pattern: a continuous angle read from a fixed plane (the ground).
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rad, rings, seg, spring, stepS, unproj,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const PX = 46, PY = 0, L = 92, FIX = 196, REST = 22, MINA = 4, T = 2.2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amax = value;
  const C = Cam(45, 0.5, 2.45);
  const end = (deg, len) => [PX + len * Math.cos(rad(deg)), PY + len * Math.sin(rad(deg))];
  const e1 = end(FIX - 50, L), e0 = end(FIX, L);
  fit(C, [[86, -22, 0], [86, 22, 0], [e0[0], e0[1], 0], [e1[0], e1[1], 0], [60, 0, 10]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // a flat plate: its outline at the foot and again at the top, the foot peeking out as thickness
  function plate(parent, pts, z0, z1) {
    const el = mk("g", {}, parent), lo = mk("path", { class: "sil" }, el), hi = mk("path", { class: "sil" }, el);
    const set = (q) => { lo.setAttribute("d", poly(q.map(([x, y]) => P(x, y, z0)))); hi.setAttribute("d", poly(q.map(([x, y]) => P(x, y, z1)))); };
    if (pts) set(pts);
    return { el, set, paths: [lo, hi] };
  }
  // a toothed blade: a back edge at x0, teeth out to x1, across y from -w to w
  function teeth(x0, x1, w, n, dy) {
    const pts = [[x0, -w], [x0 + 6, -w]], tw = (2 * w) / n;
    for (let i = 0; i < n; i++) {
      const y = -w + i * tw + dy;
      pts.push([x0 + 6, clamp(y, -w, w)], [x1, clamp(y + tw * 0.2, -w, w)], [x1, clamp(y + tw * 0.55, -w, w)], [x0 + 6, clamp(y + tw * 0.75, -w, w)]);
    }
    pts.push([x0 + 6, w], [x0, w]);
    return pts;
  }
  // a handle: a tapered bar from the pivot, angled deg, with a curl at its end when asked
  function handle(deg, curl) {
    const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)), nx = -s, ny = c;
    const at = (t, o) => [PX + c * t + nx * o, PY + s * t + ny * o];
    const pts = [at(0, -5), at(L, -3), at(L + 4, 0), at(L, 3), at(0, 5)];
    if (curl) pts.splice(1, 0, at(L - 22, -4), at(L - 14, -10), at(L - 6, -4));
    return fillet(pts, pts.map(() => 2.5), 3);
  }

  plate(g, handle(FIX, false), 0, T);
  plate(g, teeth(56, 86, 20, 7, 0), 0, T);
  const blade = plate(g, null, T, T * 2);
  const upper = plate(g, null, T * 2, T * 3);
  const house = solid(g);
  { const [r, i] = rings(40, -17, 64, 17, 7, 2); put(house, prism(P, front, r, i, T * 2, T * 2 + 7)); }
  mk("path", { class: "nf lo", d: seg(P(46, -12, T * 2 + 7), P(58, -12, T * 2 + 7)) + seg(P(46, 12, T * 2 + 7), P(58, 12, T * 2 + 7)) }, house.g);
  const screw = flatDot(g, C, 2.4, "dot m");
  place(screw, P(PX, PY, T * 2 + 7));
  upper.paths.forEach((p) => p.classList.add("hi"));

  const s = spring(REST);
  let last = NaN;
  function draw(a) {
    if (a === last) return;
    last = a;
    upper.set(handle(FIX - MINA - a, true));
    blade.set(teeth(58, 79, 17, 6, ((REST - a) / 30) * 3));
  }

  const B = register(stage, (dt) => {
    const m = stepS(s, dt);
    draw(Math.round(s.x * 100) / 100);
    return m;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the ground, the angle it makes at the pivot from the lower handle
  function hit([px, py]) {
    const [x, y] = unproj(C, px, py, 0);
    const d = Math.hypot(x - PX, y - PY);
    if (d < 20 || d > L + 14) return null;
    let a = FIX - (Math.atan2(y - PY, x - PX) * 180) / Math.PI;
    a = ((a % 360) + 360) % 360;
    if (a > 90) return null;
    return clamp(a - MINA, 0, amax);
  }
  function set(a) {
    s.t = a === null ? REST : a;
    read.textContent = a === null ? "rest" : Math.round(a + MINA) + "°";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amax = v; }, destroy: bag.dispose };
}

hairline({
  name: "handclipper",
  means: "A barber's hand clipper: the handles squeeze together as the pointer moves between them, and the cutting blade shifts across the comb.",
  rules: [1, 3, 5, 8],
  range: [24, 36, 46],
  tour: [[150, 140], [175, 150], [130, 160], null],
  mount,
});
