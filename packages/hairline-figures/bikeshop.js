/**
 * Bike shop: three bikes hung by the front wheel on swivel hooks along one
 * wall, spare wheels over a counter of helmets on the other, and a bike held
 * in a repair stand on the floor. The pointer swings the hung bikes out from
 * the wall, the nearest widest. At rest they hang nearly flat, one a little
 * out and bright. The slider is how far they may swing.
 *
 * The pattern: a falloff along a row, one spring each; picked by resting
 * screen x.
 */
const {
  Cam, circ, clamp, facing, fillet, fit, hull, lerp, open, poly, prism, proj, rings, ringAt, rrect, seg, unproj,
  spring, stepS, disposer, mk, pointer, put, register, solid,
} = HL;

/** The room's camera and its few builders: boxes, rounds, tubes, wheels, marks on a wall or a top. */
function kit(svg, S, W, D, H, T = 4) {
  const C = Cam(45, 0.5, S);
  fit(C, [[-T, D, -4], [W, -T, -4], [W, D, -4], [-T, -T, H], [-T, D, H], [W, -T, H]], 200, 164);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const line = (p, d, cls = "nf lo") => mk("path", { d, class: cls }, p);
  const path = (p, pts, cls) => line(p, open(pts.map((q) => P(...q))), cls);
  const box = (p, x0, y0, x1, y1, z0, z1, r = 1.4, b = 0.8) => {
    const s = solid(p), [a, i] = rings(x0, y0, x1, y1, r, b);
    put(s, prism(P, front, a, i, z0, z1));
    return s;
  };
  const disc = (x, y, r) => circ(r, 36).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
  const cyl = (p, x, y, r, z0, z1, b = 0.8) => {
    const s = solid(p);
    put(s, prism(P, front, disc(x, y, r), b ? disc(x, y, r - b) : null, z0, z1));
    return s;
  };
  const ball = (a, r) => { const c = P(...a); return circ(r * S, 16).map((q) => [c[0] + q.u, c[1] + q.v]); };
  const tube = (p, pts, r, cls = "sil") => line(p, poly(hull(pts.flatMap((a, k) => ball(a, r[k] ?? r)))), cls);
  const fy = (y, x0, z0, x1, z1, r = 0.8) => poly(rrect(x0, z0, x1, z1, r, 4).map((q) => P(q.u, y, q.v)));
  const fx = (x, y0, z0, y1, z1, r = 0.8) => poly(rrect(y0, z0, y1, z1, r, 4).map((q) => P(x, q.u, q.v)));
  // a circle standing in a wall's plane: "x" faces +x, "y" faces +y
  const loop = (ax, x, y, z, r) => circ(r, 40).map((q) => (ax === "x" ? P(x, y + q.u, z + q.v) : P(x + q.u, y, z + q.v)));
  // a tyre on its rim, its near face w in front of (x, y, z)
  const wheel = (p, ax, x, y, z, R, w, rim = 0.6) => {
    const n = ax === "x" ? [x + w, y, z] : [x, y + w, z];
    line(p, poly(hull(loop(ax, x, y, z, R).concat(loop(ax, ...n, R)))), "sil");
    line(p, poly(loop(ax, ...n, R - 0.9)));
    line(p, poly(loop(ax, ...n, R * rim)), "");
    return n;
  };
  // a profile pushed along y, convex
  const slabY = (p, pts, y0, y1, cls = "sil") => line(p, poly(hull(pts.flatMap(([x, z]) => [P(x, y0, z), P(x, y1, z)]))), cls);
  const shift = (el, dx, dy, dz) => { const a = P(0, 0, 0), b = P(dx, dy, dz); el.setAttribute("transform", `translate(${(b[0] - a[0]).toFixed(2)} ${(b[1] - a[1]).toFixed(2)})`); };
  // the slab, then the two back walls as one L
  box(g, -T, -T, W, D, -4, 0, 3, 1.4);
  const b = 0.9, i = T - b;
  put(solid(g), {
    sil: poly(fillet([P(-T, -T, H), P(W, -T, H), P(W, -T, 0), P(W, 0, 0), P(0, 0, 0), P(0, D, 0), P(-T, D, 0), P(-T, D, H)], Array(8).fill(2.4), 3)),
    crease: open([P(W - b, b - T, H), P(W - b, i - T, H), P(i - T, i - T, H), P(i - T, D - b, H), P(b - T, D - b, H)]) + seg(P(0, 0, 0), P(0, 0, H - 2)),
  });
  return { C, P, front, g, line, path, box, cyl, tube, fy, fx, loop, wheel, slabY, shift };
}

