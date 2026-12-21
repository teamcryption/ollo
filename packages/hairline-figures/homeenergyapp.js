/**
 * Home energy monitor: a utility room cut open, two low back walls with a
 * window and a door gap, a fridge, a range with its hob, a washing machine
 * under the window and a water heater, and in front of each appliance a
 * column of energy blocks, one block a kilowatt-hour. The pointer picks an
 * appliance: its column stacks up to what it draws, its neighbours' a block,
 * staggered from it. At rest the columns stand uneven, one bright.
 * The slider is the stagger.
 *
 * The pattern: picking on the ground (terrain); the hit is on the floor,
 * which never moves.
 */
const {
  Cam, circ, fit, facing, open, poly, prism, proj, rings, ringAt, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const FZ = 4, BH = 5, WH = 40, CY0 = 23, CY1 = 32, FAV = 2;
const XS = [14, 39, 65, 88], REST = [3, 2, 4, 1], PEAK = [7, 9, 8, 6];
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.0);
  fit(C, [[-4, -4, 0], [104, -4, 0], [104, 64, 0], [-4, 64, 0], [-4, -4, WH], [104, -4, WH], [-4, 64, WH]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 1.2, b = 0.7) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const rect = (pts) => poly(pts.map((p) => P(...p)));
  const lo = (d) => mk("path", { class: "nf lo", d }, g);

  box(-4, -4, 104, 64, 0, FZ, 4, 1.6);
  // the walls: a window in the back one, a door gap in the side one
  box(-4, -4, 58, 1, FZ, WH, 1, 0.6);
  box(58, -4, 74, 1, FZ, 16, 0.8, 0.5);
  box(58, -4, 74, 1, 31, WH, 0.8, 0.5);
  box(74, -4, 104, 1, FZ, WH, 1, 0.6);
  box(-4, 1, 1, 38, FZ, WH, 1, 0.6);
  box(-4, 52, 1, 64, FZ, WH, 1, 0.6);

  // the appliances, against the back wall
  box(6, 3, 22, 17, FZ, 38, 1.6, 0.8);
  lo(seg(P(6, 17, 26), P(22, 17, 26)) + seg(P(20, 17, 29), P(20, 17, 35)) + seg(P(20, 17, 16), P(20, 17, 23)));
  box(30, 3, 48, 17, FZ, 20, 1.4, 0.8);
  lo([[35, 7], [43, 7], [35, 13], [43, 13]].map(([x, y]) => poly(ringAt(P, disc(x, y, 2.4, 20), 20))).join("") + rect([[32, 17, 7], [46, 17, 7], [46, 17, 16], [32, 17, 16]]));
  box(57, 3, 73, 17, FZ, 20, 1.4, 0.8);
  const port = (r) => { const pts = []; for (let i = 0; i < 28; i++) { const t = (i / 28) * Math.PI * 2; pts.push(P(65 + r * Math.cos(t), 17, 12 + r * Math.sin(t))); } return poly(pts); };
  lo(port(4.8) + port(3.2) + seg(P(59, 17, 18), P(63, 17, 18)));
  put(solid(g), prism(P, front, disc(88, 10, 7, 36), disc(88, 10, 6, 36), FZ, 34));
  lo(open(ringAt(P, disc(88, 10, 7, 36).filter((q) => q.nu + q.nv > 0), 27)));

  // the energy columns, one per appliance
  const cols = XS.map((x, k) => ({ k, x, s: solid(g), seams: mk("path", { class: "nf lo" }, g), h: tween(REST[k] * BH), last: NaN }));
  const [CR, CI] = rings(-5, CY0, 5, CY1, 1.2, 0.7);
  const at = (ring, x) => ring.map((q) => ({ ...q, u: q.u + x }));

  function draw(c, h) {
    if (h === c.last) return;
    c.last = h;
    put(c.s, prism(P, front, at(CR, c.x), at(CI, c.x), FZ, FZ + h));
    const d = [];
    for (let j = 1; j * BH < h - 0.6; j++) { const z = FZ + j * BH; d.push(open([P(c.x - 5, CY1, z), P(c.x + 5, CY1, z), P(c.x + 5, CY0, z)])); }
    c.seams.setAttribute("d", d.join(""));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const c of cols) { draw(c, tval(c.h, now)); if (!tdone(c.h, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, FZ);
    if (x < -4 || x > 104 || y < -4 || y > 64) return -1;
    let best = -1, bd = Infinity;
    XS.forEach((cx, k) => { const d = Math.abs(cx - x); if (d < bd) { bd = d; best = k; } });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    cols.forEach((c, k) => {
      const d = Math.abs(k - a), to = a < 0 ? REST[k] : d === 0 ? PEAK[k] : d === 1 ? REST[k] + 1 : REST[k];
      tset(c.h, to * BH, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      c.s.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : PEAK[a] + " kWh";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "homeenergyapp",
  means: "A utility room cut open, each appliance with a column of energy blocks: the one under the pointer stacks up to what it uses.",
  rules: [1, 2, 3, 5],
  range: [0, 45, 90],
  tour: [[153, 166], [188, 184], [258, 218], null],
  mount,
});
