/**
 * Cold store: an insulated room cut open on one slab, two thick panelled back
 * walls, an evaporator with its fan high on the back wall, a doorway in the
 * side wall hung with a strip curtain and a sliding door, and three racks of
 * boxes. The pointer picks a rack by where it is: its boxes slide out to the
 * reader, the next rack's a little, staggered, and the sliding door runs
 * open. At rest the door stands half shut, bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row; the pick is the rack whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 100, D = 70, H = 44, RX = [12, 42, 72], RW = 24, RD = 14, OUT = 10, FAV = -1;
const D0 = 30, D1 = 50, DH = 34, SHUT = 26, OPEN = 8, TEMP = ["-25°C", "-18°C", "2°C"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[-5, -5, -3], [W, -5, -3], [-5, D, -3], [W, D, -3], [-5, -5, H], [W, -5, H], [-5, D, H]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.7) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s;
  };
  box(g, -5, -5, W, D, -3, 0, 3, 1.2);
  // the back wall, its panel seams, and the evaporator with its fan
  const back = box(g, -5, -5, W, 0, 0, H, 1.6, 0.8);
  let d = ""; for (let x = 18; x < W; x += 20) d += seg(P(x, 0, 1), P(x, 0, H - 2));
  mk("path", { class: "nf lo", d }, back.g);
  box(g, 62, 0, 92, 9, 33, 41, 2, 0.9);
  const fan = []; for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; fan.push(P(77 + 3 * Math.cos(a), 9, 37 + 3 * Math.sin(a))); }
  mk("path", { class: "nf lo", d: poly(fan) + seg(P(74, 9, 37), P(80, 9, 37)) + seg(P(77, 9, 34), P(77, 9, 40)) }, g);
  // the side wall: two piers and a lintel round the doorway, the strip curtain inside
  box(g, -5, 0, 0, D0, 0, H, 1.6, 0.8);
  box(g, -5, D0, 0, D1, DH, H, 1.2, 0.6);
  let s = ""; for (let y = D0 + 1.5; y < D1 - 0.5; y += 2.5) s += seg(P(-2.5, y, DH - 0.5), P(-2.5, y, 2));
  mk("path", { class: "nf lo", d: s }, g);
  box(g, -5, D1, 0, D, 0, H, 1.6, 0.8);
  const doorEl = solid(g), dy = tween(SHUT);
  let doorLast = NaN;
  function drawDoor(y) {
    if (y === doorLast) return;
    doorLast = y;
    const [o, i] = rings(1, y, 3.5, y + 22, 1, 0.5);
    put(doorEl, prism(P, front, o, i, 0, DH + 2));
  }

  const racks = RX.map((x0, k) => {
    const grp = mk("g", {}, g);
    const sides = [], boxes = [];
    box(grp, x0, 2, x0 + 1.6, 2 + RD, 0, 30, 0.6, 0.3);
    const lv = [mk("g", {}, grp), mk("g", {}, grp), mk("g", {}, grp)];
    [0, 13, 26].forEach((z, j) => box(lv[j], x0 + 1.6, 2, x0 + RW - 1.6, 2 + RD, z, z + 1.4, 0.6, 0.3));
    const bg = [mk("g", {}, lv[0]), mk("g", {}, lv[1])];
    box(grp, x0 + RW - 1.6, 2, x0 + RW, 2 + RD, 0, 30, 0.6, 0.3);
    return { k, x0, bg, y: tween(0), last: NaN, boxes, sides };
  });
  function drawRack(r, y, hi) {
    if (y === r.last) return;
    r.last = y;
    r.boxes.length = 0;
    r.bg.forEach((b, j) => {
      b.replaceChildren();
      const z = 1.4 + j * 13, off = j === 0 ? y : y * 0.7;
      r.boxes.push(box(b, r.x0 + 3, 3 + off, r.x0 + 11, 13 + off, z, z + 9, 1.4, 0.7));
      r.boxes.push(box(b, r.x0 + 12.5, 4 + off, r.x0 + 21, 13 + off, z, z + (j ? 7 : 10), 1.4, 0.7));
    });
    r.boxes.forEach((b) => b.sil.classList.toggle("hi", hi === r.k));
  }

  let act = -2;
  const B = register(stage, (_dt, now) => {
    let moving = !tdone(dy, now);
    drawDoor(tval(dy, now));
    for (const r of racks) { drawRack(r, tval(r.y, now), act); if (!tdone(r.y, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = racks.map((r) => P(r.x0 + RW / 2, 9, 15));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 30 && Math.abs(mids[best][1] - sy) < 60 ? best : -1;
  }

  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    racks.forEach((r, k) => {
      const t = a < 0 ? [2, 0, 4][k] : OUT * Math.max(0.15, 1 - 0.5 * Math.abs(k - a));
      tset(r.y, t, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      r.last = NaN;
    });
    tset(dy, a < 0 ? SHUT : OPEN, now, 0);
    doorEl.sil.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : TEMP[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "coldstore",
  means: "A cold store cut open: the rack under the pointer slides its boxes out, the sliding door runs open, the read-out gives its °C.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[200, 124], [240, 144], [280, 164], null],
  mount,
});
