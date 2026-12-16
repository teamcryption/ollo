/**
 * Roof build-up: a sloped roof sample on two low walls, stepped so every
 * layer shows: rafters, boards over them, battens over those, and courses of
 * lapped tiles on top. The pointer picks a layer: it peels up off what is
 * under it, and the layers above rise in turn with gaps of their own. At
 * rest the tiles float a little, bright. The slider is how far they peel.
 *
 * The pattern: a stack that opens at the pointer; the hit is on the roof's
 * own resting slope, which never moves.
 */
const {
  Cam, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, rad, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 82, LEN = 60, H = 37, SN = Math.sin(rad(31)), CS = Math.cos(rad(31)), Y0 = 4;
const XE = [W, 67, 51, 35], REST = [0, 1.5, 4, 12], FAV = 3;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let amt = value;
  const C = Cam(45, 0.5, 2.42);
  const raw = (x, s, n) => [x, Y0 + s * CS + n * SN, H - s * SN + n * CS];
  fit(C, [[-4, 62, -4], [W + 4, 0, -4], [W + 4, 62, -4], raw(0, 0, 52), raw(35, 0, 52)], 200, 164);
  const P = proj(C), front = facing(C), Q = (x, s, n) => P(...raw(x, s, n));
  const g = mk("g", {}, svg);

  // the base and the two walls the rafters sit on
  const block = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); };
  block(-4, 0, W + 4, 62, -4, 0, 3, 1.4);
  block(1, 6, W - 1, 11, 0, H - 4, 0.8, 0.7);
  block(1, 45, W - 1, 50, 0, 11.5, 0.8, 0.7);

  /** A board lying in the slope: x0 to x1 across, s0 to s1 down it, n0 to n1 off it. */
  function plank(grp, x0, x1, s0, s1, n0, n1, lift = 0) {
    const pts = [];
    for (const x of [x0, x1]) for (const n of [n0, n1]) pts.push(Q(x, s0, n), Q(x, s1, n + lift));
    const h = hull(pts), sil = mk("path", { class: "sil", d: poly(fillet(h, h.map(() => 1.6), 4)) }, grp);
    const b = 0.6;
    mk("path", { class: "nf lo", d: open(fillet([Q(x0 + b, s1 - b, n1 + lift), Q(x1 - b, s1 - b, n1 + lift), Q(x1 - b, s0 + b, n1)], [0, 1.4, 0], 4).slice(4, -4)) }, grp);
    return sil;
  }
  const layers = XE.map((x) => ({ x, g: mk("g", {}, g), sils: [], n: tween(0), last: NaN }));
  const [raft, deck, batt, tile] = layers;
  for (let i = 0; i < 5; i++) { const x = 1 + i * 18.75; raft.sils.push(plank(raft.g, x, x + 5, -2, LEN + 2, 0, 7)); }

  deck.sils.push(plank(deck.g, 0, deck.x, 0, LEN, 7, 9));
  let d = "";
  for (let i = 1; i < 6; i++) d += seg(Q(0.8, i * LEN / 6, 9), Q(deck.x - 0.8, i * LEN / 6, 9));
  mk("path", { class: "nf lo", d }, deck.g);

  for (let i = 0; i < 6; i++) { const s = 2 + i * 10.6; batt.sils.push(plank(batt.g, 0, batt.x, s, s + 3, 9, 11)); }

  // tiles: each course laps the one below it, so the courses are laid from the eave up
  for (let c = 4; c >= 0; c--) {
    const s0 = c * 12, s1 = s0 + 13.5;
    tile.sils.push(plank(tile.g, 0, tile.x, s0, s1, 11, 12.5, 2.4));
    let j = "";
    for (let x = c % 2 ? 4.4 : 8.75; x < tile.x - 2; x += 8.75) j += open([Q(x, s0 + 1.5, 12.6), Q(x, s1 - 0.3, 14.9), Q(x, s1, 13.4)]);
    mk("path", { class: "nf lo", d: j }, tile.g);
  }

  const O = Q(0, 0, 0), N1 = Q(0, 0, 1), nx = N1[0] - O[0], ny = N1[1] - O[1];
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const l of layers) {
      const n = tval(l.n, now);
      if (n !== l.last) { l.last = n; l.g.setAttribute("transform", "translate(" + (n * nx).toFixed(2) + " " + (n * ny).toFixed(2) + ")"); }
      if (!tdone(l.n, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the roof's resting slope, then the topmost layer that reaches that far across
  const F = Q(0, 0, 10), X1 = Q(1, 0, 10), S1 = Q(0, 1, 10);
  const ax = X1[0] - F[0], ay = X1[1] - F[1], bx = S1[0] - F[0], by = S1[1] - F[1], det = ax * by - ay * bx;
  function hit([sx, sy]) {
    const u = sx - F[0], v = sy - F[1], x = (u * by - v * bx) / det, s = (ax * v - ay * u) / det;
    if (x < -4 || x > W + 4 || s < -8 || s > LEN + 8) return -1;
    for (let k = 3; k > 0; k--) if (x <= XE[k]) return k;
    return 0;
  }

  let act = -2;
  function setActive(a, force) {
    if (a === act && !force) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    let n = 0;
    layers.forEach((l, k) => {
      if (k) n += k < a ? 1 : k === a ? amt * 1.25 : amt * 0.85;
      tset(l.n, a < 0 ? REST[k] : n, now, from < 0 ? 0 : Math.abs(k - from) * 50);
      for (const s of l.sils) s.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a ? a + 1 + " layers" : "1 layer";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { amt = v; setActive(act, true); }, destroy: bag.dispose };
}

hairline({
  name: "rooflayers",
  means: "A roof sample of rafters, boards, battens and tiles: the layer under the pointer peels up, and those above rise in turn.",
  rules: [1, 2, 3, 5],
  range: [7, 12, 13],
  tour: [[258, 201], [233, 182], [165, 148], null],
  mount,
});
