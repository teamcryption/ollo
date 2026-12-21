/**
 * Tradingdesk: a trader's desk on two pedestals with a keyboard, and a wall
 * of six monitors, three over three, on a foot. Each screen holds four
 * candles. The pointer picks a monitor: its candles climb into an uptrend
 * and takes the bright, its neighbours climb less, staggered by grid
 * distance. At rest the top middle screen is bright and highest.
 * The slider is the stagger.
 *
 * The pattern: one of a grid on a face plane; the pick is the monitor whose
 * resting middle is nearest the pointer on screen.
 */
const {
  Cam, fit, facing, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const XS = [2, 38, 74], ZS = [40, 64], MW = 34, MH = 22, YF = 37, FAV = 4;
const REST = [0.3, 0.5, 0.2, 0.15, 1, 0.4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 30, 0], [110, 70, 0], [110, 30, 0], [0, 70, 0], [0, 34, 86], [110, 34, 86]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 2, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  block(3, 34, 30, 68, 0, 34); block(80, 34, 107, 68, 0, 34);
  mk("path", { class: "nf lo", d: seg(P(5, 68, 17), P(28, 68, 17)) + seg(P(82, 68, 17), P(105, 68, 17)) }, g);
  block(0, 30, 110, 70, 34, 38, 2.5, 1.2);
  block(46, 30, 64, 40, 38, 40, 2, 0.8);
  const mons = [];
  ZS.forEach((z0, row) => XS.forEach((x0, col) => {
    const k = row * 3 + col, el = block(x0, 34, x0 + MW, YF, z0, z0 + MH, 1.2, 0.6);
    mk("path", { class: "nf lo", d: poly([P(x0 + 2, YF, z0 + 2), P(x0 + MW - 2, YF, z0 + 2), P(x0 + MW - 2, YF, z0 + MH - 2), P(x0 + 2, YF, z0 + MH - 2)]) }, g);
    const candles = mk("path", { class: "nf lo" }, g);
    mons.push({ k, row, col, x0, z0, el, candles, r: tween(REST[k]), last: "" });
  }));
  block(36, 50, 74, 60, 38, 39.5, 1.5, 0.6);

  function draw(m, r) {
    const key = r.toFixed(3);
    if (key === m.last) return;
    m.last = key;
    let d = "";
    for (let c = 0; c < 4; c++) {
      const x = m.x0 + 7 + c * 6.8, z = m.z0 + 4 + r * c * 3, h = 5 + (c % 2) * 2;
      d += poly([P(x - 1.6, YF, z), P(x + 1.6, YF, z), P(x + 1.6, YF, z + h), P(x - 1.6, YF, z + h)]);
      d += seg(P(x, YF, z - 1.2), P(x, YF, z)) + seg(P(x, YF, z + h), P(x, YF, z + h + 1.2));
    }
    m.candles.setAttribute("d", d);
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const m of mons) { draw(m, tval(m.r, now)); if (!tdone(m.r, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = mons.map((m) => P(m.x0 + MW / 2, YF, m.z0 + MH / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((q, k) => { const d = Math.hypot(q[0] - sx, q[1] - sy); if (d < bd) { bd = d; best = k; } });
    return bd < 40 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    mons.forEach((m) => {
      const ref = mons[from >= 0 ? from : FAV], d = Math.abs(m.col - ref.col) + Math.abs(m.row - ref.row);
      const r = a < 0 ? REST[m.k] : d === 0 ? 1 : d === 1 ? 0.5 : d === 2 ? 0.25 : 0.1;
      tset(m.r, r, now, from < 0 ? 0 : d * stag);
      m.el.sil.classList.toggle("hi", m.k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "+" + (1.2 + a * 0.7).toFixed(1) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "tradingdesk",
  means: "A trader's desk under six monitors: the screen under the pointer climbs into an uptrend, its neighbours climb less.",
  rules: [1, 2, 5, 8],
  range: [0, 50, 100],
  tour: [[120, 150], [200, 110], [270, 160], null],
  mount,
});
