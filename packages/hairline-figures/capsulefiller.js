/**
 * Capsule filler: a stacked filling plate with five rows of capsule bodies
 * standing in its holes, and a pin-press lid held above them on two pins.
 * The pointer picks a row by where it is along the plate: the lid presses
 * down that far, and every row up to it closes, its capsules sinking to
 * capped height, staggered from the pointer. At rest the first row is
 * closed and one capsule is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on a fixed
 * plane through the capsules' resting tops.
 */
const {
  Cam, circ, clamp, fit, facing, poly, prism, proj, rings, ringAt, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, M = 3, STEP = 15, X0 = 10, YS = 12, Y0 = 9, BZ = 10, OPEN = 13, SHUT = 7, R = 3.6;
const W = X0 * 2 + (N - 1) * STEP, D = Y0 * 2 + (M - 1) * YS, LZ0 = 60, LZ1 = 44, FAV = [0, 2];
const disc = (x, y, r, n = 20) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-3, -3, 0], [W + 3, D + 3, 0], [W + 3, -3, 0], [-3, D + 3, 0], [-3, -3, LZ0 + 3], [W + 3, -3, LZ0 + 3]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the plate: two stacked plates, the filling plate on the base
  const [br, bi] = rings(-3, -3, W + 3, D + 3, 5, 1.6);
  put(solid(g), prism(P, front, br, bi, 0, 4));
  const [pr, pi] = rings(0, 0, W, D, 4, 1.4);
  const plate = solid(g);
  put(plate, prism(P, front, pr, pi, 4, BZ));
  // the pins the lid rides on, at the far corners
  const pins = [[3, 3], [W - 3, 3]].map(([x, y]) => { const s = solid(g); put(s, prism(P, front, disc(x, y, 1.6, 12), disc(x, y, 0.9, 12), BZ, LZ0 + 3)); return s; });

  // capsule bodies, far to near
  const caps = [];
  const order = [];
  for (let k = 0; k < N; k++) for (let j = 0; j < M; j++) order.push([k, j]);
  order.sort((a, b) => (a[0] * STEP + a[1] * YS) - (b[0] * STEP + b[1] * YS));
  for (const [k, j] of order) {
    const x = X0 + k * STEP, y = Y0 + j * YS;
    mk("path", { class: "nf lo", d: poly(ringAt(P, disc(x, y, R + 1.2), BZ)) }, plate.g);
    caps.push({ k, j, x, y, s: solid(g), h: tween(k === 0 ? SHUT : OPEN), last: NaN });
  }
  const lid = solid(g), lz = tween(LZ0 - 4);
  let lidLast = NaN;
  const [lr, li] = rings(-3, -3, W + 3, D + 3, 5, 1.6);

  function drawCap(c, h) {
    if (h === c.last) return;
    c.last = h;
    put(c.s, prism(P, front, disc(c.x, c.y, R), disc(c.x, c.y, R - 1), BZ, BZ + h));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of caps) { drawCap(c, tval(c.h, now)); if (!tdone(c.h, now)) moving = true; }
    const z = tval(lz, now);
    if (z !== lidLast) { lidLast = z; put(lid, prism(P, front, lr, li, z, z + 3)); }
    return moving || !tdone(lz, now);
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, BZ + OPEN);
    if (x < -6 || x > W + 6 || y < -6 || y > D + 6) return -1;
    return clamp(Math.round((x - X0) / STEP), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const c of caps) {
      const shut = a < 0 ? c.k === 0 : c.k <= a;
      tset(c.h, shut ? SHUT : OPEN, now, from < 0 ? 0 : Math.abs(c.k - from) * stag);
      c.s.sil.classList.toggle("hi", a < 0 ? c.k === FAV[0] && c.j === FAV[1] : c.k === a);
    }
    tset(lz, a < 0 ? LZ0 - 4 : LZ0 - ((a + 1) / N) * (LZ0 - LZ1), now, 0);
    read.textContent = a < 0 ? "rest" : (a + 1) * M + " caps";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "capsulefiller",
  means: "A capsule filling plate under a pin-press lid: the lid presses down to the pointer and every row up to it closes.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[165, 166], [200, 181], [236, 197], null],
  mount,
});
