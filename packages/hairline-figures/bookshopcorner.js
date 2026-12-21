/**
 * Comic shop: a six-sided spinner rack of comics stands in the middle of the
 * floor; a shelf of collectable figures runs along one wall over a cabinet,
 * and a long bin of back issues stands on the other under a row of covers.
 * The pointer spins the rack: across turns it, up and down picks the tier,
 * and the comic that comes round to the front is bright. At rest the rack is
 * left a little askew, one comic bright. The slider is how far it spins.
 *
 * The pattern: a continuous aim (terrain's spring, on an angle); the bright
 * comic is read from the angle's target, and the hit from the rack's axis.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, unproj,
  spring, stepS, tween, tset, tval, tdone, disposer, mk, pointer, put, register, solid,
} = HL;

/** The scene's slab, camera and few builders: boxes, rounds, tubes, marks on a face; walls on request. */
function kit(svg, S, W, D, H, walls, top = H) {
  const T = 4, C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, top], ...(walls ? [[-T, D, H], [W, -T, H]] : [])], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const boxIn = (s, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => { const [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const box = (p, ...a) => boxIn(solid(p), ...a);
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cylIn = (s, x, y, r, z0, z1, b = 0.8) => { put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1)); return s; };
  const cyl = (p, ...a) => cylIn(solid(p), ...a);
  const ring = (x, y, r, z) => poly(disc(x, y, r).map((q) => P(q.u, q.v, z)));
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const tubeD = (pts, r) => poly(hull(pts.flatMap((a, k) => ball(a, r[k] ?? r))));
  const tube = (p, pts, r, cls = "sil") => line(p, tubeD(pts, r), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const loop = (ax, x, y, z, r) => circ(r, 40).map((q) => (ax === "x" ? P(x, y + q.u, z + q.v) : P(x + q.u, y, z + q.v)));
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  if (walls) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, path, box, boxIn, cyl, cylIn, disc, ring, tube, tubeD, fy, fx, loop };
}

