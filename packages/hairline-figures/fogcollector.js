/**
 * Fog collector: a mesh panel stretched between two posts, a gutter trough
 * along its foot. The pointer is where the fog drifts in: beads of water on
 * the nearest strands of mesh run down into the trough, spreading out from the
 * pointer, and climb back to their rest heights when it leaves. At rest the
 * beads hang at uneven heights, one bright. The read-out is the water caught.
 * The slider is how far either side of the pointer the beads run.
 *
 * The pattern: a single row picked by screen x (bookshelf), staggered by
 * distance on the discrete clock; the hit reads only rest positions.
 */
const {
  Cam, clamp, facing, fit, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const W = 64, Z0 = 16, Z1 = 84, N = 11, ZT = 11;
const REST = [62, 48, 70, 56, 40, 66, 52, 74, 44, 60, 50], FAV = 7;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-W - 6, -8, 0], [W + 6, 8, 0], [-W - 6, 0, Z1 + 4], [W + 6, 0, Z1 + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  let spread = value;
  // far post, panel with its mesh, beads, trough, near post: back to front along x - y
  const [pr, pi] = rings(-2.4, -2.4, 2.4, 2.4, 1.2, 0.6);
  const post = (x) => put(solid(g), prism(P, front, pr.map((q) => ({ ...q, u: q.u + x })), pi.map((q) => ({ ...q, u: q.u + x })), 0, Z1 + 4));
  post(-W - 2);
  const xs = Array.from({ length: N }, (_, i) => -W + ((i + 0.5) / N) * 2 * W);
  const frame = [P(-W, 0, Z0), P(W, 0, Z0), P(W, 0, Z1), P(-W, 0, Z1)];
  mk("path", { class: "sil", d: poly(frame) }, g);
  let mesh = "";
  for (const x of xs) mesh += seg(P(x, 0, Z0), P(x, 0, Z1));
  for (let k = 1; k < 7; k++) { const z = Z0 + ((Z1 - Z0) * k) / 7; mesh += seg(P(-W, 0, z), P(W, 0, z)); }
  mk("path", { class: "nf lo", d: mesh }, g);
  const beads = xs.map((x, i) => ({ i, x, sx: P(x, 0, Z0)[0], tw: tween(REST[i]), dot: flatDot(g, C, 3.2, "dot off"), drawn: NaN }));
  const [tr, ti] = rings(-W - 4, -5, W + 4, 5, 2.5, 1.2);
  put(solid(g), prism(P, front, tr, ti, ZT - 7, ZT));
  mk("path", { class: "nf lo", d: open([P(-W - 2, 0, ZT - 1.5), P(W + 2, 0, ZT - 1.5)]) }, g);
  post(W + 2);

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of beads) {
      const z = tval(b.tw, now);
      if (!(Math.abs(z - b.drawn) < 1e-3)) { b.drawn = z; place(b.dot, P(b.x, 0, z)); }
      if (!tdone(b.tw, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  let a = -1;
  function retarget() {
    const now = performance.now(), reach = 1 + Math.round(2 * spread);
    let caught = 0;
    for (const b of beads) {
      const run = a >= 0 && Math.abs(b.i - a) <= reach;
      if (run) caught += 1 - Math.abs(b.i - a) / (reach + 1);
      tset(b.tw, run ? Z0 + 2 : REST[b.i], now, a >= 0 ? Math.abs(b.i - a) * 45 : Math.abs(b.i - FAV) * 30);
      const on = a >= 0 ? b.i === a : b.i === FAV;
      b.dot.setAttribute("class", on ? "dot" : run ? "dot m" : "dot off");
    }
    read.textContent = a >= 0 ? (caught * 0.4).toFixed(1) + " L" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const lo = P(-W, 0, Z1)[1] - 20, hi = P(W, 0, 0)[1] + 20;
      let best = -1, bd = Infinity;
      for (const b of beads) { const d = Math.abs(p[0] - b.sx); if (d < bd) { bd = d; best = b.i; } }
      const na = p[1] < lo || p[1] > hi || bd > 30 ? -1 : best;
      if (na !== a) { a = na; retarget(); }
    },
    leave: () => { a = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { spread = clamp(v, 0, 1); retarget(); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fogcollector",
  means: "A fog collector: beads on the mesh nearest the pointer run down into the trough, spreading out from it.",
  rules: [1, 2, 4, 5, 8],
  range: [0, 0.5, 1],
  tour: [[150, 175], [237, 158], [270, 140], null],
  mount,
});
