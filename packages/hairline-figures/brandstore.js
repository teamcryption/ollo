/**
 * Pop-up store: a shipping container on a deck, ribbed walls, cargo doors
 * with lock rods on its end, and along its long side a fixed lower wall
 * with a counter ledge and three ribbed flaps hinged at the roof. Behind
 * the flaps the shop: a shelf with goods. The pointer picks a flap by where
 * it is along the container: it swings up into an awning, the flaps beside
 * it part way, staggered from it. At rest the middle flap is half open,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the hit is read on the side
 * wall's plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 120, D = 40, H = 42, CZ = 18, HZ = H - 3, FL = HZ - CZ, X0 = 8, N = 3, PW = (L - 16) / N;
const REST = [4, 52, 10], FAV = 1;

function faceUV(P, o, u, v, sx, sy) {
  const A = P(...o), B = P(o[0] + u[0], o[1] + u[1], o[2] + u[2]), E = P(o[0] + v[0], o[1] + v[1], o[2] + v[2]);
  const ax = B[0] - A[0], ay = B[1] - A[1], bx = E[0] - A[0], by = E[1] - A[1], px = sx - A[0], py = sy - A[1], det = ax * by - ay * bx;
  return [(px * by - py * bx) / det, (ax * py - ay * px) / det];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.85);
  fit(C, [[-8, -8, -2], [L + 10, -8, -2], [-8, D + 24, -2], [L + 10, D + 24, -2], [0, 0, H], [X0, D + FL, HZ], [L - X0, D + FL, HZ]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => {
    const m = Math.min(x1 - x0, y1 - y0) / 2, [o, i] = rings(x0, y0, x1, y1, Math.min(r, m), Math.min(b, m * 0.6)), s = solid(g);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const onY = (u0, v0, u1, v1, r = 0.8) => poly(rrect(u0, v0, u1, v1, r, 2).map((q) => P(q.u, D, q.v)));

  // the deck, the container, its ribs, doors and the shop opening
  box(-8, -8, L + 10, D + 24, -2, 0, 3, 1.4);
  const ct = box(0, 0, L, D, 0, H, 1.6, 1);
  let d = "";
  for (let x = 4; x < L; x += 6) d += seg(P(x, D, 2), P(x, D, CZ - 3));
  for (let y = 4; y < D; y += 5) d += seg(P(L, y, 2), P(L, y, H - 3));
  d += seg(P(L, D / 2, 1), P(L, D / 2, H - 1));
  for (const y of [7, 15, 25, 33]) d += seg(P(L + 0.1, y, 4), P(L + 0.1, y, H - 4));
  mk("path", { class: "nf lo", d }, ct.g);
  mk("path", { class: "nf lo", d: onY(X0, CZ, L - X0, HZ, 1) + seg(P(X0, D, 30), P(L - X0, D, 30)) }, ct.g);
  let goods = "";
  for (let k = 0; k < 9; k++) { const x = X0 + 5 + k * 11.5; goods += onY(x, 30, x + 6, 30 + 4 + (k % 3) * 1.5, 0.6); }
  goods += onY(X0 + 10, CZ + 1, X0 + 30, CZ + 7, 0.6) + onY(L - X0 - 30, CZ + 1, L - X0 - 12, CZ + 6, 0.6);
  mk("path", { class: "nf lo", d: goods }, ct.g);
  box(X0 - 2, D, L - X0 + 2, D + 8, CZ - 1.6, CZ, 1, 0.5);

  const flaps = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    flaps.push({ k, x0: X0 + k * PW + 0.6, x1: X0 + (k + 1) * PW - 0.6, sil: mk("path", { class: "sil" }, grp), cr: mk("path", { class: "nf lo" }, grp), a: tween(REST[k]), last: NaN });
  }
  function draw(f, a) {
    if (a === f.last) return;
    f.last = a;
    const s = Math.sin((a * Math.PI) / 180), c = Math.cos((a * Math.PI) / 180);
    const pt = (x, t, o) => P(x, D + 0.4 + t * s + o * c, HZ - t * c + o * s);
    const pts = [];
    for (const x of [f.x0, f.x1]) for (const t of [0, FL]) for (const o of [0, 1.2]) pts.push(pt(x, t, o));
    f.sil.setAttribute("d", poly(hull(pts)));
    let r = open([pt(f.x0 + 1, 1, 1.2), pt(f.x1 - 1, 1, 1.2)]);
    for (let x = f.x0 + 5; x < f.x1 - 2; x += 5) r += seg(pt(x, 3, 1.2), pt(x, FL - 2, 1.2));
    f.cr.setAttribute("d", r);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const f of flaps) { draw(f, tval(f.a, now)); if (!tdone(f.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, z] = faceUV(P, [0, D, 0], [1, 0, 0], [0, 0, 1], sx, sy);
    if (x < X0 - 2 || x > L - X0 + 2 || z < CZ - 4 || z > H + 14) return -1;
    return clamp(Math.floor((x - X0) / PW), 0, N - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    flaps.forEach((f, k) => {
      const dd = Math.abs(k - a), t = a < 0 ? REST[k] : dd === 0 ? 84 : dd === 1 ? 34 : 8;
      tset(f.a, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      f.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "84°";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "brandstore",
  means: "A shipping container pop-up shop: the side flap under the pointer swings up into an awning over the counter, its neighbours part way.",
  rules: [1, 2, 5, 6],
  range: [0, 60, 120],
  tour: [[137, 133], [183, 156], [229, 179], null],
  mount,
});
