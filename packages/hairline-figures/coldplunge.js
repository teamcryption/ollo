/**
 * Sauna and cold plunge: a barrel sauna on its cradles, with a chimney and a
 * round-topped door, beside a round wooden tub with two steps. The pointer
 * picks hot or cold: near the sauna its door swings wide and the tub's lid
 * shuts, near the tub the lid folds back off the water and the door closes.
 * At rest the door stands ajar, bright, and the lid is half folded. The slider
 * is how far they open.
 *
 * The pattern: a choice of two, each with its own tween; the hit is the
 * nearer of two fixed points on the screen.
 */
const {
  Cam, circ, facing, fillet, fit, hull, open, poly, prism, proj, rad, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and the few builders everything here is made with. */
function kit(svg, S, ext, cy = 166) {
  const C = Cam(45, 0.5, S);
  fit(C, ext, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const boxAt = (s, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, 0.3 * Math.min(x1 - x0, y1 - y0)));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const box = (p, ...a) => boxAt(solid(p), ...a);
  const cyl = (p, x, y, r, z0, z1, b = 0.8, n = 36) => { const s = solid(p); put(s, prism(P, front, disc(x, y, r, n), disc(x, y, r - b, n), z0, z1)); return s; };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  // flat shapes on the planes y = y and x = x
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const shape = (pts, r = 2) => poly(fillet(pts.map((q) => P(...q)), Array(pts.length).fill(r), 4));
  return { C, P, front, g, line, box, boxAt, cyl, ball, pill, fy, fx, shape };
}

const YC = 34, ZC = 35, R = 29, XA = 4, XB = 66, HY = 23, DW = 22, TX = 42, TY = 96, TR = 24, TZ = 25;
const REST = [62, 118], FULL = [118, 172];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const { P, g, line, box, cyl, pill } = kit(svg, 1.78, [[-4, 126, -4], [108, -2, -4], [108, 126, -4], [-4, -2, -4], [18, YC, 82]]);
  box(g, -4, -2, 108, 126, -4, 0, 5, 1.6);
  line(g, [16, 32, 48, 64, 80, 96].map((x) => seg(P(x, 0, 0), P(x, 124, 0))).join(""));

  // the barrel: cradles, staves, four hoops, the chimney on its back
  const ring = (x, r, a0 = 0, a1 = 360, n = 60) => Array.from({ length: n }, (_, i) => { const a = rad(a0 + (a1 - a0) * i / (a1 - a0 === 360 ? n : n - 1)); return P(x, YC + r * Math.cos(a), ZC + r * Math.sin(a)); });
  box(g, 10, YC - 22, 18, YC + 22, 0, 15); box(g, 52, YC - 22, 60, YC + 22, 0, 15);
  line(g, poly(hull(ring(XA, R).concat(ring(XB, R)))), "sil");
  const stave = [];
  for (let a = -36; a <= 120; a += 13) stave.push(seg(P(XA, YC + R * Math.cos(rad(a)), ZC + R * Math.sin(rad(a))), P(XB, YC + R * Math.cos(rad(a)), ZC + R * Math.sin(rad(a)))));
  line(g, stave.join(""));
  for (const x of [14, 17, 53, 56]) line(g, open(ring(x, R, -51, 129, 40)), "nf");
  line(g, poly(ring(XB, R)), "nf sil"); line(g, poly(ring(XB, R - 3)));
  cyl(g, 20, YC, 4, ZC + R - 1.4, 76, 0.8, 24); cyl(g, 20, YC, 6, 76, 79, 1, 24);

  // the doorway, with two benches inside, and the door on its hinge
  const DOOR = fillet([[0, 14], [DW, 14], [DW, 55], [0, 55]], [1, 1, 10, 10], 8);
  line(g, poly(DOOR.map(([s, z]) => P(XB, HY + s, z))), "");
  line(g, seg(P(XB, HY + 8, 24), P(XB, HY + DW, 24)) + seg(P(XB, HY + 8, 24), P(XB, HY + 8, 34)) + seg(P(XB, HY, 34), P(XB, HY + 8, 34)) + seg(P(XB, HY + 8, 24), P(XB, HY + 8, 14)));
  const dg = mk("g", {}, g), leaf = line(dg, "", "sil"), leafIn = line(dg, "");

  // the tub: staves and hoops, the water with its rings, the steps, a bucket
  cyl(g, TX, TY, TR, 0, TZ, 2.4, 56);
  const arc = (r, z, a0, a1) => open(Array.from({ length: 30 }, (_, i) => { const a = rad(a0 + (a1 - a0) * i / 29); return P(TX + r * Math.cos(a), TY + r * Math.sin(a), z); }));
  line(g, Array.from({ length: 13 }, (_, i) => { const a = rad(-39 + i * 14); return seg(P(TX + TR * Math.cos(a), TY + TR * Math.sin(a), 0.6), P(TX + TR * Math.cos(a), TY + TR * Math.sin(a), TZ - 0.6)); }).join(""));
  line(g, arc(TR, 6, -45, 135) + arc(TR, 18, -45, 135), "nf");
  line(g, poly(ringAt(P, disc(TX, TY + 6, 9), TZ - 1)) + poly(ringAt(P, disc(TX, TY + 6, 4.6), TZ - 1)));
  const half = (a, n) => Array.from({ length: 33 }, (_, i) => {
    const t = rad(i * 180 / 32), v = TR * Math.sin(t), c = Math.cos(rad(a)), s = Math.sin(rad(a));
    return P(TX + TR * Math.cos(t), TY + v * c - n * s, TZ + 0.4 + v * s + n * c);
  });
  line(g, poly(hull(half(180, -0.1).concat(half(180, -2)))), "sil"); line(g, open(half(180, -2)));
  const lg = mk("g", {}, g), lid = line(lg, "", "sil"), lidIn = line(lg, "");
  box(g, 68, 84, 81, 108, 0, 14); box(g, 81, 84, 94, 108, 0, 7);
  cyl(g, 92, 58, 6, 0, 9, 0.8, 28); pill(g, [91, 57, 9.5], [99, 47, 19], 0.8);

  const tw = REST.map((v) => tween(v)), last = [NaN, NaN];
  function drawDoor(a) {
    const c = Math.cos(rad(a)), s = Math.sin(rad(a)), at = (n) => ([u, z]) => P(XB + 0.4 + u * s + n * c, HY + u * c - n * s, z);
    leaf.setAttribute("d", poly(hull(DOOR.map(at(0)).concat(DOOR.map(at(2))))));
    const f = at(c > s ? 2 : 0), edge = Math.abs(c - s) < 0.16;
    leafIn.setAttribute("d", edge ? "" : poly(fillet([[5, 32], [DW - 5, 32], [DW - 5, 49], [5, 49]], [1, 1, 5.5, 5.5], 5).map(f)) + seg(f([DW - 3, 25]), f([DW - 3, 31])) + seg(f([4, 21]), f([DW - 6, 21])));
  }
  function drawLid(a) {
    // past upright the lid shows its underside; its board lines go on the face we see
    const n = a > 90 ? -2 : 2;
    lid.setAttribute("d", poly(hull(half(a, 0).concat(half(a, n)))));
    const f = half(a, a > 90 ? 0 : n);
    lidIn.setAttribute("d", [0.3, 0.6].map((k) => seg(f[Math.round(16 - 16 * Math.sqrt(1 - k * k))], f[Math.round(16 + 16 * Math.sqrt(1 - k * k))])).join("") + seg(f[1], f[31]));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    tw.forEach((t, i) => {
      const v = tval(t, now);
      if (v !== last[i]) { last[i] = v; (i ? drawLid : drawDoor)(v); }
      if (!tdone(t, now)) m = true;
    });
    return m;
  });
  bag.add(B.unregister);

  const mids = [P(XB - 12, YC, ZC), P(TX, TY, TZ)];
  let act = -2;
  function pick(a) {
    act = a;
    const now = performance.now();
    tw.forEach((t, i) => tset(t, a < 0 ? REST[i] : i === a ? FULL[i] * reach : i ? 2 : 4, now, a >= 0 && i !== a ? 90 : 0));
    leaf.classList.toggle("hi", a < 1); lid.classList.toggle("hi", a === 1);
    read.textContent = a < 0 ? "rest" : a ? "4 °C" : "85 °C";
    B.wake();
  }
  pick(-1);
  bag.add(pointer(stage, {
    move: (p) => { const d = mids.map((m) => Math.hypot(p[0] - m[0], p[1] - m[1])), a = Math.min(...d) > 130 ? -1 : d[1] < d[0] ? 1 : 0; if (a !== act) pick(a); },
    leave: () => pick(-1),
  }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; if (act >= 0) pick(act); }, destroy: bag.dispose };
}

hairline({
  name: "coldplunge",
  means: "A barrel sauna and a cold plunge tub: near the sauna its door swings wide, near the tub the lid folds back off the water.",
  rules: [1, 3, 5, 8],
  range: [0.6, 0.9, 1],
  tour: [[253, 137], [140, 187], [117, 171], null],
  mount,
});
