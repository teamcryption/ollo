/**
 * AI image generator: a machine with a hopper of blocks on top, a feed tray
 * carrying blocks out of its side, and an easel whose canvas is a grid of
 * tiles. The pointer picks a row of the canvas: the picture builds down to
 * it, each tile standing out by its depth in the picture (a sun over hills),
 * rows below it lying flat, staggered from it. At rest two rows are done,
 * the build edge bright. The slider is the stagger.
 *
 * The pattern: one of many along one axis (riffle); the pick is the row whose
 * resting line on the canvas plane is nearest the pointer on screen.
 */
const {
  Cam, clamp, facing, fit, hull, open, poly, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const R = 5, TS = 6.4, PITCH = 8, CX = 57, CZ = 12, YC = 20, FLAT = 0.5, REST = 1;
const DEP = [[2.5, 2.5, 2.5, 11, 2.5], [2.5, 2.5, 2.5, 2.5, 2.5], [2.5, 8, 2.5, 2.5, 2.5], [8, 11, 8, 2.5, 5], [11, 11, 11, 8, 11]];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[-4, -4, -4], [100, 44, -4], [100, -4, -4], [-4, 44, -4], [15, 21, 42], [75, YC, 56]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, el = solid(g)) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(el, prism(P, front, o, i, z0, z1)); return el; };

  // the base, the machine with a window and dial, the hopper and its blocks
  block(-4, -4, 100, 44, 6, 1.8, -4, 0);
  const body = block(0, 6, 30, 36, 4, 1.4, 0, 26);
  const win = [[5, 36, 8], [19, 36, 8], [19, 36, 20], [5, 36, 20]].map((p) => P(...p));
  mk("path", { class: "nf lo", d: poly(win) + seg(P(24, 36, 17), P(24, 36, 11)) }, body.g);
  for (const [x, y] of [[9, 13], [17, 12], [12, 22]]) block(x, y, x + 6, y + 6, 1, 0.6, 30, 37);
  const foot = rrect(6, 12, 24, 30, 3, 6), top = rrect(1, 7, 29, 35, 4, 6), inner = rrect(2.4, 8.4, 27.6, 33.6, 3, 6);
  const hop = solid(g);
  put(hop, { sil: poly(hull(ringAt(P, foot, 26).concat(ringAt(P, top, 38)))), crease: open(ringAt(P, run(inner, front), 38)) });
  block(14, 22, 20, 28, 1, 0.6, 34, 40);

  // the feed tray with two blocks riding it, the easel's foot and posts, the board
  block(30, 16, 56, 26, 2, 0.8, 9, 11);
  block(36, 18, 41, 23, 1, 0.5, 11, 16);
  block(45, 18, 50, 23, 1, 0.5, 11, 16);
  block(52, YC - 12, 98, YC + 8, 3, 1, 0, 2);
  block(58, YC - 4, 62, YC, 1.2, 0.5, 2, 9);
  block(90, YC - 4, 94, YC, 1.2, 0.5, 2, 9);
  block(54, YC - 3, 98, YC, 1.2, 0.6, 9, CZ + R * PITCH + 2);

  // the tiles, far to near: column by column, bottom to top
  const tiles = [];
  for (let c = 0; c < R; c++) for (let t = R - 1; t >= 0; t--) {
    tiles.push({ t, c, x: CX + c * PITCH, z: CZ + (R - 1 - t) * PITCH, el: solid(g), d: tween(t <= REST ? DEP[t][c] : FLAT), last: NaN });
  }
  function draw(s, d) {
    if (d === s.last) return;
    s.last = d;
    const [o, i] = rings(s.x, YC, s.x + TS, YC + d, 0.8, Math.min(0.5, d / 2.5));
    put(s.el, prism(P, front, o, i, s.z, s.z + TS));
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of tiles) { draw(s, tval(s.d, now)); if (!tdone(s.d, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  /** The row whose resting line on the canvas is nearest the pointer, read at the pointer's x; -1 off the canvas. */
  const lines = [];
  for (let t = 0; t < R; t++) { const z = CZ + (R - 1 - t) * PITCH + TS / 2; lines.push([P(CX, YC, z), P(CX + R * PITCH, YC, z)]); }
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    lines.forEach(([a, b], t) => {
      const u = (sx - a[0]) / (b[0] - a[0]);
      if (u < -0.15 || u > 1.15) return;
      const d = Math.abs(sy - (a[1] + u * (b[1] - a[1])));
      if (d < bd) { bd = d; best = t; }
    });
    return bd < PITCH * 1.4 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, upto = a < 0 ? REST : a;
    act = a;
    for (const s of tiles) {
      tset(s.d, s.t <= upto ? DEP[s.t][s.c] : FLAT, now, from < 0 ? 0 : Math.abs(s.t - from) * stag);
      s.el.sil.classList.toggle("hi", s.t === upto);
    }
    read.textContent = a < 0 ? "rest" : clamp(Math.round(((a + 1) / R) * 100), 0, 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aiimagegen",
  means: "A machine feeds blocks to an easel: the picture on its tile canvas builds row by row down to the row under the pointer.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[247, 115], [247, 147], [247, 179], null],
  mount,
});
