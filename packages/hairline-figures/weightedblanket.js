/**
 * Weighted blanket: a bed with a headboard, a mattress and a pillow, under a
 * quilted blanket of square pockets. The pointer is where the weight lands:
 * the pockets under it settle flat, and those further off puff up, staggered
 * out from it. At rest the blanket lies smooth with one puffed fold near the
 * foot, bright. The slider is the stagger.
 *
 * The pattern: a field of cells (terrain); the hit is on a fixed plane through
 * the blanket's resting top.
 */
const {
  Cam, clamp, fit, facing, prism, proj, rings, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NI = 6, NJ = 4, BX = 30, SX = 11, SY = 13, BY = -1, TOP = 20, TH = 2.4, FAV = [4, 1];
const restH = (i, j) => 4.5 * Math.exp(-((i - FAV[0]) ** 2 + (j - FAV[1]) ** 2) / 1.6);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-5, 0, 0], [97, 0, 0], [97, 52, 0], [-5, 52, 0], [-5, 0, 46], [-5, 52, 46], [BX, BY, TOP + 12]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.8) => { const s = solid(g); put(s, prism(P, front, ...rings(x0, y0, x1, y1, r, b), z0, z1)); return s; };

  box(-5, -1, 0, 51, 0, 46, 2, 0.8);
  for (const [x, y] of [[2, 1], [90, 1], [2, 45], [90, 45]]) box(x, y, x + 4, y + 4, 0, 6, 1, 0.4);
  box(0, 0, 96, 50, 6, 13, 3, 1);
  box(1, 1, 95, 49, 13, TOP, 4, 1.4);
  box(4, 6, 22, 44, TOP, TOP + 6, 5, 1.5);
  // the blanket's hem, hanging over the side and the foot
  box(BX - 1, BY - 2, 97, 51 + 1, 9, TOP + 0.6, 2, 0.8);

  const cells = [];
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) cells.push({ i, j, s: null, h: tween(restH(i, j)), last: NaN });
  cells.sort((a, b) => a.i * SX + a.j * SY - (b.i * SX + b.j * SY));
  for (const c of cells) c.s = solid(g);

  function draw(c, h) {
    if (h === c.last) return;
    c.last = h;
    const x0 = BX + c.i * SX, y0 = BY + c.j * SY, z = TOP + 0.6 + h;
    put(c.s, prism(P, front, ...rings(x0 + 0.3, y0 + 0.3, x0 + SX - 0.3, y0 + SY - 0.3, 3, 1.4), TOP + 0.6, z + TH));
  }
  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const c of cells) { draw(c, tval(c.h, now)); if (!tdone(c.h, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, TOP + 2);
    const i = Math.floor((x - BX) / SX), j = Math.floor((y - BY) / SY);
    return i >= 0 && i < NI && j >= 0 && j < NJ ? [i, j] : null;
  }
  let key = "x";
  function setActive(a) {
    const k = a ? a.join() : "";
    if (k === key) return;
    key = k;
    const now = performance.now();
    for (const c of cells) {
      const d = a ? Math.hypot(c.i - a[0], c.j - a[1]) : 0;
      const h = a ? clamp(5 * (1 - Math.exp(-(d * d) / 3)), 0, 5) : restH(c.i, c.j);
      tset(c.h, h, now, a ? d * stag : 0);
      c.s.sil.classList.toggle("hi", a ? d === 0 : c.i === FAV[0] && c.j === FAV[1]);
    }
    let n = 0;
    if (a) for (const c of cells) if (Math.hypot(c.i - a[0], c.j - a[1]) < 1.6) n++;
    read.textContent = a ? (n * 0.9).toFixed(1) + "kg" : "rest";
    B.wake();
  }
  setActive(null);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "weightedblanket",
  means: "A weighted blanket of square pockets on a bed: the pockets under the pointer settle flat and those further off puff up.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[170, 168], [210, 173], [270, 185], null],
  mount,
});
