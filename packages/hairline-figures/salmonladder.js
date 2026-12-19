/**
 * Salmon ladder: two tall uprights on splayed feet, joined by a top beam,
 * each faced with a column of hooks, and a bar resting across one pair of
 * hooks. The pointer picks a rung by its height: the bar jumps up (or drops)
 * to that pair of hooks, and those hooks are bright. At rest the bar sits on
 * the third rung, bright. The slider is how high the rungs reach.
 *
 * The pattern: one of many in a single column, picked from the hooks' rest
 * positions on screen, which never move.
 */
const {
  Cam, circ, facing, fit, hull, poly, prism, proj, rings, tset, tval, tdone, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 70, H = 112, N = 8, Z0 = 20, DZ = 11, FAV = 2, BR = 1.9, BY = 6.4;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-10, -14, 0], [W + 10, 14, 0], [-10, BY, H + 6], [W + 10, BY, H + 6]], 200, 166);
  const P = proj(C), front = facing(C), S = C.S;
  const g = mk("g", {}, svg);
  for (const x of [0, W]) { const [r, i] = rings(x - 3.5, -15, x + 3.5, 15, 3, 1); put(solid(g), prism(P, front, r, i, 0, 4)); }
  for (const x of [0, W]) { const [r, i] = rings(x - 3, -3, x + 3, 3, 1.6, 0.8); put(solid(g), prism(P, front, r, i, 4, H)); }
  { const [r, i] = rings(-4, -3.5, W + 4, 3.5, 2, 1); put(solid(g), prism(P, front, r, i, H, H + 6)); }
  const rungs = [];
  for (let k = 0; k < N; k++) {
    const z = Z0 + k * DZ, hs = [];
    for (const x of [0, W]) {
      const [r, i] = rings(x - 2.2, 2.6, x + 2.2, 9, 1, 0.6), s = solid(g);
      put(s, prism(P, front, r, i, z - 3, z));
      hs.push(s);
    }
    rungs.push({ k, z, hs, sy: P(W / 2, BY, z)[1], sx: P(W / 2, BY, z)[0] });
  }
  const bar = mk("path", { class: "sil" }, g), collar = mk("path", { class: "nf lo" }, g);
  const bz = tween(rungs[FAV].z + BR);
  let last = NaN, top = N - 1;
  const ring = (c, r) => { const o = []; for (let i = 0; i < 24; i++) { const t = (i / 24) * Math.PI * 2; o.push([c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)]); } return o; };

  function draw(z) {
    if (z === last) return;
    last = z;
    bar.setAttribute("d", poly(hull(ring(P(-9, BY, z), BR * S).concat(ring(P(W + 9, BY, z), BR * S)))));
    let d = "";
    for (const x of [-4.5, 4.5, W - 4.5, W + 4.5]) d += poly(circ(BR + 0.7, 16).map((q) => P(x, BY + q.u, z + q.v)));
    collar.setAttribute("d", d);
  }

  const B = register(stage, (_dt, now) => { draw(tval(bz, now)); return !tdone(bz, now); });
  bag.add(B.unregister);

  let act = -2;
  function setActive(a) {
    if (a === act) return;
    act = a;
    tset(bz, rungs[a < 0 ? FAV : a].z + BR, performance.now(), 0);
    bar.classList.toggle("hi", a < 0);
    for (const r of rungs) for (const s of r.hs) s.sil.classList.toggle("hi", r.k === a);
    read.textContent = a < 0 ? "rest" : "rung " + (a + 1);
    B.wake();
  }
  function hit([sx, sy]) {
    let best = -1, bd = Infinity;
    for (const r of rungs) { if (r.k > top) continue; const d = Math.abs(r.sy - sy); if (d < bd) { bd = d; best = r.k; } }
    return bd < DZ * S && Math.abs(sx - rungs[best].sx) < W * S * 0.55 ? best : -1;
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { top = Math.round(v) - 1; }, destroy: bag.dispose };
}

hairline({
  name: "salmonladder",
  means: "A salmon ladder: the bar jumps up, or drops, to the pair of hooks nearest the pointer.",
  rules: [1, 3, 5, 8],
  range: [4, 8, 8],
  tour: [[200, 115], [200, 205], [200, 160], null],
  mount,
});
