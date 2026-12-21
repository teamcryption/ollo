/**
 * AI training: a conveyor belt carrying five data blocks into a rounded,
 * brain-like core of stacked layers, each smaller than the one under it,
 * with a groove down the middle of its crown. The pointer picks a block: it
 * lifts off the belt, its neighbours lift a little after it, and the core
 * thickens one layer per epoch up to it. At rest the third block is lifted,
 * bright, and three layers are grown. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the block
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, open, prism, proj, rings, ringAt, rrect, run, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, BX = 4, BS = 10, BW = 7, BELT = 9, FAV = 2, CX0 = 62, CX1 = 100, CY0 = 2, CY1 = 38, PED = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.75);
  fit(C, [[-2, 10, 0], [CX1, CY1, 0], [CX1, CY0, 0], [-2, 30, 0], [CX0, CY0, 38], [BX, 17, BELT + 18]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the belt, with roller lines across its top and an end drum
  const belt = box(solid(g), -2, 12, 58, 26, 6, 1.2, 0, BELT);
  const rl = [];
  for (let x = 6; x < 54; x += 8) rl.push(seg(P(x, 13.5, BELT), P(x, 24.5, BELT)));
  mk("path", { class: "nf lo", d: rl.join("") }, belt.g);

  const blocks = [];
  for (let k = 0; k < N; k++) blocks.push({ k, x: BX + k * BS, el: solid(g), z: tween(k === FAV ? 7 : 0), last: NaN });
  function drawBlock(b, z) {
    if (z === b.last) return;
    b.last = z;
    box(b.el, b.x, 15.5, b.x + BW, 22.5, 1.6, 0.7, BELT + z, BELT + z + BW);
  }

  // the core: a pedestal and five layers, rounded almost to ovals, shrinking upward
  box(solid(g), CX0, CY0, CX1, CY1, 6, 1.4, 0, PED);
  const layers = [];
  for (let j = 0; j < 5; j++) {
    const ix = 2 + j * 3, iy = 2 + j * 2.6, x0 = CX0 + ix, x1 = CX1 - ix, y0 = CY0 + iy, y1 = CY1 - iy, r = (y1 - y0) / 2;
    layers.push({ ring: rrect(x0, y0, x1, y1, r, 12), inner: rrect(x0 + 1.2, y0 + 1.2, x1 - 1.2, y1 - 1.2, r - 1.2, 12), el: solid(g), th: tween(j <= FAV ? 5.5 : 1.6), mid: (y0 + y1) / 2, x0, x1 });
  }
  const groove = mk("path", { class: "nf lo" }, g);
  let lLast = "";
  function drawCore(now) {
    const ths = layers.map((l) => tval(l.th, now)), key = ths.map((t) => t.toFixed(2)).join();
    if (key === lLast) return;
    lLast = key;
    let z = PED;
    layers.forEach((l, j) => { put(l.el, prism(P, front, l.ring, l.inner, z, z + ths[j])); z += ths[j]; });
    const t = layers[4];
    groove.setAttribute("d", seg(P(t.x0 + 3, t.mid, z), P(t.x1 - 3, t.mid, z)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    blocks.forEach((b) => { drawBlock(b, tval(b.z, now)); if (!tdone(b.z, now)) moving = true; });
    drawCore(now);
    layers.forEach((l) => { if (!tdone(l.th, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  const mids = blocks.map((b) => P(b.x + BW / 2, 19, BELT + BW / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 15 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), tg = a < 0 ? FAV : a, from = a >= 0 ? a : act;
    act = a;
    blocks.forEach((b, k) => {
      const d = Math.abs(k - tg), z = a < 0 ? (k === FAV ? 7 : 0) : d === 0 ? 16 : d === 1 ? 5 : d === 2 ? 1.5 : 0;
      tset(b.z, z, now, from < 0 ? 0 : d * stag);
      b.el.sil.classList.toggle("hi", k === tg);
    });
    layers.forEach((l, j) => tset(l.th, j <= tg ? 5.5 : 1.6, now, from < 0 ? 0 : Math.abs(j - tg) * stag));
    read.textContent = a < 0 ? "rest" : "epoch " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "aitraining",
  means: "Model training: data blocks on a belt feed a layered core; the block under the pointer lifts and the core grows a layer per epoch.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[113, 113], [153, 132], [192, 151], null],
  mount,
});
