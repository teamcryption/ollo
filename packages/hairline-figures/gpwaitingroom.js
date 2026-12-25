/**
 * Clinic waiting room: an open-top cutaway with two back walls, a window and
 * a door gap in one, a call screen on the other, two rows of four linked
 * flip-up seats, and a ticket dispenser by the door. The pointer picks a seat
 * on the floor: its seat flips up as the patient is called, the seats next
 * to it tip a little, staggered from it, and a ticket pops from the
 * dispenser. At rest the ticket peeks out, bright, and one seat is up.
 * The slider is the stagger.
 *
 * The pattern: a grid on the floor plane, picked from the seats' rest tops.
 */
const {
  Cam, clamp, fit, facing, poly, prism, proj, rings, rrect, seg, unproj, tdone, tset, tval, tween, hull,
  disposer, mk, pointer, put, register, solid,
} = HL;

const ROWS = [10, 48], COLS = 4, CX0 = 20, CSTEP = 17, SW = 14, SD = 12, SZ = 14, FZ = 3, WH = 42;
const REST_UP = 6, CAM = [0.6124, 0.6124, 0.5];
const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
function plate(P, o, U, W, w, h, r, t, Nv, b = 0.6) {
  const at = (q) => add(add(o, U, q.u), W, q.v);
  const top = rrect(0, 0, w, h, r, 3).map(at), bot = top.map((p) => add(p, Nv, -t));
  let ins = rrect(b, b, w - b, h - b, Math.max(0.2, r - b), 3).map(at);
  if (Nv[0] * CAM[0] + Nv[1] * CAM[1] + Nv[2] * CAM[2] < 0) ins = ins.map((p) => add(p, Nv, -t));
  return { sil: poly(hull(top.concat(bot).map((p) => P(...p)))), crease: poly(ins.map((p) => P(...p))) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, 0], [112, 0, 0], [0, 84, 0], [112, 84, 0], [0, 0, WH], [112, 0, WH], [0, 84, WH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.6, par = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const face = (pts) => poly(pts.map((p) => P(...p)));

  // floor, left wall with the call screen, back wall with a window and the door gap
  box(0, 0, 112, 84, 0, FZ, 5, 1.6);
  box(0, 0, 4, 84, FZ, WH);
  put(solid(g), plate(P, [5.6, 30, 36], [0, 1, 0], [0, 0, -1], 34, 13, 1.5, 1.6, [1, 0, 0]));
  mk("path", { class: "nf lo", d: [0, 1, 2].map((k) => face(rrect(33 + k * 9, 26, 39 + k * 9, 33, 1, 2).map((q) => [5.7, q.u, q.v]))).join("") }, g);
  box(0, 0, 92, 4, FZ, WH);
  const win = rrect(8, 15, 24, 35, 1.5, 3).map((q) => [q.u, 4.1, q.v]);
  mk("path", { class: "nf lo", d: face(win) + seg(P(16, 4.1, 15), P(16, 4.1, 35)) + seg(P(8, 4.1, 25), P(24, 4.1, 25)) }, g);
  box(104, 0, 112, 4, FZ, WH);

  const seats = [];
  let disp = null;
  ROWS.forEach((yb, r) => {
    box(CX0 - 2, yb + 3, CX0 + COLS * CSTEP - 1, yb + 7, SZ - 4, SZ - 2, 1, 0.4);
    box(CX0, yb + 3.5, CX0 + 3, yb + 6.5, FZ, SZ - 4, 1, 0.4);
    box(CX0 + COLS * CSTEP - 6, yb + 3.5, CX0 + COLS * CSTEP - 3, yb + 6.5, FZ, SZ - 4, 1, 0.4);
    for (let k = 0; k < COLS; k++) {
      const x0 = CX0 + k * CSTEP, grp = mk("g", {}, g);
      put(solid(grp), plate(P, [x0, yb, SZ + 18], [1, 0, 0], [0, 0, -1], SW, 16, 2.5, 2, [0, 1, 0]));
      const i = r * COLS + k;
      seats.push({ i, r, k, x0, yb, s: solid(grp), a: tween(i === REST_UP ? 88 : 0), last: NaN });
    }
    if (r === 0) {
      // the ticket dispenser beside the door: post, head, and the ticket in its slot
      box(97, 26, 101, 30, FZ, 30, 1.5, 0.6);
      const head = box(94, 22, 104, 34, 30, 40, 2.5, 0.9);
      mk("path", { class: "nf lo", d: seg(P(96, 28, 40), P(102, 28, 40)) }, head.g);
      disp = { s: solid(g), L: tween(3), last: NaN };
    }
  });

  function drawSeat(st, deg) {
    if (deg === st.last) return;
    st.last = deg;
    const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
    put(st.s, plate(P, [st.x0, st.yb, SZ], [1, 0, 0], [0, c, s], SW, SD, 2.5, 2, [0, -s, c]));
  }
  function drawTicket(L) {
    if (L === disp.last) return;
    disp.last = L;
    put(disp.s, plate(P, [96.4, 28.3, 40 + L], [1, 0, 0], [0, 0, -1], 5.2, L + 1, 0.8, 0.6, [0, 1, 0], 0.4));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(disp.L, now);
    for (const st of seats) { drawSeat(st, tval(st.a, now)); if (!tdone(st.a, now)) moving = true; }
    drawTicket(tval(disp.L, now));
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the plane of the seats' rest tops
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, SZ);
    const k = Math.floor((x - CX0 + 1.5) / CSTEP), r = ROWS.findIndex((yb) => y >= yb - 2 && y <= yb + SD + 4);
    return r < 0 || k < 0 || k >= COLS ? -1 : r * COLS + clamp(k, 0, COLS - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const fr = from >= 0 ? seats[from] : null, sa = a >= 0 ? seats[a] : null;
    seats.forEach((st) => {
      const d = sa ? Math.abs(st.k - sa.k) + Math.abs(st.r - sa.r) : 0;
      const deg = !sa ? (st.i === REST_UP ? 88 : 0) : d === 0 ? 88 : d === 1 ? 34 : d === 2 ? 12 : 0;
      tset(st.a, deg, now, fr ? (Math.abs(st.k - fr.k) + Math.abs(st.r - fr.r)) * stag : 0);
      st.s.sil.classList.toggle("hi", st.i === a);
    });
    tset(disp.L, a < 0 ? 4 : 15, now, 0);
    disp.s.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : "no. " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "gpwaitingroom",
  means: "A clinic waiting room: the seat under the pointer flips up as its number is called, its neighbours tip, and a ticket pops.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[149, 170], [173, 182], [275, 179], null],
  mount,
});
