/**
 * Roadside motel: two wings of rooms on two floors round a court, with a
 * walkway along the upper doors, a flat roof over it, stairs at one end, a
 * pool with loungers and a tall blank sign. Room doors swing open toward the
 * pointer, the nearest widest. At rest a few stand ajar, one bright. The
 * slider is how far along the wings the doors answer.
 *
 * The pattern: a falloff along an L, one hinge spring per door.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, seg,
  spring, stepS, disposer, mk, place, pointer, put, register, solid,
} = HL;

const L = 132, XA = 98, YB = 129, DP = 18, WK = 33, FL = 28, RF = 57, DW = 13, DH = 22;
const FAV = 5;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 1.58);
  fit(C, [[0, L, -4], [L, 0, -4], [L, L, -4], [0, 0, RF + 4]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo", p = g) => mk("path", { d, class: cls }, p);
  const box = (x0, y0, x1, y1, z0, z1, r = 1, b = 0.8, p = g) => { const s = solid(p), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  // the two wings' faces: s along the wing, d out from it
  const wing = [(s, d, z) => P(s, DP + d, z), (s, d, z) => P(DP + d, s, z)];
  const pane = (Q, s0, z0, s1, z1, r = 0.7) => poly(rrect(s0, z0, s1, z1, r, 3).map((q) => Q(q.u, 0, q.v)));
  const ell = (d, z0, z1) => put(solid(g), {
    sil: poly(fillet([P(0, 0, z1), P(XA, 0, z1), P(XA, 0, z0), P(XA, d, z0), P(d, d, z0), P(d, YB, z0), P(0, YB, z0), P(0, YB, z1)], Array(8).fill(1.6), 3)),
    crease: open([P(XA - 1, 1, z1), P(XA - 1, d - 1, z1), P(d - 1, d - 1, z1), P(d - 1, YB - 1, z1), P(1, YB - 1, z1)]),
  });

  box(0, 0, L, L, -4, 0, 4, 1.6);
  // the sign: two poles, a wide board, a small one and a ball on top
  const board = (x0, z0, x1, z1, r) => {
    const f = (y, b = 0) => rrect(x0 + b, z0 + b, x1 - b, z1 - b, Math.max(r - b, 0.4), 7).map((q) => P(q.u, y, q.v));
    line(poly(hull(f(8).concat(f(13)))), "sil"); line(poly(f(13)), "nf lo"); line(poly(f(13, 2.4)), "nf lo");
  };
  box(108, 6, 124, 15, 0, 4, 2, 1);
  for (const x of [111, 119]) box(x, 9, x + 2.4, 12, 4, 92, 0.8, 0.4);
  board(107, 53, 125, 63, 2); board(101, 67, 131, 90, 8);
  const ball = P(116.2, 10.5, 93.6); line(poly(circ(5, 28).map((q) => [ball[0] + q.u, ball[1] + q.v])), "sil");

  ell(DP, 0, RF);
  line(seg(P(DP, DP, 0), P(DP, DP, RF)));
  for (const z of [9, 37]) { line(poly(rrect(4, z, 14, z + 12, 0.8, 3).map((q) => P(XA, q.u, q.v))), ""); line(poly(rrect(4, z, 14, z + 12, 0.8, 3).map((q) => P(q.u, YB, q.v))), ""); }

  const doors = [];
  function floor(z) {
    wing.forEach((Q, w) => {
      for (let k = 0; k < (w ? 3 : 2); k++) {
        const s = 36 + k * 31, i = doors.length;
        line(pane(Q, s, z, s + DW, z + DH), "");
        line(open([Q(s + 3.4, 0, z + DH), Q(s + 3.4, 0, z + 2.8), Q(s + DW, 0, z + 2.8)]));
        line(pane(Q, s + 16, z + 8, s + 27, z + DH), "");
        line(seg(Q(s + 21.5, 0, z + 8), Q(s + 21.5, 0, z + DH)));
        const grp = mk("g", {}, g), rest = [4, 14, 4, 12, 4, 30, 4, 4, 16, 4][i];
        doors.push({ Q, s, z, rest, sil: line("", "sil", grp), in: line("", "nf lo", grp), knob: mk("circle", { r: 1.2, class: "dot m" }, grp), at: Q(s + DW / 2, 0, z + DH / 2), a: spring(rest), last: NaN });
      }
    });
  }
  const post = (Q, s, z0, z1) => line(poly(hull([Q(s - 0.7, WK - DP - 1, z0), Q(s + 0.7, WK - DP - 1, z0), Q(s + 0.7, WK - DP - 1, z1), Q(s - 0.7, WK - DP - 1, z1)])), "");
  const posts = (z0, z1) => wing.forEach((Q, w) => { for (const s of w ? [65, 96, 127.6] : [65, 96.4]) post(Q, s, z0, z1); });
  floor(0);
  posts(0, FL - 2);
  // the walkway, a strip along both wings
  put(solid(g), {
    sil: poly(fillet([P(DP, DP, FL), P(XA, DP, FL), P(XA, WK, FL), P(XA, WK, FL - 2), P(WK, WK, FL - 2), P(WK, YB, FL - 2), P(WK, YB, FL), P(DP, YB, FL)], Array(8).fill(0.8), 2)),
    crease: open([P(XA, WK, FL), P(WK, WK, FL), P(WK, YB, FL)]),
  });
  floor(FL);
  // the rail, the upper posts and the roof
  line(open([P(XA, WK - 1, FL + 8), P(WK - 1, WK - 1, FL + 8), P(WK - 1, YB, FL + 8)]), "nf sil");
  line(wing.map((Q, w) => { let d = ""; for (let s = WK + 3; s < (w ? YB : XA); s += 5) d += seg(Q(s, WK - DP - 1, FL), Q(s, WK - DP - 1, FL + 8)); return d; }).join(""));
  posts(FL, RF);
  ell(WK + 2, RF, RF + 4);
  box(8, 62, 22, 78, RF + 4, RF + 11, 1.4);
  // the stairs down from the walkway
  for (let k = 0; k < 6; k++) box(XA + k * 4, WK - 11, XA + 4 + k * 4, WK - 1, 0, FL - 4 * (k + 1), 0.4, 0.4);
  line(open([P(XA, WK - 1, FL + 8), P(XA + 23, WK - 1, 12), P(XA + 23, WK - 1, 3)]), "nf sil");

  // the pool, its ladder and board, and two loungers
  line(poly(ringAt(P, rrect(56, 56, 112, 102, 16, 12), 0.2)), "sil");
  line(poly(ringAt(P, rrect(59.4, 59.4, 108.6, 98.6, 12.6, 12), 0.2)), "");
  line(open([P(60.4, 88, -3.4), P(60.4, 72, -3.4), ...rrect(60.4, 60.4, 108, 98, 12.6, 8).slice(16, 25).map((q) => P(q.u, q.v, -3.4)), P(96, 60.4, -3.4)]));
  for (const [x, y] of [[72, 78], [88, 88], [86, 70]]) line(seg(P(x, y, -2), P(x + 9, y, -2)));
  for (const y of [74, 80]) line(open([P(104, y, 0), P(106, y, 7), P(112, y, 7), P(113.4, y, 0)]), "nf sil");
  for (const x of [64, 84]) {
    box(x, 108, x + 8, 124, 2, 4, 1.4);
    line(poly(fillet([P(x, 109, 4), P(x + 8, 109, 4), P(x + 8, 105, 11), P(x, 105, 11)], [1, 1, 2, 2], 3)), "sil");
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const o of doors) {
      if (stepS(o.a, dt)) m = true;
      if (o.a.x === o.last) continue;
      const a = ((o.last = o.a.x) * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
      const at = (u, z) => o.Q(o.s + u * c, 0.3 + u * s, o.z + z), leaf = (b, r) => poly(rrect(b, b, DW - b, DH - b, r, 3).map((q) => at(q.u, q.v)));
      o.sil.setAttribute("d", leaf(0, 0.7));
      o.in.setAttribute("d", leaf(2.2, 0.5));
      place(o.knob, at(DW - 1.8, 8));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    const far = (o) => Math.hypot(p[0] - o.at[0], p[1] - o.at[1]);
    let act = -1;
    if (p) doors.forEach((o, k) => { if (act < 0 || far(o) < far(doors[act])) act = k; });
    doors.forEach((o, k) => {
      o.a.t = !p ? o.rest : k === act ? 112 : clamp(130 - (70 * far(o)) / reach, 4, 100);
      o.sil.classList.toggle("hi", k === (p ? act : FAV));
    });
    read.textContent = p ? Math.round(doors[act].a.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "roadsidemotel",
  means: "A two-storey motel round its pool, under a tall blank sign: room doors swing open toward the pointer.",
  rules: [1, 3, 5, 8],
  range: [50, 130, 220],
  tour: [[97, 188], [227, 112], [269, 172], null],
  mount,
});
