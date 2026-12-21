/**
 * Emergency fund: a cabinet fixed to a wall above a strip of floor, three
 * recessed bays in its front, a stack of coins standing in each, and a glass
 * pane over every bay that slides up in its rails. The pointer picks a bay by
 * where it is along the cabinet: its pane lifts high and the panes beside it
 * lift a little, staggered from it. At rest the middle pane is half raised,
 * bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the bay
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, circ, facing, fillet, fit, open, poly, prism, proj, rings, ringAt, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 3, PITCH = 22, HW = 8, X1 = N * PITCH + 2, YF = 14, YB = 4;
const Z0 = 12, Z1 = 50, O0 = 16, O1 = 46, PH = 32, WALL = 72;
const COINS = [5, 8, 3], T = 2.4, REST = [0, 12, 3], FAV = 1, HIGH = 26, NEAR = 7;
const disc = (cx, cy, r) => circ(r, 24).map((q) => ({ ...q, u: q.u + cx, v: q.v + cy }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.6);
  fit(C, [[-10, -3, -3], [X1 + 10, 20, -3], [X1 + 10, -3, -3], [-10, 20, -3], [-10, -3, WALL], [X1 + 10, -3, WALL], [X1 / 2, YF, O0 - 1 + PH + HIGH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the floor strip and the wall, then the cabinet on the wall
  const [fr, fi] = rings(-10, -3, X1 + 10, 20, 2, 1);
  put(solid(g), prism(P, front, fr, fi, -3, 0));
  const [wr, wi] = rings(-10, -3, X1 + 10, 0, 1, 0.5);
  put(solid(g), prism(P, front, wr, wi, 0, WALL));
  const [cr, ci] = rings(0, 0, X1, YF, 2.5, 1);
  const cab = solid(g);
  put(cab, prism(P, front, cr, ci, Z0, Z1));

  const at = (x, z) => P(x, YF, z);
  const rect = (x0, x1, z0, z1, r) => poly(fillet([at(x0, z0), at(x1, z0), at(x1, z1), at(x0, z1)], [r, r, r, r], 3));
  const bays = [];
  for (let k = 0; k < N; k++) {
    const cx = 1 + PITCH / 2 + k * PITCH, x0 = cx - HW, x1 = cx + HW;
    // the bay: its opening, the inside of its left wall and floor, the rails beside it
    mk("path", { d: rect(x0, x1, O0, O1, 1.5) }, cab.g);
    // seen through the opening: the floor edges and the far corner, cut where the front face hides them
    mk("path", { class: "nf lo", d: seg(P(x0, YF, O0), P(x0, YB, O0)) + seg(P(x0, YB, O0), P(x1 - (YF - YB), YB, O0)) + seg(P(x0, YB, O0), P(x0, YB, O1 - 4.6)) }, cab.g);
    mk("path", { class: "nf lo", d: seg(at(x0 - 1.5, O0 - 2), at(x0 - 1.5, Z1)) + seg(at(x1 + 1.5, O0 - 2), at(x1 + 1.5, Z1)) }, cab.g);
    const ring = disc(cx - 3.6, 9.5, 4), coin = solid(cab.g), lines = mk("path", { class: "nf lo" }, coin.g);
    put(coin, prism(P, front, ring, disc(cx - 3.6, 9.5, 3), O0, O0 + COINS[k] * T));
    let d = "";
    for (let j = 1; j < COINS[k]; j++) d += open(ringAt(P, run(ring, front), O0 + j * T));
    lines.setAttribute("d", d);
    bays.push({ k, cx, x0, x1, z: tween(REST[k]), last: NaN });
  }
  // the panes go last: glass over the front, so it is drawn without fill
  for (const b of bays) { b.pane = mk("path", { class: "sil nf" }, g); b.glint = mk("path", { class: "nf lo" }, g); }

  function draw(b, z) {
    const q = Math.round(z * 10) / 10;
    if (q === b.last) return;
    b.last = q;
    const z0 = O0 - 1 + q, z1 = z0 + PH;
    b.pane.setAttribute("d", rect(b.x0 - 1, b.x1 + 1, z0, z1, 1.2));
    b.glint.setAttribute("d", seg(at(b.x0 + 2, z1 - 12), at(b.x0 + 7, z1 - 4)) + seg(at(b.x0 + 2, z1 - 18), at(b.x0 + 11, z1 - 5)) + seg(at(b.cx - 3, z0 + 2), at(b.cx + 3, z0 + 2)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of bays) { draw(b, tval(b.z, now)); if (!tdone(b.z, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: nearest resting bay middle along screen x, within the cabinet's band
  const mids = bays.map((b) => at(b.cx, (O0 + O1) / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 30 && Math.abs(mids[best][1] - sy) < 55 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    bays.forEach((b, k) => {
      const z = a < 0 ? REST[k] : k === a ? HIGH : NEAR - 3 * (Math.abs(k - a) - 1);
      tset(b.z, z, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      b.pane.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : HIGH + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "emergencyfund",
  means: "A wall cabinet of coin stacks behind glass: the pane over the bay under the pointer slides up, its neighbours a little.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[150, 160], [200, 170], [250, 190], null],
  mount,
});
