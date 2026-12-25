/**
 * Luggage drop: a wall of twelve left-luggage lockers on a floor, a bench in
 * front and a wheeled case standing by it. The pointer picks a locker on the
 * wall's face: its door swings open on its left hinge and the case inside slides
 * out; the lockers beside it open a crack, staggered from it. At rest one
 * door stands ajar with its case peeking out, bright. The slider is the
 * stagger.
 *
 * The pattern: a grid on a face plane (deposit boxes); the hit is the
 * wall's front plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, lerp, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const COLS = 4, ROWS = 3, CW = 25, CH = 24, WD = 14, WX = COLS * CW, WZ = ROWS * CH, FAV = 6;
const REST_T = [0, 16, 0, 0, 0, 0, 74, 0, 0, 0, 0, 0], REST_S = [0, 0, 0, 0, 0, 0, 6, 0, 0, 0, 0, 0];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-6, -4, -3], [WX + 10, 54, -3], [WX + 10, -4, -3], [-6, 54, -3], [0, 0, WZ + 2], [WX, 0, WZ + 2]], 200, 162);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const box = (el, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); };

  box(solid(g), -6, -4, WX + 10, 54, 3, 1.2, -3, 0);
  const wall = solid(g);
  box(wall, 0, 0, WX, WD, 2, 1, 0, WZ);
  mk("path", { class: "nf lo", d: seg(P(0.5, WD, WZ - 0.5), P(WX - 0.5, WD, WZ - 0.5)) }, wall.g);

  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const k = r * COLS + c, x0 = c * CW + 1.5, x1 = c * CW + CW - 1.5, z0 = r * CH + 1.5, z1 = r * CH + CH - 1.5;
    const cg = mk("g", {}, g);
    const hole = mk("path", { class: "lo", d: poly([P(x0, WD, z0), P(x1, WD, z0), P(x1, WD, z1), P(x0, WD, z1)]) }, cg);
    mk("path", { class: "nf lo", d: open([P(x0, WD, z0), P(x0, WD - 11, z0), P(x0, WD - 11, z1 - 9)]) + seg(P(x0, WD - 11, z0), P(x1 - 11, WD - 11, z0)) }, cg);
    const door = mk("path", { class: "sil" }, cg), marks = mk("path", { class: "nf lo" }, cg);
    const kase = solid(cg), handle = mk("path", { class: "nf lo" }, cg);
    cells.push({ k, r, c, x0, x1, z0, z1, hole, kase, handle, door, marks, t: tween(REST_T[k]), s: tween(REST_S[k]), last: "" });
  }

  function draw(cl, th, s) {
    const key = th.toFixed(2) + "," + s.toFixed(2);
    if (key === cl.last) return;
    cl.last = key;
    const { x0, x1, z0, z1 } = cl, w = x1 - x0, a = rad(th);
    if (s > 0.05) {
      const ch = z1 - 6;
      box(cl.kase, x0 + 7.5, WD, x1 - 2, WD + s, 2, 0.8, z0 + 0.5, ch);
      const mx = (x0 + x1 + 5.5) / 2;
      cl.handle.setAttribute("d", open([P(mx - 4, WD + s / 2, ch), P(mx - 3, WD + s / 2, ch + 2.4), P(mx + 3, WD + s / 2, ch + 2.4), P(mx + 4, WD + s / 2, ch)]));
    } else { cl.kase.sil.setAttribute("d", ""); cl.kase.cr.setAttribute("d", ""); cl.handle.setAttribute("d", ""); }
    const at = (u, z) => P(x0 + w * u * Math.cos(a), WD + w * u * Math.sin(a), z);
    cl.door.setAttribute("d", poly([at(0, z0), at(1, z0), at(1, z1), at(0, z1)]));
    cl.marks.setAttribute("d", seg(at(0.86, z0 + 8), at(0.86, z0 + 13)) + [0.3, 0.45, 0.6].map((u) => seg(at(u, z1 - 4), at(u, z1 - 7))).join(""));
  }

  // the bench and the case standing by it, nearest the reader
  for (const x of [14, 82]) box(solid(g), x, 38, x + 3, 45, 0.8, 0.4, 0, 10);
  box(solid(g), 8, 36, 92, 46, 2, 1, 10, 12.5);
  box(solid(g), 96, 38, 108, 45, 2.4, 1, 1.5, 21);
  mk("path", { class: "nf", d: open([P(99, 41.5, 21), P(99, 41.5, 29), P(105, 41.5, 29), P(105, 41.5, 21)]) }, g);
  mk("path", { class: "nf lo", d: seg(P(96.5, 45, 8), P(107.5, 45, 8)) + seg(P(96.5, 45, 15), P(107.5, 45, 15)) }, g);

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const cl of cells) { draw(cl, tval(cl.t, now), tval(cl.s, now)); if (!tdone(cl.t, now) || !tdone(cl.s, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the wall's front plane y = WD, solved from P
  const o = P(0, WD, 0), ex = P(1, WD, 0), ez = P(0, WD, 1);
  const ax = [ex[0] - o[0], ex[1] - o[1]], az = [ez[0] - o[0], ez[1] - o[1]], det = ax[0] * az[1] - ax[1] * az[0];
  function hit([sx, sy]) {
    const dx = sx - o[0], dy = sy - o[1], x = (dx * az[1] - dy * az[0]) / det, z = (ax[0] * dy - ax[1] * dx) / det;
    if (x < 0 || x >= WX || z < 0 || z >= WZ) return -1;
    return Math.floor(z / CH) * COLS + Math.floor(x / CW);
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cells.forEach((cl) => {
      const d = a < 0 ? 0 : Math.max(Math.abs(cl.c - (a % COLS)), Math.abs(cl.r - Math.floor(a / COLS)));
      const delay = from < 0 ? 0 : clamp(d, 0, 4) * stag;
      tset(cl.t, a < 0 ? REST_T[cl.k] : d === 0 ? 84 : d === 1 ? 20 : 0, now, delay);
      tset(cl.s, a < 0 ? REST_S[cl.k] : d === 0 ? 10 : 0, now, delay + (d === 0 ? 250 : 0));
      cl.door.classList.toggle("hi", cl.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "locker " + String(a + 1).padStart(2, "0");
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "luggagedrop",
  means: "A wall of luggage lockers by a bench: the door under the pointer swings open and its case slides out, neighbours open a crack.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[160, 165], [230, 157], [270, 128], null],
  mount,
});
