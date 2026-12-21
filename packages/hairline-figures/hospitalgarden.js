/**
 * Hospital healing garden: a rounded courtyard slab with hedges along its two
 * back edges, two trees, three benches, a ring path with a walk to the front
 * corner, and a round fountain in the middle: basin, pedestal, bowl and eight
 * arcing jets. The pointer walks the courtyard: the jets nearest it rise on
 * their springs, falling off with distance. At rest the jets play unevenly,
 * one bright. The slider is the reach.
 *
 * The pattern: terrain (a falloff around the pointer); the hit is on the
 * slab's top plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, hull, poly, prism, proj, rings, ringAt, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const H = 56, T = 4, NJ = 8, BR = 20, WZ = 9, BZ = 18, FAV = 1;
const REST = [10, 20, 14, 7, 9, 6, 8, 15];
const disc = (x, y, r, n = 40) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-H, -H, 0], [H, H, 0], [H, -H, 0], [-H, H, 0], [-40, -40, 44], [40, -38, 44], [0, 0, 60]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const blk = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };

  blk(-H, -H, H, H, 0, T, 16, 2);
  // paths: a ring round the fountain and a walk out to the front corner
  const ringPath = (r) => poly(ringAt(P, disc(0, 0, r, 64), T));
  const a = Math.PI / 4, walk = (o) => seg(P(34 * Math.cos(a) + o, 34 * Math.sin(a) - o, T), P(H - 12 + o, H - 12 - o, T));
  mk("path", { class: "nf lo", d: ringPath(26) + ringPath(34) + walk(4) + walk(-4) }, g);
  blk(-H + 3, -H + 3, 42, -H + 10, T, 12, 3.5, 1.2);
  blk(-H + 3, -H + 11, -H + 10, 44, T, 12, 3.5, 1.2);
  const tree = (x, y) => {
    put(solid(g), prism(P, front, disc(x, y, 2.4, 16), null, T, 24));
    const pts = [];
    for (let i = 0; i <= 8; i++) { const t = (i / 8) * Math.PI - Math.PI / 2; pts.push(...ringAt(P, disc(x, y, 12 * Math.cos(t) + 0.01, 24), 32 + 11 * Math.sin(t))); }
    mk("path", { class: "sil", d: poly(hull(pts)) }, g);
  };
  const bench = (x0, y0, x1, y1, bx) => {
    blk(x0, y0, x1, y1, T, T + 7, 1.5, 0.7);
    if (bx) blk(x0, y0 - 2, x1, y0, T, T + 15, 1, 0.5); else blk(x0 - 2, y0, x0, y1, T, T + 15, 1, 0.5);
  };
  tree(-40, -40);
  bench(-10, -42, 12, -36, true);
  bench(-42, -10, -36, 12, false);
  tree(40, -36);

  // the fountain
  blk(-BR, -BR, BR, BR, T, 10, BR, 2);
  mk("path", { class: "nf lo", d: poly(ringAt(P, disc(0, 0, BR - 3, 48), WZ)) }, g);
  const back = mk("g", {}, g);
  put(solid(g), prism(P, front, disc(0, 0, 3, 20), null, WZ, BZ - 2));
  put(solid(g), prism(P, front, disc(0, 0, 7.5, 32), disc(0, 0, 6.3, 32), BZ - 2, BZ));
  const fore = mk("g", {}, g);
  const jets = [];
  for (let j = 0; j < NJ; j++) {
    const th = (j / NJ) * Math.PI * 2 + 0.2, c = Math.cos(th), s = Math.sin(th);
    const path = mk("path", { class: "nf" + (j === FAV ? " hi" : "") }, c + s < 0 ? back : fore);
    jets.push({ j, c, s, lx: 16 * c, ly: 16 * s, path, sp: spring(REST[j]), last: NaN });
  }
  bench(34, 14, 40, 38, false);

  function draw(jt) {
    const h = jt.sp.x;
    if (Math.abs(h - jt.last) < 0.01) return;
    jt.last = h;
    const arc = (k, w) => { const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, r = 7 + (9 + w) * t; pts.push(P(r * jt.c, r * jt.s, BZ + (WZ - BZ) * t + 4 * h * k * t * (1 - t))); } return pts; };
    jt.path.setAttribute("d", poly(arc(1, 0).concat(arc(0.8, -1.5).reverse())));
  }
  const B = register(stage, (dt) => {
    let m = false;
    for (const jt of jets) { if (stepS(jt.sp, dt)) m = true; draw(jt); }
    return m;
  });
  bag.add(B.unregister);

  let hot = -2;
  function move(p) {
    const [x0, y0] = unproj(C, p[0], p[1], T), [x, y] = unproj(C, p[0], p[1], WZ);
    if (Math.abs(x0) > H || Math.abs(y0) > H) return leave();
    let near = 0, nd = Infinity;
    jets.forEach((jt) => {
      const d = Math.hypot(x - jt.lx, y - jt.ly);
      if (d < nd) { nd = d; near = jt.j; }
      jt.sp.t = 3 + 40 * Math.max(0.09, Math.exp(-((d / reach) ** 2)));
    });
    mark(near);
  }
  function leave() { jets.forEach((jt) => { jt.sp.t = REST[jt.j]; }); mark(-1); }
  function mark(k) {
    hot = k;
    jets.forEach((jt) => jt.path.classList.toggle("hi", jt.j === (k < 0 ? FAV : k)));
    read.textContent = k < 0 ? "rest" : Math.round(clamp(jets[k].sp.t, 0, 40) * 5) + " cm";
    B.wake();
  }
  leave();
  bag.add(pointer(stage, { move, leave }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "hospitalgarden",
  means: "A hospital courtyard garden with benches, trees and a fountain: the jets nearest the pointer rise highest.",
  rules: [1, 3, 5, 8],
  range: [24, 40, 60],
  tour: [[183, 168], [230, 175], [150, 200], null],
  mount,
});
