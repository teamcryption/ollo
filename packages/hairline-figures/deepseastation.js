/**
 * Underwater habitat: two domed modules on a patch of seabed, joined by a
 * tube on legs, with coral growing round them and a docking collar on the
 * big dome. A small submarine with its tower, portholes, rudder and screw
 * sits on its skids on two rails. The sub follows the pointer along the
 * rails: the nearer the pointer to the dome, the closer it creeps, until it
 * docks. At rest it waits a little way out, bright. The slider is the
 * spring's stiffness.
 *
 * The pattern: one part following the pointer along a line (spring).
 */
const {
  Cam, clamp, circ, facing, fit, hull, open, poly, prism, proj, rad, ringAt, rrect, run, seg, spring,
  stepS, unproj, disposer, mk, pointer, put, register, solid,
} = HL;

/** A ring turned by a radians and moved to (x, y). */
const turn = (ring, x, y, a) => {
  const c = Math.cos(a), s = Math.sin(a);
  return ring.map((q) => ({ u: x + q.u * c - q.v * s, v: y + q.u * s + q.v * c, nu: q.nu * c - q.nv * s, nv: q.nu * s + q.nv * c }));
};

/** The camera and its few builders: a turned box, a round, marks on a top. */
function kit(svg, S, pts, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const setBar = (s, x, y, a, u0, v0, u1, v1, z0, z1, r = 1, b = 0.7) => put(s, prism(P, front,
    turn(rrect(u0, v0, u1, v1, r, 4), x, y, a), turn(rrect(u0 + b, v0 + b, u1 - b, v1 - b, Math.max(r - b, 0.2), 4), x, y, a), z0, z1));
  const bar = (p, ...q) => { const s = solid(p); setBar(s, ...q); return s; };
  const box = (p, x0, y0, x1, y1, z0, z1, r, b) => bar(p, 0, 0, 0, x0, y0, x1, y1, z0, z1, r, b);
  const disc = (x, y, r, n = 40) => turn(circ(r, n), x, y, 0);
  const cyl = (p, x, y, r, z0, z1, b = 0.9) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1)); return s; };
  const top = (z, ring) => poly(ringAt(P, ring, z));
  return { C, P, front, g, line, setBar, bar, box, disc, cyl, top };
}
const AX = -30, AY = 14, AR = 24, BX = 28, BY = -32, BR = 19, SY = 14, SZ = 12, REST = 32, LEN = 38;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const bed = Array.from({ length: 60 }, (_, k) => {
    const a = (k / 60) * Math.PI * 2, r = 77 + 3 * Math.sin(3 * a + 1) + 2 * Math.cos(5 * a);
    return { u: r * Math.cos(a), v: r * Math.sin(a), nu: Math.cos(a), nv: Math.sin(a) };
  });
  const { C, P, front, g, line, bar, box, disc, cyl } = kit(svg, 1.98, bed.flatMap((q) => [[q.u, q.v, -6], [q.u, q.v, 0]]).concat([[AX, AY, AR + 12]]), 160);
  const ss = solid(g);
  put(ss, { sil: poly(hull(ringAt(P, bed, -6).concat(ringAt(P, bed, 0)))), crease: open(ringAt(P, run(bed.map((q) => ({ ...q, u: q.u * 0.98, v: q.v * 0.98 })), front), 0)) });
  line(g, seg(P(0, SY - 4, 0), P(74, SY - 4, 0)) + seg(P(0, SY + 4, 0), P(74, SY + 4, 0)) + seg(P(-50, -40, 0), P(-38, -46, 0)));

  // a dome: a collar ring, then the cap as the hull of its latitudes; portholes sit on the sphere
  const dome = (x, y, R, ports) => {
    cyl(g, x, y, R + 2, 0, 5, 1);
    const s = solid(g), lat = [];
    for (let e = 0; e <= 90; e += 10) lat.push(...ringAt(P, disc(x, y, Math.max(R * Math.cos(rad(e)), 0.3), 48), 5 + R * Math.sin(rad(e))));
    put(s, { sil: poly(hull(lat)), crease: open(ringAt(P, run(disc(x, y, R * Math.cos(rad(22)), 48), front), 5 + R * Math.sin(rad(22)))) });
    line(s.g, ports.map(([az, el, r]) => {
      const a = rad(az), e = rad(el), n = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
      const t1 = [-Math.sin(a), Math.cos(a), 0], t2 = [-Math.sin(e) * Math.cos(a), -Math.sin(e) * Math.sin(a), Math.cos(e)];
      return poly(Array.from({ length: 20 }, (_, k) => {
        const f = (k / 20) * Math.PI * 2, p = [0, 1, 2].map((j) => R * n[j] + r * (Math.cos(f) * t1[j] + Math.sin(f) * t2[j]));
        return P(x + p[0], y + p[1], 5 + p[2]);
      }));
    }).join(""), "nf");
    return s;
  };
  // a branch of coral: rounded fingers splayed from one foot
  const coral = (x, y, fingers) => fingers.forEach(([dx, dy, h, r]) => {
    const pts = [];
    for (let k = 0; k <= 4; k++) { const t = k / 4; pts.push(...ringAt(P, disc(x + dx * t * t, y + dy * t * t, r * (1 - 0.25 * t), 16), h * t)); }
    pts.push(...ringAt(P, disc(x + dx, y + dy, r * 0.5, 16), h + r * 0.6));
    mk("path", { d: poly(hull(pts)), class: "" }, g);
  });
  coral(-58, -10, [[-4, 2, 14, 2.2], [3, -3, 19, 2.4], [6, 4, 11, 2]]);
  dome(AX, AY, AR, [[45, 30, 5], [80, 14, 3.2], [12, 14, 3.2]]);
  cyl(g, AX, AY, 3.5, 5 + AR - 1, 5 + AR + 4, 0.8);
  // the tube to the small dome, standing on two legs
  const dx = BX - AX, dy = BY - AY, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  const tube = (a, b, r) => hull([a, b].flatMap((t) => Array.from({ length: 20 }, (_, k) => {
    const f = (k / 20) * Math.PI * 2; return P(AX + ux * t - uy * r * Math.cos(f), AY + uy * t + ux * r * Math.cos(f), 10 + r * Math.sin(f));
  })));
  for (const t of [L * 0.4, L * 0.62]) bar(g, AX + ux * t, AY + uy * t, Math.atan2(uy, ux), -1.4, -1.4, 1.4, 1.4, 0, 8, 0.6, 0.4);
  const tb = solid(g);
  tb.sil.setAttribute("d", poly(tube(AR - 3, L - BR + 3, 5)));
  tb.cr.setAttribute("d", poly(tube(L * 0.5 - 1.2, L * 0.5 + 1.2, 5.6)));
  dome(BX, BY, BR, [[45, 26, 4], [95, 12, 2.6]]);
  coral(52, -4, [[-3, -3, 12, 2], [4, 1, 17, 2.3], [1, 5, 9, 1.8]]);
  // the docking collar, facing the rails
  const col = solid(g);
  col.sil.setAttribute("d", poly(hull([AX + AR - 3, 0.6].flatMap((x) => ringAt(P, [], 0).concat(Array.from({ length: 24 }, (_, k) => { const f = (k / 24) * Math.PI * 2; return P(x, SY + 7 * Math.cos(f), SZ + 7 * Math.sin(f)); }))))));
  col.cr.setAttribute("d", poly(Array.from({ length: 24 }, (_, k) => { const f = (k / 24) * Math.PI * 2; return P(0.6, SY + 4.6 * Math.cos(f), SZ + 4.6 * Math.sin(f)); })));

  // the submarine: skids, hull, tower, rudder and screw, redrawn as it slides
  const sub = mk("g", {}, g), sk = solid(sub), hullS = solid(sub), ports = line(sub, "", "nf lo"), tower = solid(sub), rud = solid(sub), screw = line(sub, "", "");
  coral(-30, 52, [[-5, 3, 13, 2.2], [2, 4, 18, 2.4], [5, -2, 10, 1.9]]);
  coral(22, 50, [[-3, 2, 9, 1.8], [3, 1, 13, 2]]);
  cyl(g, -4, 40, 6, 0, 3, 1);
  const prof = [[0, 3], [1.5, 5.8], [4, 7.4], [8, 8], [27, 8], [33, 6.6], [LEN, 3.6]];
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw() {
    const n = sp.x;
    if (n === last) return;
    last = n;
    const sec = (x, r, m = 24) => Array.from({ length: m }, (_, k) => { const f = (k / m) * Math.PI * 2; return P(n + x, SY + r * Math.cos(f), SZ + r * Math.sin(f)); });
    put(sk, prism(P, front, rrect(n + 6, SY - 5, n + 32, SY + 5, 2, 4), rrect(n + 6.8, SY - 4.2, n + 31.2, SY + 4.2, 1.4, 4), 0, 3.6));
    hullS.sil.setAttribute("d", poly(hull(prof.flatMap(([x, r]) => sec(x, r)))));
    hullS.cr.setAttribute("d", open(sec(24, 8, 40).filter((_, k) => k >= 3 && k <= 17)));
    ports.setAttribute("d", [9, 14.5, 20].map((x) => poly(Array.from({ length: 16 }, (_, k) => { const f = (k / 16) * Math.PI * 2; return P(n + x + 1.8 * Math.cos(f), SY + 7.2, SZ + 2 + 1.8 * Math.sin(f)); }))).join(""));
    put(tower, prism(P, front, rrect(n + 11, SY - 2.6, n + 22, SY + 2.6, 2.4, 4), rrect(n + 11.8, SY - 1.8, n + 21.2, SY + 1.8, 1.6, 4), SZ + 6, SZ + 13.5));
    rud.sil.setAttribute("d", poly(hull([P(n + 31, SY, SZ + 5), P(n + 37, SY, SZ + 4), P(n + 38.5, SY, SZ + 11), P(n + 35, SY, SZ + 11), P(n + 31, SY + 0.7, SZ + 5), P(n + 38.5, SY + 0.7, SZ + 11)])));
    screw.setAttribute("d", poly(sec(LEN + 1.6, 5, 24)) + poly(sec(LEN + 2, 1.4, 12)));
  }
  draw();
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  hullS.sil.classList.add("hi");

  function aim(p) {
    const q = p && unproj(C, p[0], p[1], SZ), on = q && Math.hypot(q[0], q[1] - 6) < 86;
    sp.t = on ? clamp(q[0] - 12, 0, 36) : REST;
    read.textContent = on ? (sp.t < 0.5 ? "docked" : Math.round(sp.t / 3) + " m") : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); }, destroy: bag.dispose };
}

hairline({
  name: "deepseastation",
  means: "A seabed habitat of two domes joined by a tube: the little sub on its rails creeps in and docks as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[280, 205], [200, 152], [150, 150], null],
  mount,
});
