/**
 * Quality control: a belt of machined parts, a camera gantry that rides on
 * the belt's two edges, a ramp down to the reject tray in front and the pass
 * tray at the belt's end. The pointer picks a part: the gantry rolls over to
 * it, and the part is pushed off the belt and down the ramp, while the others
 * close up behind it, staggered from it. At rest the camera looks at one
 * bright part. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the part
 * whose resting centre is nearest the pointer's screen x.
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

const N = 5, ZB = 20, BY = 22, FAV = 1, XS = [12, 30, 47, 65, 82], R = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, front, g, line, path, box, boxIn, cyl, cylIn, ring, fy, loop } = kit(svg, 1.92, 126, 84, 63, false, 63);
  let stag = value;
  const part = (s, x, y, z) => {
    cylIn(s.a, x, y, R, z, z + 5, 1.3); cylIn(s.b, x, y, 4.2, z + 5, z + 10, 0.9);
    s.c.setAttribute("d", ring(x, y, 1.8, z + 10));
  };
  const make = (p) => { const h = mk("g", {}, p); return { h, a: solid(h), b: solid(h), c: line(h, "") }; };
  const tray = (x0, y0, x1, y1, z) => {
    box(g, x0, y0, x1, y1, 0, z, 3, 1);
    line(g, poly(rrect(x0 + 2.4, y0 + 2.4, x1 - 2.4, y1 - 2.4, 2, 6).map((q) => P(q.u, q.v, z))), "");
    line(g, open([P(x0 + 2.6, y1 - 4, z - 3.5), P(x0 + 2.6, y0 + 2.6, z - 3.5), P(x1 - 4, y0 + 2.6, z - 3.5)]));
  };
  // the belt on its frame, with its rollers, then the pass tray at its end with the good parts stacked
  box(g, 0, 8, 94, 36, 0, ZB, 4, 1.6);
  for (const y of [11.5, 32.5]) path(g, [[2, y, ZB], [92, y, ZB]]);
  line(g, poly(loop("x", 94, 15, 12, 4))); line(g, poly(loop("x", 94, 29, 12, 4)));
  tray(99, 6, 123, 40, 9);
  for (const [x, y, z] of [[111, 15, 4], [111, 31, 4], [111, 31, 14]]) part(make(g), x, y, z);
  // the ramp and the reject tray
  tray(2, 48, 94, 80, 8);
  line(g, poly(fillet([P(4, 36, ZB - 1), P(92, 36, ZB - 1), P(92, 53, 6), P(4, 53, 6)], [3, 3, 3, 3], 4)), "sil");
  for (const x of [21, 38.5, 56, 73.5]) path(g, [[x, 37, ZB - 2], [x, 52, 6.6]]);
  part(make(g), 21, 72, 4); part(make(g), 56, 72, 4);

  // the gantry: two legs at the back, the parts, two legs in front, and the camera's hood over them
  const back = mk("g", {}, g), far = [solid(back), solid(back)];
  const parts = XS.map((x, k) => ({ k, s: make(g), out: tween(0), x: tween(x), last: "" }));
  const fore = mk("g", {}, g), near = [solid(fore), solid(fore)], hood = solid(fore), cam = solid(fore), eye = line(fore, "", "nf"), lamp = line(fore, "");
  const gx = tween(XS[FAV]);
  let gLast = NaN;
  function gantry(x) {
    if (x === gLast) return;
    gLast = x;
    [-11.5, 8.5].forEach((d, i) => { boxIn(far[i], x + d, 8, x + d + 3, 11, ZB, 46, 0.8, 0.5); boxIn(near[i], x + d, 33.5, x + d + 3, 36.5, ZB, 46, 0.8, 0.5); });
    boxIn(hood, x - 13, 6, x + 13, 38, 44, 51, 2.4, 1.2);
    boxIn(cam, x - 8, 15, x + 8, 29, 51, 63, 2, 1.1);
    eye.setAttribute("d", poly(loop("y", x, 29, 57, 4.4)) + fy(38, x - 8, 46, x + 8, 49, 1.4));
    lamp.setAttribute("d", poly(loop("y", x, 29, 57, 2.4)));
  }
  function draw(p, now) {
    const u = tval(p.out, now), x = tval(p.x, now), key = u.toFixed(3) + x.toFixed(2);
    if (key === p.last) return;
    p.last = key;
    const y = BY + 35 * u, z = y < 34 ? ZB : Math.max(4, ZB - (y - 34) * 0.84);
    part(p.s, x, y, z);
    const over = u > 0.32;
    if (over !== p.over) { p.over = over; if (over) fore.after(p.s.h); else fore.before(p.s.h); }
  }
  const B = register(stage, (_dt, now) => {
    let m = !tdone(gx, now);
    gantry(tval(gx, now));
    for (const p of parts) { draw(p, now); if (!tdone(p.out, now) || !tdone(p.x, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZB);
    if (x < -20 || x > 128 || y < -26 || y > 92) return -1;
    let a = 0;
    XS.forEach((v, k) => { if (Math.abs(P(v, BY + 10, ZB)[0] - sx) < Math.abs(P(XS[a], BY + 10, ZB)[0] - sx)) a = k; });
    return a;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    const now = performance.now();
    tset(gx, XS[a < 0 ? FAV : a], now, 0);
    for (const p of parts) {
      const d = a < 0 ? 0 : Math.abs(p.k - a);
      tset(p.out, p.k === a ? 1 : 0, now, d * stag);
      tset(p.x, XS[p.k] + (a < 0 || !d ? 0 : Math.sign(a - p.k) * (d === 1 ? 5 : 3)), now, d * stag);
      const on = p.k === (a < 0 ? FAV : a);
      p.s.a.sil.classList.toggle("hi", on); p.s.b.sil.classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : "part " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "qualitylab",
  means: "Quality control: the camera gantry rolls to the part under the pointer, and that part is pushed down to the reject tray.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 60],
  tour: [[150, 118], [190, 140], [230, 152], null],
  mount,
});
