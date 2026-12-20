/**
 * Doughnut shop: a two-wall shop with a giant iced doughnut on the wall, a
 * belt running under a glaze tank, a glass display case, and a stack of
 * boxes. The pointer's place along the belt moves the line of doughnuts;
 * each is iced once it has passed the curtain, and the one under the pointer
 * hops. At rest one hops a little, bright. The slider is the height of the hop.
 *
 * The pattern: a row on springs, every target a pure function of the pointer.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The camera and a few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, pts, cy = 164) {
  const C = Cam(45, 0.5, S);
  fit(C, pts, 200, cy);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg), up = P(0, 0, 0)[1] - P(0, 0, 1)[1];
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
  const shape = (M, q, r = 2) => poly(fillet(q.map((c) => M(c[0], c[1])), q.map(() => r), 5));
  const path = (M, q) => open(q.map((c) => M(c[0], c[1])));
  const ball = (p, c, r, cls = "sil") => line(p, poly(circ(r * S, 24).map((q) => [c[0] + q.u, c[1] + q.v])), cls);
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
  // a turned solid: the hull of its rings, [radius, height] from the foot up
  const turn = (p, x, y, prof, cls = "sil") => line(p, poly(hull(prof.flatMap(([r, z]) => disc(x, y, r, 32).map((q) => P(q.u, q.v, z))))), cls);
  // the slab, then the two back walls as one L
  const room = (W, D, H, T = 4) => {
    box(g, -T, -T, W, D, -4, 0, 3, 1.4);
    const b = 0.9, i = T - b;
    put(solid(g), {
      sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
      crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
    });
  };
  return { P, up, front, g, X, Y, Z, line, rect, oval, shape, path, ball, box, cyl, turn, room };
}

/** Springs per part; rule(point or null, reach) says which part is chosen, every target, and the read-out. */
function live({ stage, svg, read }, value, parts, rule) {
  const bag = disposer();
  let reach = value, last = null;
  const rest = rule(null, value).to;
  parts.forEach((q, i) => { q.s = rest[i].map((v) => spring(v)); });
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) {
      for (const s of q.s) if (stepS(s, dt)) m = true;
      const at = q.s.map((s) => s.x), key = at.join();
      if (key !== q.was) { q.was = key; q.draw(...at); }
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const { act, to, word } = rule(p, reach);
    parts.forEach((q, i) => {
      q.s.forEach((s, j) => { s.t = to[i][j]; });
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = word;
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const W = 124, D = 102, H = 92, N = 5, GAP = 17.5, BY = 20, BZ = 30, CUR = 66, FAV = 1, OFF = 13;

function mount({ stage, svg, read }, value) {
  const S = 1.66, { P, g, X, Y, line, rect, path, box, cyl, room } = kit(svg, S, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H]], 164);
  room(W, D, H);
  // a doughnut lying flat: its body, its hole and, once glazed, the icing and sprinkles
  const wave = (x, y, r, z) => poly(Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2, q = r * (1 + 0.07 * Math.sin(a * 7)); return P(x + q * Math.cos(a), y + q * Math.sin(a), z); }));
  const icing = (x, y, z, R) => wave(x, y, R * 0.8, z + R * 0.46) + [0.4, 1.5, 2.5, 3.6, 4.7, 5.7].map((a, i) => { const u = x + R * 0.57 * Math.cos(a), v = y + R * 0.57 * Math.sin(a), b = a + i; return seg(P(u - 0.8 * Math.cos(b), v - 0.8 * Math.sin(b), z + R * 0.5), P(u + 0.8 * Math.cos(b), v + 0.8 * Math.sin(b), z + R * 0.5)); }).join("");
  const ring = (p, x, y, z, R, iced = true) => {
    const body = line(p, poly(hull([[0.86, 0], [1, 0.14], [1, 0.3], [0.84, 0.46]].flatMap(([a, h]) => disc(x, y, R * a, 32).map((q) => P(q.u, q.v, z + R * h))))), "sil");
    const ice = line(p, iced ? icing(x, y, z, R) : "");
    line(p, poly(disc(x, y, R * 0.3, 20).map((q) => P(q.u, q.v, z + R * 0.42))), "sil");
    return { body, ice };
  };

  // the left wall: one giant iced doughnut
  const face = (u, v, r, x) => circ(r, 48).map((q) => X(x)(u + q.u, v + q.v));
  line(g, poly(hull(face(56, 55, 27, 0).concat(face(56, 55, 27, 7)))), "sil");
  line(g, poly(circ(1, 72).map((q, i) => { const r = 23 + 1.5 * Math.sin((i / 72) * Math.PI * 16); return X(7)(56 + q.u * r, 55 + q.v * r); })));
  line(g, poly(face(56, 55, 8.5, 7)), "sil");
  line(g, Array.from({ length: 11 }, (_, i) => { const a = i * 0.571, r = i % 2 ? 15 : 18, b = a * 2.3, u = 56 + r * Math.cos(a), v = 55 + r * Math.sin(a); return seg(X(7)(u - 1.7 * Math.cos(b), v - 1.7 * Math.sin(b)), X(7)(u + 1.7 * Math.cos(b), v + 1.7 * Math.sin(b))); }).join(""));

  // the belt along the right wall, and the far post of the glaze tank
  box(g, 10, BY - 12, 122, BY + 12, 0, BZ, 3, 1);
  line(g, [0, 1, 2, 3].map((k) => rect(Y(BY + 12), 15 + k * 26.5, 4, 38 + k * 26.5, 21, 1.4)).join("") + path(Y(BY + 12), [[12, 25], [120, 25]]));
  line(g, [-9, 9].map((v) => seg(P(13, BY + v, BZ), P(119, BY + v, BZ))).join(""));
  box(g, CUR - 3, BY - 14, CUR + 3, BY - 11, BZ, 62, 0.8, 0.4);
  const back = mk("g", {}, g), curtain = mk("g", {}, g), fore = mk("g", {}, g), over = mk("g", {}, g);
  line(curtain, Array.from({ length: 9 }, (_, i) => seg(P(CUR, BY - 9 + i * 2.25, 60), P(CUR, BY - 9 + i * 2.25, BZ + 0.6 + (i % 3) * 1.2))).join(""));
  box(over, CUR - 3, BY + 11, CUR + 3, BY + 14, BZ - 4, 62, 0.8, 0.4);
  box(over, CUR - 9, BY - 15, CUR + 9, BY + 15, 60, 71, 3, 1.4);
  line(over, rect(Y(BY + 15), CUR - 6, 62.5, CUR + 6, 68, 1));

  const o = P(0, 0, 0), parts = [];
  for (let k = 0; k < N; k++) {
    const a = mk("g", {}, back), q = ring(a, 0, BY, BZ, 8.2, false);
    let iced = null;
    parts.push({
      a, hi: [q.body],
      draw(x, z) {
        const v = P(x, 0, z);
        a.setAttribute("transform", `translate(${(v[0] - o[0]).toFixed(2)} ${(v[1] - o[1]).toFixed(2)})`);
        if (x > CUR === iced) return;
        this.iced = iced = x > CUR;
        q.ice.setAttribute("d", iced ? icing(0, BY, BZ, 8.2) : "");
        for (const e of parts) (e.iced ? fore : back).append(e.a);
      },
    });
  }

  // the display case: a plinth, two trays of doughnuts and a glass front over them
  box(g, 34, 62, 100, 92, 0, 14, 2.4, 1);
  line(g, rect(Y(92), 38, 3, 96, 11, 1.4));
  for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) ring(g, 43 + k * 16, 70 + r * 14, 14, 6.4, (k + r) % 2 === 0);
  const glass = [[62, 14], [62, 36], [78, 36], [92, 24], [92, 14]], G = (x) => glass.map(([y, z]) => P(x, y, z));
  line(g, poly(fillet(G(100), [1, 2, 2, 2, 1], 4)) + path(Y(78), [[34, 36], [100, 36]]) + path(Y(92), [[34, 24], [100, 24]]) + path(Y(62), [[34, 36], [100, 36]]), "nf");
  line(g, poly(fillet(G(34), [1, 2, 2, 2, 1], 4)) + path(Y(92), [[67, 14], [67, 24]]));
  // a stack of boxes and a stool beside it
  box(g, 8, 74, 26, 92, 0, 7, 1.4, 0.8); box(g, 8, 74, 26, 92, 7, 14, 1.4, 0.8); box(g, 10, 73, 27, 90, 14, 21, 1.4, 0.8);
  cyl(g, 114, 78, 6, 0, 1.4, 0.8); cyl(g, 114, 78, 1.2, 1, 15, 0); cyl(g, 114, 78, 7, 15, 18, 1);

  // the pointer's place along the belt moves the whole line; the doughnut under it hops
  const x0 = P(20, BY, BZ)[0], x1 = P(113, BY, BZ)[0];
  const rule = (p, reach) => {
    const t = p ? clamp((p[0] - x0) / (x1 - x0), 0, 1) : 0, off = p ? t * 27 : OFF, at = parts.map((_, k) => 20 + off + k * GAP * (p ? 0.95 : 1) - (p ? 0 : [2, 0, 4, 1, 0][k]));
    const px = lerp(20, 113, t), near = at.map((x) => Math.abs(x - px)), act = p ? near.indexOf(Math.min(...near)) : FAV;
    return { act, to: at.map((x, k) => [x, p ? (k === act ? 13 : Math.abs(k - act) === 1 ? 4 : 0) * reach : k === act ? 5 : 0]), word: p ? at.filter((x) => x > CUR).length + " pcs" : "rest" };
  };
  return live({ stage, svg, read }, value, parts, rule);
}

hairline({
  name: "doughnutshop",
  means: "A doughnut shop cut open: the line rides the belt with the pointer, iced as it passes the glaze curtain.",
  rules: [1, 3, 5, 8],
  range: [0.3, 1, 1.3],
  tour: [[187, 138], [235, 162], [290, 189], null],
  mount,
});
