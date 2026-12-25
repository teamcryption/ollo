/**
 * Nightclub: a two-wall club with a DJ booth between two speaker stacks, a bar
 * with stools and a mirror ball on its bracket. The dance floor is a field of
 * lit tiles that rise as an equaliser round the pointer. At rest the tiles
 * hold a low uneven beat, one tile bright. The slider is how high they rise.
 *
 * The pattern: a falloff over a grid (terrain); the hit is on the floor.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, rrect, seg,
  spring, stepS, unproj, disposer, mk, place, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const rect = (M, a, b, c, d, r = 0.8) => poly(rrect(a, b, c, d, r, 4).map((q) => M(q.u, q.v)));
  const oval = (M, u, v, a, b = a) => poly(circ(1, 36).map((q) => M(u + q.u * a, v + q.v * b)));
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
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, X, Y, Z, line, rect, oval, box, cyl };
}

/** One spring per part, its target a falloff from the pointer's place on the resting parts. */
function field({ stage, svg, read, value, parts, fav, where, far, say, max, span }) {
  const bag = disposer();
  let reach = value, last = null;
  for (const q of parts) q.s = spring(q.rest);
  const B = register(stage, (dt) => {
    let m = false;
    for (const q of parts) {
      if (stepS(q.s, dt)) m = true;
      if (q.s.x !== q.was) q.draw((q.was = q.s.x));
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    last = p;
    const w = p && where(p), d = parts.map((q) => (w ? Math.hypot(...q.at.map((v, i) => v - w[i])) : 0));
    const near = Math.min(...d), act = w ? d.indexOf(near) : fav;
    parts.forEach((q, i) => {
      q.s.t = w ? max * reach * clamp(1 - (d[i] - near) / span, far, 1) : q.rest;
      for (const e of q.hi) e.classList.toggle("hi", i === act);
    });
    read.textContent = w ? say(parts[act].s.t) : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; aim(last); }, destroy: bag.dispose };
}

const BEAT = [[3, 8, 5, 12, 4], [7, 16, 10, 6, 9], [4, 11, 22, 13, 5], [9, 5, 14, 8, 15], [3, 10, 6, 11, 4]];

function mount({ stage, svg, read }, value) {
  const { C, P, front, g, Y, Z, line, rect, oval, box, cyl } = kit(svg, 1.8, 110, 104, 70);

  // a speaker stack: a bass bin with its cone, a top with a cone and a horn
  const stack = (x) => {
    box(g, x, 3, x + 20, 18, 0, 25, 1.6);
    box(g, x + 1, 3, x + 19, 17, 25, 49, 1.6);
    line(g, oval(Y(18), x + 10, 12.5, 8.4), "nf");
    line(g, oval(Y(18), x + 10, 12.5, 3.2));
    line(g, oval(Y(17), x + 10, 34, 6), "nf");
    line(g, oval(Y(17), x + 10, 34, 2.2));
    line(g, rect(Y(17), x + 4.5, 42.5, x + 15.5, 46.5, 1));
  };
  stack(7);
  // the booth: panelled front, two decks and a mixer between them
  box(g, 33, 9, 83, 27, 0, 22, 4, 1.6);
  line(g, [7, 12, 16, 10, 14, 17, 11, 6, 13].map((h, i) => seg(P(39 + i * 4.8, 27, 3.5), P(39 + i * 4.8, 27, 2 + h))).join(""));
  for (const x of [43, 73]) {
    cyl(g, x, 18, 7, 22, 24, 1.2);
    line(g, oval(Z(24), x, 18, 2.2));
  }
  box(g, 53, 12, 63, 24, 22, 26, 1.2);
  for (const x of [56, 60]) for (const y of [15, 20]) place(mk("circle", { r: 1.2, class: "dot off" }, g), P(x, y, 26));
  stack(89);

  // the mirror ball on its bracket from the wall
  box(g, 56.8, 0, 59.2, 22, 64, 66.5, 0.8, 0.4);
  line(g, seg(P(58, 20, 64), P(58, 20, 58)), "nf sil");
  const b = P(58, 20, 48), R = 9.5 * 1.8;
  const ball = (kx, ky, dy = 0) => poly(circ(1, 40).map((q) => [b[0] + q.u * kx * R, b[1] + dy * R + q.v * ky * R]));
  line(g, ball(1, 1), "sil");
  line(g, ball(0.38, 1) + ball(0.75, 1));
  for (const t of [-0.55, 0, 0.55]) {
    const w = Math.sqrt(1 - t * t) * R;
    line(g, open(Array.from({ length: 13 }, (_, i) => { const a = (Math.PI * i) / 12; return [b[0] + w * Math.cos(a), b[1] + t * R + w * 0.22 * Math.sin(a)]; })));
  }

  // the bar on the other wall: a bottle shelf, the counter and three stools
  box(g, 0, 36, 7, 98, 40, 42, 0.8, 0.5);
  [42, 52, 62, 72, 82, 92].forEach((y, i) => {
    const h = [9, 12, 8, 11, 9, 12][i];
    cyl(g, 3.5, y, 2.4, 42, 42 + h, 0);
    cyl(g, 3.5, y, 1, 42 + h, 46 + h, 0);
  });
  box(g, 8, 34, 19, 100, 0, 19, 2);
  box(g, 6, 32, 22, 102, 19, 22, 3, 1.2);
  for (const y of [46, 66, 86]) {
    cyl(g, 31, y, 3.4, 0, 1.2, 0);
    cyl(g, 31, y, 0.9, 1.2, 12, 0);
    cyl(g, 31, y, 5, 12, 14.5, 1);
  }

  // the dance floor, near tiles over far ones
  box(g, 43, 35, 107, 99, 0, 2, 3, 1.2);
  const parts = [];
  for (let s = 0; s < 9; s++) for (let i = 0; i < 5; i++) {
    const j = s - i;
    if (j < 0 || j > 4) continue;
    const x = 45.5 + i * 12, y = 37.5 + j * 12, t = solid(g), [a, c] = rings(x, y, x + 11, y + 11, 1.6, 1.4);
    parts.push({ at: [x + 5.5, y + 5.5], rest: BEAT[i][j], hi: [t.sil], draw: (h) => put(t, prism(P, front, a, c, 2, 3 + Math.max(0, h))) });
  }
  const where = (p) => { const [x, y] = unproj(C, p[0], p[1], 6); return [clamp(x, 45, 106), clamp(y, 37, 98)]; };
  return field({ stage, svg, read, value, parts, fav: parts.findIndex((q) => q.rest === 22), where, far: 0.05, say: (h) => Math.round(84 + h * 1.2) + " bpm", max: 46, span: 50 });
}

hairline({
  name: "nightclub",
  means: "A nightclub cut open: the dance floor's tiles rise round the pointer like an equaliser, in front of the DJ booth.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.15],
  tour: [[206, 209], [250, 235], [206, 266], null],
  mount,
});
