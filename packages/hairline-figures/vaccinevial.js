/**
 * Vaccine storage: a glass-door medical fridge on a plinth, four vial trays
 * on runners, each tray holding a row of capped vials. The pointer picks a
 * tray by its height: it slides right out, the trays beside it slide a
 * little, staggered from it. At rest the trays sit at uneven depths, one
 * pulled out, bright. The slider is the stagger.
 */
const {
  Cam, circ, fit, facing, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 56, D = 34, H = 80, N = 4, ZS = [14, 30, 46, 62], REST = [9, 20, 12, 8], OUT = 26, FAV = 1, VX = [12, 22, 32, 42];
const disc = (x, y, r, n = 16) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.25);
  fit(C, [[-3, -3, 0], [W + 3, D + OUT + 4, 0], [W + 3, -3, 0], [-3, D + OUT + 4, 0], [0, 0, H + 2], [W, D, H + 2]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (parent, x0, y0, x1, y1, z0, z1, r, b) => { const s = solid(parent); const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };

  box(g, -3, -3, W + 3, D + 3, 0, 5, 3, 1.2);
  const cab = box(g, 0, 0, W, D, 5, H, 4, 1.6);
  // the glass door: its frame, the runners behind the glass and a long handle
  const fz = (x, z) => P(x, D, z);
  let d = poly([fz(4, 9), fz(W - 4, 9), fz(W - 4, H - 5), fz(4, H - 5)]);
  for (const z of ZS) d += seg(fz(6, z), fz(W - 6, z));
  mk("path", { class: "nf lo", d }, cab.g);
  mk("path", { class: "nf", d: seg(fz(W - 8, 30), fz(W - 8, 62)) }, cab.g);

  // trays, painted bottom to top: a higher tray covers a lower one
  const trays = [];
  for (let k = 0; k < N; k++) {
    const grp = mk("g", {}, g), plate = solid(grp), vials = [];
    for (let v = 0; v < VX.length; v++) vials.push([solid(grp), solid(grp)]);
    trays.push({ k, plate, vials, e: tween(REST[k]), last: NaN });
  }
  function draw(t, ext) {
    if (ext === t.last) return;
    t.last = ext;
    const z = ZS[t.k], y1 = D + ext, [o, i] = rings(5, D - 2, W - 5, y1, 1.6, 0.8);
    put(t.plate, prism(P, front, o, i, z, z + 2.4));
    t.vials.forEach(([body, cap], v) => {
      const x = VX[v], y = y1 - 5;
      put(body, prism(P, front, disc(x, y, 2.8), disc(x, y, 2), z + 2.4, z + 10));
      put(cap, prism(P, front, disc(x, y, 2.2), disc(x, y, 1.4), z + 10, z + 12.5));
    });
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const t of trays) { draw(t, tval(t.e, now)); if (!tdone(t.e, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: each tray's rest front, by screen height
  const mids = ZS.map((z) => P(W / 2, D + 8, z + 5));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[1] - sy); if (dd < bd) { bd = dd; best = k; } });
    return bd < 24 && Math.abs(mids[best][0] - sx) < 70 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    trays.forEach((t, k) => {
      const dd = Math.abs(k - a), e = a < 0 ? REST[k] : dd === 0 ? OUT : dd === 1 ? 14 : 8;
      tset(t.e, e, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      t.plate.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : "tray " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "vaccinevial",
  means: "A glass-door vaccine fridge: the vial tray under the pointer slides right out, the trays beside it slide a little.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[169, 133], [169, 195], [169, 226], null],
  mount,
});
