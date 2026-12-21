/**
 * Rail depot: a freight terminal on one slab, a track with four flat wagons,
 * two stacks of containers behind it, and a rail-mounted gantry crane
 * straddling the track with a container hanging from its trolley. The
 * pointer picks a wagon by where it is along the track: the gantry rolls over
 * it and lowers the box onto its deck, and the other wagons shunt in toward
 * it, staggered. At rest the box hangs over wagon two, bright.
 *
 * The pattern: one of many in a single row; the pick is the wagon whose
 * resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, facing, fit, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WX = [4, 36, 68, 100], WL = 28, TY0 = 17, TY1 = 29, DECK = 7, FAV = 1, HANG = 20, TOP = 42;
const TONS = ["24 t", "18 t", "30 t", "22 t"];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[0, -30, -3], [132, -30, -3], [0, 50, -3], [132, 50, -3], [WX[0] + 14, 2, TOP + 4], [WX[3] + 14, 46, TOP + 4]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.7) => {
    const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(par); put(s, prism(P, front, o, i, z0, z1)); return s;
  };
  const cont = (par, x0, y0, z0, len, dep) => {
    const s = box(par, x0, y0, x0 + len, y0 + dep, z0, z0 + 9, 1.2, 0.6);
    let d = ""; for (let x = x0 + 3; x < x0 + len - 1; x += 3) d += seg(P(x, y0 + dep, z0 + 1.5), P(x, y0 + dep, z0 + 7.5));
    mk("path", { class: "nf lo", d }, s.g); return s;
  };
  box(g, 0, -30, 132, 50, -3, 0, 3, 1.2);
  // container stacks behind the track
  cont(g, 8, -26, 0, 24, 10); cont(g, 8, -26, 9, 24, 10); cont(g, 40, -26, 0, 24, 10);
  cont(g, 88, -26, 0, 24, 10); cont(g, 88, -26, 9, 24, 10); cont(g, 88, -26, 18, 24, 10);
  // the gantry's rear half lives in its own group so it can roll
  const rear = mk("g", {}, g);
  let d = "";
  for (let x = 2; x < 130; x += 4) d += seg(P(x, TY0 - 1, 0), P(x, TY1 + 1, 0));
  mk("path", { class: "nf lo", d }, g);
  box(g, 1, 19.5, 131, 20.5, 0, 1.4, 0.4, 0.2); box(g, 1, 25.5, 131, 26.5, 0, 1.4, 0.4, 0.2);
  const mid = mk("g", {}, g), hang = mk("g", {}, mid), beam = mk("g", {}, g), frontG = mk("g", {}, g);

  const wagons = WX.map((x0, k) => ({ k, x0, grp: mk("g", {}, mid), off: tween(0), last: NaN }));
  function drawWagon(w, o) {
    if (o === w.last) return;
    w.last = o; w.grp.replaceChildren();
    const x = w.x0 + o;
    box(w.grp, x + 3, TY0 + 2, x + 9, TY1 - 2, 0.5, DECK - 2, 1.2, 0.6);
    box(w.grp, x + WL - 9, TY0 + 2, x + WL - 3, TY1 - 2, 0.5, DECK - 2, 1.2, 0.6);
    box(w.grp, x, TY0, x + WL, TY1, DECK - 2, DECK, 1, 0.5);
  }
  const gx = tween(WX[FAV] + WL / 2), bz = tween(HANG);
  let lastG = "", boxEl = null;
  function drawGantry(x, z) {
    const key = x.toFixed(2) + "," + z.toFixed(2);
    if (key === lastG) return;
    lastG = key;
    rear.replaceChildren(); hang.replaceChildren(); beam.replaceChildren(); frontG.replaceChildren();
    box(rear, x - 10, 2, x + 10, 6, 0, 3, 1.4, 0.7); box(rear, x - 2, 2.5, x + 2, 5.5, 3, TOP, 1, 0.5);
    mk("path", { class: "nf lo", d: seg(P(x - 5, 23, TOP - 2), P(x - 5, 23, z + 9)) + seg(P(x + 5, 23, TOP - 2), P(x + 5, 23, z + 9)) }, hang);
    boxEl = cont(hang, x - 12, 18, z, 24, 10);
    boxEl.sil.classList.add("hi");
    box(beam, x - 3, 1, x + 3, 47, TOP, TOP + 4, 1.4, 0.7); box(beam, x - 6, 20, x + 6, 26, TOP - 2, TOP, 1, 0.5);
    box(frontG, x - 2, 40.5, x + 2, 43.5, 3, TOP, 1, 0.5); box(frontG, x - 10, 40, x + 10, 44, 0, 3, 1.4, 0.7);
  }
  let order = "";
  const B = register(stage, (_dt, now) => {
    let moving = !tdone(gx, now) || !tdone(bz, now);
    for (const w of wagons) { drawWagon(w, tval(w.off, now)); if (!tdone(w.off, now)) moving = true; }
    const x = tval(gx, now);
    drawGantry(x, tval(bz, now));
    const key = wagons.map((w) => (w.x0 + WL / 2 <= x + 1 ? "a" : "b")).join("");
    if (key !== order) {
      order = key;
      wagons.forEach((w) => { if (w.x0 + WL / 2 <= x + 1) mid.appendChild(w.grp); });
      mid.appendChild(hang);
      wagons.forEach((w) => { if (w.x0 + WL / 2 > x + 1) mid.appendChild(w.grp); });
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = wagons.map((w) => P(w.x0 + WL / 2, 23, DECK));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 30 && sy > mids[best][1] - 80 && sy < mids[best][1] + 30 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    const t = a < 0 ? FAV : a;
    tset(gx, WX[t] + WL / 2, now, 0);
    tset(bz, a < 0 ? HANG : DECK, now, a < 0 ? 0 : 250);
    wagons.forEach((w, k) => {
      const o = a < 0 || k === a ? 0 : -Math.sign(k - a) * 2.5 / Math.abs(k - a);
      tset(w.off, o, now, from < 0 ? 0 : Math.abs(k - from) * stag);
    });
    read.textContent = a < 0 ? "rest" : TONS[a];
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "raildepot",
  means: "A rail freight terminal: the gantry rolls over the wagon under the pointer and lowers a container onto it.",
  rules: [1, 2, 5, 8],
  range: [0, 45, 90],
  tour: [[124, 152], [203, 192], [243, 212], null],
  mount,
});
