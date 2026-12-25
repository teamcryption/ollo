/**
 * Direct mail: a terrace of four houses on one pavement, each with a pitched
 * roof, windows, a front door with a letterbox and a step, and a flyer
 * sticking out of every letterbox. The pointer picks a door by where it is
 * along the row: that flyer drops through the letterbox and the door swings open, the ones beside it
 * slide halfway in, staggered from it. At rest one door is bright. The
 * slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by rest x.
 */
const {
  Cam, fit, facing, hull, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 4, HW = 30, STEP = 34, D = 22, H = 28, RIDGE = [42, 47, 43, 46], DOOR = [9, 21, 9, 21];
const REST = [10, 6, 12, 8], FAV = 1, SZ = 11.5;
const X1 = (N - 1) * STEP + HW;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-4, -4, 0], [X1 + 4, D + 18, 0], [X1 + 4, -4, 0], [-4, D + 18, 0], [10, D / 2, 47], [X1 - 10, D / 2, 47]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [pr, pi] = rings(-4, -4, X1 + 4, D + 18, 5, 1.6);
  put(solid(g), prism(P, front, pr, pi, -3, 0));

  const rect = (x0, x1, z0, z1, y = D) => poly([P(x0, y, z0), P(x1, y, z0), P(x1, y, z1), P(x0, y, z1)]);
  const items = [];
  for (let k = 0; k < N; k++) {
    const x0 = k * STEP, xc = x0 + DOOR[k], wx = DOOR[k] < 15 ? x0 + 19 : x0 + 4, grp = mk("g", {}, g);
    const [br, bi] = rings(x0, 0, x0 + HW, D, 2, 1);
    put(solid(grp), prism(P, front, br, bi, 0, H));
    // the pitched roof: the eaves' ring up to a short ridge
    const foot = rrect(x0 - 1, -1, x0 + HW + 1, D + 1, 1.5, 3), top = rrect(x0 + 5, D / 2 - 0.6, x0 + HW - 5, D / 2 + 0.6, 0.5, 2);
    const roof = solid(grp);
    roof.sil.setAttribute("d", poly(hull(ringAt(P, foot, H).concat(ringAt(P, top, RIDGE[k])))));
    roof.cr.setAttribute("d", seg(P(x0 - 1, D + 1, H), P(x0 + HW + 1, D + 1, H)));
    // windows above and beside the door, the door with its letterbox
    mk("path", { class: "nf lo", d: rect(x0 + 4, x0 + 12, 17, 24) + rect(x0 + 18, x0 + 26, 17, 24) + rect(wx, wx + 7, 4, 11) + rect(xc - 5, xc + 5, 0.4, 15) }, grp);
    const [sr, si] = rings(xc - 7, D, xc + 7, D + 4, 1.2, 0.6);
    put(solid(grp), prism(P, front, sr, si, 0, 1.8));
    const door = mk("path", { class: "" }, grp), slot = mk("path", { class: "nf lo" }, grp);
    const flyer = mk("path", { class: "" }, grp);
    items.push({ k, xc, door, slot, flyer, out: tween(REST[k]), ang: tween(0), last: NaN, lastA: NaN });
  }

  function hinge(it, a) {
    if (a === it.lastA) return;
    it.lastA = a;
    const c = Math.cos(a), s = Math.sin(a), q = (u, z) => P(it.xc - 5 + u * c, D + 2.2 + u * s, z);
    it.door.setAttribute("d", poly([q(0, 0.4), q(10, 0.4), q(10, 15), q(0, 15)]));
    it.slot.setAttribute("d", poly([q(1.5, SZ - 0.7), q(8.5, SZ - 0.7), q(8.5, SZ + 0.7), q(1.5, SZ + 0.7)]));
  }
  function draw(it, o) {
    if (o === it.last) return;
    it.last = o;
    const y = D + 2.2 + o, z = SZ - o * 0.3;
    it.flyer.setAttribute("d", o < 0.3 ? "" : poly([P(it.xc - 3.2, D + 2.2, SZ), P(it.xc + 3.2, D + 2.2, SZ), P(it.xc + 3.6, y, z), P(it.xc - 3.6, y, z)]));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const it of items) { draw(it, tval(it.out, now)); hinge(it, tval(it.ang, now)); if (!tdone(it.out, now) || !tdone(it.ang, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the door whose rest centre is nearest the pointer's screen x
  const mids = items.map((it) => P(it.xc, D, 9));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 32 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    items.forEach((it, k) => {
      const dd = Math.abs(k - a), o = a < 0 ? REST[k] : dd === 0 ? 0 : dd === 1 ? REST[k] * 0.5 : REST[k];
      tset(it.out, o, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      tset(it.ang, a >= 0 && dd === 0 ? 1.25 : 0, now, 0);
      it.door.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "door " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "directmail",
  means: "A terrace of four front doors: the flyer at the door under the pointer drops through and the door swings open; its neighbours slide in.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[116, 145], [210, 191], [257, 214], null],
  mount,
});
