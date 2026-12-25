/**
 * Smart thermostat: a section of wall standing on a strip of floor, a round
 * dial on the wall with a turning bezel and a notch, and below it a radiator
 * of ten fins with a valve at its end. The pointer picks a fin by where it
 * stands: that sets the temperature, the bezel turns its notch to match, and
 * heat rises over every fin up to the chosen one, spreading out from it. At
 * rest only the first fin is warm and the notch is bright. The slider is the stagger.
 *
 * The pattern: one of many in a single row (riffle); the pick is the fin
 * whose resting middle is nearest the pointer's x on screen.
 */
const {
  Cam, clamp, fit, facing, hull, open, poly, prism, proj, rad, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, Y0 = -42, STEP = 8.6, FZ0 = 8, FZ1 = 44, DY = 8, DZ = 87, R = 16, T0 = 16, REST = 0, HEAT = 24;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.95);
  fit(C, [[-6, -58, -4], [34, -58, -4], [34, 58, -4], [-6, 58, 0], [-6, -58, 104], [-6, 58, 104]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  { const [r, i] = rings(-6, -58, 34, 58, 4, 1.5); put(solid(g), prism(P, front, r, i, -4, 0)); }
  { const [r, i] = rings(-6, -56, 0, 56, 2, 0.8); put(solid(g), prism(P, front, r, i, 0, 104)); }
  // the dial: discs in the wall's plane (y, z), at depth x
  const disc = (r, x, n = 48) => Array.from({ length: n }, (_, i) => { const t = (i / n) * 2 * Math.PI; return P(x, DY + r * Math.cos(t), DZ + r * Math.sin(t)); });
  mk("path", { d: poly(hull(disc(R, 0).concat(disc(R, 5)))), class: "sil" }, g);
  mk("path", { d: poly(disc(R - 2.5, 5.1)), class: "nf lo" }, g);
  mk("path", { d: poly(disc(R - 6.5, 5.2)), class: "nf" }, g);
  const tick = (deg, r0, r1, x) => { const t = rad(deg); return seg(P(x, DY - r0 * Math.sin(t), DZ + r0 * Math.cos(t)), P(x, DY - r1 * Math.sin(t), DZ + r1 * Math.cos(t))); };
  let ticks = "";
  for (let k = 0; k <= 10; k++) ticks += tick(-135 + k * 27, R - 2, R - 0.6, 5.1);
  mk("path", { d: ticks, class: "nf lo" }, g);
  const notch = mk("path", { class: "nf hi" }, g);
  // radiator: two wall brackets, the fins far to near, the valve
  for (const y of [-34, 34]) { const [r, i] = rings(0, y - 2, 4, y + 2, 1, 0.4); put(solid(g), prism(P, front, r, i, 36, 40)); }
  const fins = Array.from({ length: N }, (_, k) => {
    const y = Y0 + k * STEP, el = solid(g), [r, i] = rings(3, y - 2.6, 14, y + 2.6, 2.4, 0.9);
    put(el, prism(P, front, r, i, FZ0, FZ1));
    return { k, y, el, heat: mk("path", { class: "nf lo" }, g), h: tween(k <= REST ? HEAT : 0), last: NaN };
  });
  { const [r, i] = rings(6, Y0 + N * STEP - 3, 11, Y0 + N * STEP + 2, 2.4, 0.8); put(solid(g), prism(P, front, r, i, 12, 18)); }
  const ang = tween(-135 + (REST / (N - 1)) * 270);
  let lastA = NaN;

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(ang, now);
    const a = tval(ang, now);
    if (a !== lastA) { lastA = a; notch.setAttribute("d", tick(a, R - 12, R - 1, 5.3) + tick(a + 4, R - 3, R - 1, 5.3) + tick(a - 4, R - 3, R - 1, 5.3)); }
    for (const f of fins) {
      const h = tval(f.h, now);
      if (h !== f.last) {
        f.last = h;
        let d = "";
        for (const x of [5.5, 11.5]) { const pts = []; for (let i = 0; i <= 8; i++) pts.push(P(x, f.y + (i % 2 ? 1.5 : -1.5), FZ1 + 3 + (h * i) / 8)); d += open(pts); }
        f.heat.setAttribute("d", h > 0.5 ? d : "");
      }
      if (!tdone(f.h, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = fins.map((f) => P(8.5, f.y, (FZ0 + FZ1) / 2));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = k; } });
    return bd < 12 && Math.abs(mids[best][1] - sy) < 40 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, lvl = a < 0 ? REST : a;
    act = a;
    fins.forEach((f, k) => {
      tset(f.h, k <= lvl ? clamp(HEAT - Math.abs(k - lvl) * 1.2, 8, HEAT) : 0, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      f.el.sil.classList.toggle("hi", k === a);
    });
    tset(ang, -135 + (lvl / (N - 1)) * 270, now, 0);
    notch.classList.toggle("hi", a < 0);
    read.textContent = a < 0 ? "rest" : T0 + a + "°C";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "smartthermostat",
  means: "A smart dial on a wall over a radiator: the fin under the pointer sets the heat, the dial turns and heat rises over the fins.",
  rules: [1, 2, 5, 6],
  range: [0, 40, 80],
  tour: [[250, 200], [200, 175], [150, 150], null],
  mount,
});
