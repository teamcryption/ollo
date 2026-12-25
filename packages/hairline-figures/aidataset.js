/**
 * Data labelling: a belt carrying five picture tiles, each with a horizon
 * drawn on it, under a stamping arm that rides a beam on two posts, and
 * three sorting bins in front holding tiles already labelled. The pointer
 * picks a tile: the arm slides over it and presses down, and the tile rises
 * to meet it, its neighbours a little after. At rest the arm hovers over the
 * second tile, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the tile
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, open, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, TX = 8, TS = 17, TW = 12, BELT = 6, BEAM = 34, FAV = 1, X1 = 100;
const KIND = ["cat", "car", "tree", "car", "cat"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.3);
  fit(C, [[0, -3, -4], [X1, 46, -4], [X1, -3, -4], [0, 46, -4], [0, -3, BEAM + 6], [X1, -3, BEAM + 6]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(solid(g), 0, -3, X1, 46, 4, 1.5, -4, 0);
  box(solid(g), 1, -2, 5, 2, 1.2, 0.5, 0, BEAM);
  box(solid(g), X1 - 5, -2, X1 - 1, 2, 1.2, 0.5, 0, BEAM);
  box(solid(g), 0, -2.5, X1, 2.5, 1.5, 0.6, BEAM, BEAM + 4);
  box(solid(g), 3, 4, X1 - 3, 20, 5, 1.2, 0, BELT);

  const tiles = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g);
    tiles.push({ k, x: TX + k * TS, el: solid(grp), pic: mk("path", { class: "nf lo" }, grp), z: tween(k === FAV ? 2 : 0), last: NaN });
  }
  function drawTile(t, z) {
    if (z === t.last) return;
    t.last = z;
    const z1 = BELT + z + 1.5;
    box(t.el, t.x, 6, t.x + TW, 18, 1.5, 0.6, BELT + z, z1);
    t.pic.setAttribute("d", open([P(t.x + 1.5, 15, z1), P(t.x + 4.5, 11, z1), P(t.x + 7, 13.5, z1), P(t.x + 10.5, 9, z1)]));
  }

  // the stamping carriage: a block on the beam, an arm down, the stamp head
  const car = solid(g), arm = solid(g), head = solid(g);
  const sx = tween(TX + FAV * TS + TW / 2), hz = tween(16);
  let sLast = "";
  function drawStamp(x, z) {
    const key = x.toFixed(2) + "," + z.toFixed(2);
    if (key === sLast) return;
    sLast = key;
    box(car, x - 4, -3.5, x + 4, 14, 2, 0.8, BEAM + 4, BEAM + 8);
    box(arm, x - 1.3, 10.7, x + 1.3, 13.3, 1, 0.4, z + 5, BEAM + 4);
    box(head, x - 5, 7, x + 5, 17, 2.4, 0.9, z, z + 5);
  }

  // the bins in front, each holding a few labelled tiles
  for (let j = 0; j < 3; j++) {
    const x0 = 8 + j * 30, bin = box(solid(g), x0, 26, x0 + 24, 42, 3, 1.2, 0, 12);
    const fill = [poly(ringAt(P, rrect(x0 + 1.5, 27.5, x0 + 22.5, 40.5, 2, 4), 12))];
    for (let i = 0; i < 2 + j % 2; i++) fill.push(seg(P(x0 + 4 + i * 6, 29, 12), P(x0 + 6 + i * 6, 39, 12)));
    mk("path", { class: "nf lo", d: fill.join("") }, bin.g);
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(sx, now) || !tdone(hz, now);
    tiles.forEach((t) => { drawTile(t, tval(t.z, now)); if (!tdone(t.z, now)) moving = true; });
    drawStamp(tval(sx, now), tval(hz, now));
    return moving;
  });
  bag.add(B.unregister);

  const mids = tiles.map((t) => P(t.x + TW / 2, 12, BELT));
  function hit([px, py]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - px); if (d < bd) { bd = d; best = k; } });
    return bd < 17 && Math.abs(mids[best][1] - py) < 60 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), tg = a < 0 ? FAV : a, from = a >= 0 ? a : act;
    act = a;
    tset(sx, TX + tg * TS + TW / 2, now, 0);
    tset(hz, a < 0 ? 16 : BELT + 1.5 + 4, now, 0);
    tiles.forEach((t, k) => {
      const d = Math.abs(k - tg), z = a < 0 ? (k === FAV ? 2 : 0) : d === 0 ? 4 : d === 1 ? 1.5 : 0;
      tset(t.z, z, now, from < 0 ? 0 : d * stag);
      t.el.sil.classList.toggle("hi", k === tg);
    });
    read.textContent = a < 0 ? "rest" : KIND[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aidataset",
  means: "Data labelling: picture tiles ride a belt under a stamping arm; the tile under the pointer rises to be stamped, then goes to its bin.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[184, 169], [212, 183], [240, 197], null],
  mount,
});
