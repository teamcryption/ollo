/**
 * Empty cart: a wire trolley so long unused that a cobweb has grown in its
 * corner, parked below a shop shelf with three goods on it. Along the shelf
 * the trolley rolls to the pointer and the goods up to it tip off and drop
 * in. At rest the trolley is empty, its cobweb bright. The slider is how far
 * the trolley rolls.
 *
 * The pattern: a discrete pick with a stagger; the hit is the nearest resting
 * good by screen x, which never moves.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, seg, tween, tset, tval, tdone, r2,
  disposer, mk, pointer, put, register, solid,
} = HL;

const S = 1.66, LB = 64, WB = 42, ZB = 22, ZT = 58, SH = 80, XS = [28, 56, 84], HS = [17, 24, 14], HALF = 7.5, SLOT = [13, 30, 47], PARK = 6;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let roll = value, pick = -1;
  const C = Cam(45, 0.5, S);
  fit(C, [[-18, -42, 0], [120, -42, -5], [-18, 52, -5], [120, 52, -5], [10, -42, SH + 14], [104, -42, SH + 14], [56, -27, SH + 24]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const path = (par, cls, d = "") => mk("path", { class: cls, d }, par);
  const box = (par, x0, y0, x1, y1, z0, z1, r = 1.5, b = 1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(par), prism(P, front, o, i, z0, z1)); };

  box(g, -18, -42, 120, 52, -5, 0, 6, 1.8);
  box(g, 8, -40, 106, -14, 0, SH, 2.5, 1.4);
  for (const z of [30, 56]) path(g, "nf lo", seg(P(11, -14, z), P(103, -14, z)) + seg(P(106, -37, z), P(106, -17, z)));

  const onShelf = mk("g", {}, g), back = mk("g", {}, g), inside = mk("g", {}, g), near = mk("g", {}, g);
  // the basket's corners: rim above, a smaller floor below
  const T = [[0, 0], [LB, 0], [LB, WB], [0, WB]].map(([x, y]) => [x, y, ZT]), F = [[5, 4], [LB - 9, 4], [LB - 9, WB - 4], [5, WB - 4]].map(([x, y]) => [x, y, ZB]);
  const on = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), pp = (p) => P(...p);
  const wheel = (par, x, y) => { for (const yy of [y - 1.6, y + 1.6]) path(par, "", poly(circ(5, 24).map((q) => P(x + q.u, yy, 5 + q.v)))); path(par, "nf lo", poly(circ(1.6, 14).map((q) => P(x + q.u, y + 1.6, 5 + q.v)))); };
  const pane = (a, b, par, cls) => path(par, cls, poly(fillet([pp(T[a]), pp(T[b]), pp(F[b]), pp(F[a])], [1.5, 1.5, 1.5, 1.5])));
  wheel(back, 3, 5); wheel(back, LB - 8, 5);
  path(back, "", poly(F.map((p) => P(p[0], p[1], 11))));
  pane(0, 1, back, ""); pane(3, 0, back, "");
  path(back, "", poly(F.map(pp)));
  // the push bar, on the far-left end
  path(back, "nf sil", seg(P(0, 2, ZT), P(-11, 2, ZT + 11)) + seg(P(0, WB - 2, ZT), P(-11, WB - 2, ZT + 11)));
  path(back, "sil", poly(hull([0, WB].flatMap((y) => circ(1.8, 14).map((q) => P(-11 + q.u, y, ZT + 12 + q.v))))));
  // the cobweb across the far corner: five threads and three sagging rounds
  const c0 = pp(T[0]), ends = [on(T[0], T[1], 0.46), [22, 1, ZT - 13], [3, 3, ZT - 24], [1, 19, ZT - 13], on(T[0], T[3], 0.6)].map(pp);
  const along = (e, t) => [lerp(c0[0], e[0], t), lerp(c0[1], e[1], t)];
  let web = ends.map((e) => seg(c0, e)).join("");
  for (const t of [0.34, 0.62, 0.9]) {
    const pts = [];
    ends.forEach((e, k) => {
      const a = along(e, t), b = ends[k + 1] && along(ends[k + 1], t);
      pts.push(a);
      if (b) pts.push(along([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], 0.86));
    });
    web += open(pts);
  }
  const cobweb = path(back, "nf", web);

  // the near sides: wire only, so what is inside shows
  let wires = open([on(T[3], F[3], 0.5), on(T[2], F[2], 0.5), on(T[1], F[1], 0.5)].map(pp));
  for (let k = 1; k < 8; k++) wires += seg(pp(on(T[3], T[2], k / 8)), pp(on(F[3], F[2], k / 8)));
  for (let k = 1; k < 5; k++) wires += seg(pp(on(T[2], T[1], k / 5)), pp(on(F[2], F[1], k / 5)));
  path(near, "nf lo", wires);
  pane(3, 2, near, "nf sil"); pane(2, 1, near, "nf sil");
  path(near, "nf", open([P(5, WB - 4, ZB), P(3, WB - 4, 10), P(LB - 8, WB - 4, 10), P(LB - 9, WB - 4, ZB)]) + seg(P(LB - 8, WB - 4, 10), P(LB - 8, 5, 10)));
  wheel(near, 3, WB - 4); wheel(near, LB - 8, WB - 4);

  const goods = XS.map((x, k) => ({ k, x, s: solid(onShelf), tw: tween(0), home: onShelf }));
  for (const b of goods) b.band = path(b.s.g, "nf lo");
  const at = tween(PARK), o0 = P(0, 0, 0);
  let last = "";
  function draw(now) {
    const dx = tval(at, now), ts = goods.map((b) => tval(b.tw, now)), key = [dx, ...ts].map((v) => v.toFixed(3)).join();
    if (key === last) return;
    last = key;
    const q = P(dx, 0, 0), tr = "translate(" + r2(q[0] - o0[0]) + " " + r2(q[1] - o0[1]) + ")";
    back.setAttribute("transform", tr); near.setAttribute("transform", tr);
    for (const b of goods) {
      const over = clamp(ts[b.k] / 0.5, 0, 1), fall = clamp((ts[b.k] - 0.4) / 0.6, 0, 1), h = HS[b.k];
      const x = lerp(b.x, dx + SLOT[b.k], over), y = lerp(-27, WB / 2, over), z = lerp(SH + 7 * Math.sin(Math.PI * over), ZB + 0.5, fall * fall);
      const [r, n] = rings(x - HALF, y - 9, x + HALF, y + 9, 1.4, 1);
      put(b.s, prism(P, front, r, n, z, z + h));
      b.band.setAttribute("d", open([P(x, y - 9, z + h), P(x, y + 9, z + h), P(x, y + 9, z + h - 5)]));
      const home = over > 0.45 ? inside : onShelf;
      if (home !== b.home) { b.home = home; for (const e of goods) if (e.home === home) home.append(e.s.g); }
    }
  }
  const B = register(stage, (_dt, now) => { draw(now); return !tdone(at, now) || goods.some((b) => !tdone(b.tw, now)); });
  bag.add(B.unregister);

  function retarget() {
    const now = performance.now();
    for (const b of goods) {
      tset(b.tw, b.k <= pick ? 1 : 0, now, pick < 0 ? 0 : Math.abs(pick - b.k) * 60);
      b.s.sil.classList.toggle("hi", b.k === pick);
    }
    cobweb.classList.toggle("hi", pick < 0); cobweb.classList.toggle("lo", pick >= 0);
    tset(at, pick < 0 ? PARK : (pick / 2) * roll, now, 0);
    read.textContent = pick < 0 ? "rest" : pick + 1 + (pick ? " items" : " item");
    B.wake();
  }
  const mids = XS.map((x) => P(x, 0, 0)[0]);
  bag.add(pointer(stage, {
    move: ([x]) => { const d = mids.map((m) => Math.abs(m - x)), m = Math.min(...d), k = m > 120 ? -1 : d.indexOf(m); if (k !== pick) { pick = k; retarget(); } },
    leave: () => { pick = -1; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw(performance.now()); retarget();
  return { set: (v) => { roll = v; if (pick >= 0) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "emptycart",
  means: "An empty cart with a cobweb in its corner: it rolls along the shelf to the pointer and the goods drop in.",
  rules: [1, 2, 5, 8],
  range: [24, 42, 52],
  tour: [[179, 203], [212, 220], [245, 236], null],
  mount,
});
