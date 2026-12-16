/**
 * Call centre: two rows of three partitioned desks, each with a screen and an
 * agent in a headset on a swivel chair. The pointer is the incoming call: the
 * desk under it lifts on its own plinth and lights, its neighbours lift less,
 * and every chair turns to face it. At rest the desks stand at uneven heights,
 * one bright, with the agents at their screens. The slider is how high the
 * desks lift.
 *
 * The pattern: a falloff on a grid (terrain), a spring per lift and per turn;
 * the hit is on the floor's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
/** A footprint turned by a about its own origin, then set down at (x, y). */
const turn = (ring, a, x, y) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The camera and the few builders: boxes, rounds, loaves, marks on a wall or a top. */
function kit(svg, S, ext, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(0.9, Math.min(x1 - x0, y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r, r > 12 ? 72 : 28), b ? disc(x, y, r - b, r > 12 ? 72 : 28) : null, z0, z1));
    return s;
  };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (a, b, r) => poly(hull(ball(a, r).concat(ball(b, r))));
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  return { C, P, front, g, line, box, cyl, pill, fy, fx };
}

const PX = 46, PY = 58, NX = 3, NY = 2, W = NX * PX, D = NY * PY, LIFT = 26, CALLS = [12, 8, 15, 9, 21, 6];
const REST = [5, 2, 9, 2, 8, 3], SKEW = [0.25, -0.2, 0.4, -0.3, 0.75, 0.1], FAV = 4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, box } = kit(svg, 1.5, [[-5, D + 5, -5], [W + 5, -5, -5], [W + 5, D + 5, -5], [0, 0, 36 + LIFT]], 166);
  let reach = value;
  box(g, -5, -5, W + 5, D + 5, -5, 0, 5);
  const SEAT = rings(-7.5, -7.5, 7.5, 7.5, 3, 1), BACK = rings(-10.4, -7, -7.8, 7, 1.2, 0.6);

  const desks = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const k = desks.length, gr = mk("g", {}, g), x = i * PX + 1.5, y = j * PY + 1.5;
    // everything at height zero in here rides up with the desk; only the plinth is redrawn
    const plinth = solid(gr), up = mk("g", {}, gr), X = x + PX - 3;
    const wall = box(up, x + 1.5, y + 1.5, X - 1.5, y + 4, 0, 33, 1);
    const side = box(up, x + 1.5, y + 4, x + 4, y + 33, 0, 33, 1);
    const top = box(up, x + 4, y + 4, X - 2, y + 21, 13, 15, 1);
    box(up, X - 4.4, y + 5, X - 2.4, y + 20, 0, 13, 0.6);
    box(up, x + 18, y + 8, x + 27, y + 12, 15, 16.4, 1);
    const scr = box(up, x + 11, y + 9, x + 35, y + 11, 17.4, 32, 0.8);
    line(up, poly(rrect(x + 12.6, 19, x + 33.4, 30.4, 0.8, 3).map((q) => P(q.u, y + 11, q.v))));
    for (const [z, w] of [[27.4, 13], [24.6, 17], [21.8, 9]]) line(up, seg(P(x + 14.6, y + 11, z), P(x + 14.6 + w, y + 11, z)));
    // the chair and its agent, about (cx, cy)
    const cx = x + 23, cy = y + 38, ch = mk("g", {}, up);
    const foot = solid(ch); put(foot, prism(P, front, disc(cx, cy, 6.5), disc(cx, cy, 5.6), 0, 1.4));
    put(solid(ch), prism(P, front, disc(cx, cy, 1.3), null, 1.4, 9));
    const seat = solid(ch), back = solid(ch), body = line(ch, "", "sil"), head = line(ch, "", "sil"), band = line(ch, "", "nf"), mic = line(ch, "", "nf"), cup = line(ch, "", "");
    const face = -Math.PI / 2 + SKEW[k];
    desks.push({ k, x, y, X, cx, cy, plinth, up, lit: [wall.sil, side.sil, scr.sil, top.sil], seat, back, body, head, band, mic, cup, face, h: spring(REST[k]), a: spring(face), hl: NaN, al: NaN });
  }

  const blob = (pts) => poly(hull(pts.flatMap(([x, y, z, r]) => { const c = P(x, y, z); return circ(r * C.S, 22).map((q) => [c[0] + q.u, c[1] + q.v]); })));
  function pose(d) {
    const a = (d.al = d.a.x), c = Math.cos(a), s = Math.sin(a), at = (u, v) => [d.cx + u * c - v * s, d.cy + u * s + v * c], T = (r) => turn(r, a, d.cx, d.cy);
    put(d.seat, prism(P, front, T(SEAT[0]), T(SEAT[1]), 9, 12));
    put(d.back, prism(P, front, T(BACK[0]), T(BACK[1]), 12, 25));
    d.body.setAttribute("d", blob([[...at(-2, -4), 15, 3.2], [...at(-2, 4), 15, 3.2], [...at(-2, -4), 24, 2.8], [...at(-2, 4), 24, 2.8]]));
    const H = [...at(-1, 0), 34], m = P(...H), r = 5.6 * C.S;
    d.head.setAttribute("d", blob([[...H, 5.6]]));
    // the headset: a band from ear to ear, the near cup, and the mic's boom
    const n = c - s > 0 ? -1 : 1, near = (v) => -s * v + c * v, e = near(1) > 0 ? 1 : -1, p = (t) => P(...at(-1, 5.7 * e * Math.cos(t)), 34 + 5.9 * Math.sin(t));
    const arc = Array.from({ length: 13 }, (_, i) => p((i / 12) * Math.PI)).filter((q, i) => i < 8 || Math.hypot(q[0] - m[0], q[1] - m[1]) > r * 0.98);
    d.band.setAttribute("d", open(arc));
    const ear = P(...at(-1, 5.4 * e), 33.6), tip = P(...at(5.4, 2.6 * e), 30.4), mid = P(...at(3, 5.2 * e), 30.8);
    d.mic.setAttribute("d", open([ear, mid, tip]));
    d.cup.setAttribute("d", poly(circ(2.1 * C.S, 18).map((q) => [ear[0] + q.u, ear[1] + q.v])));
    // the backrest stands before the agent when it is on the near side
    const nb = c + s < 0;
    if (nb !== d.nb) { d.nb = nb; if (nb) d.cup.after(d.back.g); else d.seat.g.after(d.back.g); }
    return n;
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const d of desks) {
      if (stepS(d.h, dt)) m = true;
      if (stepS(d.a, dt)) m = true;
      if (d.h.x !== d.hl) {
        const h = (d.hl = d.h.x), r = rings(d.x, d.y, d.X, d.y + PY - 3, 3, 1);
        put(d.plinth, prism(P, front, r[0], r[1], 0, Math.max(0.4, h)));
        d.up.setAttribute("transform", `translate(0 ${(P(0, 0, h)[1] - P(0, 0, 0)[1]).toFixed(2)})`);
      }
      if (d.a.x !== d.al) pose(d);
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const o = p && unproj(C, p[0], p[1], 0);
    const dist = desks.map((d) => (o ? Math.hypot(o[0] - d.x - PX / 2, o[1] - d.y - PY / 2) : 0));
    const act = o ? dist.indexOf(Math.min(...dist)) : FAV;
    desks.forEach((d, k) => {
      d.h.t = o ? LIFT * reach * Math.max(0.06, 1 - (dist[k] - dist[act]) / 88) : REST[k];
      const to = o && Math.hypot(o[0] - d.cx, o[1] - d.cy) > 5 ? (k === act ? Math.PI * 0.3 : Math.atan2(o[1] - d.cy, o[0] - d.cx)) : d.face;
      d.a.t += to - d.a.t - Math.PI * 2 * Math.round((to - d.a.t) / (Math.PI * 2));
      for (const e of d.lit) e.classList.toggle("hi", k === act);
    });
    read.textContent = o ? CALLS[act] + " calls" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "callcentre",
  means: "A call centre: the desk nearest the pointer lifts and lights, and the agents in their headsets turn on their chairs.",
  rules: [1, 3, 5, 8],
  range: [0.4, 0.9, 1],
  tour: [[200, 120], [270, 170], [160, 190], null],
  mount,
});
