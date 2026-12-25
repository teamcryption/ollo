/**
 * Content calendar: a big planning calendar hung on a wall over a low
 * ledge, two binder rings at its top, a header band and a grid of six days
 * by four weeks. Post cards sit in some of the days. The pointer picks a
 * day on the sheet: every day up to it gets its card, each dropping into
 * its square from above, staggered out from the day pointed at; the days
 * after it are cleared. At rest the plan is patchy and the latest card is
 * bright. The slider is the stagger.
 *
 * The pattern: one of many on a face; the hit is read on the sheet's plane,
 * which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WL = 124, WD = 6, WH = 96, X0 = 12, X1 = 112, Z0 = 12, ZG = 66, ZT = 82, NC = 6, NR = 4, DROP = 11;
const CW = (X1 - X0) / NC, CH = (ZG - Z0) / NR, FY = WD + 1.4;
const REST = [1, 0, 1, 1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0], FAV = 13;

function faceUV(P, o, u, v, sx, sy) {
  const A = P(...o), B = P(o[0] + u[0], o[1] + u[1], o[2] + u[2]), E = P(o[0] + v[0], o[1] + v[1], o[2] + v[2]);
  const ax = B[0] - A[0], ay = B[1] - A[1], bx = E[0] - A[0], by = E[1] - A[1], px = sx - A[0], py = sy - A[1], det = ax * by - ay * bx;
  return [(px * by - py * bx) / det, (ax * py - ay * px) / det];
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-4, -4, -2], [WL + 4, -4, -2], [-4, 34, -2], [WL + 4, 34, -2], [0, 0, WH], [WL, 0, WH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.8) => {
    const m = Math.min(x1 - x0, y1 - y0) / 2, [o, i] = rings(x0, y0, x1, y1, Math.min(r, m), Math.min(b, m * 0.6)), s = solid(g);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };
  const onF = (y) => (q) => P(q.u, y, q.v);

  // the floor, the wall, a ledge, and the calendar sheet with its rings, header and grid
  box(-4, -4, WL + 4, 34, -2, 0, 3, 1.4);
  box(0, 0, WL, WD, 0, WH, 1.6, 1);
  box(4, WD, WL - 4, WD + 12, 0, 6, 1.5, 0.8);
  const sheet = box(X0 - 3, WD, X1 + 3, FY, Z0 - 4, ZT, 1.2, 0.5);
  let d = seg(P(X0, FY, ZG + 1), P(X1, FY, ZG + 1));
  for (let c = 1; c < NC; c++) d += seg(P(X0 + c * CW, FY, Z0 - 2), P(X0 + c * CW, FY, ZG + 1));
  for (let r = 1; r < NR; r++) d += seg(P(X0, FY, Z0 + r * CH), P(X1, FY, Z0 + r * CH));
  d += poly(rrect(X0 + 30, ZG + 5, X1 - 30, ZT - 5, 1, 2).map(onF(FY)));
  mk("path", { class: "nf lo", d }, sheet.g);
  for (const x of [X0 + 18, X1 - 18]) {
    const ring = [];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ring.push(P(x, FY + 2 + 2.6 * Math.cos(a), ZT + 1 + 3.4 * Math.sin(a))); }
    mk("path", { class: "nf", d: poly(ring) }, g);
  }

  // cards: top week first, so a falling card is drawn over the week above it
  const cards = [];
  for (let i = 0; i < NC * NR; i++) {
    const c = i % NC, r = Math.floor(i / NC);
    cards.push({ i, x0: X0 + c * CW + 1.2, x1: X0 + (c + 1) * CW - 1.2, z0: ZG - (r + 1) * CH + 1.2, z1: ZG - r * CH - 1.6, el: mk("path", { class: "sil" }, g), cr: mk("path", { class: "nf lo" }, g), t: tween(REST[i]), last: NaN });
  }
  function draw(k, t) {
    if (t === k.last) return;
    k.last = t;
    if (t < 0.02) { k.el.setAttribute("d", ""); k.cr.setAttribute("d", ""); return; }
    const up = (1 - t) * DROP, y = FY + 0.6;
    k.el.setAttribute("d", poly(rrect(k.x0, k.z0 + up, k.x1, k.z1 + up, 1, 2).map(onF(y))));
    const zm = (k.z0 + k.z1) / 2 + up;
    k.cr.setAttribute("d", poly(rrect(k.x0 + 1.6, zm - 1, k.x0 + 6, k.z1 + up - 1.4, 0.6, 2).map(onF(y))) + seg(P(k.x0 + 1.6, y, k.z0 + up + 2), P(k.x1 - 2, y, k.z0 + up + 2)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const k of cards) { draw(k, tval(k.t, now)); if (!tdone(k.t, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, z] = faceUV(P, [0, FY, 0], [1, 0, 0], [0, 0, 1], sx, sy);
    if (x < X0 || x > X1 || z < Z0 || z > ZG) return -1;
    return clamp(Math.floor((ZG - z) / CH), 0, NR - 1) * NC + clamp(Math.floor((x - X0) / CW), 0, NC - 1);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cards.forEach((k, i) => {
      tset(k.t, a < 0 ? REST[i] : i <= a ? 1 : 0, now, from < 0 ? 0 : Math.abs(i - from) * stag);
      k.el.classList.toggle("hi", i === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : a + 1 + " posts";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "contentcalendar",
  means: "A wall content calendar: every day up to the one under the pointer gets a post card dropping into it; later days clear.",
  rules: [1, 2, 5, 6],
  range: [0, 20, 40],
  tour: [[176, 121], [222, 166], [245, 223], null],
  mount,
});
