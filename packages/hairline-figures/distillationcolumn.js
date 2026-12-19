/**
 * Distillation column: a tall shell on a skirt, a domed head with its vapour
 * line bending away, a seam at every tray and a sight glass on each, and a
 * level gauge standing beside the shell on two nozzles. The pointer picks a
 * tray by its height on the column: the liquid in the gauge rises (or falls)
 * to it tray by tray, each sight glass filling in turn. At rest the level
 * stands at tray three, the liquid bright. The slider is the step between
 * trays, in ms.
 *
 * The pattern: one of many in a single column (the hit is each tray's rest
 * height on screen); a discrete choice on 700ms tweens, staggered by distance.
 */
const {
  Cam, circ, fit, facing, open, poly, prism, proj, ringAt, run, seg, hull, tdone, tset, tval, tween,
  disposer, flatDot, mk, place, pointer, put, register, solid,
} = HL;

const R = 22, N = 7, Z0 = 14, DZ = 14, TOP = Z0 + N * DZ, REST = 2;
const GD = (R + 10) / Math.SQRT2, GX = GD, GY = -GD, GR = 4.2;
const disc = (r, n = 48, x = 0, y = 0) => circ(r, n).map((s) => ({ ...s, u: s.u + x, v: s.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let step = value;
  const C = Cam(45, 0.5, 2.1);
  fit(C, [[-R - 4, -R - 4, 0], [R + 4, R + 4, 0], [GX + GR, GY - GR, 0], [0, 0, TOP + 12], [0, -R - 30, TOP + 8], [-R - 4, R + 4, 0]], 200, 164);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  // the vapour line leaves the head and drops down the far side
  mk("path", { d: open([P(0, -6, TOP + 10), P(0, -R - 24, TOP + 10), P(0, -R - 28, TOP + 6), P(0, -R - 28, TOP - 40)]), class: "nf" }, g);
  put(solid(g), prism(P, front, disc(R + 4), disc(R + 2), 0, Z0));
  put(solid(g), prism(P, front, disc(R), disc(R - 2), Z0, TOP));
  const head = [];
  for (let i = 0; i <= 6; i++) { const t = (i / 6) * (Math.PI / 2); head.push(...ringAt(P, disc(R * Math.cos(t), 32), TOP + 10 * Math.sin(t))); }
  mk("path", { d: poly(hull(head)), class: "nf" }, g);
  mk("path", { d: open(ringAt(P, run(disc(R), front), TOP)), class: "nf lo" }, g);
  const S = Math.SQRT1_2 * R;
  const trays = Array.from({ length: N }, (_, k) => {
    const z = Z0 + (k + 0.5) * DZ;
    if (k > 0) mk("path", { d: open(ringAt(P, run(disc(R), front), Z0 + k * DZ)), class: "nf lo" }, g);
    const el = flatDot(g, C, 1.8, "dot off");
    place(el, P(S, S, z));
    return { k, el, at: P(S, S, z), tw: tween(k <= REST ? 1 : 0), cls: "" };
  });

  // the level gauge: two nozzles, a glass tube, and the liquid standing in it
  const ZG0 = Z0 + 4, ZG1 = TOP - 4, u = Math.SQRT1_2;
  for (const z of [ZG0 + 3, ZG1 - 3]) mk("path", { d: seg(P(R * u, -R * u, z + 1.5), P(GX - GR * u, GY + GR * u, z + 1.5)) + seg(P(R * u, -R * u, z - 1.5), P(GX - GR * u, GY + GR * u, z - 1.5)), class: "nf lo" }, g);
  put(solid(g), prism(P, front, disc(GR + 1.6, 24, GX, GY), disc(GR, 24, GX, GY), ZG0 - 4, ZG0));
  put(solid(g), prism(P, front, disc(GR, 24, GX, GY), disc(GR - 1, 24, GX, GY), ZG0, ZG1));
  put(solid(g), prism(P, front, disc(GR + 1.6, 24, GX, GY), disc(GR, 24, GX, GY), ZG1, ZG1 + 4));
  const level = mk("path", { class: "nf hi" }, g), liq = solid(g);
  liq.sil.classList.add("hi");
  const lring = disc(GR - 1.6, 24, GX, GY), lin = disc(GR - 2.4, 24, GX, GY);

  let lastH = NaN;
  function paint(now) {
    let moving = false, h = 0;
    trays.forEach((t) => {
      const v = tval(t.tw, now);
      h += v;
      if (!tdone(t.tw, now)) moving = true;
      const cls = v > 0.5 ? "dot m" : "dot off";
      if (cls !== t.cls) { t.cls = cls; t.el.setAttribute("class", cls); }
    });
    const lz = Z0 + h * DZ, z = Math.min(ZG1 - 1, Math.max(ZG0 + 2, lz));
    if (!(Math.abs(lz - lastH) < 0.01)) {
      lastH = lz;
      put(liq, prism(P, front, lring, lin, ZG0 + 1, z));
      level.setAttribute("d", open(ringAt(P, run(disc(R), front), lz)));
    }
    return moving;
  }
  const B = register(stage, (_dt, now) => paint(now));
  bag.add(B.unregister);

  function hit([sx, sy]) {
    const ax = trays[0].at[0];
    if (Math.abs(sx - ax) > 75) return -1;
    let best = -1, bd = Infinity;
    trays.forEach((t) => { const d = Math.abs(t.at[1] - sy); if (d < bd) { bd = d; best = t.k; } });
    return bd < DZ * 1.6 ? best : -1;
  }
  let act = -2, lvl = REST;
  function choose(a) {
    if (a === act) return;
    act = a;
    const to = a < 0 ? REST : a, now = performance.now(), from = lvl;
    lvl = to;
    trays.forEach((t) => tset(t.tw, t.k <= to ? 1 : 0, now, Math.abs(t.k - from) * step));
    read.textContent = a < 0 ? "rest" : `${to + 1}/${N}`;
    B.wake();
  }
  choose(-1);
  paint(performance.now());
  bag.add(pointer(stage, { move: (p) => choose(hit(p)), leave: () => choose(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { step = v; }, destroy: bag.dispose };
}

hairline({
  name: "distillationcolumn",
  means: "A distillation column with a level gauge: point at a tray's height and the liquid rises or falls to it tray by tray.",
  rules: [1, 2, 5, 8],
  range: [40, 70, 110],
  tour: [[199, 240], [199, 156], [199, 90], null],
  mount,
});
