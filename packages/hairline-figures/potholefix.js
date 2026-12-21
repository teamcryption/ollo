/**
 * Pothole fix: a stretch of road with a pothole heaped with fresh asphalt in
 * six strips, and a hand roller with a yoke handle. The pointer picks a strip
 * by where it stands on screen: the roller rolls to it and every strip up to
 * it is pressed flat, staggered from the roller. At rest the roller sits
 * half way, bright. The slider is the stagger.
 */
const {
  Cam, fit, proj, facing, rings, prism, put, solid, mk, poly, hull, seg, rrect, open, ringAt,
  tween, tset, tval, tdone, register, pointer, disposer,
} = HL;

const N = 6, X0 = 40, SW = 9, Y0 = 12, Y1 = 40, R = 8, REST = 2;
const HEAP = [3.6, 4.4, 3.2, 4.8, 3.9, 3.4];
const LX = 150, LY = 52;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[0, 0, -6], [LX, LY, -6], [LX, 0, -6], [0, LY, -6], [X0 - 30, 26, 42], [X0 + N * SW + 10, 26, 18]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [sr, si] = rings(0, 0, LX, LY, 5, 2);
  put(solid(g), prism(P, front, sr, si, -6, 0));
  // kerb along the far edge
  { const [r, i] = rings(0, -6, LX, 0, 1.5, 0.8); put(solid(g), prism(P, front, r, i, -6, 3)); }
  mk("path", { d: poly(ringAt(P, rrect(X0 - 4, Y0 - 3, X0 + N * SW + 4, Y1 + 3, 7, 4), 0)), class: "nf lo" }, g);

  const strips = HEAP.map((h, k) => {
    const el = solid(g), x0 = X0 + k * SW;
    return { k, x0, h, el, z: tween(k <= REST ? 0.4 : h), last: NaN };
  });
  const rollG = mk("g", {}, g);
  const handle = mk("path", { class: "nf" }, rollG);
  const drum = mk("path", { class: "sil" }, rollG), cap = mk("path", { class: "nf lo" }, rollG);
  const rx = tween(X0 + REST * SW + SW / 2);

  function drawStrip(s, z) {
    if (z === s.last) return;
    s.last = z;
    const [r, i] = rings(s.x0 + 0.3, Y0, s.x0 + SW - 0.3, Y1, 1.2, 0.6);
    put(s.el, prism(P, front, r, i, 0, z));
  }
  let lastX = NaN, order = "";
  function drawRoller(x) {
    if (x === lastX) return;
    lastX = x;
    const cz = R + 0.4, pts = [], end = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2, px = x + R * Math.cos(a), pz = cz + R * Math.sin(a);
      pts.push(P(px, Y0 - 2, pz), P(px, Y1 + 2, pz)); end.push(P(px, Y1 + 2, pz));
    }
    drum.setAttribute("d", poly(hull(pts)));
    cap.setAttribute("d", poly(end) + poly([P(x - 1.4, Y1 + 2, cz), P(x, Y1 + 2, cz + 1.4), P(x + 1.4, Y1 + 2, cz), P(x, Y1 + 2, cz - 1.4)]));
    const gx = x - 26, gz = cz + 30, ym = (Y0 + Y1) / 2;
    handle.setAttribute("d", seg(P(x, Y0 - 3, cz), P(gx + 2, ym - 3, gz - 2)) + seg(P(x, Y1 + 3, cz), P(gx + 2, ym + 3, gz - 2))
      + seg(P(gx + 2, ym - 3, gz - 2), P(gx + 2, ym + 3, gz - 2)) + open([P(gx, ym - 9, gz), P(gx, ym + 9, gz)]) + seg(P(gx + 2, ym, gz - 2), P(gx, ym, gz)));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const s of strips) { drawStrip(s, tval(s.z, now)); if (!tdone(s.z, now)) moving = true; }
    const x = tval(rx, now);
    drawRoller(x); if (!tdone(rx, now)) moving = true;
    // paint order: the roller goes after the strips behind it and before the ones nearer
    const n = strips.filter((s) => s.x0 + SW / 2 < x + R).length, key = String(n);
    if (key !== order) { order = key; strips.forEach((s, k) => { g.appendChild(s.el.g); if (k === n - 1) g.appendChild(rollG); }); if (n === 0) g.insertBefore(rollG, strips[0].el.g); }
    return moving;
  });
  bag.add(B.unregister);

  const mids = strips.map((s) => P(s.x0 + SW / 2, (Y0 + Y1) / 2, 0));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 16 && Math.abs(mids[best][1] - sy) < 45 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), to = a < 0 ? REST : a;
    act = a;
    tset(rx, X0 + to * SW + SW / 2, now, 0);
    strips.forEach((s, k) => {
      tset(s.z, k <= to ? 0.4 : s.h, now, Math.abs(k - to) * stag);
      s.el.sil.classList.toggle("hi", k === a);
    });
    drum.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : (a + 1) * 15 + " cm";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "potholefix",
  means: "A pothole heaped with fresh asphalt: a hand roller rolls to the pointer and presses every strip behind it flat.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[170, 165], [207, 184], [240, 200], null],
  mount,
});
