/**
 * House lift: a three-storey house sliced open, a lift in its back corner,
 * a stair beside it, and a room on every floor: a sofa at the foot, a dining
 * table above it, a bed under the gable. The pointer picks a storey by its
 * height: it slides out like a drawer and its lift doors part, the others
 * ease out a little, staggered from it. At rest the house is whole, the
 * middle floor bright. The slider is the stagger.
 *
 * The pattern: a stack pulled apart (riffle); the height is read on the
 * house's two open faces, where they stand at rest.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 88, D = 58, H = 30, F = 3, T = 3, OUT = 36, FAV = 1;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.78);
  fit(C, [[-6, D + OUT, 0], [W + 6, -6, -4], [W + 4, D + OUT, -4], [0, 0, 3 * H], [0, D / 2, 3 * H + 16]], 200, 166);
  const P = proj(C), front = facing(C), root = mk("g", {}, svg);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1, b = 0.8) => { const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const cyl = (p, x, y, r, z0, z1, b = 1) => put(solid(p), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 3).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 3).map((q) => P(x, q.u, q.v)));
  box(root, -6, -6, W + 6, D + OUT + 2, -4, 0, 5, 1.6);

  const floors = [0, 1, 2].map((k) => {
    const g = mk("g", {}, root), z = k * H, f = z + F;
    const slab = box(g, 0, 0, W, D, z, f, 1.4, 1);
    box(g, 0, 0, W, T, f, z + H, 0.8);
    if (k < 2) box(g, 0, 0, T, D, f, z + H, 0.8);
    else {
      // the gable: the end wall of the top floor, with its thickness behind it
      const gb = fillet([[0, f], [D, f], [D, z + 17], [D / 2, z + H + 16], [0, z + 17 + 12]].map(([y, q]) => P(T, y, q)), [0, 1, 2, 3, 1], 4);
      line(g, poly(fillet([[0, f], [D, f], [D, z + 17], [D / 2, z + H + 16], [0, z + 29]].map(([y, q]) => P(0, y, q)), [0, 1, 2, 3, 1], 4)), "sil");
      line(g, poly(gb), "");
    }
    // the window on the end wall
    line(g, fx(T, 30, f + 9, 50, z + H - 5), "");
    line(g, seg(P(T, 40, f + 9), P(T, 40, z + H - 5)));
    // the stair, rising along the back wall to the lift's landing
    const n = 6, sw = 5, sx = 30, sh = (H - F - 4) / n;
    for (let i = 0; i < n; i++) {
      const x0 = sx + i * sw, top = f + (n - i) * sh;
      line(g, poly([P(x0, T, top), P(x0 + sw, T, top), P(x0 + sw, 14, top), P(x0, 14, top)]), "");
      line(g, poly([P(x0 + sw, T, top), P(x0 + sw, 14, top), P(x0 + sw, 14, top - sh), P(x0 + sw, T, top - sh)]), "");
    }
    const prof = [P(sx, 14, f), P(sx, 14, f + n * sh)];
    for (let i = 0; i < n; i++) prof.push(P(sx + (i + 1) * sw, 14, f + (n - i) * sh), P(sx + (i + 1) * sw, 14, f + (n - i - 1) * sh));
    line(g, poly(prof), "");
    // the lift's shaft, and its two door leaves
    box(g, 4, 3, 26, 21, f, z + H + (k === 2 ? 6 : 0), 1.2, 1.4);
    line(g, fy(21, 7, f, 23, f + 21, 0.6), "");
    line(g, seg(P(7, 21, f + 10), P(23, 21, f + 10)));
    const leaves = line(g, "", "");
    if (k === 0) { box(g, 36, 25, 72, 30, f, f + 13, 1.8); box(g, 36, 30, 72, 43, f, f + 6, 1.6); box(g, 32, 25, 37, 43, f, f + 9, 1.8); box(g, 71, 25, 76, 43, f, f + 9, 1.8); }
    if (k === 1) {
      for (const x of [42, 64]) { cyl(g, x, 26, 4, f, f + 6); }
      cyl(g, 53, 38, 3, f, f + 10, 0.8); line(g, "", "");
      put(solid(g), prism(P, front, rrect(34, 29, 74, 47, 9, 10), rrect(35.4, 30.4, 72.6, 45.6, 7.6, 10), f + 10, f + 12));
      cyl(g, 53, 38, 4, f + 12, f + 15);
    }
    if (k === 2) { box(g, 40, 22, 43, 50, f, f + 14, 1); box(g, 43, 23, 80, 49, f, f + 7, 2, 1.2); box(g, 45, 25, 53, 35, f + 7, f + 9.5, 1.6); box(g, 45, 37, 53, 47, f + 7, f + 9.5, 1.6); line(g, open([P(58, 23.5, f + 7), P(58, 49, f + 7), P(58, 49, f + 1)])); }
    return { k, g, f, slab, leaves, y: tween(0), o: tween(0), last: "" };
  });

  const O = P(0, 0, 0);
  function draw(s, y, o) {
    const key = y.toFixed(2) + "," + o.toFixed(3);
    if (key === s.last) return;
    s.last = key;
    const q = P(0, y, 0);
    s.g.setAttribute("transform", `translate(${(q[0] - O[0]).toFixed(2)} ${(q[1] - O[1]).toFixed(2)})`);
    const w = 8 - 6 * o;
    s.leaves.setAttribute("d", fy(21, 7, s.f, 7 + w, s.f + 21, 0.4) + fy(21, 23 - w, s.f, 23, s.f + 21, 0.4));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of floors) { draw(s, tval(s.y, now), tval(s.o, now)); if (!tdone(s.y, now) || !tdone(s.o, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the storey at the pointer's height on the two open faces: they meet at the near corner
  const K = P(W, D, 0), UP = K[1] - P(W, D, 1)[1], LX = P(0, D, 0)[0], RX = P(W, 0, 0)[0];
  function hit([sx, sy]) {
    if (sx < LX - 12 || sx > RX + 12) return -1;
    const z = (K[1] - Math.abs(sx - K[0]) * 0.5 - sy) / UP;
    return z < -16 || z > 5.2 * H ? -1 : clamp(Math.floor(z / H), 0, 2);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    floors.forEach((s, k) => {
      const d = Math.abs(k - a), delay = from < 0 ? 0 : Math.abs(k - from) * stag;
      tset(s.y, a < 0 ? 0 : [OUT, 8, 2][d], now, delay);
      tset(s.o, k === a ? 1 : 0, now, delay);
      s.slab.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "floor " + a;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "elevatorshaftroom",
  means: "A three-storey house cut open round its lift: the floor under the pointer slides out like a drawer, its lift doors parting.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[132, 193], [182, 172], [308, 108], null],
  mount,
});
