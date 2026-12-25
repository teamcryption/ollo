/**
 * Tax calculator desk: a desk on four legs, a row of three letter trays along
 * its back holding sorted receipts, a calculator with its display and keys at
 * the front and a loose pile of receipts beside it. The pointer picks a tray
 * by where it stands along the row: its receipts fan up out of it, the trays
 * beside it lift theirs a little, staggered from it. At rest the middle tray
 * peeks, its top receipt bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle), picked by screen x.
 */
const {
  Cam, fit, facing, open, poly, prism, proj, rings, ringAt, run, seg, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TX = [0, 29, 58], TW = 25, TD = 22, ZW = 7, CNT = [4, 6, 3], REST = [0.9, 1.5, 0.6], FAV = 1, FAN = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-14, -12, -28], [98, -12, -28], [98, 70, -28], [-14, 70, -28], [TX[0] + 12, 10, 40], [TX[2] + 12, 10, 40]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, r, b, z0, z1) => { const s = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the desk
  for (const [x, y] of [[-8, -6], [92, -6], [-8, 64], [92, 64]]) box(g, x - 2.5, y - 2.5, x + 2.5, y + 2.5, 1.2, 0.6, -28, -5);
  box(g, -14, -12, 98, 70, 6, 1.6, -5, 0);

  // the trays: back shell, receipts, then the front walls over them
  const trays = TX.map((x0, k) => {
    const [o, i] = rings(x0, 0, x0 + TW, TD, 2.4, 1.2);
    put(solid(g), prism(P, front, o, i, 0, ZW));
    const sheets = [];
    for (let j = 0; j < CNT[k]; j++) sheets.push(solid(g));
    const fr = run(o, front), bot = ringAt(P, fr, 0), topr = ringAt(P, fr, ZW);
    mk("path", { class: "fo", d: poly(bot.concat(topr.slice().reverse())) }, g);
    mk("path", { class: "nf sil", d: open(bot) }, g);
    mk("path", { class: "nf lo", d: open(topr) + seg(P(x0 + 9, TD, 4.5), P(x0 + 16, TD, 4.5)) }, g);
    return { k, x0, sheets, s: tween(REST[k]), last: NaN };
  });
  function drawTray(t, s) {
    if (s === t.last) return;
    t.last = s;
    t.sheets.forEach((sh, j) => {
      const [o, i] = rings(t.x0 + 2.2, 2.2 + (j % 2) * 0.8, t.x0 + TW - 2.2, TD - 3 + (j % 2) * 0.8, 1, 0.5);
      const z = 1 + j * (0.9 + s);
      put(sh, prism(P, front, o, i, z, z + 0.6));
    });
  }

  // the calculator: body, display, keys
  const calc = box(g, 2, 32, 28, 64, 3, 1.2, 0, 4.5), marks = [];
  const quad = (x0, y0, x1, y1) => poly([P(x0, y0, 4.5), P(x1, y0, 4.5), P(x1, y1, 4.5), P(x0, y1, 4.5)]);
  marks.push(quad(6, 35, 24, 41));
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) marks.push(quad(6 + c * 4.8, 44 + r * 4.8, 9.4 + c * 4.8, 47.4 + r * 4.8));
  mk("path", { class: "nf lo", d: marks.join("") }, calc.g);

  // the loose pile of receipts
  for (let j = 0; j < 5; j++) {
    const dx = [0, 2, -1, 1.5, 0.5][j], dy = [0, -1.5, 1, 0.5, -0.5][j];
    const s = box(g, 42 + dx, 36 + dy, 56 + dx, 62 + dy, 0.8, 0.4, j * 0.9, j * 0.9 + 0.6);
    if (j === 4) mk("path", { class: "nf lo", d: [40, 44, 48, 52].map((y) => seg(P(45 + dx, y + dy, 4.2), P(y === 52 ? 49 + dx : 53 + dx, y + dy, 4.2))).join("") }, s.g);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of trays) { drawTray(t, tval(t.s, now)); if (!tdone(t.s, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = trays.map((t) => P(t.x0 + TW / 2, TD / 2, ZW));
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, ZW);
    if (x < -10 || x > 92 || y < -50 || y > 28) return -1;
    let best = 0;
    mids.forEach((m, k) => { if (Math.abs(m[0] - sx) < Math.abs(mids[best][0] - sx)) best = k; });
    return best;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, ch = a < 0 ? FAV : a;
    act = a;
    trays.forEach((t, k) => {
      const s = a < 0 ? REST[k] : k === a ? FAN : Math.max(0.3, 2.4 - 1.2 * Math.abs(k - a));
      tset(t.s, s, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.sheets.forEach((sh, j) => sh.sil.classList.toggle("hi", k === ch && j === t.sheets.length - 1));
    });
    read.textContent = a < 0 ? "rest" : CNT[a] + " rcpts";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "taxcalculation",
  means: "A tax desk with a calculator, a receipt pile and three trays: the receipts in the tray under the pointer fan up out of it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[183, 112], [225, 133], [267, 154], null],
  mount,
});
