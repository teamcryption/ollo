/**
 * Scrum machine: a rugby training sled, two long skids under a crossbeam and
 * a weight deck, with a row of four padded blocks out front on sprung arms.
 * The pointer is where the pack drives: the pad under it is pushed back
 * hardest and its neighbours less, the push spreading out from it. At rest
 * the pads stand a little uneven, the second one bright. The slider is how
 * hard the pack drives (the depth of the push).
 *
 * The pattern: a discrete choice (toaster's tween, staggered by distance);
 * the hit is the nearest pad's rest centre by screen x, never the pad drawn.
 */
const {
  Cam, clamp, circ, fit, facing, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const NP = 4, YS = [-27, -9, 9, 27], XP = 10, PUSH = 9, FALL = [1, 0.45, 0.2, 0.1];
const REST = [1.5, 0.4, 2.6, 1], FAV = 1;
const disc = (x, y, r, n = 28) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.5);
  fit(C, [[-48, -40, 0], [26, -40, 0], [-48, 40, 0], [26, 40, 0], [XP + 10, -36, 34], [XP + 10, 36, 34], [-14, -40, 30], [-14, 40, 30]], 200, 170);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 2, b = 0.9) => { const [o, i] = rings(x0, y0, x1, y1, r, b); return prism(P, front, o, i, z0, z1); };
  put(solid(g), box(-48, -39, 24, -33, 0, 4));
  put(solid(g), box(-46, -30, -22, 30, 4, 8, 3, 1));
  for (const y of [-14, 14]) for (let k = 0; k < 3; k++) put(solid(g), prism(P, front, disc(-34, y, 8 - k), disc(-34, y, 6.8 - k), 8 + k * 3, 11 + k * 3));
  put(solid(g), box(-16, -38, -8, 38, 4, 28));
  const pads = YS.map((y, k) => {
    const grp = mk("g", {}, g);
    return { k, y, arm: mk("path", { class: "nf sil" }, grp), pad: solid(grp), tw: tween(REST[k]), last: NaN };
  });
  put(solid(g), box(-48, 33, 24, 39, 0, 4));
  let depth = PUSH * value, act = -1;

  function draw(p, v) {
    if (Math.abs(v - p.last) < 0.01) return;
    p.last = v;
    const x = XP - v;
    put(p.pad, box(x, p.y - 7.5, x + 9, p.y + 7.5, 11, 34, 3, 1.2));
    p.arm.setAttribute("d", seg(P(-8, p.y - 3, 17), P(x, p.y - 3, 17)) + seg(P(-8, p.y + 3, 26), P(x, p.y + 3, 26)));
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const p of pads) { draw(p, tval(p.tw, now)); if (!tdone(p.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const sx = YS.map((y) => P(XP + 4.5, y, 22)[0]);
  const top = Math.min(...YS.map((y) => P(XP, y, 40)[1])), bot = Math.max(...YS.map((y) => P(XP + 9, y, 0)[1])) + 30;
  function choose(a) {
    act = a;
    const now = performance.now();
    pads.forEach((p) => {
      const to = a < 0 ? REST[p.k] : clamp(depth * FALL[Math.abs(p.k - a)], 0, 16);
      tset(p.tw, to, now, a < 0 ? 0 : Math.abs(p.k - a) * 45);
      p.pad.sil.classList.toggle("hi", a < 0 ? p.k === FAV : p.k === a);
    });
    read.textContent = a < 0 ? "rest" : `${Math.round(depth * 45)} kg`;
    B.wake();
  }
  function move(p) {
    let a = -1;
    if (p && p[1] > top && p[1] < bot && p[0] > Math.min(...sx) - 30 && p[0] < Math.max(...sx) + 30) {
      let bd = Infinity;
      sx.forEach((x, k) => { const d = Math.abs(p[0] - x); if (d < bd) { bd = d; a = k; } });
    }
    if (a !== act) choose(a);
  }
  bag.add(pointer(stage, { move, leave: () => move(null) }));
  bag.add(() => svg.replaceChildren());
  choose(-1);
  return {
    set: (v) => { depth = PUSH * v; if (act >= 0) { const a = act; act = -2; choose(a); } },
    destroy: bag.dispose,
  };
}

hairline({
  name: "scrummachine",
  means: "A rugby scrum machine: the pad under the pointer is driven back hardest, its neighbours less, on sprung arms.",
  rules: [1, 2, 3, 4, 5, 8],
  range: [0.5, 1, 1.4],
  tour: [[228, 144], [292, 112], [196, 160], null],
  mount,
});
