/**
 * Salon floor plan: an open-top hair salon. Four styling stations stand along
 * the back wall, each an arched mirror over a shelf with a swivel chair on its
 * foot; two backwash basins with their recliners line the left wall, and the
 * reception desk and a waiting bench are by the door. The styling chairs turn
 * from their mirrors to face the pointer and pump up, the nearest highest. At
 * rest they face the mirrors, a little askew, one bright. The slider is how
 * high a chair may go.
 *
 * The pattern: a falloff over a row (terrain), two springs per chair, the aim
 * and the height; the hit is on the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, rrect, seg, spring, stepS,
  tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

// Straight-edged masonry: boxes [x0, y0, x1, y1, f] joined into one shell. Lines between joined boxes
// are left out, convex verticals too. zb and zt give the foot and the top, as functions of (x, y, f).
function shell(P, list, b, zb, zt) {
  const [x0, y0, x1, y1, f] = b, e = 0.05;
  const at = (x, y) => list.reduce((m, o) => (o !== b && x > o[0] && x < o[2] && y > o[1] && y < o[3] ? Math.max(m, o[4]) : m), 0);
  const T = (x, y) => P(x, y, zt(x, y, f)), B = (x, y) => P(x, y, zb(x, y, f));
  const line = (Q, ax, ay, bx, by) => Array.from({ length: 5 }, (_, i) => Q(lerp(ax, bx, i / 4), lerp(ay, by, i / 4)));
  let sil = "", lo = "";
  const side = (ax, ay, bx, by, nx, ny, front) => {
    const alongX = ay === by, lo0 = alongX ? ax : ay, hi0 = alongX ? bx : by, cuts = [lo0, hi0];
    for (const o of list) for (const c of alongX ? [o[0], o[2]] : [o[1], o[3]]) if (c > lo0 && c < hi0) cuts.push(c);
    cuts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) {
      const p = cuts[i], q = cuts[i + 1]; if (q - p < 0.01) continue;
      const n = at(alongX ? (p + q) / 2 : ax + nx * e, alongX ? ay + ny * e : (p + q) / 2);
      const s = alongX ? [p, ay, q, ay] : [ax, p, ax, q];
      if (n < f) sil += open(line(T, ...s));
      if (front && n === 0) sil += open(line(B, ...s));
    }
  };
  side(x0, y0, x1, y0, 0, -1, false); side(x0, y0, x0, y1, -1, 0, false);
  side(x0, y1, x1, y1, 0, 1, true); side(x1, y0, x1, y1, 1, 0, true);
  for (const [x, y, flush, c] of [[x0, y1, Math.max(at(x0 - e, y1 - e), at(x0 + e, y1 + e)), at(x0 - e, y1 + e)], [x1, y0, Math.max(at(x1 - e, y0 - e), at(x1 + e, y0 + e)), at(x1 + e, y0 - e)]]) {
    const m = Math.max(flush, c); if (m < f) sil += seg(m ? P(x, y, zt(x, y, m)) : B(x, y), T(x, y));
    else if (c >= f) lo += seg(B(x, y), T(x, y));
  }
  const face = (ax, ay, bx, by) => poly(line(B, ax, ay, bx, by).concat(line(T, bx, by, ax, ay)));
  const top = poly(line(T, x0, y0, x1, y0).concat(line(T, x1, y0, x1, y1), line(T, x1, y1, x0, y1), line(T, x0, y1, x0, y0)));
  return { skin: [face(x0, y1, x1, y1), face(x1, y1, x1, y0), top], sil, lo };
}
// Paint order for boxes {b: [x0, y0, x1, y1]}: a box goes before one that stands nearer on x or on y.
function order(items) {
  const first = (a, b) => a[2] <= b[0] + 0.01 || a[3] <= b[1] + 0.01;
  const left = items.slice(), out = [];
  while (left.length) {
    const i = left.findIndex((a) => left.every((o) => o === a || !first(o.b, a.b) || first(a.b, o.b)));
    out.push(left.splice(Math.max(i, 0), 1)[0]);
  }
  return out;
}
// One open-top area: its walls [x0, y0, x1, y1, share of the height, window], then its furniture, far to near.
function kit(P, front, S) {
  const line = (to, d, cls = "nf lo") => mk("path", { d, class: cls }, to);
  const disc = (x, y, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const blob = (pts, r) => poly(hull(pts.flatMap((q) => { const c = P(...q); return circ(r * S, 12).map((e) => [c[0] + e.u, c[1] + e.v]); })));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1) => { const s = solid(p), [m, n] = rings(x0, y0, x1, y1, r, 0.8); put(s, prism(P, front, m, Math.min(x1 - x0, y1 - y0) > 2.2 ? n : null, z0, z1)); return s; };
  const drum = (p, x, y, r, z0, z1) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), r > 2 ? disc(x, y, r - 0.8) : null, z0, z1)); return s; };
  function area(to, walls, Z, HI, fill) {
    const items = [], sils = [];
    for (const w of walls) items.push({ b: w, make: (p) => {
      const d = shell(P, walls, w, () => Z, (_x, _y, f) => Z + HI * f), mx = (w[0] + w[2]) / 2, my = (w[1] + w[3]) / 2, up = Z + HI * 0.95;
      for (const k of d.skin) line(p, k, "fo");
      line(p, d.lo); sils.push(line(p, d.sil, "nf sil"));
      if (w[5]) line(p, (w[2] - w[0] > w[3] - w[1] ? seg(P(w[0], my, up), P(w[2], my, up)) : seg(P(mx, w[1], up), P(mx, w[3], up))) + seg(P(mx, my, Z + HI * w[4]), P(mx, my, up)));
    } });
    const item = (b, make) => items.push({ b, make }); // a piece is a stack of boxes [x0, y0, x1, y1, z0, z1, r]; a round one a stack of drums [r, z0, z1]
    const piece = (parts, more) => item([Math.min(...parts.map((q) => q[0])), Math.min(...parts.map((q) => q[1])), Math.max(...parts.map((q) => q[2])), Math.max(...parts.map((q) => q[3]))], (p) => {
      for (const [x0, y0, x1, y1, z0, z1, r] of parts) box(p, x0, y0, x1, y1, Z + z0, Z + z1, r);
      if (more) more(p);
    });
    const round = (x, y, parts, more) => item([x - parts[0][0], y - parts[0][0], x + parts[0][0], y + parts[0][0]], (p) => {
      for (const [r, z0, z1] of parts) drum(p, x, y, r, Z + z0, Z + z1);
      if (more) more(p);
    });
    const flat = (x0, y0, x1, y1, r, z) => poly(ringAt(P, rrect(x0, y0, x1, y1, r, 4), Z + z));
    fill({ item, piece, round, flat, at: (x, y, z) => P(x, y, Z + z) });
    for (const it of order(items)) it.make(to); return sils;
  }
  return { line, disc, blob, box, drum, area };
}

const W = 130, D = 84, T = 2.6, HI = 20, CY = 25, CX = [34, 60, 86, 112], SKEW = [-20, 14, -36, 22], FAV = 2;
const WALLS = [[0, 0, W, T, 1], [0, T, T, D, 1], [T, D - T, 42, D, 0.2], [42, D - T, 84, D, 0.2], [104, D - T, W, D, 0.2], [W - T, T, W, D - T, 0.2]];
const spin = (ring, a, cx, cy) => ring.map((q) => {
  const c = Math.cos(a), s = Math.sin(a);
  return { u: cx + q.u * c - q.v * s, v: cy + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c };
});
const wrap = (a) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let max = value;
  const C = Cam(45, 0.5, 1.84);
  fit(C, [[0, 0, HI + 8], [W + 3, -3, 0], [-3, D + 3, 0], [W + 3, D + 3, -4]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), { line, disc, blob, box, drum, area } = kit(P, front, C.S);
  box(g, -3, -3, W + 3, D + 3, -4, 0, 3);

  // a chair's footprints, facing +x: seat, footrest, two arms and the back
  const SEAT = rings(-7.4, -7.4, 7.4, 7.4, 3, 1), FOOT = rings(4, -4.6, 12.6, 4.6, 2, 0.8), ARML = rings(-7, -9.8, 5.6, -7.4, 1, 0.5), ARMR = rings(-7, 7.4, 5.6, 9.8, 1, 0.5), BACK = rings(-10.8, -8, -7.4, 8, 1.6, 0.8);
  const chairs = CX.map((x, k) => { const rest = -Math.PI / 2 + SKEW[k] * Math.PI / 180; return { x, k, rest, a: spring(rest), z: spring([0, 1, 2.5, 0][k]), da: NaN, dz: NaN }; });

  area(g, WALLS, 0, HI, ({ item, piece, round, flat, at }) => {
    for (const ch of chairs) {
      // the station: an arched mirror on the wall, its shelf and two bottles
      item([ch.x - 8, T, ch.x + 8, 8], (p) => {
        const arch = (r, z0) => poly([at(ch.x - r, T, z0), ...Array.from({ length: 13 }, (_, i) => at(ch.x - r * Math.cos((i / 12) * Math.PI), T, 20 + r * Math.sin((i / 12) * Math.PI))), at(ch.x + r, T, z0)]);
        line(p, arch(6.4, 9), "sil");
        line(p, arch(5, 10.4));
        box(p, ch.x - 8, T, ch.x + 8, 7.4, 6.6, 8.4, 0.8);
        for (const x of [-5.4, 5]) drum(p, ch.x + x, 5, 1.1, 8.4, 12);
      });
      item([ch.x - 11, CY - 11, ch.x + 11, CY + 11], (p) => {
        drum(p, ch.x, CY, 6, 0, 1.2);
        ch.post = solid(p);
        ch.parts = [["foot", FOOT, 4, 6.2], ["seat", SEAT, 6, 9.4], ["l", ARML, 8, 12.6], ["r", ARMR, 8, 12.6], ["back", BACK, 8, 22]].map(([id, r, z0, z1]) => ({ id, r, z0, z1, s: solid(p), m: r[0].reduce((m, q) => m + q.u, 0) / r[0].length, n: r[0].reduce((m, q) => m + q.v, 0) / r[0].length }));
        ch.el = p;
      });
    }
    // the basins: a pillar with its bowl on the left wall, a recliner in front
    for (const y of [40, 61]) {
      piece([[3.4, y, 13, y + 14, 0, 11, 2]], (p) => line(p, flat(5, y + 2, 11.6, y + 12, 3, 11), ""));
      item([13.2, y, 36, y + 14], (p) => {
        box(p, 17, y + 2, 25, y + 12, 0, 4, 1.4);
        line(p, blob([[16, y + 2, 6], [16, y + 12, 6], [27, y + 2, 5], [27, y + 12, 5]], 1.2), "sil");
        line(p, blob([[27, y + 3, 5], [27, y + 11, 5], [33, y + 3, 2], [33, y + 11, 2]], 0.9), "sil");
        line(p, blob([[16.6, y + 2, 7], [16.6, y + 12, 7], [12.6, y + 2, 14], [12.6, y + 12, 14]], 1.2), "sil");
      });
    }
    // reception by the door: an L-shaped counter with a till, and a waiting bench with a round table
    piece([[94, 48, 120, 55, 0, 9, 1.6], [94, 55, 101, 66, 0, 9, 1.6]], (p) => { line(p, seg(at(101.6, 55, 1), at(119, 55, 1))); box(p, 108, 49.4, 115, 53.6, 9, 14, 0.8); });
    piece([[48, 70, 78, 73, 0, 9, 1.2], [48, 60, 78, 70, 0, 5, 1.6]], (p) => line(p, seg(at(58, 60.6, 5), at(58, 70, 5)) + seg(at(68, 60.6, 5), at(68, 70, 5))));
    round(63, 50, [[4.6, 0, 4]]);
    item([118, 70, 126, 79], (p) => { drum(p, 121, 74, 3.6, 0, 6); for (const [x, y, z] of [[116, 75, 12], [126, 73, 13], [119, 74, 17], [123, 73, 18]]) line(p, blob([[121, 74, 6], [(121 + x) / 2, (74 + y) / 2, z - 3], [x, y, z]], 1), "sil"); });
  });

  function draw(ch) {
    const a = ch.a.x, z = ch.z.x;
    if (Math.abs(a - ch.da) < 1e-4 && Math.abs(z - ch.dz) < 1e-3) return;
    ch.da = a; ch.dz = z;
    put(ch.post, prism(P, front, disc(ch.x, CY, 1.7), null, 1.2, 6 + z));
    for (const q of ch.parts) put(q.s, prism(P, front, spin(q.r[0], a, ch.x, CY), spin(q.r[1], a, ch.x, CY), q.z0 + z, q.z1 + z));
    // paint order round the post: the part farthest from the viewer first
    const key = (q) => (q.id === "seat" ? 0 : (q.m - q.n) * Math.sin(a) + (q.m + q.n) * Math.cos(a)), id = ch.parts.slice().sort((p, q) => key(p) - key(q));
    const order = id.map((q) => q.id).join();
    if (order !== ch.order) { ch.order = order; for (const q of id) ch.el.append(q.s.g); }
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const ch of chairs) { if (stepS(ch.a, dt)) m = true; if (stepS(ch.z, dt)) m = true; draw(ch); }
    return m;
  });
  bag.add(B.unregister);

  let at = null;
  function move(p) {
    const q = p && unproj(C, p[0], p[1], 0);
    at = q && q[0] > -14 && q[1] > -14 && q[0] < W + 14 && q[1] < D + 14 ? p : null;
    const d = at && chairs.map((ch) => Math.hypot(q[0] - ch.x, q[1] - CY)), near = at ? d.indexOf(Math.min(...d)) : -1;
    chairs.forEach((ch, i) => {
      // a pointer on the chair itself turns it to the room
      const aim = !at ? ch.rest : d[i] < 9 ? Math.PI / 2 : Math.atan2(q[1] - CY, q[0] - ch.x);
      ch.a.t += wrap(aim - ch.a.t);
      ch.z.t = at ? max * Math.max(0.6, Math.exp(-(((d[i] - d[near]) / 46) ** 2))) : [0, 1, 2.5, 0][i];
      for (const s of ch.parts) s.s.sil.classList.toggle("hi", i === (at ? near : FAV));
    });
    read.textContent = at ? `${Math.round(Math.abs(wrap(chairs[near].a.t + Math.PI / 2)) * 180 / Math.PI)}°` : "rest";
    B.wake();
  }
  move(null);
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { max = v; move(at); }, destroy: bag.dispose };
}

hairline({
  name: "salonplan",
  means: "A hair salon from above its walls: the styling chairs turn from their mirrors to face the pointer, the nearest pumped up.",
  rules: [1, 3, 5, 8],
  range: [10, 16, 18],
  tour: [[167, 160], [230, 196], [269, 210], null],
  mount,
});
