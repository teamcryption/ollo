/**
 * Apartment mailboxes: a lobby wall with a cabinet of twelve letterbox doors,
 * four across and three high, each with a slot and a lock; a parcel shelf
 * above with two parcels on it, and a bench in front. The pointer picks a
 * door on the cabinet's face: it swings open on its left hinge and shows the
 * letter waiting inside, and the doors around it crack open, staggered from
 * it. At rest one door stands half open, bright, and two sit ajar. The
 * slider is the stagger.
 *
 * The pattern: one of many on a face (lockers); tweens per door, the hit is
 * read on the cabinet's face plane, which never moves.
 */
const {
  Cam, clamp, facing, fit, poly, prism, proj, rad, rings, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 96, DW = 8, Y = DW + 10, NC = 4, NR = 3, CW = 16, CH = 11, X0 = 16, Z0 = 30, H = 92;
const FAV = [2, 1], AJAR = { "0,0": 6, "3,2": 9 }, MAIL = [1, 0, 1, 1, 1, 1, 0, 1, 1, 1, 0, 1];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-4, -4, -3], [W + 4, Y + 26, -3], [W + 4, -4, -3], [-4, Y + 26, -3], [0, 0, H], [W, 0, H], [X0, Y + CW, Z0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(g), [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  const onY = (y) => (q) => P(q.u, y, q.v);

  box(-4, -4, W + 4, Y + 26, -3, 0, 3, 1.4);
  box(0, 0, W, DW, 0, H, 2, 1.2);
  box(12, DW, 84, Y, 26, 67, 1.6, 0.9);
  // the parcel shelf on two brackets, with its parcels
  mk("path", { d: seg(P(14, DW, 66), P(14, DW + 12, 74)) + seg(P(82, DW, 66), P(82, DW + 12, 74)), class: "nf lo" }, g);
  box(8, DW, 88, DW + 14, 74, 76, 1, 0.5);
  box(18, DW + 2, 38, DW + 12, 76, 86, 1.2, 0.7);
  mk("path", { d: seg(P(28, DW + 12, 76), P(28, DW + 12, 86)) + seg(P(28, DW + 2, 86), P(28, DW + 12, 86)), class: "nf lo" }, g);
  box(58, DW + 3, 72, DW + 11, 76, 82, 1, 0.6);

  const cells = [];
  for (let c = 0; c < NC; c++) for (let r = 0; r < NR; r++) {
    const x0 = X0 + c * CW + 0.8, x1 = X0 + (c + 1) * CW - 0.8, z0 = Z0 + r * CH + 0.8, z1 = Z0 + (r + 1) * CH - 0.8;
    mk("path", { d: poly(rrect(x0, z0, x1, z1, 0.6, 2).map(onY(Y))), class: "nf lo" }, g);
    if (MAIL[c * NR + r]) {
      const yl = Y - 3, pts = [[x0 + 2, z0 + 1], [x1 - 3, z0 + 1], [x1 - 1.6, z0 + 7.4], [x0 + 3.4, z0 + 7.4]].map(([x, z]) => P(x, yl, z));
      mk("path", { d: poly(pts), class: "" }, g);
      mk("path", { d: seg(pts[3], P((x0 + x1) / 2, yl, z0 + 4)) + seg(P((x0 + x1) / 2, yl, z0 + 4), pts[2]), class: "nf lo" }, g);
    }
    const el = { sil: mk("path", { class: "sil" }, g), det: mk("path", { class: "nf lo" }, g) };
    const rest = c === FAV[0] && r === FAV[1] ? 92 : AJAR[c + "," + r] || 0;
    cells.push({ c, r, x0, x1, z0, z1, el, rest, a: tween(rest), last: NaN });
  }
  // the bench, nearest of all
  box(24, Y + 11, 27, Y + 19, 0, 10, 0.8, 0.4); box(69, Y + 11, 72, Y + 19, 0, 10, 0.8, 0.4);
  box(20, Y + 10, 76, Y + 20, 10, 12.5, 1.4, 0.7);

  function draw(b, a) {
    const w = b.x1 - b.x0, ca = Math.cos(rad(a)), sa = Math.sin(rad(a));
    const at = (t, z) => P(b.x0 + w * t * ca, Y + w * t * sa, z);
    b.el.sil.setAttribute("d", poly([at(0, b.z0), at(1, b.z0), at(1, b.z1), at(0, b.z1)]));
    b.el.det.setAttribute("d", seg(at(0.25, b.z1 - 2.6), at(0.75, b.z1 - 2.6)) + seg(at(0.84, b.z0 + 3), at(0.84, b.z0 + 5)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of cells) {
      const a = tval(b.a, now);
      if (a !== b.last) { draw(b, a); b.last = a; }
      if (!tdone(b.a, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  /** The door under the point, read on the cabinet's face plane (y = Y), which never moves. */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), zf = Math.sqrt(1 - C.k * C.k);
    const x = ((sx - C.ox) / C.S + Y * s) / c, Yr = x * s + Y * c, z = (Yr * C.k - (sy - C.oy) / C.S) / zf;
    if (x < X0 || x > X0 + NC * CW || z < Z0 || z > Z0 + NR * CH) return -1;
    return clamp(Math.floor((x - X0) / CW), 0, NC - 1) * NR + clamp(Math.floor((z - Z0) / CH), 0, NR - 1);
  }

  let act = -2;
  const favI = FAV[0] * NR + FAV[1];
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const ac = a >= 0 ? cells[a] : null, fc = from >= 0 ? cells[from] : null;
    cells.forEach((b, i) => {
      const d = ac ? Math.abs(b.c - ac.c) + Math.abs(b.r - ac.r) : 0;
      const t = a < 0 ? b.rest : d === 0 ? 132 : d === 1 ? 20 : d === 2 ? 5 : 0;
      tset(b.a, t, now, fc ? (Math.abs(b.c - fc.c) + Math.abs(b.r - fc.r)) * stag : 0);
      b.el.sil.classList.toggle("hi", i === (a < 0 ? favI : a));
    });
    read.textContent = a < 0 ? "rest" : `flat ${NR - ac.r}${"ABCD"[ac.c]}`;
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "apartmentmailboxes",
  means: "A lobby wall of twelve letterboxes over a bench: the door under the pointer swings open on a letter, its neighbours crack open.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[214, 165], [180, 140], [245, 200], null],
  mount,
});
