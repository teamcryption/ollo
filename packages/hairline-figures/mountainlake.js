/**
 * Mountain lake: three snow-capped peaks round a lake, with a cabin and its
 * jetty on the shore. The peak nearest the pointer rises tall and the others
 * settle, the far ones most. At rest the middle peak stands highest, bright.
 * The slider is how high a peak may rise.
 *
 * The pattern: a field under the pointer (terrain), three cells wide; the hit
 * is each peak's resting middle, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, lerp, open, poly, prism, proj, rings, rrect, seg, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 160;
/** Each peak: its middle, its half-width, its resting height. Far to near. */
const PEAKS = [{ x: 36, y: 36, r: 34, h: 78, w: -1 }, { x: 28, y: 98, r: 27, h: 50, w: 1 }, { x: 98, y: 27, r: 26, h: 42, w: 1 }];
const FOOT = [[-1, -0.7], [-0.2, -1], [0.75, -0.85], [1.05, -0.1], [0.8, 0.75], [0.2, 1.05], [-0.6, 0.9], [-1.05, 0.2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let high = value;
  const C = Cam(45, 0.5, 1.42);
  fit(C, [[8, 8, -8], [W - 8, W - 8, -8], [W - 8, 8, -8], [8, W - 8, -8], [36, 36, 108]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  put(solid(g), prism(P, front, rrect(0, 0, W, W, 36, 14), rrect(2, 2, W - 2, W - 2, 34, 14), -8, 0));
  const lake = (k) => Array.from({ length: 64 }, (_, i) => { const a = (i / 64) * Math.PI * 2, q = k * (1 + 0.09 * Math.cos(2 * a + 2.4) + 0.06 * Math.sin(3 * a + 0.5)); return P(104 + Math.cos(a) * q, 102 + Math.sin(a) * q, 0); });
  path(poly(lake(42)), "sil");
  path(poly(lake(38.5)), "nf lo");
  for (const [x, y] of [[92, 92], [112, 120], [126, 100], [84, 116]]) { const [a, b] = P(x, y, 0); path(`M${a - 9} ${b}q4.5 -3.6 9 0t9 0`, "nf lo"); }

  const peaks = [];
  function peak(i) {
    const p = PEAKS[i];
    peaks[i] = { ...p, back: path("", "sil"), spur: path("", "nf lo"), sil: path("", "sil"), ridge: path("", "nf"), snow: path("", "nf"), rock: path("", "nf lo"), s: spring(p.h), last: NaN, mid: P(p.x, p.y, p.h * 0.4) };
  }
  /** Between the apex and foot corner k, a share t of the way down. */
  const side = (p, h, k, t, dz = 0) => { const [u, v] = FOOT[k]; return P(p.x + u * p.r * t, p.y + v * p.r * t, h * (1 - t) + dz); };
  function draw(p, h) {
    if (Math.abs(h - p.last) < 0.02) return;
    p.last = h;
    const top = P(p.x, p.y, h), foot = FOOT.map((_, k) => side(p, h, k, 1));
    p.sil.setAttribute("d", poly(hull([...foot, P(p.x - 1.5, p.y + 1.5, h - 1), P(p.x + 1.5, p.y - 1.5, h - 1), top])));
    // a lower shoulder behind it, on one side
    const o = p.w * p.r * 0.42, hb = h * 0.66, b = { x: p.x + o, y: p.y - o, r: p.r * 0.6 }, bt = P(b.x, b.y, hb);
    p.back.setAttribute("d", poly(hull([...FOOT.map((_, k) => side(b, hb, k, 1)), P(b.x - 1, b.y + 1, hb - 0.8), P(b.x + 1, b.y - 1, hb - 0.8), bt])));
    p.spur.setAttribute("d", open([bt, side(b, hb, p.w < 0 ? 5 : 3, 0.3), side(b, hb, 4, 0.5), side(b, hb, p.w < 0 ? 5 : 3, 0.8)]));
    // the near ridge, bent as it comes down
    const r = (t, o) => { const q = side(p, h, 4, t); return [q[0] + o * p.r * 0.1, q[1]]; };
    p.ridge.setAttribute("d", open([top, r(0.22, -0.5), r(0.42, 0.7), r(0.66, -0.6), r(1, 0.3)]));
    // the snowline: a zigzag from the left side round the ridge to the right
    const edge = [[6.4, 0.34], [6, 0.46], [5.6, 0.33], [5, 0.5], [4.5, 0.36], [4, 0.52], [3.5, 0.36], [3, 0.48], [2.5, 0.33], [2, 0.36]];
    p.snow.setAttribute("d", open(edge.map(([k, t]) => { const a = side(p, h, Math.floor(k), t), b = side(p, h, (Math.floor(k) + 1) % 8, t), f = k % 1; return [lerp(a[0], b[0], f), lerp(a[1], b[1], f)]; })));
    const f = (k, a, b) => open([side(p, h, k, a), side(p, h, k, b)]);
    p.rock.setAttribute("d", f(5, 0.62, 0.86) + f(6, 0.6, 0.8) + f(3, 0.6, 0.84) + f(2, 0.62, 0.78));
  }
  function pine(x, y, h) {
    const [a, b] = P(x, y, 0), w = h * 0.3;
    path(`M${a - 1.1} ${b}V${b - h * 0.3}h2.2V${b}Z`, "");
    for (let i = 0; i < 3; i++) { const y0 = b - h * (0.16 + i * 0.24), k = w * (1 - i * 0.24); path(`M${a} ${y0 - h * 0.38}L${a + k} ${y0}Q${a} ${y0 + k * 0.5} ${a - k} ${y0}Z`, "sil"); }
  }
  peak(0);
  peak(1);
  peak(2);
  pine(62, 66, 24); pine(72, 58, 19); pine(54, 76, 18);

  // the cabin: log walls, a gable to the lake, a steep roof and a chimney
  const K = (x, y, z) => P(126 + x, 34 + y, z);
  path(poly([K(0, 22, 0), K(0, 22, 11), K(24, 22, 11), K(24, 22, 0)]), "sil");
  path(poly([K(24, 0, 0), K(24, 0, 11), K(24, 11, 24), K(24, 22, 11), K(24, 22, 0)]), "sil");
  path(poly([K(9, 22, 0), K(9, 22, 8), K(15, 22, 8), K(15, 22, 0)]), "nf");
  path(poly([K(24, 7, 4), K(24, 7, 11), K(24, 15, 11), K(24, 15, 4)]) + seg(K(24, 11, 4), K(24, 11, 11)), "nf");
  path(poly(hull([K(5, 4, 14), K(5, 4, 30), K(9, 4, 30), K(9, 8, 30), K(5, 8, 30), K(9, 8, 14)])), "");
  path(poly([K(-3, 11, 25.5), K(27, 11, 25.5), K(27, 25, 9), K(-3, 25, 9)]), "sil");
  path(seg(K(-2, 15.6, 20), K(27, 15.6, 20)) + seg(K(-2, 20.4, 14.4), K(27, 20.4, 14.4)), "nf lo");
  path(poly([K(27, 11, 25.5), K(27, 11, 23.5), K(27, -3, 7), K(27, -3, 9)]), "");
  // the jetty, from the cabin's door out over the water, and a pine each side
  const jx0 = 134, jx1 = 143, jy0 = 60, jy1 = 98;
  path([72, 84, 96].map((y) => seg(P(jx1, y, 0), P(jx1, y, 3))).join("") + seg(P(jx0, jy1, 0), P(jx0, jy1, 3)), "nf");
  const [jo, ji] = rings(jx0, jy0, jx1, jy1, 1, 0.7);
  put(solid(g), prism(P, front, jo, ji, 2.6, 5));
  path(Array.from({ length: 7 }, (_, i) => seg(P(jx0 + 1, jy0 + 5 + i * 4.8, 5), P(jx1 - 1, jy0 + 5 + i * 4.8, 5))).join(""), "nf lo");
  pine(40, 138, 24); pine(52, 146, 18);

  const B = register(stage, (dt) => { let m = false; for (const p of peaks) { if (stepS(p.s, dt)) m = true; draw(p, p.s.x); } return m; });
  bag.add(B.unregister);
  function aim(pt) {
    let near = -1, bd = Infinity;
    const ds = peaks.map((p) => (pt ? Math.hypot(p.mid[0] - pt[0], (p.mid[1] - pt[1]) * 0.8) : 0));
    if (pt) ds.forEach((d, i) => { if (d < bd) { bd = d; near = i; } });
    peaks.forEach((p, i) => {
      const top = high * (p.r / 34 + 0.07);
      p.s.t = pt ? lerp(Math.min(top, high), 26, clamp((ds[i] - 16) / 88, 0, 1)) : p.h;
      p.sil.classList.toggle("hi", i === (pt ? near : 0));
    });
    read.textContent = pt ? `${Math.round(peaks[near].s.t)} m` : "rest";
    B.wake();
  }
  for (const p of peaks) draw(p, p.h);
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { high = v; }, destroy: bag.dispose };
}

hairline({
  name: "mountainlake",
  means: "Three snowy peaks round a lake with a cabin and jetty: the peak nearest the pointer rises and the far ones settle.",
  rules: [1, 3, 5, 8],
  range: [84, 98, 106],
  tour: [[130, 172], [200, 132], [271, 176], null],
  mount,
});
