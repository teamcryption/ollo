/**
 * Hospital reception: an open-top cutaway of a waiting hall. A reception
 * counter with a monitor at the back, a "now serving" board of dots on the
 * wall, a queue of stanchions with sagging ropes, a ticket kiosk, and a row
 * of tip-up waiting chairs along the side wall. The pointer picks a chair by
 * where it stands: its seat folds down, its neighbours part-way, staggered
 * from it, the kiosk pushes out a ticket and the board lights that number.
 * At rest one seat is down, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle).
 */
const {
  Cam, circ, facing, fillet, fit, flatDot, open, place, poly, prism, proj, put, rings, solid,
  tdone, tset, tval, tween, disposer, mk, pointer, register,
} = HL;

const W = 140, D = 112, H = 42, N = 5, FAV = 2, UP = 78, CY = 34, CS = 15;
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.62);
  fit(C, [[-3, -3, -4], [W, D, -4], [W, -3, -4], [-3, D, -4], [0, 0, H], [W, 0, H], [0, D, H]], 200, 168);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (pts, cls = "") => mk("path", { d: poly(fillet(pts.map((p) => P(...p)), pts.map(() => 1))), class: cls }, g);
  const line = (pts, cls = "nf lo") => mk("path", { d: open(pts.map((p) => P(...p))), class: cls }, g);

  box(-3, -3, W, D, -4, 0, 4, 1.6);
  box(0, 0, W, 4, 0, H, 1.5, 0.8);
  box(0, 4, 4, D, 0, H, 1.5, 0.8);
  // windows on the back wall and the now-serving board with its dots
  for (const x of [96, 116]) { face([[x, 4, 12], [x + 14, 4, 12], [x + 14, 4, 34], [x, 4, 34]], "nf lo"); line([[x, 4, 23], [x + 14, 4, 23]]); }
  face([[12, 4, 28], [44, 4, 28], [44, 4, 38], [12, 4, 38]]);
  const dots = [];
  for (let k = 0; k < N; k++) { const d = flatDot(g, C, 1.7, "dot off"); place(d, P(17 + k * 5.5, 4, 33)); dots.push(d); }
  // the reception counter, a monitor behind it, its ledge
  box(40, 8, 52, 12, 22, 34, 1, 0.5);
  box(44, 10, 48, 12, 16, 22, 0.8, 0.4);
  box(28, 14, 86, 30, 0, 22, 2, 1);
  box(26, 12, 88, 32, 22, 25, 2, 1);
  line([[28, 30, 6], [86, 30, 6]]);
  // stanchions with sagging ropes
  const posts = [36, 56, 76];
  for (const x of posts) { put(solid(g), prism(P, front, disc(x, 46, 3), disc(x, 46, 2), 0, 1.2)); put(solid(g), prism(P, front, disc(x, 46, 1), disc(x, 46, 0.5), 1.2, 17)); }
  for (let k = 0; k < 2; k++) { const pts = []; for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([posts[k] + 20 * t, 46, 15.5 - 4 * Math.sin(t * Math.PI)]); } line(pts, "nf"); }
  // the ticket kiosk
  box(110, 40, 120, 50, 0, 26, 2, 1);
  box(107, 37, 123, 53, 26, 36, 2.5, 1);
  const ticket = mk("path", { class: "" }, g);
  // the tip-up chairs along the side wall, on one beam
  box(6, CY - 2, 9, CY + N * CS, 0, 8, 1, 0.5);
  const chairs = [];
  for (let k = 0; k < N; k++) {
    const y0 = CY + k * CS + 1, y1 = y0 + CS - 2;
    box(5, y0, 8, y1, 8, 28, 1.5, 0.7);
    const seat = mk("path", { class: "sil" }, g);
    chairs.push({ k, y0, y1, seat, a: tween(k === FAV ? 0 : UP), last: NaN });
  }
  box(7, CY + N * CS - 1, 22, CY + N * CS + 1, 0, 14, 0.8, 0.4);
  const tk = tween(4);

  function drawSeat(c, a) {
    if (a === c.last) return;
    c.last = a;
    const r = (a * Math.PI) / 180, ex = 9 + 13 * Math.cos(r), ez = 10 + 13 * Math.sin(r);
    c.seat.setAttribute("d", poly(fillet([P(9, c.y0, 10), P(9, c.y1, 10), P(ex, c.y1, ez), P(ex, c.y0, ez)], [1, 1, 1.5, 1.5])));
  }
  let lastT = NaN;
  const B = register(stage, (_dt, now) => {
    let moving = !tdone(tk, now);
    for (const c of chairs) { drawSeat(c, tval(c.a, now)); if (!tdone(c.a, now)) moving = true; }
    const t = tval(tk, now);
    if (t !== lastT) { lastT = t; ticket.setAttribute("d", poly(fillet([P(112, 53, 30), P(118, 53, 30), P(118, 53 + t, 30 - t * 0.3), P(112, 53 + t, 30 - t * 0.3)], [0.8, 0.8, 0.8, 0.8]))); }
    return moving;
  });
  bag.add(B.unregister);

  const mids = chairs.map((c) => P(12, (c.y0 + c.y1) / 2, 14));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 10 && Math.abs(mids[best][1] - sy) < 34 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    chairs.forEach((c, k) => {
      const d = Math.abs(k - a), ang = a < 0 ? (k === FAV ? 0 : UP) : d === 0 ? 0 : d === 1 ? 40 : UP;
      tset(c.a, ang, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.seat.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    dots.forEach((d, k) => d.setAttribute("class", a >= 0 && k <= a ? "dot m" : "dot off"));
    tset(tk, a < 0 ? 4 : 11, now, 0);
    read.textContent = a < 0 ? "rest" : "no. " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "hospitalreception",
  means: "A hospital waiting hall: the chair under the pointer folds its seat down, the kiosk pushes out a ticket and the board lights its number.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 133], [116, 150], [82, 167], null],
  mount,
});
