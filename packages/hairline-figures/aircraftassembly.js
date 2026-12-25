/**
 * Aircraft assembly: an airliner being joined in its hall. The fuselage and
 * tail rest in cradles; each wing, with its engine, stands on a trolley that
 * runs on floor rails. The pointer sets the gap: bring it in from a wing tip
 * to the fuselage and the wings roll in until they meet the body, the wing on
 * the pointer's side leading. At rest both wings wait a little way off, one
 * further than the other, the near one bright. The slider is how far the
 * other wing lags.
 *
 * The pattern: a continuous slide (one spring per wing); the hit is on the
 * wings' own plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.6, WZ = 21, MAX = 22, REST = [10, 17], SPAN = 56;
// the body's stations along x: radius and centre height
const BODY = [[-78, 1.8, 35], [-64, 5.6, 31.6], [-46, 9.8, 27.6], [-32, 11.5, 26], [34, 11.5, 26], [44, 10, 25.2], [51, 7, 24], [55, 3, 23]];

/** Small builders on one camera: boxes, round posts, round bars, lines and flat outlines. */
function kit(C, P) {
  const front = facing(C);
  const at = (ring, x, y) => ring.map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (to, x0, y0, x1, y1, z0, z1, r = 1.6, b = 0.9) => { const s = solid(to); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };
  const cyl = (s, x, y, r, z0, z1, b = 0.9) => { put(s, prism(P, front, at(circ(r, 28), x, y), at(circ(r - b, 28), x, y), z0, z1)); return s; };
  const ball = (p, r) => { const [a, b] = P(...p); return Array.from({ length: 16 }, (_, i) => [a + r * C.S * Math.cos(i * Math.PI / 8), b + r * C.S * Math.sin(i * Math.PI / 8)]); };
  const bar = (pts, r) => poly(hull(pts.flatMap((p) => ball(p, r))));
  const line = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: open(pts.map((q) => P(...q))) }, to);
  const flat = (to, pts, cls = "nf lo") => mk("path", { class: cls, d: poly(pts.map((q) => P(...q))) }, to);
  return { box, cyl, bar, line, flat };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let lag = value;
  const C = Cam(45, 0.5, S);
  fit(C, [[-86, -82, -4], [62, 82, -4], [62, -82, -4], [-86, 82, -4], [-76, 0, 66]], 200, 170);
  const P = proj(C), { box, cyl, bar, line, flat } = kit(C, P);
  const g = mk("g", {}, svg);
  box(g, -86, -82, 62, 82, -4, 0, 7, 2);
  // the trolleys' floor rails, and the hall's bay line
  for (const x of [-18, -2]) for (const s of [-1, 1]) line(g, [[x, s * 18, 0], [x, s * 77, 0]]);

  const wings = [-1, 1].map((s, k) => {
    const grp = mk("g", {}, g), dolly = solid(grp), post = mk("path", {}, grp), eng = mk("path", {}, grp), lip = mk("path", { class: "nf lo" }, grp);
    return { s, dolly, post, eng, lip, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), grp, gap: spring(REST[k]), last: NaN };
  });
  function draw(w) {
    const gap = w.gap.x;
    if (gap === w.last) return;
    w.last = gap;
    const y = (v) => w.s * (v + 10 + gap), o = fillet([[18, 0], [-16, 0], [-31, SPAN], [-22, SPAN]], [0.5, 0.5, 3, 3], 4);
    const top = o.map(([x, v]) => P(x, y(v), WZ + 2 + v * 0.07)), low = o.map(([x, v]) => P(x, y(v), WZ - 1 + v * 0.09));
    w.sil.setAttribute("d", poly(hull(top.concat(low))));
    const q = (x, v) => P(x, y(v), WZ + 2 + v * 0.07);
    w.cr.setAttribute("d", open([q(-10, 3), q(-22, 44)]) + open([q(12, 3), q(-21, 50)]));
    const ring = (x, r) => circ(r, 24).map((c) => P(x, y(20) + c.u, WZ - 3.6 + c.v));
    w.eng.setAttribute("d", poly(hull(ring(-8, 4.4).concat(ring(13, 6.2)))));
    w.lip.setAttribute("d", poly(ring(13, 4.9)) + poly(ring(13, 1.6)));
    const a = Math.min(y(27), y(39)), b = Math.max(y(27), y(39));
    put(w.dolly, prism(P, facing(C), ...rings(-21, a, 1, b, 2, 1), 0, 4));
    w.post.setAttribute("d", bar([[-12, y(33), 4], [-12, y(33), WZ]], 2.2));
  }

  const [far, near] = wings;
  // the body: far tailplane, cradles, tube, fin, near tailplane
  const plate = (to, pts, dz) => {
    const o = pts.map((p) => P(...p)), u = pts.map((p) => P(p[0] - dz[0], p[1] - dz[1], p[2] - dz[2]));
    mk("path", { class: "sil", d: poly(fillet(hull(o.concat(u)), hull(o.concat(u)).map(() => 2.4), 3)) }, to);
  };
  const tail = (s) => [[-58, s * 4, 33], [-72, s * 4, 33], [-82, s * 27, 35], [-74, s * 27, 35]];
  plate(g, tail(-1), [0, 0, 1.6]);
  for (const x of [-42, 30]) { box(g, x - 6, -13, x + 6, 13, 0, 5, 2); box(g, x - 3.5, -10, x + 3.5, 10, 5, 19, 2); }
  mk("path", { class: "sil", d: poly(hull(BODY.flatMap(([x, r, z]) => circ(r, 32).map((c) => P(x, c.u, z + c.v))))) }, g);
  const on = (x, deg) => {
    let i = 0; while (i < BODY.length - 2 && x > BODY[i + 1][0]) i++;
    const [a, b] = [BODY[i], BODY[i + 1]], t = (x - a[0]) / (b[0] - a[0]), r = a[1] + (b[1] - a[1]) * t, z = a[2] + (b[2] - a[2]) * t, e = deg * Math.PI / 180;
    return [x, r * Math.cos(e), z + r * Math.sin(e)];
  };
  const arc = (x, a, b) => Array.from({ length: 15 }, (_, i) => on(x, a + (b - a) * i / 14));
  line(g, arc(-32, -45, 128)); line(g, arc(26, -45, 128));
  for (let x = -27; x < 23; x += 5) line(g, [on(x, 18), on(x, 34)]);
  flat(g, [on(29, -12), on(29, 40), on(34, 40), on(34, -12)]);
  flat(g, [on(43, 36), on(49, 34), on(49, 84), on(43, 84)]); line(g, [on(43, 60), on(49, 60)]);
  plate(g, [[-50, 1, 36], [-74, 1, 37], [-84, 1, 65], [-74, 1, 65]], [0, 2, 0]);
  line(g, [[-70, 1, 39], [-80, 1, 63]]);
  plate(g, tail(1), [0, 0, 1.6]);
  g.append(near.grp);

  const B = register(stage, (dt) => wings.reduce((m, w) => { const go = stepS(w.gap, dt); draw(w); return go || m; }, false));
  bag.add(B.unregister);
  const light = (w) => wings.forEach((o) => o.sil.classList.toggle("hi", o === w));
  function leave() { wings.forEach((w, k) => { w.gap.t = REST[k]; }); light(near); read.textContent = "rest"; B.wake(); }
  function move([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, WZ);
    if (x < -96 || x > 72 || Math.abs(y) > 92) return leave();
    const gap = clamp((Math.abs(y) - 22) * 0.48, 0, MAX), lead = y < 0 ? far : near;
    wings.forEach((w) => { w.gap.t = w === lead ? gap : Math.min(MAX, gap * (1 + lag)); });
    light(lead);
    read.textContent = (gap / 4).toFixed(1) + " m";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { lag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aircraftassembly",
  means: "An airliner in its assembly hall: the closer the pointer comes to the fuselage, the closer the wings roll in on their trolleys.",
  rules: [1, 3, 5, 6],
  range: [0, 0.4, 1],
  tour: [[198, 172], [102, 188], [258, 108], null],
  mount,
});
