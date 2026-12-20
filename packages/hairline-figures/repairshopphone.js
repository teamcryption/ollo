/**
 * Phone repair shop: a bench against two walls with a stereo microscope, a
 * cabinet of small parts drawers, a pegboard of drivers, and one phone taken
 * apart in its jig: back, battery, board, frame and screen stacked on four
 * pins. The layers spread up the pins as the pointer climbs the phone, and the
 * gap under the one it is at opens widest. At rest they sit a little apart,
 * the screen bright. The slider is how far they spread.
 *
 * The pattern: a stack along one axis, a spring per layer; the pick is a fixed
 * band of the screen's height, never a moving plate.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, mk, open, pointer, poly, prism, proj,
  put, register, ringAt, rings, rrect, run, seg, solid, spring, stepS,
} = HL;

/** The base slab, with two back walls when H is given, and the few builders; every one is rounded and opaque. */
function kit(svg, S, W, D, H, top, cy, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], ...(H ? [[-T, -T, H], [-T, D, H], [W, -T, H]] : []), ...top], 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const wire = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const at = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, Math.min(b, (x1 - x0) * 0.3, (y1 - y0) * 0.3));
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.7) => {
    const s = solid(p);
    put(s, prism(P, front, at(x, y, r), r > b * 2 ? at(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a solid whose top is smaller than its foot: [x0, y0, x1, y1] for each
  const taper = (p, f, t, z0, z1, r = 1.5, b = 0.9) => {
    const s = solid(p), a = rrect(...f, r, 4), c = rrect(...t, r, 4), i = rrect(t[0] + b, t[1] + b, t[2] - b, t[3] - b, r, 4);
    put(s, { sil: poly(hull(ringAt(P, a, z0).concat(ringAt(P, c, z1)))), crease: open(ringAt(P, run(i, front), z1)) });
    return s;
  };
  // a solid of revolution: the hull of its rings [r, z]
  const turn = (p, x, y, prof, cls = "sil") => line(p, poly(hull(prof.flatMap(([r, z]) => ringAt(P, at(x, y, r), z)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  const fz = (z, x0, y0, x1, y1, r = 0.8) => poly(rrect(x0, y0, x1, y1, r, 4).map((q) => P(q.u, q.v, z)));
  box(g, -T, -T, W, D, -4, 0, 4, 1.4);
  if (H) {
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  }
  return { C, P, front, g, line, wire, at, box, cyl, taper, turn, fx, fy, fz };
}

const N = 5, ZB = 30, X0 = 15, X1 = 79, Y0 = 38, Y1 = 74, REST = [0, 3.6, 7.2, 11, 17], TH = [2.4, 2, 1.6, 1.6, 2];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, g, line, at, box, cyl, turn, fx, fy, fz } = kit(svg, 1.72, 116, 98, 88, [], 164);
  let reach = value, last = null;

  // the parts drawers on one wall
  box(g, 56, 0, 108, 9, 46, 82, 1.2);
  let dr = "", kn = "";
  for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) { const x = 58 + i * 12.2, z = 48 + j * 16.5; dr += fy(9, x, z, x + 11, z + 15, 1); kn += seg(P(x + 4, 9, z + 7), P(x + 7, 9, z + 7)); }
  line(g, dr + kn);
  // the pegboard on the other: drivers, pliers' rail
  line(g, fx(0, 14, 44, 84, 80, 1.6), "");
  for (const [y, h] of [[22, 12], [30, 9], [38, 12], [46, 9]]) line(g, fx(0, y - 2, 74 - h, y + 2, 74, 1.6), "");
  line(g, [[22, 12], [30, 9], [38, 12], [46, 9]].map(([y, h]) => seg(P(0, y, 74 - h), P(0, y, 74 - h - 11))).join("") + poly(circ(9, 40).map((q) => P(0, 67 + q.u, 63 + q.v))) + poly(circ(6.4, 40).map((q) => P(0, 67 + q.u, 63 + q.v))));

  // the bench: drawers one side, legs the other, a soft mat
  box(g, 8, 24, 28, 80, 0, 22, 1.2);
  line(g, fy(80, 10, 13, 26, 20) + fy(80, 10, 3, 26, 11) + seg(P(15, 80, 16.5), P(21, 80, 16.5)) + seg(P(15, 80, 7), P(21, 80, 7)));
  for (const y of [26, 76]) box(g, 102, y, 106, y + 4, 0, 22, 0.8);
  box(g, 5, 20, 110, 84, 22, 26, 2.4, 1);
  line(g, fz(26, 9, 31, 86, 80, 3));

  // the jig, its four pins, and the phone's five layers
  box(g, X0 - 3, Y0 - 3, X1 + 3, Y1 + 3, 26, 29, 2.4);
  const PINS = [[X0 + 4, Y0 + 4], [X1 - 4, Y0 + 4], [X0 + 4, Y1 - 4], [X1 - 4, Y1 - 4]];
  const pins = line(g, "", "nf dash");
  const lay = REST.map((z, k) => { const e = mk("g", {}, g); return { k, s: spring(z), was: NaN, sil: line(e, "", "sil"), a: line(e, "", k === 1 ? "" : "nf lo"), b: line(e, "") }; });
  const ov = (x, y, r, z) => poly(at(x, y, r, 28).map((q) => P(q.u, q.v, z)));
  function draw(l) {
    const i = l.k === 1 ? 4 : l.k === 2 ? 2.4 : 0, z = ZB + l.s.x, t = z + TH[l.k], r = i ? 3 : 6;
    const full = rrect(X0 + i, Y0 + i, X1 - i, Y1 - i, r, 6);
    l.sil.setAttribute("d", poly(hull(ringAt(P, full, z).concat(ringAt(P, full, t)))));
    const In = (b) => fz(t, X0 + i + b, Y0 + i + b, X1 - i - b, Y1 - i - b, Math.max(1, r - b));
    l.a.setAttribute("d", [
      In(1.2),
      fz(t, X0 + 23, Y0 + 7, X1 - 8, Y1 - 7, 1.6) + fz(t, X0 + 7, Y0 + 7, X0 + 19, Y1 - 7, 1.6),
      fz(t, X0 + 5, Y0 + 5, X0 + 20, Y1 - 5, 1) + fz(t, X1 - 15, Y0 + 5, X1 - 5, Y1 - 5, 1),
      In(1) + In(4),
      In(1.6),
    ][l.k]);
    l.b.setAttribute("d", [
      ov(X0 + 9, Y0 + 8, 3, t) + ov(X0 + 9, Y0 + 16, 3, t),
      seg(P(X0 + 26, Y0 + 11, t), P(X0 + 26, Y1 - 11, t)),
      fz(t, X0 + 8, Y0 + 8, X0 + 15, Y0 + 15, 0.6) + fz(t, X0 + 8, Y0 + 17.5, X0 + 17, Y0 + 22, 0.6) + [26, 30, 34].map((x) => seg(P(X0 + x, Y0 + 8, t), P(X0 + x, Y1 - 8, t))).join(""),
      "",
      fz(t, X0 + 3.4, Y0 + 11, X0 + 5.4, Y1 - 11, 0.9) + seg(P(X0 + 18, Y1 - 6, t), P(X0 + 30, Y0 + 6, t)) + seg(P(X0 + 23, Y1 - 6, t), P(X0 + 35, Y0 + 6, t)),
    ][l.k]);
  }
  const drawPins = () => pins.setAttribute("d", PINS.map(([x, y]) => seg(P(x, y, 29), P(x, y, ZB + lay[N - 1].s.x))).join(""));

  // the microscope, beside the jig, its head leaning over the bench
  box(g, 88, 24, 106, 46, 26, 28.4, 2.4); cyl(g, 100, 30, 1.8, 28.4, 62);
  box(g, 92, 27, 104, 40, 50, 56, 2); turn(g, 96, 38, [[3, 38], [4.6, 42], [4.6, 47]]); turn(g, 96, 38, [[5.6, 47], [6, 49], [6, 58], [4.4, 60]]);
  for (const [x, y] of [[93.6, 40.4], [98.4, 35.6]]) { turn(g, x, y, [[2.1, 59], [2.1, 66]]); line(g, poly(ringAt(P, at(x, y, 1.4), 66))); }
  // a stool before the bench
  cyl(g, 60, 92, 5, 0, 1.4); cyl(g, 60, 92, 1.2, 1.4, 13); cyl(g, 60, 92, 7, 13, 16.4);

  const B = register(stage, (dt) => {
    let m = false, top = false;
    for (const l of lay) { if (stepS(l.s, dt)) m = true; if (l.s.x !== l.was) { l.was = l.s.x; draw(l); top = l.k === N - 1 || top; } }
    if (top) drawPins();
    return m;
  });
  bag.add(B.unregister);

  const yLo = P(51, 55, ZB)[1], yHi = P(51, 55, ZB + 48)[1];
  function aim(p) {
    last = p;
    const act = p ? clamp(Math.floor((yLo + 8 - p[1]) / (yLo + 8 - yHi) * N), 0, N - 1) : N - 1;
    let z = 0;
    lay.forEach((l, k) => {
      if (k) z += p ? reach * (8.4 + 8 * clamp(1 - Math.min(Math.abs(k - act), Math.abs(k - 1 - act)) / 2, 0, 1)) : REST[k] - REST[k - 1];
      l.s.t = z;
      l.sil.classList.toggle("hi", k === act);
    });
    read.textContent = p ? Math.round(z) + " mm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "repairshopphone",
  means: "A phone repair bench: the phone's back, battery, board, frame and screen spread up their pins under the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.9, 1.1],
  tour: [[184, 180], [184, 146], [184, 117], null],
  mount,
});
