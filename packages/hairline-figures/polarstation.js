/**
 * Polar research station: three pod modules on legs with ski feet, joined by
 * bellows, standing on a raft of ice with a radar dome and a tracked snow
 * vehicle. The module nearest the pointer is jacked up on its legs and the
 * others follow part of the way, the bellows shearing between them. At rest
 * the middle one stands highest, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, ringAt, rings, run, seg, spring, stepS,
  tdone, tset, tval, tween, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** The few solids this scene is built from, drawn with one camera. */
function kit(C) {
  const P = proj(C), front = facing(C);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const soft = (pts, r = 1) => poly(fillet(pts, pts.map(() => r)));
  const shape = (p, pts, r, cls = "sil") => line(p, soft(pts, r), cls);
  const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.9) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  // a round solid, straight or tapering
  const cone = (p, x, y, r0, r1, z0, z1) => {
    const s = solid(p);
    put(s, { sil: poly(hull(ringAt(P, disc(x, y, r0), z0).concat(ringAt(P, disc(x, y, r1), z1)))), crease: r1 > 1.5 ? open(ringAt(P, run(disc(x, y, r1 - 0.9), front), z1)) : "" });
    return s;
  };
  // a ground plate with a free, convex outline
  const plate = (p, pts, rr, b, z0, z1) => {
    const q = fillet(pts, pts.map(() => rr), 8), n = q.length, s = solid(p);
    const ring = (d) => q.map((c, i) => {
      const a = q[(i + n - 1) % n], e = q[(i + 1) % n], l = Math.hypot(e[0] - a[0], e[1] - a[1]) || 1, nu = (e[1] - a[1]) / l, nv = (a[0] - e[0]) / l;
      return { u: c[0] - nu * d, v: c[1] - nv * d, nu, nv };
    });
    put(s, prism(P, front, ring(0), ring(b), z0, z1));
    return s;
  };
  // a profile [s, z] pushed along x or y; its near face shows as an inset crease
  const on = (ax) => (ax === "x" ? (s, a, z) => P(a, s, z) : (s, a, z) => P(s, a, z));
  const extD = (prof, ax, a0, a1, dz = 0, r = 1) => {
    const q = on(ax), f = (a) => prof.map(([s, z]) => q(s, a, z + dz)), ss = prof.map((v) => v[0]), zz = prof.map((v) => v[1]);
    const cs = (Math.min(...ss) + Math.max(...ss)) / 2, cz = (Math.min(...zz) + Math.max(...zz)) / 2, ks = 1 - 1.1 / (Math.max(...ss) - cs), kz = 1 - 1.1 / (Math.max(...zz) - cz);
    const inn = prof.map(([s, z]) => q(cs + (s - cs) * ks, a1, cz + (z - cz) * kz + dz));
    return { sil: soft(hull(f(a0).concat(f(a1))), r), crease: soft(inn, r) };
  };
  const ext = (p, ...a) => { const s = solid(p); put(s, extD(...a)); return s; };
  // a pane, door or panel on a face: ax is the way the face looks
  const pane = (ax, at, s, z, w, h) => { const q = on(ax); return poly([q(s, at, z), q(s + w, at, z), q(s + w, at, z + h), q(s, at, z + h)]); };
  // a house with a pitched roof; a runs along the ridge, b across it
  const house = (p, ax, a0, b0, a1, b1, z, h, rise, e = 2.5, t = 2) => {
    const q = ax === "x" ? P : (a, b, v) => P(b, a, v), m = (b0 + b1) / 2, zE = z + h, zR = zE + rise, zl = zE - (e * rise) / (m - b0);
    shape(p, hull([q(a0, b1, z), q(a1, b1, z), q(a1, b0, z), q(a1, b0, zE), q(a1, m, zR), q(a0, m, zR), q(a0, b1, zE)]), 0.8);
    const A = a1 + e, B = a0 - e;
    shape(p, [q(A, m, zR + t), q(A, b0 - e, zl + t), q(A, b0 - e, zl), q(A, m, zR), q(A, b1 + e, zl), q(A, b1 + e, zl + t)], 0.5);
    return shape(p, hull([q(B, m, zR + t), q(A, m, zR + t), q(A, b1 + e, zl + t), q(B, b1 + e, zl + t), q(A, b1 + e, zl), q(B, b1 + e, zl)]), 0.8);
  };
  return { P, front, line, soft, shape, disc, box, cone, plate, ext, extD, pane, house, on };
}

