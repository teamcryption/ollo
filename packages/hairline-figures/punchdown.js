/**
 * Punch-down: a round wine vat full of grape cap, and a plunger standing in
 * it, a T-grip on a shaft over a flat head. The pointer is where to punch:
 * the nearer it is to the middle of the vat, the deeper the plunger pushes
 * the cap down, on a spring. At rest the cap rides high, the grip bright.
 * The slider is how deep a full punch goes.
 *
 * The pattern: a continuous push (terrain's spring); the hit is on the rim's
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, flatDot, hull, open, place, poly, prism, proj, rings, ringAt, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 42, H = 44, D0 = 5, DMAX = 16, LEN = 40;
const GRAPES = [[-26, -14], [-18, -26], [-4, -30], [12, -30], [-30, 2], [-14, -10], [-6, -18], [4, -21], [-24, -24], [-34, -8]];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let deep = value;
  const C = Cam(45, 0.5, 2.15);
  fit(C, [[-R, -R, 0], [R, R, 0], [R, -R, 0], [-R, R, 0], [0, 0, H - D0 + LEN + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, disc(0, 0, R, 72), disc(0, 0, R - 2, 72), 0, H));
  const rim = ringAt(P, disc(0, 0, R - 2, 72), H);
  mk("path", { d: poly(rim), class: "nf lo" }, g);
  const xs = rim.map((p) => p[0]), ys = rim.map((p) => p[1]);
  const ex = (Math.max(...xs) + Math.min(...xs)) / 2, ey = (Math.max(...ys) + Math.min(...ys)) / 2;
  const ea = (Math.max(...xs) - Math.min(...xs)) / 2, eb = (Math.max(...ys) - Math.min(...ys)) / 2;
  const seen = ([sx, sy]) => sy <= ey + eb * Math.sqrt(Math.max(0, 1 - ((sx - ex) / ea) ** 2)) - 0.6;
  function arc(z, r) {
    const pts = ringAt(P, disc(0, 0, r, 72), z), vis = pts.map(seen), n = pts.length;
    if (vis.every(Boolean)) return poly(pts);
    const s = vis.findIndex((v, i) => v && !vis[(i - 1 + n) % n]);
    if (s < 0) return "";
    const out = [];
    for (let i = 0; i < n && vis[(s + i) % n]; i++) out.push(pts[(s + i) % n]);
    return open(out);
  }
  const cap = mk("path", { class: "nf" }, g);
  const dots = GRAPES.map(() => flatDot(g, C, 2.4, "dot off"));
  const head = solid(g), shaft = solid(g), grip = solid(g);
  const [sr, si] = rings(-1.8, -1.8, 1.8, 1.8, 1.8, 0.6), [gr, gi] = rings(-12, -2, 12, 2, 2, 0.7);
  const d = spring(D0);
  let last = NaN, over = false;

  function draw() {
    if (d.x === last) return;
    last = d.x;
    const z = H - d.x;
    cap.setAttribute("d", arc(z, R - 2));
    GRAPES.forEach(([x, y], i) => place(dots[i], P(x, y, z + 1)));
    put(head, prism(P, front, disc(0, 0, 12, 40), disc(0, 0, 10.5, 40), z, z + 2.2));
    put(shaft, prism(P, front, sr, si, z + 2.2, z + LEN));
    put(grip, prism(P, front, gr, gi, z + LEN, z + LEN + 4));
  }

  const B = register(stage, (dt) => { const m = stepS(d, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(p) {
    if (!p) { over = false; d.t = D0; }
    else {
      const [x, y] = unproj(C, p[0], p[1], H), r = Math.hypot(x, y);
      over = r < R + 34;
      d.t = over ? D0 + (DMAX - D0) * deep * clamp(1 - r / (R + 34), 0, 1) ** 0.7 : D0;
    }
    grip.sil.classList.toggle("hi", !over);
    cap.classList.toggle("hi", over);
    read.textContent = over ? Math.round(d.t) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { deep = v; }, destroy: bag.dispose };
}

hairline({
  name: "punchdown",
  means: "A plunger in a wine vat: the nearer the pointer to the middle, the deeper it punches the grape cap down.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.8, 1],
  tour: [[200, 131], [168, 122], [236, 142], null],
  mount,
});
