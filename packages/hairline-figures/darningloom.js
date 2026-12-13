/**
 * Darning loom: a rounded base plate with a hook bar across its back, a row
 * of twelve little hooks standing on it, warp threads running from each hook
 * to a pin bar at the front, and a woven patch growing from the front edge.
 * The pointer over the plate sets how far the patch has grown, row by row:
 * each new row flips the hooks, staggered out from the hook nearest the
 * pointer, and the newest row of weft is bright. At rest seven rows are
 * woven. The slider is the stagger.
 *
 * The pattern: rows picked on a fixed plane (the plate's top); hooks flip on
 * the discrete clock, staggered by distance.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, tdone, tset, tval, tween, unproj,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 12, HX0 = 11, HS = 7.1, TOP = 6, BY = 9, FY = 66, ROW = 3.6, MAXR = 13, REST = 7, X1 = 100, Y1 = 76;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.2);
  fit(C, [[0, 0, 0], [X1, Y1, 0], [X1, 0, 0], [0, Y1, 0], [0, BY, 24], [X1, BY, 24]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);

  const [pr, pi] = rings(0, 0, X1, Y1, 9, 2);
  put(solid(g), prism(P, front, pr, pi, 0, TOP));
  { const [r, i] = rings(5, BY - 4, X1 - 5, BY + 4, 2.5, 1); put(solid(g), prism(P, front, r, i, TOP, TOP + 5)); }

  // warp: from each hook's foot to the front pin bar, sloping down
  const wz = (y) => TOP + 5 - ((y - BY) / (FY - BY)) * 2.2;
  const hx = (k) => HX0 + k * HS;
  let warp = "";
  for (let k = 0; k < N; k++) warp += open([P(hx(k), BY, TOP + 5), P(hx(k), FY, wz(FY))]);
  mk("path", { class: "nf lo", d: warp }, g);
  const weft = mk("path", { class: "nf" }, g), newest = mk("path", { class: "nf sil hi" }, g);
  { const [r, i] = rings(5, FY - 1, X1 - 5, FY + 5, 2.5, 1); put(solid(g), prism(P, front, r, i, TOP, TOP + 4)); }

  // hooks: a stem and a curl in the y–z plane, tipped about the bar by their angle
  const hooks = [];
  for (let k = 0; k < N; k++) hooks.push({ k, el: mk("path", { class: "nf sil" }, g), a: tween(0), last: NaN });
  const SHAPE = [[0, 0], [0, 9], [-1.2, 11.5], [-3.6, 11.8], [-4.4, 10]];
  function drawHook(h, t) {
    if (t === h.last) return;
    h.last = t;
    const a = (t - 0.5) * 0.6, m = 2 * t - 1, c = Math.cos(a), s = Math.sin(a), x = hx(h.k);
    h.el.setAttribute("d", open(SHAPE.map(([u, v]) => P(x, BY + u * m * c + v * s, TOP + 5 + v * c - u * m * s))));
  }

  let rows = -1;
  function drawRows(n) {
    if (n === rows) return;
    rows = n;
    let d = "", top = "";
    for (let r = 0; r < n; r++) {
      const y = FY - 3 - r * ROW, pts = [];
      for (let k = 0; k <= N - 1; k++) pts.push(P(hx(k) - (k === 0 ? 2 : 0), y, wz(y) + ((k + r) % 2 ? 0.7 : -0.5)));
      pts.push(P(hx(N - 1) + 2, y, wz(y)));
      if (r === n - 1) top = open(pts); else d += open(pts);
    }
    weft.setAttribute("d", d);
    newest.setAttribute("d", top);
  }

  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const h of hooks) { drawHook(h, tval(h.a, now)); if (!tdone(h.a, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  // the hit: the pointer on the plate's top plane, which never moves
  function hit([px, py]) {
    const [x, y] = unproj(C, px, py, TOP);
    if (x < -4 || x > X1 + 4 || y < BY + 4 || y > Y1 + 4) return null;
    return { n: clamp(Math.round((FY - y) / ROW), 1, MAXR), a: clamp(Math.round((x - HX0) / HS), 0, N - 1) };
  }

  let cur = -2;
  function set(h) {
    const n = h ? h.n : REST, a = h ? h.a : 5;
    const key = h ? n : -1;
    if (key === cur) return;
    cur = key;
    const now = performance.now();
    hooks.forEach((hk, k) => tset(hk.a, (k + n) % 2 ? 1 : 0, now, Math.abs(k - a) * stag));
    drawRows(n);
    read.textContent = h ? String(n).padStart(2, "0") + " rows" : "rest";
    B.wake();
  }
  set(null);
  bag.add(pointer(stage, { move: (p) => set(hit(p)), leave: () => set(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "darningloom",
  means: "A darning loom: the woven patch grows to the row under the pointer, and the hooks flip in turn from the nearest one.",
  rules: [1, 2, 5, 8],
  range: [0, 40, 80],
  tour: [[214, 230], [228, 175], [180, 140], null],
  mount,
});
