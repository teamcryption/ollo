/**
 * Ramen shop: a narrow noodle bar with four pots on the stove, a cloth and
 * a paper lantern hanging from the beam, bowls on the bar and a row of
 * stools. The lid of the pot under the pointer lifts on its steam and the
 * lids beside it follow. At rest one lid stands open, bright. The slider is
 * how high the lids lift.
 *
 * The pattern: one of many in a single row, picked by screen x, with a falloff.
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

const W = 132, D = 86, H = 92, PX = [25, 50, 75, 100], PY = 15, PZ = 25, PH = 14, FAV = 1, REST = [2, 13, 0, 4];

function mount({ stage, svg, read }, value) {
  const S = 1.66, { P, up, g, X, Y, line, rect, box, cyl, turn, room } = kit(svg, S, [[-4, D, -4], [W, -4, -4], [W, D, -4], [-4, -4, H], [128, 30, 101]], 164);
  room(W, D, H);
  const ringZ = (x, y, r, z) => poly(disc(x, y, r, 32).map((q) => P(q.u, q.v, z)));
  const bowl = (p, x, y, z, r) => {
    turn(p, x, y, [[r * 0.45, z], [r * 0.82, z + r * 0.4], [r, z + r * 0.85]]);
    line(p, ringZ(x, y, r - 0.9, z + r * 0.85));
  };

  // the left wall: a round window with its lattice, over a shelf of stacked bowls
  const face = (r, x) => circ(r, 44).map((q) => X(x)(57 + q.u, 62 + q.v));
  line(g, poly(hull(face(18, 0).concat(face(18, 2.4)))), "sil");
  line(g, poly(face(15.6, 2.4)) + [-6, 6].map((d) => { const h = Math.sqrt(15.6 ** 2 - 36); return seg(X(2.4)(57 + d, 62 - h), X(2.4)(57 + d, 62 + h)) + seg(X(2.4)(57 - h, 62 + d), X(2.4)(57 + h, 62 + d)); }).join(""));
  box(g, 0, 42, 11, 80, 28, 30, 1, 0.6);
  for (const [y, n] of [[49, 3], [61, 2], [73, 3]]) for (let i = 0; i < n; i++) bowl(g, 5.4, y, 30 + i * 2.6, 4.8);

  // the stove along the back wall and its four pots, steam under each lid
  box(g, 10, 1, 122, 29, 0, PZ, 2.4, 1);
  line(g, PX.map((x) => rect(Y(29), x - 11, 5, x + 11, 15, 1.6) + [-6, 0, 6].map((d) => poly(circ(1.3, 14).map((q) => P(x + d + q.u, 29, 20 + q.v)))).join("")).join(""));
  const parts = PX.map((x, k) => {
    for (const s of [-1, 1]) line(g, rect(Y(PY), x + s * 12.6 - 2, PZ + 9, x + s * 12.6 + 2, PZ + 11.6, 1), "sil");
    cyl(g, x, PY, 11.4, PZ, PZ + PH, 1);
    line(g, ringZ(x, PY, 9.6, PZ + PH - 0.6));
    const steam = line(g, "", "nf"), lid = mk("g", {}, g);
    const s = [
      turn(lid, x, PY, [[12, PZ + PH], [12, PZ + PH + 1.8], [8, PZ + PH + 4.6], [3, PZ + PH + 5.4]]),
      turn(lid, x, PY, [[2.2, PZ + PH + 5.4], [2.8, PZ + PH + 8]]),
    ];
    line(lid, ringZ(x, PY, 8, PZ + PH + 4.4));
    lid.append(s[1]);
    return {
      hi: s,
      draw(e) {
        lid.setAttribute("transform", `translate(0 ${(-e * up).toFixed(2)})`);
        const c = P(x, PY, PZ + PH);
        steam.setAttribute("d", e < 3 ? "" : [-5.4, 0, 5.4].map((u) => open(Array.from({ length: 15 }, (_, i) => [c[0] + (u + 1.3 * Math.sin((i / 14) * Math.PI * 2.4)) * S, c[1] + 3 - (i / 14) * (e * up + 1)]))).join(""));
      },
    };
  });

  // the beam with its cloth in five panels and a paper lantern by the wall
  box(g, 125, 28, 129, 32, 0, 96, 0.8, 0.5);
  box(g, 0, 28, 132, 32, 96, 99, 0.8, 0.5);
  for (let k = 0; k < 5; k++) {
    const a = 24 + k * 19.6, b = a + 18.8, M = Y(32);
    line(g, poly([M(a, 97), M(b, 97), ...Array.from({ length: 13 }, (_, i) => { const t = i / 12; return M(lerp(b, a, t), 82 + 0.9 * Math.sin(t * Math.PI * 2 + k)); })]), "sil");
    line(g, seg(M(a + 6, 94), M(a + 6, 85)) + seg(M(a + 12.6, 94), M(a + 12.6, 86)));
  }
  {
    const x = 12;
    turn(g, x, 35, [[3, 73], [6.4, 76], [7.4, 82], [6.4, 88], [3, 91]]);
    line(g, [77, 80, 84, 87].map((z) => { const r = z === 80 || z === 84 ? 7.2 : 6.6; return open(Array.from({ length: 15 }, (_, i) => { const a = -Math.PI / 4 + (i / 14) * Math.PI; return P(x + r * Math.cos(a), 35 + r * Math.sin(a), z); })); }).join(""));
    cyl(g, x, 35, 3.2, 90.5, 92.5, 0);
  }

  // the bar, four bowls with chopsticks, and the stools
  box(g, 14, 48, 124, 51, 0, 31, 1, 0.5);
  box(g, 12, 44, 126, 59, 31, 34, 2, 0.9);
  for (let k = 0; k < 4; k++) {
    const x = 26 + k * 28.6;
    bowl(g, x, 51.5, 34, 6.2);
    line(g, [0, 1.4].map((d) => seg(P(x - 2 + d, 49, 39.4), P(x + 8 + d, 49, 44))).join(""), "nf");
  }
  for (let k = 0; k < 4; k++) {
    const x = 26 + k * 28.6;
    cyl(g, x, 73, 6, 0, 1.6, 0.9); cyl(g, x, 73, 1.3, 1, 17, 0); cyl(g, x, 73, 7.4, 17, 20.4, 1.2);
  }

  const mids = PX.map((x) => P(x, PY, PZ + PH)[0]);
  const rule = (p, reach) => {
    if (!p) return { act: FAV, to: REST.map((v) => [v]), word: "rest" };
    const d = mids.map((m) => Math.abs(m - p[0])), act = d.indexOf(Math.min(...d)), to = mids.map((_, k) => [21 * reach * [1, 0.5, 0.2, 0.08][Math.abs(k - act)]]);
    return { act, to, word: Math.round(58 + to[act][0] * 1.8) + "°" };
  };
  return live({ stage, svg, read }, value, parts, rule);
}

hairline({
  name: "ramenshop",
  means: "A narrow ramen bar: the lid of the pot under the pointer lifts on its steam, and the lids beside it follow.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.15],
  tour: [[185, 126], [214, 141], [273, 170], null],
  mount,
});