const MODS = [[0, 36, 20], [45, 46, 31], [100, 36, 20]], REST = [11, 22, 13], FAV = 1, Y0 = 4, Y1 = 34;
const hex = (h) => [[Y0 + 6, 0], [Y1 - 6, 0], [Y1, 7], [Y1, h - 8], [Y1 - 7, h], [Y0 + 7, h], [Y0, h - 8], [Y0, 7]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-14, 60, -6], [12, 96, -6], [146, -2, -6], [134, 80, -6], [60, 4, 74], [12, 4, 62]], 200, 166);
  const K = kit(C), { P, line, box, cone, disc, pane } = K, g = mk("g", {}, svg);
  K.plate(g, [[-12, -8], [62, -14], [142, -8], [148, 36], [130, 78], [74, 92], [10, 94], [-18, 58]], 12, 2, -6, 0);
  line(g, [[-6, 46, 22], [62, 88, 14], [98, 60, 30], [120, 8, 16]].map(([x, y, w]) => seg(P(x, y, 0), P(x + w, y - 3, 0))).join(""));

  const mods = MODS.map(([x, w, h], k) => {
    const grp = mk("g", {}, g), legs = [];
    for (const [lx, ly] of [[x + 5, 9], [x + w - 5, 9], [x + 5, 29], [x + w - 5, 29]]) {
      box(grp, lx - 5, ly - 2, lx + 5, ly + 2, 0, 1.8, 1.8, 0.6);
      legs.push([solid(grp), rings(lx - 1.5, ly - 1.5, lx + 1.5, ly + 1.5, 1.5, 0.5)]);
    }
    const body = solid(grp), marks = line(grp, ""), mast = line(grp, "", "nf");
    const link = k < 2 ? [line(g, "", "sil"), line(g, "")] : null;
    return { k, x, w, h, legs, body, marks, mast, link, a: tween(REST[k]), v: REST[k] };
  });

  // the radar dome on its drum, and the snow vehicle
  cone(g, 14, 68, 15, 15, 0, 5);
  const arc = (r) => Array.from({ length: 25 }, (_, t) => { const c = P(14, 68, 5), q = Math.PI * (1 + t / 24); return [c[0] + r * C.S * Math.cos(q), c[1] + r * C.S * Math.sin(q)]; });
  line(g, poly(hull(arc(14).concat(ringAt(P, disc(14, 68, 14), 5)))), "sil");
  const dome = (f, t) => P(14 + 14 * Math.cos(t) * Math.cos(f), 68 + 14 * Math.cos(t) * Math.sin(f), 5 + 14 * Math.sin(t));
  line(g, [-0.2, 0.45, 1.1, 1.75].map((f) => open(Array.from({ length: 9 }, (_, i) => dome(f, (i / 8) * 1.5)))).join("") + open(Array.from({ length: 15 }, (_, i) => dome(-0.6 + (i / 14) * 2.8, 0.55))));
  const track = [[70, 2], [73, 0], [95, 0], [99, 3], [98, 7], [95, 8], [73, 8], [70, 6]];
  K.ext(g, track, "y", 54, 58);
  box(g, 71, 57, 98, 70, 4, 11, 2);
  K.ext(g, [[79, 11], [95, 11], [92, 22], [79, 22]], "y", 57, 69);
  line(g, pane("y", 69, 81, 14, 4, 5) + pane("y", 69, 87, 14, 4.5, 5));
  K.ext(g, track, "y", 69, 74);
  line(g, [76, 84.5, 93].map((x) => poly(Array.from({ length: 14 }, (_, t) => P(x + 2.2 * Math.cos(t * 0.449), 74, 4 + 2.2 * Math.sin(t * 0.449))))).join(""));
  box(g, 102, 54, 104, 75, 0.5, 8, 0.9, 0.6);

  function draw() {
    for (const m of mods) {
      const z = m.v, { x, w, h } = m;
      for (const [s, r] of m.legs) put(s, prism(P, K.front, r[0], r[1], 1.8, z + 3));
      put(m.body, K.extD(hex(h), "x", x, x + w, z, 2));
      const n = m.k === 1 ? 4 : 3, gap = (w - 6) / n;
      let d = seg(P(x + 1, Y1 - 7, z + h), P(x + w - 1, Y1 - 7, z + h)) + pane("x", x + w, 14, z + 5, 9, 11);
      for (let i = 0; i < n; i++) d += pane("y", Y1, x + 4 + i * gap, z + 8, gap - 3, h - 18 + (m.k === 1 ? 0 : 2));
      m.marks.setAttribute("d", d);
      if (m.k !== 1) { const t = z + h, q = x + w / 2; m.mast.setAttribute("d", seg(P(q, 16, t), P(q, 16, t + 17)) + seg(P(q - 4, 16, t + 12), P(q + 4, 16, t + 12)) + seg(P(q - 2.5, 16, t + 15), P(q + 2.5, 16, t + 15))); }
      if (m.link) {
        const nx = mods[m.k + 1], a = x + w, rib = (t) => { const q = lerp(a, nx.x, t), zz = lerp(z, nx.v, t); return [P(q, 12, zz + 15), P(q, 27, zz + 15), P(q, 27, zz + 5), P(q, 12, zz + 5)]; };
        m.link[0].setAttribute("d", poly(hull(rib(0).concat(rib(1)))));
        m.link[1].setAttribute("d", [0.25, 0.5, 0.75].map((t) => open(rib(t).slice(0, 3))).join(""));
      }
    }
  }
  let key = "";
  const B = register(stage, (_dt, now) => {
    let mv = false;
    for (const m of mods) { m.v = tval(m.a, now); if (!tdone(m.a, now)) mv = true; }
    const k2 = mods.map((m) => m.v).join();
    if (k2 !== key) { key = k2; draw(); }
    return mv;
  });
  bag.add(B.unregister);

  const mids = mods.map((m) => P(m.x + m.w / 2, 24, REST[m.k] + 8));
  function hit([sx, sy]) {
    let best = -1, bd = 62;
    mids.forEach((c, k) => { const d = Math.abs(c[0] - sx) + Math.max(0, Math.abs(c[1] - sy) - 45); if (d < bd) { bd = d; best = k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const m of mods) {
      tset(m.a, a < 0 ? REST[m.k] : [35, 17, 6][Math.abs(m.k - a)], now, from < 0 ? 0 : Math.abs(m.k - from) * stag);
      m.body.sil.classList.toggle("hi", m.k === (a < 0 ? FAV : a));
    }
    read.textContent = a < 0 ? "rest" : "350 cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "polarstation",
  means: "A polar station on ice: the module under the pointer is jacked up on its legs and the linked modules follow part way.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[130, 100], [200, 120], [270, 180], null],
  mount,
});
