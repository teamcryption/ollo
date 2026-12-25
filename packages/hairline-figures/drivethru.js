/**
 * Drive-through: a burger restaurant with a mansard roof and a burger on its
 * pole, a lane along its side, an order board and a serving window under an
 * awning. Two cars roll up the lane to where the pointer is, the second one
 * softer behind the first; the first is bright. At rest one waits short of the
 * window and one is at the board. The slider is how fast they close up.
 *
 * The pattern: a continuous place along one line (a spring per car), read on
 * the ground plane, which never moves.
 */
const {
  Cam, circ, clamp, disposer, facing, fillet, fit, hull, mk, open, pointer, poly, prism, proj,
  put, register, ringAt, rings, rrect, run, seg, solid, spring, stepS, unproj,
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

const WIN = 31, SPAN = 33, CY = 73;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, wire, at, box, cyl, taper, turn, fx, fy, fz } = kit(svg, 1.76, 140, 96, 0, [[8, 8, 42], [114, 16, 64]], 166);
  let reach = value, last = null;

  // the burger on its pole, behind everything
  cyl(g, 112, 16, 5, 0, 2); cyl(g, 112, 16, 1.6, 2, 42);
  turn(g, 112, 16, [[10, 38], [12.6, 39.6], [12.6, 42]]);
  turn(g, 112, 16, [[14.6, 42.6], [14.6, 46.4]]);
  const leaf = at(112, 16, 1, 96).map((q, i) => P(112 + q.nu * (15.4 + 0.5 * Math.cos(i / 2)), 16 + q.nv * (15.4 + 0.5 * Math.cos(i / 2)), 47.4 + 1.3 * Math.sin(i * Math.PI / 4)));
  line(g, poly(leaf), "");
  turn(g, 112, 16, [[13.4, 48.6], [13.8, 51], [12.4, 55], [9, 58.6], [4, 60.4]]);
  line(g, [[108, 24, 57.4], [113, 23, 58.6], [118, 20, 57.4], [112, 17, 60.2], [104, 19, 58.2], [116, 12, 59.6]].map(([x, y, z]) => seg(P(x, y, z), P(x + 1.4, y, z))).join(""));

  // the restaurant: walls, glass front, hatch, then the mansard roof
  box(g, 8, 8, 88, 44, 0, 27, 1.6);
  line(g, fx(88, 13, 3, 39, 22, 1));
  line(g, seg(P(88, 22, 3), P(88, 22, 22)) + seg(P(88, 30, 3), P(88, 30, 22)) + seg(P(88, 28.4, 10), P(88, 28.4, 15)));
  line(g, fy(44, 52, 8, 66, 21) + fy(44, 69, 8, 83, 21) + seg(P(8.6, 44, 4), P(87.4, 44, 4)));
  line(g, fy(44, 20, 8, 42, 22, 1), "");
  line(g, fy(44, 21.6, 9.4, 31, 20.6, 0.6));
  box(g, 18, 44, 44, 49, 6.6, 8.4, 0.9);
  taper(g, [33, 44.6, 38, 48], [33, 44.6, 38, 48], 8.4, 14, 0.7, 0.5);
  box(g, 4, 4, 92, 48, 27, 30, 2);
  taper(g, [5, 5, 91, 47], [15, 14, 81, 38], 30, 43, 2, 1);
  let ribs = "";
  for (let i = 1; i < 6; i++) ribs += seg(P(5 + i * 14.3, 47, 30.6), P(15 + i * 11, 38, 42));
  for (let i = 1; i < 3; i++) ribs += seg(P(91, 5 + i * 14, 30.6), P(81, 14 + i * 8, 42));
  line(g, ribs);
  box(g, 26, 18, 42, 30, 43, 49); cyl(g, 60, 25, 3.6, 43, 50);
  // the hatch's awning, sloped and striped
  line(g, poly(fillet([P(17, 44, 27), P(45, 44, 27), P(45, 53, 22.4), P(45, 53, 20.4), P(17, 53, 20.4), P(17, 53, 22.4)], Array(6).fill(0.8), 3)), "");
  line(g, [22.6, 28.2, 33.8, 39.4].map((x) => open([P(x, 44.6, 26.6), P(x, 53, 22.4), P(x, 53, 20.6)])).join("") + seg(P(17.6, 53, 22.4), P(44.4, 53, 22.4)));

  // the kerb, the order board and its speaker post, the lane's far edge
  box(g, 4, 54, 124, 58, 0, 1.6, 2);
  for (const x of [99, 117]) box(g, x, 52, x + 2.4, 54.4, 0, 10, 0.8);
  box(g, 96, 51.4, 122, 55, 10, 30, 1.2);
  line(g, fy(55, 98, 12, 105, 28) + fy(55, 106.4, 12, 113, 28) + fy(55, 114.4, 20.6, 120, 28) + fy(55, 114.4, 12, 120, 19));
  box(g, 94, 50, 124, 57, 30, 32, 1);
  wire(g, [[2, 90, 0], [132, 90, 0]], "nf dash");

  // a car, nose to the left, drawn round its middle
  const cars = [0, 1].map((k) => {
    const e = mk("g", {}, g), s = [line(e, "", "fo"), line(e, "", "sil"), line(e, ""), line(e, "", "sil"), line(e, ""), line(e, "", ""), line(e, "")];
    return { k, s, x: spring(WIN + SPAN + k * 46, k ? { k: 100 / 1.6, c: 18 / 1.26 } : undefined), was: NaN };
  });
  const wheel = (x, r) => poly(circ(r, 28).map((q) => P(x + q.u, CY + 9, 3.8 + q.v)));
  function draw({ s, x: { x } }) {
    const R = (a, b, i, z, r = 3) => ringAt(P, rrect(x + a, CY - 9 + i, x + b, CY + 9 - i, r, 5), z);
    s[0].setAttribute("d", poly(hull(R(-16, 16, 1, 0.4).concat(R(-16, 16, 1, 4)))));
    s[1].setAttribute("d", poly(hull([...R(-18, 18, 0, 2.6), ...R(-18, 18, 0, 7), ...R(-15, 17, 1, 10)])));
    s[2].setAttribute("d", open([P(x - 17, CY + 9, 7.4), P(x + 17, CY + 9, 7.4)]) + seg(P(x + 1, CY + 9, 3), P(x + 1, CY + 8.4, 10)) + poly(at(0, 0, 1.5, 16).map((q) => P(x - 14.6 + q.u, CY + 9, 6 + q.v * 0.8))) + fx(x + 18, CY - 7, 4.6, CY - 3, 6.8, 0.6) + fx(x + 18, CY + 3, 4.6, CY + 7, 6.8, 0.6));
    s[3].setAttribute("d", poly(hull(R(-9, 15, 1.4, 10).concat(R(-2, 11, 3, 18, 2.4)))));
    const on = (a, z) => { const t = (z - 10) / 8; return P(x + a, CY + 7.6 - 1.6 * t, z); };
    s[4].setAttribute("d", poly(fillet([on(-5.4, 11), on(1.6, 11), on(1.6, 16.8), on(-1, 16.8)], [0.9, 0.9, 0.9, 0.9])) + poly(fillet([on(3.4, 11), on(12.4, 11), on(9.8, 16.8), on(3.4, 16.8)], [0.9, 0.9, 0.9, 0.9])));
    s[5].setAttribute("d", wheel(x - 11, 3.8) + wheel(x + 11, 3.8));
    s[6].setAttribute("d", wheel(x - 11, 1.7) + wheel(x + 11, 1.7));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const c of cars) { if (stepS(c.x, dt)) m = true; if (c.x.x !== c.was) { c.was = c.x.x; draw(c); } }
    return m;
  });
  bag.add(B.unregister);
  cars[0].s[1].classList.add("hi"); cars[0].s[3].classList.add("hi");

  function aim(p) {
    last = p;
    const d = p ? SPAN * (1 - clamp(((100 - unproj(C, p[0], p[1], 0)[0]) / 60) * reach, 0, 1)) : SPAN;
    cars[0].x.t = WIN + d; cars[1].x.t = WIN + 46 + d;
    read.textContent = p ? (d / 5).toFixed(1) + " m" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

hairline({
  name: "drivethru",
  means: "A burger drive-through: the cars roll up the lane from the order board to the serving window, following the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.6, 1, 1.4],
  tour: [[210, 205], [165, 185], [125, 170], null],
  mount,
});
