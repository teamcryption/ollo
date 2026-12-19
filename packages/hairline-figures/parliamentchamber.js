/**
 * Parliament chamber: a horseshoe of three stepped tiers of seats under a
 * curved, pilastered wall, facing the speaker's high-backed chair and desk
 * across the clerks' table. Seats rise to vote around the pointer, the nearest
 * highest. At rest a few stand uneven, one bright. The slider is how far the
 * vote spreads.
 *
 * The pattern: a falloff by distance over a field, one spring per seat; each
 * seat is picked on its own resting top.
 */
const {
  Cam, circ, facing, fit, hull, open, poly, prism, proj, rings,
  ringAt, unproj, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const MID = 225, TIERS = [[29, 3, 9], [44, 8, 13], [59, 13, 17]], DEPTH = 15, SPAN = 104, TOP = 17;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.8);
  fit(C, [[-55, 55, -4], [55, -55, -4], [53, 53, -4], [-53, -53, 50]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  let reach = value;
  const line = (d, cls = "nf lo", to = g) => mk("path", { d, class: cls }, to);
  const polar = (r, a, z) => { const t = (a * Math.PI) / 180; return P(r * Math.cos(t), r * Math.sin(t), z); };
  const arc = (r, a0, a1, z, n = 48) => Array.from({ length: n + 1 }, (_, i) => polar(r, a0 + ((a1 - a0) * i) / n, z));
  // a curved step: its outer face, its two ends, its inner face, then its top
  const sector = (r0, r1, z0, z1, span) => {
    const a = MID - span, b = MID + span;
    line(poly([...arc(r1, a, b, z0), ...arc(r1, b, a, z1)]), "sil");
    for (const e of [a, b]) line(poly([polar(r0, e, z0), polar(r1, e, z0), polar(r1, e, z1), polar(r0, e, z1)]), "");
    line(poly([...arc(r0, a, b, z0), ...arc(r0, b, a, z1)]), "");
    line(poly([...arc(r0, a, b, z1), ...arc(r1, b, a, z1)]), "sil");
  };
  // a box turned to a heading, its own u axis pointing along it
  const turned = (ring, a, cx = 0, cy = 0) => { const c = Math.cos(a), s = Math.sin(a); return ring.map((q) => ({ u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c })); };
  const shape = (u0, v0, u1, v1, a, cx, cy, r = 1.4, b = 0.8) => rings(u0, v0, u1, v1, r, b).map((k) => turned(k, a, cx, cy));
  const D = Math.PI / 4;
  const box = (u0, v0, u1, v1, z0, z1, r, b) => { const [a, i] = shape(u0, v0, u1, v1, D, 0, 0, r, b), s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };

  // the round floor, the wall with its pilasters and doors
  const s0 = solid(g);
  put(s0, prism(P, front, circ(79, 72), circ(77.5, 72), -4, 0));
  sector(74.5, 78, 0, 52, 90);
  line(open(arc(74.5, MID - 89, MID + 89, 46)));
  line(open(arc(74.5, MID - 89, MID + 89, 43)));
  for (let a = MID - 80; a <= MID + 81; a += 20) line(poly([...arc(74.5, a - 2, a + 2, 18, 4), ...arc(74.5, a + 2, a - 2, 43, 4)]), "");
  for (let a = MID - 70; a < MID + 80; a += 20) line(poly([...arc(74.5, a - 4.6, a + 4.6, 20, 6), ...Array.from({ length: 13 }, (_, i) => polar(74.5, a + 4.6 * Math.cos((i / 12) * Math.PI), 33 + 6 * Math.sin((i / 12) * Math.PI)))]));

  // the tiers from the outside in, each with its seats
  const seats = [];
  for (let k = 2; k >= 0; k--) {
    const [r, z, n] = TIERS[k];
    sector(r, r + DEPTH, 0, z, SPAN);
    const row = Array.from({ length: n }, (_, i) => {
      const deg = MID + (2 * (i / (n - 1)) - 1) * (SPAN - 7 + k), a = (deg * Math.PI) / 180, x = (r + 6.6) * Math.cos(a), y = (r + 6.6) * Math.sin(a);
      const rest = 13 * Math.exp(-(((deg - MID + 48) / 24) ** 2)) * (0.5 + 0.25 * k) + ((i * 5 + k * 3) % 4) * 0.5;
      return { k, i, x, y, z, rest, a };
    }).sort((p, q) => p.x + p.y - q.x - q.y);
    for (const s of row) {
      const o = mk("g", {}, g);
      Object.assign(s, { pad: shape(-4.6, -4.6, 2.6, 4.6, s.a, s.x, s.y, 1.6, 0.9), rear: shape(2, -4.6, 4.6, 4.6, s.a, s.x, s.y, 1.2, 0.5), back: solid(o), seat: solid(o), h: spring(s.rest), last: NaN });
      seats.push(s);
    }
  }
  const FAV = seats.reduce((b, s, i) => (s.rest > seats[b].rest ? i : b), 0);
  function lift(s) {
    const z = s.z, h = s.h.x;
    put(s.back, prism(P, front, s.rear[0], s.rear[1], z, z + h + 11));
    put(s.seat, prism(P, front, s.pad[0], s.pad[1], z, z + h + 4.5));
  }

  // the clerks' table, then the speaker's dais, desk and high-backed chair
  box(-10, -7, 4, 7, 0, 7, 2, 1.1);
  box(-7, -4.5, 1, 4.5, 7, 7.8, 0.8, 0.4);
  box(24, -25, 66, 25, 0, 3, 3, 1.4);
  box(29, -20, 63, 20, 3, 6, 3, 1.2);
  box(31, -16, 39, 16, 6, 15, 1.6, 0.9);
  box(30, -17.5, 40.5, 17.5, 15, 17, 1.6, 0.9);
  for (const v of [-15, 15]) box(48, v - 5, 56, v + 5, 6, 13, 1.4, 0.8);
  box(46, -6, 56, 6, 6, 14, 1.4, 0.8);
  const [bk] = shape(54, -7, 57, 7, D, 0, 0, 1.2, 0.5);
  const crown = (u, i) => { const c = Math.SQRT1_2, q = (v, z) => P((u - v) * c, (u + v) * c, z); return [q(7 - i, 6 + i), ...Array.from({ length: 17 }, (_, j) => { const t = (j / 16) * Math.PI; return q((7 - i) * Math.cos(t), 30 + (7 - i) * Math.sin(t)); }), q(-7 + i, 6 + i)]; };
  line(poly(hull(ringAt(P, bk, 6).concat(crown(54, 0), crown(57, 0)))), "sil");
  line(poly(crown(57, 0)), "");
  line(poly(crown(57, 2.4)));

  const B = register(stage, (dt) => {
    let m = false;
    for (const s of seats) {
      if (stepS(s.h, dt)) m = true;
      if (s.h.x !== s.last) { s.last = s.h.x; lift(s); }
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    let act = FAV, best = Infinity;
    if (p) seats.forEach((s, i) => { const [x, y] = unproj(C, p[0], p[1], s.z + 4.5), d = Math.hypot(x - s.x, y - s.y); if (d < best) { best = d; act = i; } });
    const o = seats[act];
    let votes = 0;
    seats.forEach((s, i) => {
      const d = Math.hypot(s.x - o.x, s.y - o.y) / (62 * reach);
      s.h.t = p ? TOP * Math.max(0, 1 - d * d) : s.rest;
      if (s.h.t > 4) votes++;
      s.seat.sil.classList.toggle("hi", i === act);
      s.back.sil.classList.toggle("hi", i === act);
    });
    read.textContent = p ? votes + " votes" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "parliamentchamber",
  means: "A parliament chamber: seats in the horseshoe rise to vote around the pointer, facing the speaker's chair.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[120, 150], [200, 120], [290, 150], null],
  mount,
});
