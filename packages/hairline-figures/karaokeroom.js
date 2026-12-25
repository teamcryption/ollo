/**
 * Karaoke room: a two-wall booth with a U of sofas round a low table, three
 * framed records, and a microphone on its stand before a big screen. The
 * bars on the screen rise round the pointer, as a voice does. At rest they
 * hold a low tune, one bar bright. The slider is how loud it is.
 *
 * The pattern: a falloff along a row, one spring per bar; the hit is on the
 * screen's plane, by x.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, rrect,
  seg, spring, stepS, disposer, mk, place, pointer, put, register, solid,
} = HL;

const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

/** The shop's shell and its few builders. X(x), Y(y), Z(z) are the three flat planes. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const X = (x) => (u, v) => P(x, u, v), Y = (y) => (u, v) => P(u, y, v), Z = (z) => (u, v) => P(u, v, z);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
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
  return { C, P, front, g, X, Y, Z, line, oval, box, cyl };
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

const TUNE = [5, 11, 7, 16, 28, 13, 19, 9, 4];

function mount({ stage, svg, read }, value) {
  const { P, front, g, X, line, oval, box, cyl } = kit(svg, 1.76, 108, 106, 86);

  // the screen, and its bars standing on the lower edge
  box(g, 6, 0, 104, 3, 21, 83, 1.6, 0.8);
  line(g, poly(rrect(9, 24, 101, 80, 1.6, 4).map((q) => P(q.u, 3, q.v))), "");
  const parts = TUNE.map((rest, i) => {
    const x = 11.2 + i * 10, t = solid(g), [a, c] = rings(x, 3, x + 8, 9, 1.4, 1);
    return { at: [x + 4], rest, hi: [t.sil], draw: (h) => put(t, prism(P, front, a, c, 24.5, 26.5 + Math.max(0, h))) };
  });

  // three records in their frames on the other wall
  [26, 53, 80].forEach((y, i) => {
    const z = 60 + [0, 4, 0][i];
    box(g, 0, y - 10.5, 2, y + 10.5, z - 10.5, z + 10.5, 1, 0.6);
    for (const r of [8.2, 5.4, 2.4]) line(g, oval(X(2), y, z, r), r > 8 ? "nf" : "nf lo");
  });

  // the round stage and the microphone on its stand
  cyl(g, 60, 27, 14, 0, 3.5, 1.6);
  cyl(g, 60, 27, 5.4, 3.5, 5, 1);
  cyl(g, 60, 27, 0.9, 5, 34, 0);
  // a tapered handle leaning back, then the round grille with its band
  const tip = (x, y, z, r) => circ(r * 1.8, 24).map((q) => { const o = P(x, y, z); return [o[0] + q.u, o[1] + q.v]; });
  line(g, poly(hull([...tip(60, 30, 33, 1.5), ...tip(60, 22, 41, 2.8)])), "sil");
  line(g, poly(tip(60, 20, 43.5, 5)), "sil");
  const m = P(60, 20, 43.5);
  for (const k of [-3, 1, 5]) line(g, open([-1, -0.5, 0, 0.5, 1].map((t) => [m[0] + t * 7.4, m[1] + k + 2 * (1 - t * t)])));

  // the U: one run on the wall, the table inside it, then the two near runs
  box(g, 1, 34, 7, 104, 0, 25, 2.4, 1.2);
  for (const y of [36, 58]) box(g, 7, y, 23, y + 21, 0, 11, 2.6, 1.6);
  box(g, 40, 50, 72, 72, 9, 12, 3, 1.4);
  box(g, 52, 57, 60, 65, 0, 9, 1.4, 0);
  line(g, poly(rrect(40, 50, 72, 72, 3, 4).map((q) => P(q.u, q.v, 12))), "nf lo");
  // two tall glasses and a tambourine on the table
  for (const [x, y] of [[46, 56], [47, 66]]) cyl(g, x, y, 2.2, 12, 19, 0.7);
  cyl(g, 62, 61, 6.4, 12, 14.2, 1.4);
  for (let k = 0; k < 4; k++) place(mk("circle", { r: 1.1, class: "dot off" }, g), P(62 + 6.4 * Math.cos(k * 0.75 - 0.4), 61 + 6.4 * Math.sin(k * 0.75 - 0.4), 13));
  box(g, 7, 80, 28, 98, 0, 11, 2.6, 1.6);
  for (const x of [29, 50]) box(g, x, 82, x + 20, 98, 0, 11, 2.6, 1.6);
  box(g, 84, 48, 100, 64, 0, 11, 2.6, 1.6);
  box(g, 84, 65, 100, 81, 0, 11, 2.6, 1.6);
  box(g, 71, 82, 100, 98, 0, 11, 2.6, 1.6);
  box(g, 100, 46, 106, 98, 0, 16, 2.4, 1.2);
  box(g, 1, 98, 106, 104, 0, 16, 2.4, 1.2);
  // piping on the near backs, where the cushions meet
  for (const x of [27, 53, 79]) line(g, seg(P(x, 104, 2), P(x, 104, 14)));
  line(g, seg(P(106, 74, 2), P(106, 74, 14)));

  const o = P(0, 5, 0), kx = P(1, 5, 0)[0] - o[0];
  const where = (p) => [clamp((p[0] - o[0]) / kx, 14, 96)];
  return field({ stage, svg, read, value, parts, fav: 4, where, far: 0.08, say: (h) => Math.round(h * 2) + " points", max: 47, span: 74 });
}

hairline({
  name: "karaokeroom",
  means: "A karaoke booth: the sound bars on the big screen rise round the pointer, behind the microphone and the U of sofas.",
  rules: [1, 3, 5, 8],
  range: [0.4, 1, 1.05],
  tour: [[302, 144], [212, 130], [255, 130], null],
  mount,
});
