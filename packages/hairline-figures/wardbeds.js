/**
 * Hospital ward: three bays along a wall, each with a bed, a locker and a lamp,
 * and a pleated curtain hung from a ceiling rail that bends round the bay. The
 * pointer picks a bay: its curtain slides out from the wall, down the side and
 * round the foot of the bed, and the others follow a little, staggered from
 * it. At rest they are bunched unevenly, one bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the beds'
 * plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, open, poly, prism, proj, rings, seg, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, BAY = 42, W = 134, D = 88, H = 62, ZT = 54, ZB = 7, SIDE = 64, FOOT = 34, ALL = SIDE + FOOT;
const REST = [50, 17, 23], FAV = 0, FOLDS = 13;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.86);
  fit(C, [[0, D, -5], [W, 0, -5], [W, D, -5], [0, 0, H]], 200, 166);
  const P = proj(C), front = facing(C), root = mk("g", {}, svg);
  const box = (g, x0, y0, x1, y1, r, b, z0, z1) => { const [a, i] = rings(x0, y0, x1, y1, r, b), s = solid(g); put(s, prism(P, front, a, i, z0, z1)); return s; };
  const drum = (g, x, y, r, z0, z1, b = 0.8) => put(solid(g), prism(P, front, disc(x, y, r), disc(x, y, r - b), z0, z1));
  const line = (g, d, cls = "nf") => mk("path", { d, class: cls }, g);

  box(root, 0, 0, W, D, 5, 2, -5, 0);
  line(root, poly(fillet([P(0, D - 3, 0), P(0, D - 3, H), P(0, 0, H), P(W - 3, 0, H), P(W - 3, 0, 0), P(W - 3, 3, 0), P(3, 3, 0), P(3, D - 3, 0)], [1, 4, 4, 4, 1, 1, 1, 1])), "sil");
  line(root, open([P(3, D - 4, H - 2), P(3, 3, H - 2), P(W - 4, 3, H - 2)]) + seg(P(3, 3, 0), P(3, 3, H - 2)), "nf lo");
  // a tall window on the end wall
  line(root, poly(fillet([P(3, 62, 18), P(3, 62, 50), P(3, 80, 50), P(3, 80, 18)], [2, 2, 2, 2])));
  line(root, seg(P(3, 71, 19), P(3, 71, 49)) + seg(P(3, 63, 38), P(3, 79, 38)), "nf lo");

  const bays = [];
  for (let k = 0; k < N; k++) {
    const x = 7 + k * BAY, g = mk("g", {}, root);
    // the service rail over the bed: a panel and a reading lamp
    line(g, poly(fillet([P(x + 7, 3, 32), P(x + 7, 3, 37), P(x + 35, 3, 37), P(x + 35, 3, 32)], [1, 1, 1, 1])));
    line(g, seg(P(x + 30, 3, 34.5), P(x + 33, 3, 34.5)), "nf lo");
    const side = { cloth: line(g, "", ""), folds: line(g, "", "nf lo") };
    line(g, seg(P(x, 3, ZT), P(x, SIDE + 4, ZT)));
    for (const [dx, y] of [[10, 10], [29, 10], [10, 56], [29, 56]]) drum(g, x + dx, y, 1.6, 0, 9, 0.5);
    box(g, x + 7, 5, x + 31, 8, 1.4, 0.7, 7, 27);
    box(g, x + 8, 8, x + 30, 60, 3, 1.2, 8, 12);
    box(g, x + 8.6, 8, x + 29.4, 59, 3.5, 1.3, 12, 17);
    box(g, x + 11, 10, x + 27, 20, 3, 1.4, 17, 20.5);
    box(g, x + 8, 27, x + 30, 59.5, 3, 1.4, 14, 18.6);
    line(g, seg(P(x + 9, 33, 18.6), P(x + 28.6, 33, 18.6)), "nf lo");
    box(g, x + 7, 60, x + 31, 62.6, 1.3, 0.7, 5, 22);
    box(g, x + 33, 4, x + 40, 14, 1.4, 0.8, 0, 17);
    line(g, seg(P(x + 34, 14, 10), P(x + 39, 14, 10)), "nf lo");
    drum(g, x + 36.5, 8, 1.8, 17, 21.5, 0.5);
    const foot = { cloth: line(g, "", ""), folds: line(g, "", "nf lo") };
    line(g, open([P(x, SIDE - 1, ZT), P(x, SIDE + 2, ZT), P(x + 2, SIDE + 4, ZT), P(x + BAY, SIDE + 4, ZT)]));
    bays.push({ k, x, side, foot, len: tween(REST[k]), last: NaN });
  }
  line(root, seg(P(7 + N * BAY, 3, ZT), P(7 + N * BAY, SIDE + 4, ZT)));

  /** The rail, s from the wall; the cloth swings o to its side. */
  const at = (x, s, o, z) => s <= SIDE ? P(x + o, 4 + s, z) : P(x + s - SIDE, SIDE + 4 + o, z);
  function cloth(part, x, L, s0, s1) {
    if (s1 - s0 < 0.6) { part.cloth.setAttribute("d", ""); part.folds.setAttribute("d", ""); return; }
    const n = Math.max(6, Math.round((s1 - s0) / L * FOLDS * 6)), amp = 2.7 - 1.5 * (L / ALL), top = [], low = [];
    let folds = "";
    for (let i = 0; i <= n; i++) {
      const s = s0 + (s1 - s0) * i / n, o = amp * Math.sin(s / L * FOLDS * Math.PI * 2);
      top.push(at(x, s, o * 0.6, ZT - 1)); low.push(at(x, s, o, ZB));
    }
    for (let j = 0; j < FOLDS; j++) { const s = (j + 0.25) / FOLDS * L; if (s > s0 + 0.5 && s < s1 - 0.5) folds += seg(at(x, s, amp * 0.6, ZT - 2), at(x, s, amp, ZB + 1)); }
    part.cloth.setAttribute("d", poly(top.concat(low.reverse())));
    part.folds.setAttribute("d", folds);
  }
  function draw(b, L) {
    if (L === b.last) return;
    b.last = L;
    cloth(b.side, b.x, L, 0, Math.min(L, SIDE));
    cloth(b.foot, b.x, L, SIDE, L);
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const b of bays) { draw(b, tval(b.len, now)); if (!tdone(b.len, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 17);
    return x < -12 || x > W + 12 || y < -50 || y > D + 14 ? -1 : clamp(Math.floor((x - 7) / BAY), 0, N - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    for (const b of bays) {
      const d = Math.abs(b.k - a);
      tset(b.len, a < 0 ? REST[b.k] : d === 0 ? ALL : d === 1 ? 24 : 12, now, from < 0 ? 0 : Math.abs(b.k - from) * stag);
      const on = b.k === (a < 0 ? FAV : a);
      for (const q of [b.side, b.foot]) q.cloth.classList.toggle("hi", on);
    }
    read.textContent = a < 0 ? "rest" : "bed " + (a + 1) + " · " + ALL * 4 + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "wardbeds",
  means: "A hospital ward of three beds: the curtain of the bay under the pointer slides along its rail and round the foot of the bed.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[160, 158], [207, 183], [250, 205], null],
  mount,
});
