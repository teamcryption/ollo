/**
 * Autoharp: a flat box with one corner cut on the bias, a sound hole, a run
 * of strings along it, and six chord bars held across the strings between two
 * rails. The pointer picks a bar by where it stands: that bar presses down
 * onto the strings, and the bars beside it dip a little, staggered from it.
 * At rest one bar is held down, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (cloches); the hit is on the
 * plane of the bars' resting tops, which never moves.
 */
const { Cam, circ, fillet, fit, facing, hull, poly, prism, proj, rings, seg, unproj, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid } = HL;

const W = 124, D = 66, H = 8, NS = 15, NB = 6, BX = 70, BS = 7, UP = 16, DOWN = 9.6, FAV = 2;
const FOOT = [[0, 0], [W, 0], [W, D], [42, D], [0, 40]];
const IN = [[2, 2], [W - 2, 2], [W - 2, D - 2], [43, D - 2], [2, 39.2]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0], [BX, 0, UP + 6], [BX + NB * BS, D, UP + 6]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const at = (pts, z) => pts.map(([x, y]) => P(x, y, z));
  const foot = fillet(FOOT, FOOT.map(() => 6)), inner = fillet(IN, IN.map(() => 4.5));
  mk("path", { class: "sil", d: poly(hull(at(foot, 0).concat(at(foot, H)))) }, g);
  mk("path", { class: "nf lo", d: poly(at(inner, H)) }, g);
  mk("path", { class: "nf lo", d: poly(circ(8, 32).map((q) => P(44 + q.u, 30 + q.v, H))) }, g);
  // the strings, each from its pin row to the bridge
  let s = "";
  for (let i = 0; i < NS; i++) {
    const y = 6 + i * 3.8, x0 = y > 40 ? (y - 40) * 1.75 + 9 : 9;
    s += seg(P(x0, y, H + 1.2), P(W - 8, y, H + 1.2));
  }
  mk("path", { class: "nf lo", d: s }, g);
  // the bars between two rails, far rail first
  const rail = (y0, y1) => { const [o, i] = rings(BX - 6, y0, BX + NB * BS + 1, y1, 1.6, 0.6); put(solid(g), prism(P, front, o, i, H, UP + 4)); };
  rail(1, 6);
  const bars = [];
  for (let k = 0; k < NB; k++) {
    const x = BX + k * BS, [o, i] = rings(x - 1.8, 6, x + 1.8, D - 7, 1.2, 0.5);
    bars.push({ k, x, o, i, el: solid(g), z: tween(k === FAV ? DOWN : UP), last: NaN });
  }
  rail(D - 7, D - 2);

  function draw(b, z) {
    if (z === b.last) return;
    b.last = z;
    put(b.el, prism(P, front, b.o, b.i, z, z + 2.6));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bars) { draw(b, tval(b.z, now)); if (!tdone(b.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit(p) {
    const [x, y] = unproj(C, p[0], p[1], UP + 2.6);
    if (y < -4 || y > D + 4 || x < BX - 8 || x > BX + (NB - 1) * BS + 8) return -1;
    return Math.max(0, Math.min(NB - 1, Math.round((x - BX) / BS)));
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const sel = a < 0 ? FAV : a;
    bars.forEach((b) => {
      const dd = Math.abs(b.k - sel), z = dd === 0 ? DOWN : dd === 1 && a >= 0 ? UP - 2.5 : UP;
      tset(b.z, z, now, from < 0 ? 0 : Math.abs(b.k - from) * stag);
      b.el.sil.classList.toggle("hi", b.k === sel);
    });
    read.textContent = a < 0 ? "rest" : "bar " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "autoharp",
  means: "An autoharp with six chord bars across its strings: the bar under the pointer presses down, its neighbours dip a little.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[216, 144], [230, 151], [251, 166], null],
  mount,
});
