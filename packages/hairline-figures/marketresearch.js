/**
 * Focus group: an open-top room cut away to its two back walls, a long
 * stadium table with six swivel chairs round it, a one-way mirror set into
 * the back wall and the observers' door in the side wall. The pointer is the
 * thing under discussion: every chair swivels on its own spring to face it,
 * and the nearest chair is bright. At rest the chairs face the table, a
 * little askew, one bright. The slider is how quickly the chairs follow.
 *
 * The pattern: a continuous aim per chair (officechairs); the hit is on the
 * floor plane, which never moves.
 */
const {
  Cam, circ, facing, fit, poly, open, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 62, D = 48, T = 3, H = 44, TT = 22, SEAT = 12, FAV = 4;
const SPOTS = [[-40, 0], [-13, -28], [13, -28], [40, 0], [13, 28], [-13, 28]];
const SKEW = [10, -14, 8, -12, 16, -6];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const turn = (ring, a, cx, cy) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-W - T, -D - T, -4], [W, D, -4], [W, -D - T, H], [-W - T, D, H], [-W - T, -D - T, H], [W, D, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [fr, fi] = rings(-W - T, -D - T, W, D, 4, 1.6);
  put(solid(g), prism(P, front, fr, fi, -4, 0));
  const [br, bi] = rings(-W - T, -D - T, W, -D, 1, 0.6);
  put(solid(g), prism(P, front, br, bi, 0, H));
  const [lr, li] = rings(-W - T, -D, -W, D, 1, 0.6);
  put(solid(g), prism(P, front, lr, li, 0, H));
  // the one-way mirror on the back wall: frame, glass, two glints
  const face = (x0, x1, z0, z1, y = -D) => [P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)];
  mk("path", { d: poly(face(-36, 22, 12, 36)) }, g);
  mk("path", { class: "lo", d: poly(face(-34, 20, 14, 34)) }, g);
  mk("path", { class: "nf lo", d: seg(P(-26, -D, 18), P(-18, -D, 30)) + seg(P(-20, -D, 18), P(-12, -D, 30)) }, g);
  mk("path", { class: "nf", d: open([P(-37, -D, 11.5), P(23, -D, 11.5)]) }, g);
  // the observers' door in the side wall
  const sd = [P(-W, 4, 0), P(-W, 4, 32), P(-W, 22, 32), P(-W, 22, 0)];
  mk("path", { class: "nf", d: open(sd) }, g);
  mk("ellipse", { class: "dot off", cx: P(-W, 19, 16)[0], cy: P(-W, 19, 16)[1], rx: 1.4, ry: 1.4 }, g);

  const SEATR = rings(-6, -6, 6, 6, 2.5, 1), BACKR = rings(-8.5, -6, -6, 6, 1.1, 0.5);
  const chairs = SPOTS.map(([cx, cy], k) => {
    const rest = Math.atan2(-cy, -cx) + (SKEW[k] * Math.PI) / 180;
    return { k, cx, cy, rest, sp: spring(rest, { k: 100 * value, c: 18 * Math.sqrt(value) }), drawn: NaN };
  });
  const table = { cx: 0, cy: 0 };
  for (const it of [...chairs, table].sort((p, q) => p.cx + p.cy - (q.cx + q.cy))) {
    if (it === table) {
      for (const x of [-14, 14]) {
        put(solid(g), prism(P, front, disc(x, 0, 6), disc(x, 0, 5), 0, 1.2));
        put(solid(g), prism(P, front, disc(x, 0, 2.2), null, 1.2, TT));
      }
      const [tr, ti] = rings(-27, -16, 27, 16, 16, 1.6);
      put(solid(g), prism(P, front, tr, ti, TT, TT + 2.2));
      continue;
    }
    const grp = mk("g", {}, g);
    put(solid(grp), prism(P, front, disc(it.cx, it.cy, 5), disc(it.cx, it.cy, 4), 0, 1.2));
    put(solid(grp), prism(P, front, disc(it.cx, it.cy, 1.3, 12), null, 1.2, SEAT));
    it.seat = solid(grp);
    it.back = solid(grp);
    it.backFirst = null;
  }

  function draw(ch) {
    const a = ch.sp.x;
    if (Math.abs(a - ch.drawn) < 1e-4) return;
    ch.drawn = a;
    const Tn = (r) => turn(r, a, ch.cx, ch.cy);
    put(ch.seat, prism(P, front, Tn(SEATR[0]), Tn(SEATR[1]), SEAT, SEAT + 2.4));
    put(ch.back, prism(P, front, Tn(BACKR[0]), Tn(BACKR[1]), SEAT + 1, SEAT + 15));
    const backFirst = Math.cos(a) + Math.sin(a) > 0;
    if (backFirst !== ch.backFirst) {
      ch.backFirst = backFirst;
      if (backFirst) ch.back.g.after(ch.seat.g); else ch.seat.g.after(ch.back.g);
    }
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const ch of chairs) { if (stepS(ch.sp, dt)) m = true; draw(ch); }
    return m;
  });
  bag.add(B.unregister);

  let over = null;
  function retarget() {
    let near = null, bd = Infinity;
    for (const ch of chairs) {
      if (over) {
        const d = Math.hypot(over[0] - ch.cx, over[1] - ch.cy);
        if (d < bd) { bd = d; near = ch; }
        const aim = d < 4 ? ch.sp.t : Math.atan2(over[1] - ch.cy, over[0] - ch.cx);
        ch.sp.t += wrap(aim - ch.sp.t);
      } else ch.sp.t += wrap(ch.rest - ch.sp.t);
    }
    for (const ch of chairs) {
      const on = over ? ch === near : ch.k === FAV;
      ch.back.sil.classList.toggle("hi", on);
      ch.seat.sil.classList.toggle("hi", on);
    }
    if (near) {
      const deg = Math.round(((((near.sp.t * 180) / Math.PI) % 360) + 360) % 360);
      read.textContent = deg + "°";
    } else read.textContent = "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = Math.abs(x) > W + 16 || Math.abs(y) > D + 16 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { for (const ch of chairs) { ch.sp.k = 100 * v; ch.sp.c = 18 * Math.sqrt(v); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "marketresearch",
  means: "A focus group room with a one-way mirror: six chairs round the table swivel to face the pointer, and the nearest is bright.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[180, 185], [120, 150], [262, 160], null],
  mount,
});
