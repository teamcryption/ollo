/**
 * Reception lobby: two walls of a lobby with a round reception desk before a
 * slatted panel, a lift, a sofa with its low table and a tall plant. The
 * pointer opens the lift, from shut at the doors' left to wide open at their
 * right, and the luggage trolley waiting inside rolls out as they part. At
 * rest the doors stand a hand apart, bright. The slider is how quickly they
 * follow.
 *
 * The pattern: a continuous opening (one spring), read along the lift on the
 * wall's plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The room's camera and its few builders: boxes, rounds, loaves, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  // a round ended solid between two world points: a loaf, a towel, a stone
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const pill = (p, a, b, r, cls = "sil") => line(p, poly(hull(ball(a, r).concat(ball(b, r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  const top = (z, x0, y0, x1, y1, r = 1) => poly(rrect(x0, y0, x1, y1, r, 6).map((q) => P(q.u, q.v, z)));
  // openings through the two walls, their far edges d behind the face
  const holeY = (p, y, x0, z0, x1, z1, d) => {
    line(p, fy(y, x0, z0, x1, z1), "");
    line(p, open([P(x0 + d, y, z1), P(x0 + d, y, z0 + 0.816 * d), P(x1, y, z0 + 0.816 * d)]));
  };
  const holeX = (p, x, y0, z0, y1, z1, d) => {
    line(p, fx(x, y0, z0, y1, z1), "");
    line(p, open([P(x, y0 + d, z1), P(x, y0 + d, z0 + 0.816 * d), P(x, y1, z0 + 0.816 * d)]));
  };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  // the world x under a screen point, on the plane y = y
  const wallX = (p, y) => (p[0] - C.ox) / C.S / Math.SQRT1_2 + y;
  return { C, P, front, g, line, box, cyl, pill, fy, fx, top, holeY, holeX, wallX };
}
const X0 = 46, X1 = 100, ZT = 62, MID = (X0 + X1) / 2, HALF = (X1 - X0) / 2, REST = 0.1, DEEP = 17;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { P, front, g, line, box, cyl, pill, fy, fx, top, wallX } = kit(svg, 1.82, 110, 104, 78);
  const arc = (x, y, r, a0, a1, z, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const a = lerp(a0, a1, i / n); return P(x + r * Math.cos(a), y + r * Math.sin(a), z); });

  // the slatted panel and a round clock behind the desk
  line(g, fx(0, 14, 0, 86, 66), "");
  for (let y = 20; y < 86; y += 11) line(g, seg(P(0, y, 1), P(0, y, 65)));
  line(g, poly(circ(8, 40).map((q) => P(0, 50 + q.u, 50 + q.v))), "");
  line(g, open([P(0, 50, 55.5), P(0, 50, 50), P(0, 46.4, 48)]), "nf");

  // the lift: its frame, the cabin, and a floor dial above
  line(g, fy(0, X0 - 4, 0, X1 + 4, ZT + 4, 1), "");
  line(g, fy(0, X0, 0, X1, ZT, 0.4), "");
  const zf = 0.816 * DEEP, bx = X0 + DEEP;
  line(g, open([P(bx, 0, ZT), P(bx, 0, zf), P(X1, 0, zf)]) + seg(P(bx, 0, zf), P(X0, 0, 0)), "nf");
  line(g, fy(0, bx + 5, zf + 23, X1 - 3, ZT - 3, 1), "nf");
  line(g, seg(P(bx + 3, 0, zf + 18), P(X1, 0, zf + 18)) + seg(P(bx + 3, 0, zf + 16), P(X1, 0, zf + 16)), "nf");
  for (let k = 0; k < 5; k++) line(g, poly(circ(1.3, 14).map((q) => P(MID - 10 + k * 5 + q.u, 0, 70.6 + q.v))));
  line(g, fy(0, 36, 26, 39, 34, 0.8), "");
  const doors = [0, 1].map(() => ({ sil: line(g, "", "sil"), cr: line(g, "") }));

  // a plant: a tub and arching leaves
  const plant = (p, x, y, s) => {
    cyl(p, x, y, 5 * s, 0, 11 * s, 1);
    for (const [a, r, h] of [[3.9, 8, 30], [5.4, 11, 25], [2.4, 11, 25], [4.7, 5, 36], [0, 12, 19], [1.6, 12, 19], [0.8, 8, 24]]) {
      const l = [], e = [];
      for (let i = 0; i <= 10; i++) {
        const t = i / 10, d = r * s * t, z = s * (11 + (h - 11) * Math.sin(t * 2)), q = P(x + d * Math.cos(a), y + d * Math.sin(a), z), w = 4.4 * s * Math.sin(Math.PI * t ** 0.8);
        l.push([q[0] - w * 0.8, q[1] - w * 0.5]); e.unshift([q[0] + w * 0.8, q[1] + w * 0.5]);
      }
      line(p, poly(l.concat(e.slice(1, -1))), "sil");
    }
  };

  // the trolley that rolls out of the lift
  const cart = mk("g", {}, g), parts = [solid(cart), solid(cart), solid(cart), solid(cart)], rail = line(cart, "", "nf sil"), strap = line(cart, "");
  function drawCart(y) {
    const on = y > 9, x = MID - 3;
    cart.setAttribute("class", "");
    const bits = [[x - 15, 0, x + 15, 14, 2, 4, 2], [x - 12, 2, x + 2, 12, 4, 23, 1.6], [x + 3.4, 2, x + 13, 12, 4, 17, 1.4], [x - 10, 3, x, 11, 23, 31, 1.6]];
    parts.forEach((s, i) => {
      if (!on) return put(s, { sil: "", crease: "" });
      const [a, b, c, d, z0, z1, r] = bits[i], R = rings(a, y + b - 14, c, y + d - 14, r, 0.7);
      put(s, prism(P, front, R[0], R[1], z0, z1));
    });
    const hoop = [];
    for (let i = 0; i <= 16; i++) { const a = Math.PI * (1 - i / 16); hoop.push(P(x + 14 * Math.cos(a), y - 7, 36 + 10 * Math.sin(a))); }
    rail.setAttribute("d", on ? open([P(x - 14, y - 7, 4), ...hoop, P(x + 14, y - 7, 4)]) : "");
    strap.setAttribute("d", on ? seg(P(x - 12, y - 2, 13.5), P(x + 2, y - 2, 13.5)) : "");
  }
  rail.after(parts[1].g, parts[2].g, parts[3].g, strap);

  // the desk: a round front, a worktop, a monitor and a bell
  const DX = 24, DY = 46, RI = 17, RO = 29, A0 = -Math.PI / 4, A1 = (3 * Math.PI) / 4;
  const curve = (ri, ro, z0, z1) => {
    line(g, poly(arc(DX, DY, ri, A1, A0, z1).concat(arc(DX, DY, ro, A0, A0, z1, 1), arc(DX, DY, ro, A0, A1, z0), arc(DX, DY, ro, A1, A1, z1, 1))), "sil");
    line(g, open(arc(DX, DY, ro - 1, A0, A1, z1)));
  };
  curve(RI, RO, 0, 25);
  for (let k = 1; k < 11; k++) { const a = lerp(A0, A1, k / 11), q = (z) => P(DX + RO * Math.cos(a), DY + RO * Math.sin(a), z); line(g, seg(q(3), q(22))); }
  curve(RI - 1.5, RO + 1.5, 25, 27.6);
  box(g, 41, 38, 46, 45, 27.6, 28.8, 1);
  box(g, 42, 33, 44, 50, 31, 42, 0.8, 0.4);
  cyl(g, 36, 65, 3, 27.6, 34, 0.8);

  // the sofa, its table and the plant
  plant(g, 10, 92, 1);
  box(g, 66, 58, 102, 64, 0, 19, 2.4, 1);
  box(g, 68, 62, 100, 78, 0, 10.5, 2.4, 1);
  line(g, open([P(84, 64.5, 10.5), P(84, 78, 10.5), P(84, 78, 2)]));
  box(g, 64, 59, 69, 79, 0, 14.5, 2, 0.9);
  box(g, 99, 59, 104, 79, 0, 14.5, 2, 0.9);
  cyl(g, 72, 91, 2.2, 0, 8, 0);
  cyl(g, 72, 91, 9, 8, 10.2, 1.1);
  pill(g, [70, 91, 11.6], [74, 91, 11.6], 1.2);

  const opt = (v) => ({ k: 100 * v, c: 18 * Math.sqrt(v) });
  const A = spring(REST, { ...opt(value), eps: 0.0008 });
  let last = NaN;
  const B = register(stage, (dt) => {
    const m = stepS(A, dt);
    if (A.x !== last) {
      const o = clamp(last = A.x, 0, 1), w = HALF * (1 - o * 0.9);
      [[X0, X0 + w], [X1 - w, X1]].forEach(([a, b], k) => {
        doors[k].sil.setAttribute("d", fy(0, a, 0, b, ZT, 0.4));
        doors[k].cr.setAttribute("d", w > 7 ? fy(0, a + 2.8, 4, b - 2.8, 28, 0.8) + fy(0, a + 2.8, 31, b - 2.8, ZT - 3, 0.8) : "");
      });
      drawCart(38 * clamp((o - 0.62) / 0.38, 0, 1));
    }
    return m;
  });
  bag.add(B.unregister);

  function aim(p) {
    A.t = p ? clamp((wallX(p, 0) - X0 + 8) / HALF / 1.5, 0, 1) : REST;
    for (const d of doors) d.sil.classList.add("hi");
    read.textContent = p ? Math.round(A.t * 110) + " cm" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { Object.assign(A, opt(v)); }, destroy: bag.dispose };
}

hairline({
  name: "receptionlobby",
  means: "A reception lobby with a round desk and a sofa: the pointer opens the lift doors and a luggage trolley rolls out.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[262, 130], [285, 145], [309, 160], null],
  mount,
});
