/**
 * Asset allocation: a round tray holding five wedge blocks, one per share of
 * an investment mix, each wedge as tall as its weight. The pointer picks a
 * wedge by its angle round the tray: it rises high, the wedges beside it
 * rise less, staggered round the ring. At rest the mix stands in uneven
 * steps, the largest share bright. The slider is the stagger.
 *
 * The pattern: one of many round a ring; the hit is the angle of the pointer
 * on a fixed plane through the wedges' resting tops.
 */
const {
  Cam, facing, fillet, fit, hull, poly, prism, proj, rrect, unproj, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SH = [32, 24, 18, 15, 11], H0 = [20, 14, 26, 10, 16], R = 44, GAP = 2.6, LIFT = 16, FAV = 0, N = SH.length;
const A0 = -Math.PI / 2;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.55);
  fit(C, [[-54, -54, -6], [54, 54, -6], [54, -54, -6], [-54, 54, -6], [-31, -31, 44], [31, -31, 44], [-31, 31, 44]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  // the tray: a round plate with a raised rim
  const tray = solid(g);
  put(tray, prism(P, front, rrect(-54, -54, 54, 54, 54, 16), rrect(-52, -52, 52, 52, 52, 16), -6, 0));
  mk("path", { class: "nf lo", d: poly(rrect(-49, -49, 49, 49, 49, 16).map((s) => P(s.u, s.v, 0))) }, tray.g);

  // the wedges: a fan of rounded slices, pushed apart along their bisectors
  let acc = A0;
  const wedges = SH.map((s, k) => {
    const a0 = acc, a1 = acc + (s / 100) * Math.PI * 2, mid = (a0 + a1) / 2;
    acc = a1;
    const ox = GAP * Math.cos(mid), oy = GAP * Math.sin(mid), n = Math.max(2, Math.ceil((a1 - a0) / 0.16));
    const pts = [[ox, oy]];
    for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pts.push([ox + R * Math.cos(a), oy + R * Math.sin(a)]); }
    const out = fillet(pts, pts.map((_, i) => (i === 0 ? 2.5 : i === 1 || i === n + 1 ? 3 : 0.01)), 4);
    const cx = out.reduce((t, p) => t + p[0], 0) / out.length, cy = out.reduce((t, p) => t + p[1], 0) / out.length;
    const f = 1 - 1.6 / Math.max(8, Math.hypot(ox - cx, oy - cy));
    const ins = out.map(([x, y]) => [cx + (x - cx) * f, cy + (y - cy) * f]);
    return { k, a0, a1, out, ins, cx, cy, z: tween(H0[k]), last: NaN };
  });
  wedges.slice().sort((a, b) => a.cx + a.cy - (b.cx + b.cy)).forEach((w) => { w.el = solid(g); });

  function draw(w, h) {
    if (h === w.last) return;
    w.last = h;
    const foot = w.out.map(([x, y]) => P(x, y, 0)), top = w.out.map(([x, y]) => P(x, y, h));
    w.el.sil.setAttribute("d", poly(hull(foot.concat(top))));
    w.el.cr.setAttribute("d", poly(w.ins.map(([x, y]) => P(x, y, h))));
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    wedges.forEach((w) => { draw(w, tval(w.z, now)); if (!tdone(w.z, now)) moving = true; });
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer's angle on a fixed plane through the resting tops
  function hit([sx, sy]) {
    const [x, y] = unproj(C, sx, sy, 16);
    if (Math.hypot(x, y) > R + 8) return -1;
    let a = Math.atan2(y, x);
    while (a < A0) a += Math.PI * 2;
    return wedges.findIndex((w) => a >= w.a0 && a < w.a1);
  }

  const ring = (i, j) => { const d = Math.abs(i - j); return Math.min(d, N - d); };
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    wedges.forEach((w, k) => {
      const d = a < 0 ? 9 : ring(k, a);
      const z = H0[k] + (d === 0 ? LIFT : d === 1 ? 5 : 0);
      tset(w.z, z, now, from < 0 ? 0 : ring(k, from) * stag);
      w.el.sil.classList.toggle("hi", k === (a < 0 ? FAV : a));
    });
    read.textContent = a < 0 ? "rest" : SH[a] + "%";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "assetallocation",
  means: "An investment mix as wedges on a round tray: the share under the pointer rises high, its neighbours rise a little after it.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[275, 151], [129, 124], [232, 117], null],
  mount,
});