const CX = 70, CY = 68, AP = 19, HW = 9, TIERS = [60, 45, 30, 15], TH = 13.4, REST = 33;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, path, box, cyl, tube, fx, fy } = kit(svg, 1.8, 120, 112, 84, true);
  let reach = value;

  // a cover's picture, in its own -1..1 square: a burst, a round mask, a city, a bubble
  const ART = [
    [[...Array(16)].map((_, i) => { const a = i / 16 * Math.PI * 2, r = i % 2 ? 0.4 : 0.78; return [r * Math.cos(a), 0.1 + r * Math.sin(a) * 0.8]; })],
    [[...Array(20)].map((_, i) => { const a = i / 20 * Math.PI * 2; return [0.55 * Math.cos(a), 0.15 + 0.5 * Math.sin(a)]; }), [[-0.4, 0.1], [0, 0.25], [0.4, 0.1], [0.3, 0.4], [-0.3, 0.4]]],
    [[[-0.75, -0.8], [-0.75, 0.1], [-0.3, 0.1], [-0.3, 0.55], [0.15, 0.55], [0.15, -0.1], [0.7, -0.1], [0.7, -0.8]]],
    [[[-0.7, 0.7], [0.7, 0.7], [0.7, -0.05], [0, -0.05], [-0.35, -0.6], [-0.35, -0.05], [-0.7, -0.05]]],
  ];
  const art = (k, f) => ART[k % 4].map((s) => poly(s.map(([u, v]) => f(u, v)))).join("");

  // the wall over the bin: face-out comics on a ledge
  for (let i = 0; i < 4; i++) {
    const x = 18 + i * 25;
    line(g, fy(0.6, x, 49, x + 18, 75, 0.8), "");
    line(g, art(i + 1, (u, v) => P(x + 9 + u * 8, 0.6, 62 + v * 11)));
  }
  box(g, 12, 0, 116, 4, 46, 49, 0.8, 0.6);

  // the figures' shelf: a robot, a caped hero, a horned monster
  box(g, 0, 18, 13, 106, 42, 45, 1);
  const at = (y, z) => P(13, y, z);
  const shape = (y0, pts, r, cls = "sil") => line(g, poly(fillet(pts.map(([u, v]) => at(y0 + u, 45 + v)), pts.map((_, i) => r[i] ?? r), 4)), cls);
  const sym = (h) => [...h, ...h.slice().reverse().map(([u, v]) => [-u, v])];
  // robot
  shape(90, sym([[-2, 0], [-7, 0], [-6, 7], [-9, 8], [-9, 18], [-6, 19], [-6, 20], [-5.4, 21], [-5.4, 29]]), Array(18).fill(1.4));
  shape(90, [[-3.6, 24], [3.6, 24], [3.6, 27], [-3.6, 27]], Array(4).fill(1), "");
  shape(90, [[-3, 11], [3, 11], [3, 16], [-3, 16]], Array(4).fill(0.8));
  path(g, [[13, 90, 74], [13, 90, 78]], "nf");
  // hero
  shape(62, [[-11, 1], [-5, 22], [5, 22], [11, 1], [5, 3], [0, 1], [-5, 3]], Array(7).fill(1.6));
  shape(62, sym([[-0.6, 8], [-1, 0], [-4.4, 0], [-3.4, 11], [-7.4, 11], [-6, 21], [-1.6, 22]]), Array(14).fill(1.4));
  line(g, poly(circ(4, 24).map((q) => at(62 + q.u, 71 + q.v))), "sil");
  // monster
  shape(34, sym([[-1, 2], [-3, 0], [-8, 0], [-9, 10], [-8, 18], [-10, 26], [-5, 22]]), [1, 1, 2, 6, 3, 0.6, 2, 2, 0.6, 3, 6, 2, 1, 1]);
  line(g, poly(circ(3.2, 20).map((q) => at(34 + q.u, 60 + q.v))), "");
  shape(34, [[-5, 10], [5, 10], [3, 6], [-3, 6]], Array(4).fill(1));
  // the cabinet under them
  box(g, 0, 22, 20, 104, 0, 24, 2);
  for (const y of [23.5, 50.5, 77.5]) line(g, fx(20, y, 3, y + 25, 20, 1));

  // the back-issue bin: comics standing one behind the other
  box(g, 36, 6, 116, 30, 0, 22, 1.6, 1);
  line(g, poly(rrect(39, 9, 113, 27, 1, 4).map((q) => P(q.u, q.v, 22))));
  for (let i = 0; i < 12; i++) {
    const x = 43 + i * 5.8, t = i % 4 === 2 ? 5 : i % 5 === 1 ? 1.5 : 0;
    line(g, poly(fillet([P(x, 10, 22), P(x, 26, 22), P(x - 3, 26, 34 + t), P(x - 3, 10, 34 + t)], [0.5, 0.5, 1.4, 1.4], 3)), "");
  }

  // the spinner: a foot and a pole that stand still, a six-sided drum that turns
  cyl(g, CX, CY, 17, 0, 2.4, 1.4);
  cyl(g, CX, CY, 3, 2.4, 14, 0);
  const drum = line(g, "", "sil"), cap = line(g, "");
  const cards = [...Array(6)].map((_, f) => {
    const h = mk("g", {}, g);
    return { f, h, tiers: TIERS.map((z, t) => ({ z, k: f * 3 + t, sheet: line(h, "", ""), art: line(h, ""), lip: line(h, "", "nf") })) };
  });
  tube(g, [[CX, CY, 78], [CX, CY, 81]], 3);

  const sp = spring(REST);
  let last = NaN;
  function draw(deg) {
    if (Math.abs(deg - last) < 0.02) return;
    last = deg;
    const A = deg * Math.PI / 180, at = (a, d, u, z) => P(CX + d * Math.cos(a) - u * Math.sin(a), CY + d * Math.sin(a) + u * Math.cos(a), z);
    const hex = (d, z) => fillet([...Array(6)].map((_, i) => at(A + (i + 0.5) * Math.PI / 3, d / Math.cos(Math.PI / 6), 0, z)), Array(6).fill(3), 3);
    drum.setAttribute("d", poly(hull(hex(AP, 11).concat(hex(AP, 77)))));
    cap.setAttribute("d", poly(hex(AP - 1.6, 77)));
    for (const c of cards) {
      const a = A + c.f * Math.PI / 3, vis = Math.cos(a - Math.PI / 4) > 0.12;
      c.h.setAttribute("display", vis ? "inline" : "none");
      if (!vis) continue;
      for (const t of c.tiers) {
        const q = (u, v) => at(a, AP + 3.4 - 2.8 * v, u * HW, t.z + v * TH);
        t.sheet.setAttribute("d", poly(fillet([q(-0.92, 0), q(0.92, 0), q(0.92, 1), q(-0.92, 1)], Array(4).fill(1.4), 3)));
        t.art.setAttribute("d", art(t.k, (u, v) => q(u * 0.8, 0.5 + v * 0.45)));
        t.lip.setAttribute("d", open([at(a, AP + 0.4, -HW, t.z + 3), at(a, AP + 4, -HW, t.z + 2), at(a, AP + 4, HW, t.z + 2), at(a, AP + 0.4, HW, t.z + 3)]));
      }
    }
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(sp.x); return m; });
  bag.add(B.unregister);

  const mid = P(CX, CY, 44);
  function aim(p) {
    const on = p && Math.abs(p[0] - mid[0]) < 130 && Math.abs(p[1] - mid[1]) < 120;
    sp.t = on ? REST + clamp((p[0] - mid[0]) / 60, -1, 1) * reach : REST;
    let tier = 1, face = 0, best = -2;
    if (on) TIERS.forEach((z, t) => { if (Math.abs(P(CX + 14, CY + 14, z + 7)[1] - p[1]) < Math.abs(P(CX + 14, CY + 14, TIERS[tier] + 7)[1] - p[1])) tier = t; });
    for (const c of cards) { const v = Math.cos((sp.t + c.f * 60 - 45) * Math.PI / 180); if (v > best) { best = v; face = c.f; } }
    for (const c of cards) c.tiers.forEach((t, i) => t.sheet.classList.toggle("hi", c.f === face && i === tier));
    read.textContent = on ? Math.round(sp.t - REST) + "°" : "rest";
    B.wake();
  }
  draw(REST); aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "bookshopcorner",
  means: "A comic shop: the spinner rack turns with the pointer, and the comic that comes round to the front of its tier is bright.",
  rules: [1, 3, 5, 8],
  range: [70, 150, 240],
  tour: [[160, 150], [225, 190], [250, 140], null],
  mount,
});
