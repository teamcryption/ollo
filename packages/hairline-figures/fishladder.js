/**
 * Fish ladder: five stepped concrete pools climbing a bank, each lower than
 * the last, on a base slab. The pointer picks a pool along the ladder: water
 * spreads to fill it and spills over each weir in between, pool by pool,
 * staggered out from the one chosen; pools beyond it drain to puddles. At
 * rest the top two pools hold water, the second bright. The slider is the
 * stagger.
 *
 * The pattern: one of many in a single row (riffle); the hit is the nearest
 * pool's rest centre by screen x.
 */
const {
  Cam, fit, facing, poly, prism, proj, rings, ringAt, rrect, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 5, L = 22, Y1 = 34, H0 = 46, DH = 8, FAV = 1, REST = [1, 1, 0.5, 0.15, 0.15];
const H = (i) => H0 - i * DH, X0 = (i) => i * L;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-6, -6, -4], [N * L + 6, Y1 + 6, -4], [N * L + 6, -6, -4], [-6, Y1 + 6, -4], [0, 0, H0], [L, Y1, H0]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  put(solid(g), prism(P, front, ...rings(-6, -6, N * L + 6, Y1 + 6, 6, 2), -4, 0));
  const pools = [];
  for (let i = 0; i < N; i++) {
    const x0 = X0(i), x1 = x0 + L, h = H(i);
    put(solid(g), prism(P, front, ...rings(x0, 0, x1, Y1, 3, 1.4), 0, h));
    const spill = i > 0 ? mk("path", { class: "nf" }, g) : null;
    const water = mk("path", { class: "nf lo" }, g);
    pools.push({ i, x0, x1, h, spill, water, w: tween(REST[i]), last: NaN });
  }

  function draw(p, w) {
    if (w === p.last) return;
    p.last = w;
    const ins = 2.6 + (1 - w) * 6.5;
    p.water.setAttribute("d", poly(ringAt(P, rrect(p.x0 + ins, ins, p.x1 - ins, Y1 - ins, 2, 6), p.h)));
    if (!p.spill) return;
    const hp = H(p.i - 1), d = [];
    for (const y of [9, 14, 19, 24]) {
      const z = hp - (hp - p.h) * w;
      d.push(seg(P(p.x0 - 0.4, y, hp), P(p.x0 + 0.6 + 2.2 * w, y, z)));
    }
    p.spill.setAttribute("d", w > 0.6 ? d.join(" ") : "");
  }
  const B = register(stage, (_dt, now) => {
    let moving = false;
    for (const p of pools) { draw(p, tval(p.w, now)); if (!tdone(p.w, now)) moving = true; }
    return moving;
  });
  bag.add(B.unregister);

  const mids = pools.map((p) => P((p.x0 + p.x1) / 2, Y1 / 2, p.h));
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    mids.forEach((m, k) => { const dd = Math.abs(m[0] - sx); if (dd < bd) { bd = dd; best = k; } });
    return bd < 30 && Math.abs(mids[best][1] - sy) < 70 ? best : -1;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act;
    act = a;
    pools.forEach((p, k) => {
      tset(p.w, a < 0 ? REST[k] : k <= a ? 1 : 0.15, now, from < 0 ? 0 : Math.abs(k - from) * stag);
      p.water.setAttribute("class", k === (a < 0 ? FAV : a) ? "nf hi" : "nf lo");
    });
    read.textContent = a < 0 ? "rest" : "step " + (a + 1);
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "fishladder",
  means: "Five stepped pools of a fish ladder: water spills down weir by weir to fill the pool under the pointer.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[150, 120], [200, 160], [250, 190], null],
  mount,
});
