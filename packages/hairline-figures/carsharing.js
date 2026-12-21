/**
 * Car sharing: a small car parked in a marked bay, with the booking post
 * beside its nose, a phone standing in the post's cradle. As the pointer comes
 * near, the car unlocks and the doors on our side swing open, the nearer door
 * the wider, falling off with distance. At rest the car is shut and the
 * phone on the post is bright. The slider is how wide the doors open.
 *
 * The pattern: a continuous falloff (a spring per door); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, mk, open, poly, prism, proj, rad, rings, ringAt, rrect, run, seg, unproj, spring, stepS,
  disposer, pointer, put, register, solid,
} = HL;

const K = 1.25, CX = 52, CY = 42, Z = 0, SIDE = CY + 11 * K + 0.2;
// doors along the near side: hinge u and length, in car units
const DOORS = [{ u: -2.2, len: 10.4 }, { u: 9.6, len: 11.6 }];

function car(p, P, front) {
  const far = mk("path", { class: "sil" }, p), body = solid(p), near = mk("path", { class: "sil" }, p), hubs = mk("path", { class: "nf lo" }, p), cabin = solid(p), glass = mk("path", { class: "nf lo" }, p), lamps = mk("path", { class: "lo" }, p);
  const FOOT = rrect(-25, -11, 25, 11, 5), SILL = rrect(-24.4, -10.4, 23, 10.4, 5), IN = rrect(-23.2, -9.2, 21.8, 9.2, 4), C0 = rrect(-19, -9.4, 12, 9.4, 3), C1 = rrect(-13, -7.4, 3, 7.4, 3), C2 = rrect(-12, -6.4, 2, 6.4, 2.2);
  const T = (r) => r.map((q) => ({ ...q, u: CX + q.u * K, v: CY + q.v * K })), L = (u, v, h) => P(CX + u * K, CY + v * K, Z + h * K);
  const taper = (sol, foot, top, inner, z0, z1) => put(sol, { sil: poly(hull([...ringAt(P, T(foot), Z + z0 * K), ...ringAt(P, T(top), Z + z1 * K)])), crease: open(ringAt(P, run(T(inner), front), Z + z1 * K)) });
  const wheel = (u, v, r) => poly(circ(r, 24).map((q) => L(u + q.u, v, 4.8 + q.v)));
  far.setAttribute("d", [-15, 15].map((u) => wheel(u, -8, 4.8)).join(""));
  taper(body, FOOT, SILL, IN, 3.4, 12);
  near.setAttribute("d", [-15, 15].map((u) => wheel(u, 11, 4.8)).join(""));
  hubs.setAttribute("d", [-15, 15].map((u) => wheel(u, 11, 2.4)).join(""));
  taper(cabin, C0, C1, C2, 12, 20);
  const onNose = (v, t) => L(lerp(12, 3, t), v * lerp(1, 0.82, t), 12 + 8 * t);
  glass.setAttribute("d", poly([onNose(-7.4, 0.14), onNose(7.4, 0.14), onNose(6.6, 0.84), onNose(-6.6, 0.84)]));
  lamps.setAttribute("d", [-5.6, 5.6].map((v) => poly(circ(1.5, 14).map((q) => L(24.8, v + q.u * 1.2, 8.4 + q.v)))).join(""));
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let wide = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, 0, -4], [116, 0, -4], [0, 92, -4], [116, 92, -4], [104, 18, 44], [CX, CY, 28]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (d, cls = "nf lo") => mk("path", { class: cls, d }, g);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const s = solid(g), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // the paved slab and the bay's painted lines
  box(0, 0, 116, 92, -4, 0, 4, 1.2);
  line(seg(P(10, 18, 0), P(96, 18, 0)) + seg(P(10, 80, 0), P(96, 80, 0)) + seg(P(10, 18, 0), P(10, 80, 0)) + seg(P(14, 74, 0), P(22, 74, 0)) + seg(P(14, 68, 0), P(22, 68, 0)));
  // the booking post: a pillar, its head and the phone in the cradle
  box(101, 14, 107, 20, 0, 30, 2, 0.8);
  box(99.5, 12, 108.5, 22, 30, 33, 2, 0.8);
  const phone = box(103, 13, 105, 21, 33, 46, 1, 0.5);
  line(poly([P(105, 14.2, 35), P(105, 19.8, 35), P(105, 19.8, 44), P(105, 14.2, 44)]));
  car(mk("g", {}, g), P, front);

  // the doors: a panel, the window frame over it and a handle, hinged at the front edge
  const doors = DOORS.map((dd) => {
    const s = solid(g), frame = mk("path", { class: "nf sil" }, s.g), handle = mk("path", { class: "nf lo" }, s.g);
    return { ...dd, s, frame, handle, sp: spring(0), drawn: NaN, hx: CX + dd.u * K };
  });
  function drawDoor(d) {
    const a = d.sp.x;
    if (Math.abs(a - d.drawn) < 1e-4) return;
    d.drawn = a;
    const L = d.len * K, D = (s, h) => P(d.hx - s * Math.cos(a), SIDE + s * Math.sin(a), Z + h * K);
    d.s.sil.setAttribute("d", poly([D(0, 3.8), D(L, 3.8), D(L, 12), D(0, 12)]));
    d.s.cr.setAttribute("d", open([D(0.6, 11), D(L - 0.6, 11)]));
    const lean = d.u > 0 ? 1 : 0;
    d.frame.setAttribute("d", open([D(0.4, 12), D(lean ? 3.6 : 0.6, 19.2), D(L - (lean ? 0.6 : 2.6), 19.2), D(L - 0.4, 12)]));
    d.handle.setAttribute("d", seg(D(L - 3.6, 10), D(L - 1.4, 10)));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const d of doors) { m = stepS(d.sp, dt) || m; drawDoor(d); }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let best = null;
    for (const d of doors) {
      let t = 0;
      if (p) {
        const [x, y] = unproj(C, p[0], p[1], 0), dist = Math.hypot(x - (d.hx - d.len * K * 0.5), y - SIDE);
        const f = dist < 30 ? 1 : dist < 60 ? lerp(1, 0.31, (dist - 30) / 30) : 0.09;
        t = clamp(f * rad(72) * wide, 0, rad(80));
      }
      d.sp.t = t;
      if (!best || t > best.sp.t) best = d;
    }
    for (const d of doors) d.s.sil.classList.toggle("hi", !!p && d === best);
    phone.sil.classList.toggle("hi", !p);
    read.textContent = p ? Math.round((best.sp.t * 180) / Math.PI) + "°" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  doors.forEach(drawDoor);
  aim(null);
  return { set: (v) => { wide = v; }, destroy: bag.dispose };
}

hairline({
  name: "carsharing",
  means: "A shared car in its bay beside a booking post: as the pointer nears, it unlocks and the doors swing open, nearest the widest.",
  rules: [1, 3, 4, 5, 8],
  range: [0.5, 1, 1.1],
  tour: [[169, 146], [215, 165], [300, 120], null],
  mount,
});