const HOOKS = [39, 73, 107], REST = [12, 24, 10], FAV = 1, FULL = 66;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const { C, P, g, line, path, box, tube, fx, loop } = kit(svg, 1.78, 114, 102, 84);
  let reach = value;

  // one bike: at(u, w, t) is the world point u along it, w over the hubs, t across it
  const bike = (p) => {
    const part = (cls) => line(p, "", cls), far = part("sil"), wheels = [0, 1].map(() => [part("sil"), part("nf lo")]);
    const tubes = Array.from({ length: 8 }, () => part("sil")), crank = part(""), saddle = part("sil"), bar = part("sil"), near = part("sil");
    return { hi: [...tubes, saddle, bar, near, far, ...wheels.map((w) => w[0])], draw: (at) => {
      const Q = (u, w, t = 0) => P(...at(u, w, t)), cap = (pts, r) => poly(hull(pts.flatMap((q, i) => { const c = Q(...q), e = (r[i] ?? r) * C.S; return circ(e, 12).map((o) => [c[0] + o.u, c[1] + o.v]); })));
      const rim = (x, r) => circ(r, 40).map((q) => Q(x + q.u, q.v));
      wheels.forEach(([w, s], k) => {
        const x = k * 34;
        w.setAttribute("d", poly(rim(x, 10.6)) + poly(rim(x, 9).reverse()));
        s.setAttribute("d", Array.from({ length: 6 }, (_, i) => { const a = i * Math.PI / 6 + k * 0.2; return seg(Q(x - 9 * Math.cos(a), -9 * Math.sin(a)), Q(x + 9 * Math.cos(a), 9 * Math.sin(a))); }).join(""));
      });
      const rear = [0, 0], bb = [13, -1], seat = [9, 15], top = [28, 16], low = [29, 12], hub = [34, 0];
      [[rear, bb], [rear, seat], [bb, [8.4, 18]], [bb, low], [seat, top], [low, hub], [[27.4, 19], low], [rear, rear]].forEach((q, i) => tubes[i].setAttribute("d", cap(q, 0.75)));
      crank.setAttribute("d", poly(circ(3, 24).map((q) => Q(13 + q.u, -1 + q.v, 0.6))));
      saddle.setAttribute("d", cap([[4.6, 19.2], [12, 18.8]], [1.7, 0.9]));
      bar.setAttribute("d", cap([[28.6, 19.4, -7], [28.6, 19.4, 7]], 0.8));
      far.setAttribute("d", cap([[28.6, 19.4, -7], [32, 18, -7]], 0.9)); near.setAttribute("d", cap([[28.6, 19.4, 7], [32, 18, 7]], 0.9));
    } };
  };

  // spare wheels on the other wall, over the counter
  for (const [k, y] of [26, 52, 78].entries()) {
    const z = 60 - (k % 2) * 4;
    line(g, poly(loop("x", 1, y, z, 11.4)) + poly(loop("x", 1, y, z, 9.6).reverse()), "sil");
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6 + k * 0.25, c = 9.6 * Math.cos(a), s = 9.6 * Math.sin(a); path(g, [[1, y - c, z - s], [1, y + c, z + s]]); }
    line(g, poly(loop("x", 1, y, z, 1.8)), "");
  }
  box(g, 2, 30, 18, 94, 0, 22, 1.6);
  for (const y of [51, 73]) path(g, [[18, y, 2], [18, y, 20]]);
  box(g, 0, 28, 20, 96, 22, 25, 1.6, 1);
  // helmets on the counter
  for (const y of [40, 58]) {
    line(g, poly(hull(circ(6, 32).map((q) => P(10 + q.u * 0.85, y + q.v, 25)).concat(circ(5.4, 32).map((q) => P(10 + q.u * 0.8, y + q.v * 0.9, 29)), circ(2.6, 24).map((q) => P(10 + q.u * 0.8, y + q.v, 32.4))))), "sil");
    for (const u of [-2.6, 0, 2.6]) path(g, [[10 + u, y - 3, 31.6], [10 + u * 1.2, y + 3.4, 30.8]]);
  }
  box(g, 5, 74, 8, 90, 25, 26, 0.6, 0.4); box(g, 5.4, 75, 7.6, 89, 26, 36, 0.8, 0.5);

  // the hooks' rail and the three hung bikes
  box(g, 18, 0, 112, 2, 73, 77, 0.8, 0.5);
  const hung = HOOKS.map((x, k) => {
    const p = mk("g", {}, g), hook = line(p, "", "sil");
    return { x, hook, b: bike(p), a: spring(REST[k]), sx: P(x - 13, 5, 44)[0], last: NaN };
  });
  hung[FAV].b.hi.slice(-2).forEach((e) => e.classList.add("hi"));

  // the repair stand: feet, post, clamp, and the bike it holds
  for (const [x, y] of [[50, 62], [74, 62], [62, 84]]) tube(g, [[62, 70, 2], [x, y, 1]], 1.1);
  tube(g, [[62, 70, 2], [62, 70, 45]], 1.4);
  const held = bike(mk("g", {}, g));
  held.draw((u, w, t) => [52 + u, 77 + t, 21 + w]);
  tube(g, [[62, 70, 43], [61, 77, 38]], 1.5);
  box(g, 84, 84, 104, 95, 0, 8, 1.4); tube(g, [[89, 89.5, 11], [99, 89.5, 11]], 0.8);

  const B = register(stage, (dt) => {
    let m = false;
    for (const h of hung) {
      if (stepS(h.a, dt)) m = true;
      if (h.a.x === h.last) continue;
      const a = (h.last = h.a.x) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      // stood on its tail: along the bike is up, over the hubs is out from the hook
      h.b.draw((u, w, t) => { const o = w + 11.4; return [h.x - o * c + t * s, 3 + o * s + t * c, 27 + u]; });
      const arm = [[h.x, 2, 74], [h.x - 11.4 * c, 3 + 11.4 * s, 72]].flatMap((q) => { const o = P(...q); return circ(1.9, 12).map((e) => [o[0] + e.u, o[1] + e.v]); });
      h.hook.setAttribute("d", poly(hull(arm)));
    }
    return m;
  });
  bag.add(B.unregister);
  function aim(p) {
    let act = FAV;
    if (p) hung.forEach((h, k) => { if (Math.abs(p[0] - h.sx) < Math.abs(p[0] - hung[act].sx)) act = k; });
    hung.forEach((h, k) => {
      h.a.t = p ? FULL * reach * clamp(1 - Math.abs(k - act) * 0.28, 0.2, 1) : REST[k];
      h.b.hi.slice(-2).forEach((e) => e.classList.toggle("hi", k === act));
    });
    read.textContent = p ? Math.round(hung[act].a.t) + "°" : "rest";
    B.wake();
  }
  aim(null);
  bag.add(pointer(stage, { move: aim, leave: () => aim(null) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { reach = v; }, destroy: bag.dispose };
}

hairline({
  name: "bikeshop",
  means: "A bike shop: the bikes hung along the wall swing out on their hooks toward the pointer, the nearest one widest.",
  rules: [1, 3, 5, 8],
  range: [0.5, 0.9, 1],
  tour: [[200, 120], [245, 135], [285, 160], null],
  mount,
});
