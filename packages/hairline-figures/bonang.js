/**
 * Bonang: ten kettle gongs in two rows of five, each resting on cords across
 * a low wooden rack, each a wide kettle with a raised boss. A padded mallet
 * hangs over the rack. The pointer picks the nearest kettle: the mallet
 * swings over it and comes down on its boss, the kettle sinks a little on its
 * cords and its neighbours shiver less the farther they are. At rest the
 * mallet is lifted over one kettle, which is bright. The slider is the reach
 * of the shiver, in kettle spacings.
 *
 * The pattern: a pick by nearest rest centre on the kettles' top plane, which
 * never moves; a spring per kettle and per mallet axis.
 */
const {
  Cam, circ, clamp, facing, fit, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const SP = 21, XS = [-42, -21, 0, 21, 42], YS = [-11, 11], RK = 8, FT = 10, KH = 5, BH = 3.2, FAV = 7;
const disc = (x, y, r, n = 32) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const falloff = (u) => (u <= 0 ? 1 : u <= 0.45 ? 1 - (u / 0.45) * 0.62 : u <= 1 ? 0.38 - ((u - 0.45) / 0.55) * 0.29 : 0.09);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let RAD = value * SP, over = null, count = 0, last = null;
  const C = Cam(45, 0.5, 2.4);
  fit(C, [[-56, -24, 0], [56, 24, 0], [56, -24, 0], [-56, 24, 0], [-28, -25, FT + 40], [56, -3, FT + 40]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // the rack: a base, the far rail, the cords, then the kettles far to near, the near rail last
  block(-56, -24, 56, 24, 3, 1.2, 0, 4);
  block(-56, -24, 56, -19, 1.6, 0.6, 4, FT);
  mk("path", { class: "nf lo", d: YS.map((y) => seg(P(-54, y - 4, FT), P(54, y - 4, FT)) + seg(P(-54, y + 4, FT), P(54, y + 4, FT))).join("") }, g);
  const kettles = [];
  YS.forEach((y, r) => XS.forEach((x, c) => kettles.push({ n: r * 5 + c, x, y, body: null, boss: null })));
  kettles.sort((p, q) => p.x + p.y - (q.x + q.y));
  for (const k of kettles) {
    k.grp = mk("g", {}, g);
    k.body = solid(k.grp);
    k.boss = solid(k.grp);
    k.sp = spring(0, { eps: 0.01 });
    k.drawn = NaN;
  }
  block(-56, 19, 56, 24, 1.6, 0.6, 4, FT);
  kettles.sort((p, q) => p.n - q.n);

  // the mallet: a handle and a padded head
  const stick = mk("path", { class: "nf sil" }, g), head = solid(g);
  const fav = kettles[FAV];
  const mx = spring(fav.x), my = spring(fav.y), mz = spring(FT + KH + BH + 3);
  let mdrawn = "";

  function drawKettle(k) {
    const d = clamp(k.sp.x, 0, 2);
    if (d === k.drawn) return;
    k.drawn = d;
    const z = FT - d;
    put(k.body, prism(P, front, disc(k.x, k.y, RK, 40), disc(k.x, k.y, RK - 1.3, 40), z, z + KH));
    put(k.boss, prism(P, front, disc(k.x, k.y, 2.8, 24), disc(k.x, k.y, 2, 24), z + KH, z + KH + BH));
  }
  function drawMallet() {
    const key = mx.x.toFixed(2) + my.x.toFixed(2) + mz.x.toFixed(2);
    if (key === mdrawn) return;
    mdrawn = key;
    const z = clamp(mz.x, FT + KH + BH - 2, FT + KH + BH + 10);
    put(head, prism(P, front, disc(mx.x, my.x, 3.6, 24), disc(mx.x, my.x, 2.6, 24), z, z + 4.2));
    stick.setAttribute("d", seg(P(mx.x, my.x, z + 4.2), P(mx.x + 14, my.x - 14, z + 22)));
  }

  const B = register(stage, (dt) => {
    let m = false;
    for (const k of kettles) { if (stepS(k.sp, dt)) m = true; drawKettle(k); }
    for (const s of [mx, my, mz]) if (stepS(s, dt)) m = true;
    drawMallet();
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let hit = null, bd = Infinity;
    if (over) for (const k of kettles) { const d = Math.hypot(over[0] - k.x, over[1] - k.y); if (d < bd) { bd = d; hit = k; } }
    if (hit && hit !== last) count++;
    last = hit;
    const tgt = hit || fav;
    mx.t = tgt.x; my.t = tgt.y; mz.t = hit ? FT + KH + BH - 1.4 : FT + KH + BH + 3;
    for (const k of kettles) {
      k.sp.t = hit ? (k === hit ? 1.4 : 0.6 * falloff(Math.hypot(k.x - hit.x, k.y - hit.y) / RAD)) : 0;
      k.body.sil.classList.toggle("hi", k === tgt);
    }
    read.textContent = hit ? "gong " + (hit.n + 1) + " ×" + count : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], FT + KH);
      over = Math.abs(x) < 56 && Math.abs(y) < 26 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { RAD = v * SP; if (over) retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "bonang",
  means: "A bonang of ten kettle gongs on a rack: the mallet comes down on the kettle nearest the pointer, and its neighbours shiver.",
  rules: [1, 2, 3, 5],
  range: [0.5, 1, 2],
  tour: [[147, 134], [217, 206], [253, 224], null],
  mount,
});
