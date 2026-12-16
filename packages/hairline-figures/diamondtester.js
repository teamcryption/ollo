/**
 * Diamond tester: a bench unit with a row of eight LEDs on its top, a pad at
 * one end holding a cut stone, and a pen probe hung over the stone. The
 * pointer picks an LED along the bar: the probe drops onto the stone and the
 * bar lights up to that LED, spreading out from it. At rest the probe is up
 * and three LEDs are lit. The slider is the stagger.
 *
 * The pattern: one of many in a single row (bookshelf), picked by screen x.
 */
const {
  Cam, circ, fit, facing, hull, poly, prism, proj, rings, ringAt, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const N = 8, LX0 = -34, LS = 7, TZ = 14, GX = 30, PZ = 17, GZ = 24, UP = 16, REST = 2;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-44, -18, 0], [44, 18, 0], [44, -18, 0], [-44, 18, 0], [GX, 0, GZ + UP + 34]], 200, 172);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [bo, bi] = rings(-44, -18, 44, 18, 6, 2);
  put(solid(g), prism(P, front, bo, bi, 0, TZ));
  mk("path", { class: "nf lo", d: poly(ringAt(P, rings(-39, -11, 21, 1, 3, 1)[0], TZ)) }, g);
  const leds = [];
  for (let i = 0; i < N; i++) {
    const el = flatDot(g, C, 2.4, "dot off");
    place(el, P(LX0 + i * LS, -5, TZ));
    leds.push({ el, v: tween(i <= REST ? 1 : 0), on: null });
  }
  put(solid(g), prism(P, front, disc(GX, 0, 8), disc(GX, 0, 6), TZ, PZ));
  mk("path", { class: "sil", d: poly(hull([P(GX, 0, PZ + 0.3)].concat(ringAt(P, disc(GX, 0, 6, 16), GZ - 3), ringAt(P, disc(GX, 0, 3.4, 16), GZ)))) }, g);
  const tip = mk("path", { class: "nf sil" }, g), pen = solid(g);
  const drop = tween(UP);
  let lastZ = NaN;

  function drawPen(z) {
    if (z === lastZ) return;
    lastZ = z;
    const z0 = GZ + 0.5 + z;
    tip.setAttribute("d", poly(hull(ringAt(P, disc(GX, 0, 0.6, 10), z0).concat(ringAt(P, disc(GX, 0, 2.6, 16), z0 + 6)))));
    put(pen, prism(P, front, disc(GX, 0, 3.6, 20), disc(GX, 0, 2.4, 20), z0 + 6, z0 + 36));
  }

  const B = register(stage, (_dt, now) => {
    let moving = !tdone(drop, now);
    drawPen(tval(drop, now));
    for (const l of leds) {
      const on = tval(l.v, now) > 0.5;
      if (on !== l.on) { l.on = on; l.el.setAttribute("class", on ? "dot" : "dot off"); }
      if (!tdone(l.v, now)) moving = true;
    }
    return moving;
  });
  bag.add(B.unregister);

  const mids = leds.map((_, i) => P(LX0 + i * LS, -5, TZ));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, i) => { const d = Math.abs(m[0] - sx); if (d < bd) { bd = d; best = i; } });
    return bd < 14 && Math.abs(mids[best][1] - sy) < 40 ? best : -1;
  }

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), lvl = a < 0 ? REST : a, from = a < 0 ? REST : a;
    act = a;
    leds.forEach((l, i) => tset(l.v, i <= lvl ? 1 : 0, now, Math.abs(i - from) * stag));
    tset(drop, a < 0 ? UP : 0, now, 0);
    read.textContent = a < 0 ? "rest" : Math.round(((a + 1) / N) * 100) + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "diamondtester",
  means: "A diamond tester: the probe drops onto the stone and the LED bar lights up to the LED under the pointer.",
  rules: [1, 2, 4, 5],
  range: [0, 40, 80],
  tour: [[148, 146], [211, 178], [236, 190], null],
  mount,
});
