/**
 * Evidence locker: a cage room corner, two mesh walls with a padlocked door,
 * and a two-level shelf of evidence boxes, each with a lid seam and a tag.
 * The pointer picks a box: it slides out toward the reader, the boxes beside
 * it ease out a little, staggered from it. At rest one box is half pulled,
 * bright. The slider is the stagger.
 */
const { Cam, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween, disposer, mk, pointer, put, register, solid } = HL;

const X0 = [3, 21, 39, 56], BW = [14, 13, 15, 12], BH = [[13, 11, 14, 12], [12, 14, 10, 13]], LZ = [2, 24];
const FAV = 5, OUT = 22, D = 20;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-10, -10, 0], [82, -10, 0], [-10, 38, 0], [82, 38, -3], [-10, -10, 56], [82, -10, 56]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.6) => { const s = solid(g); const [ri, ii] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, ri, ii, z0, z1)); return s; };
  block(-10, -10, 82, 38, -3, 0, 3, 1.5);
  // the cage: two mesh walls, a door with a padlock in the left one
  const back = block(-10, -10, 82, -8, 0, 56, 0.8, 0.4);
  let m = "";
  for (let x = -3; x < 82; x += 7) m += seg(P(x, -8, 2), P(x, -8, 54));
  for (let z = 8; z < 56; z += 7) m += seg(P(-8, -8, z), P(80, -8, z));
  mk("path", { class: "nf lo", d: m }, back.g);
  const left = block(-10, -8, -8, 38, 0, 56, 0.8, 0.4);
  m = "";
  for (let y = -2; y < 38; y += 7) m += seg(P(-8, y, 2), P(-8, y, 54));
  for (let z = 8; z < 56; z += 7) m += seg(P(-8, -6, z), P(-8, 36, z));
  m += poly([P(-8, 22, 0), P(-8, 36, 0), P(-8, 36, 44), P(-8, 22, 44)]);
  mk("path", { class: "nf lo", d: m }, left.g);
  mk("path", { class: "nf", d: poly([P(-7.6, 23, 22), P(-7.6, 26, 22), P(-7.6, 26, 26), P(-7.6, 23, 26)]) }, left.g);

  // the shelf: side panels, three boards, boxes on two levels
  block(-2, 0, 0, D, 0, 46, 0.8, 0.4);
  const board = (z) => block(0, 0, 72, D, z - 2, z, 1, 0.5);
  board(2);
  const boxes = [];
  for (let L = 0; L < 2; L++) {
    if (L === 1) board(24);
    for (let i = 0; i < 4; i++) {
      const k = L * 4 + i, s = solid(g), marks = mk("path", { class: "nf lo" }, s.g);
      boxes.push({ k, L, i, s, marks, x0: X0[i], w: BW[i], h: BH[L][i], z0: LZ[L], y: tween(k === FAV ? 6 : 0), last: NaN });
    }
  }
  board(46);
  block(72, 0, 74, D, 0, 46, 0.8, 0.4);

  function draw(b, off) {
    if (off === b.last) return;
    b.last = off;
    const y0 = 1.5 + off, y1 = y0 + 16, x1 = b.x0 + b.w, z1 = b.z0 + b.h, cx = b.x0 + b.w / 2;
    const [r, i] = rings(b.x0, y0, x1, y1, 1.2, 0.6);
    put(b.s, prism(P, front, r, i, b.z0, z1));
    b.marks.setAttribute("d", seg(P(b.x0 + 0.6, y1, z1 - 3), P(x1 - 0.6, y1, z1 - 3)) +
      poly([P(cx - 3, y1, b.z0 + 3), P(cx + 3, y1, b.z0 + 3), P(cx + 3, y1, b.z0 + 6.5), P(cx - 3, y1, b.z0 + 6.5)]));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const b of boxes) { draw(b, tval(b.y, now)); if (!tdone(b.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the box whose resting front is nearest the pointer
  const mids = boxes.map((b) => P(b.x0 + b.w / 2, 17.5, b.z0 + b.h / 2));
  function hit([sx, sy]) {
    let best = -1, bd = 16;
    mids.forEach((p, k) => { const d = Math.hypot(p[0] - sx, p[1] - sy); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    boxes.forEach((b) => {
      const A = boxes[a] || null, di = A ? Math.abs(b.i - A.i) + 2 * Math.abs(b.L - A.L) : 9, near = di === 1 ? 6 : di === 2 ? 3 : 0;
      const y = !A ? (b.k === FAV ? 6 : 0) : b.k === a ? OUT : near;
      const F = boxes[from];
      tset(b.y, y, now, F ? (Math.abs(b.i - F.i) + Math.abs(b.L - F.L)) * stag : 0);
      b.s.sil.classList.toggle("hi", b.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "box " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "evidencelocker",
  means: "An evidence cage with a shelf of boxes: the box under the pointer slides out, its neighbours ease out after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[182, 151], [212, 168], [239, 224], null],
  mount,
});
