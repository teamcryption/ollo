/**
 * Cyber attack: a tall server tower on a slab, a heater shield standing in
 * front of it, and four bug blocks (a rounded body, legs and feelers)
 * crawling at the shield. The pointer picks a bug along the shield: it is
 * thrown back, bright, and its neighbours are pushed back less, staggered
 * from it. At rest the bugs press close at uneven gaps and the nearest one
 * is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is on the
 * ground plane over a fixed band in front of the shield.
 */
const {
  Cam, clamp, facing, fillet, fit, hull, open, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, YS = [-4, 6, 16, 26], REST = [9, 4, 13, 7], FAV = 1, BX = 31, BS = 8, FAR = 28;
const SH = [[-9, 30], [33, 30], [33, 16], [12, 0], [-9, 16]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-6, -10, 0], [70, 36, 0], [70, -10, 0], [-6, 36, 0], [0, 2, 54], [BX + FAR + BS, -4, 0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r, b) => {
    const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, o, i, z0, z1));
    return s;
  };

  // the slab, the tower with its drive bays and vents
  box(g, -6, -10, 70, 36, -3, 0, 6, 1.4);
  const tw = box(g, 0, 2, 15, 22, 0, 54, 3, 1.2);
  let d = "";
  for (let k = 0; k < 5; k++) d += seg(P(15, 5, 26 + k * 5.5), P(15, 19, 26 + k * 5.5));
  for (let k = 0; k < 4; k++) d += seg(P(3 + k * 3, 22, 44), P(3 + k * 3, 22, 50));
  mk("path", { class: "nf lo", d }, tw.g);

  // the shield: a heater profile in the y–z plane, given a thickness along x
  const prof = (x, s) => fillet(SH.map(([y, z]) => [12 + (y - 12) * s, 15 + (z - 15) * s]), [3, 3, 14, 2, 14], 5).map(([y, z]) => P(x, y, z));
  const shield = mk("g", {}, g);
  mk("path", { class: "sil", d: poly(hull(prof(22, 1).concat(prof(25, 1)))) }, shield);
  mk("path", { class: "nf lo", d: poly(prof(25, 0.78)) }, shield);

  // the bugs: body, two feelers toward the shield, three legs a side
  const bugs = YS.map((y, k) => {
    const grp = mk("g", {}, g), el = solid(grp);
    return { k, y, grp, el, legs: mk("path", { class: "nf lo" }, grp), out: tween(REST[k]), last: NaN, x: BX + REST[k] };
  });
  bugs.forEach((b) => b.grp.prepend(b.legs));

  function draw(b, o) {
    if (o === b.last) return;
    b.last = o;
    const x = BX + o, y = b.y;
    b.x = x;
    const [r, i] = rings(x, y - BS / 2, x + BS, y + BS / 2, 3, 0.9);
    put(b.el, prism(P, front, r, i, 1.2, 7.4));
    let l = seg(P(x + 0.5, y - 1.2, 7), P(x - 2.6, y - 2.6, 9.6)) + seg(P(x + 0.5, y + 1.2, 7), P(x - 2.6, y + 2.6, 9.6));
    for (const dx of [1.5, 4, 6.5]) l += seg(P(x + dx, y - 3, 1.4), P(x + dx, y - 5.8, 0)) + seg(P(x + dx, y + 3, 1.4), P(x + dx, y + 5.8, 0));
    b.legs.setAttribute("d", l);
  }
  let order = "";
  const B = register(stage, (_dt, now) => {
    let moving = false;
    bugs.forEach((b) => { draw(b, tval(b.out, now)); if (!tdone(b.out, now)) moving = true; });
    const s = bugs.slice().sort((p, q) => p.x + p.y - (q.x + q.y)), key = s.map((b) => b.k).join("");
    if (key !== order) { order = key; s.forEach((b) => g.append(b.grp)); }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the ground plane, a fixed band in front of the shield, nearest bug lane along y
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 2);
    if (x < BX - 4 || x > 72 || y < -10 || y > 32) return -1;
    return clamp(Math.round((y - YS[0]) / 10), 0, N - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bugs.forEach((b, k) => {
      const o = a < 0 ? REST[k] : clamp(FAR - 8 * Math.abs(k - a), REST[k], FAR);
      tset(b.out, o, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "blocked " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "cyberattack",
  means: "A server behind a shield: the bug block under the pointer is thrown back, its neighbours pushed back less after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[265, 210], [230, 224], [212, 233], null],
  mount,
});
