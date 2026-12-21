/**
 * Textile recycling: three steel clothes banks in a row on a kerb, each a
 * tall body under a tapered cap with a drum chute in a frame on its front,
 * and a tied bag of clothes on the ground before each. The pointer picks a
 * bank: its drum turns open and its bag rises into the mouth; the drums
 * beside it turn a little, staggered from it. At rest the middle drum is
 * half open and its bag is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the nearest
 * rest centre by screen x.
 */
const {
  Cam, circ, facing, fit, hull, lerp, open, poly, prism, proj, rad, ringAt, rings, rrect, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, STEP = 34, W = 26, D = 22, H = 44, ZC = 28, R = 7, FAV = 1, BAGS = [14, 9, 21];
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const X1 = (N - 1) * STEP + W;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-6, -6, 0], [X1 + 6, D + 18, 0], [X1 + 6, -6, 0], [-6, D + 18, 0], [0, 0, H + 6], [X1, 0, H + 6]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const [kr, ki] = rings(-6, -6, X1 + 6, D + 18, 5, 2);
  put(solid(g), prism(P, front, kr, ki, 0, 2));

  const banks = [];
  for (let k = 0; k < N; k++) {
    const x0 = k * STEP, x1 = x0 + W, cx = x0 + W / 2, grp = mk("g", {}, g);
    const [o, i] = rings(x0, 0, x1, D, 4, 1.4);
    put(solid(grp), prism(P, front, o, i, 2, H));
    // the tapered cap
    const foot = rrect(x0 - 1, -1, x1 + 1, D + 1, 4.5, 4), top = rrect(x0 + 3, 3, x1 - 3, D - 3, 3, 4);
    const cap = solid(grp);
    cap.sil.setAttribute("d", poly(hull(ringAt(P, foot, H).concat(ringAt(P, top, H + 5)))));
    cap.cr.setAttribute("d", open(ringAt(P, rrect(x0 + 4, 4, x1 - 4, D - 4, 2, 4).filter(front), H + 5)));
    // the chute's frame on the front face
    mk("path", { class: "nf lo", d: poly(rrect(x0 + 3, ZC - 10, x1 - 3, ZC + 10, 3, 4).map((q) => P(q.u, D, q.v))) }, grp);
    const drum = solid(grp), mouth = mk("path", { class: "lo" }, grp);
    banks.push({ k, x0, x1, cx, drum, mouth, o: tween(k === FAV ? 0.5 : 0), last: NaN });
  }
  // the drum: a half cylinder standing out of the face, its mouth a band that widens as it turns
  const onD = (x, a, r = R) => P(x, D + r * Math.cos(a), ZC + r * Math.sin(a));
  function drawDrum(b, op) {
    if (op === b.last) return;
    b.last = op;
    const xa = b.x0 + 5, xb = b.x1 - 5, pts = [], near = [];
    for (let i = 0; i <= 12; i++) { const a = rad(-90 + i * 15); pts.push(onD(xa, a), onD(xb, a)); near.push(onD(xb - 1, a, R - 1)); }
    b.drum.sil.setAttribute("d", poly(hull(pts)));
    b.drum.cr.setAttribute("d", open(near));
    if (op < 0.02) { b.mouth.setAttribute("d", ""); return; }
    const a0 = rad(-20 + 10 * op), a1 = a0 + rad(80 * op), m = [];
    for (let i = 0; i <= 6; i++) m.push(onD(xa + 1.5, lerp(a0, a1, i / 6), R + 0.1));
    for (let i = 6; i >= 0; i--) m.push(onD(xb - 1.5, lerp(a0, a1, i / 6), R + 0.1));
    b.mouth.setAttribute("d", poly(m));
  }
  // the bags: tied sacks on the ground, one rises into its drum
  const sacks = banks.map((b) => ({ b, s: solid(g), t: tween(0), last: NaN }));
  function drawSack(sk, t) {
    if (t === sk.last) return;
    sk.last = t;
    const x = sk.b.cx + (sk.b.k - 1) * 2, y = lerp(D + 11, D + 8, t), z = lerp(2, ZC + 2, t) + 10 * Math.sin(Math.PI * t), pts = [];
    for (const [r, h] of [[6, 0], [9, 4], [8.5, 10], [4.5, 14], [2, 16], [4, 19]]) pts.push(...ringAt(P, disc(x, y, r), z + h));
    sk.s.sil.setAttribute("d", poly(hull(pts)));
    sk.s.cr.setAttribute("d", open(ringAt(P, disc(x, y, 2.6).filter(front), z + 16)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    banks.forEach((b) => { drawDrum(b, tval(b.o, now)); if (!tdone(b.o, now)) moving = true; });
    sacks.forEach((sk) => { drawSack(sk, tval(sk.t, now)); if (!tdone(sk.t, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = banks.map((b) => P(b.cx, D / 2, 22));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 36 && Math.abs(mids[best][1] - sy) < 80 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    banks.forEach((b, k) => {
      const dd = Math.abs(k - a);
      tset(b.o, a < 0 ? (k === FAV ? 0.5 : 0) : dd === 0 ? 1 : 0.3, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      tset(sacks[k].t, dd === 0 ? 1 : 0, now, dd === 0 ? 200 : 0);
      sacks[k].s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : BAGS[a] + " bags";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "textilerecycling",
  means: "Three clothes banks: the drum chute of the one under the pointer turns open and its bag of clothes rises into it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[154, 99], [209, 127], [264, 155], null],
  mount,
});
