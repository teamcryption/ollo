/**
 * Smart building: a six-storey glass tower with a sensor node on each floor's
 * faces and plant and a mast on its roof, wired across the plaza to a control
 * desk with two screens. The pointer picks a floor by height: the tower opens
 * there, the floors above lifting clear, and that floor's sensors light, the
 * neighbours' dimmer. At rest it is opened a little at one floor, bright.
 *
 * The pattern: one of a stack, an exploded view; the hit is the nearest
 * floor's resting middle on screen.
 */
const {
  Cam, clamp, facing, fit, open, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, place, pointer, put, register, solid,
} = HL;

const W = 36, N = 6, FH = 10, GAP = 6, FAV = 2, COUNT = [6, 8, 5, 9, 7, 4];

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 2.05);
  fit(C, [[-8, -8, -3], [W + 8, 70, -3], [W + 8, -8, -3], [-8, 70, -3], [W / 2, W / 2, N * FH + GAP + 14]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const boxIn = (s, x0, y0, x1, y1, z0, z1, r = 0.8, b = 0.8) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const box = (par, ...a) => boxIn(solid(par), ...a);

  box(g, -8, -8, W + 8, 70, -3, 0, 6, 1.6);
  // the cable across the plaza, then the desk and its screens
  mk("path", { class: "nf dash", d: open([P(18, 54, 0), P(18, 44, 0), P(W / 2, W + 1, 0)]) }, g);
  box(g, 4, 54, 32, 63, 0, 8, 1.2, 0.8);
  box(g, 8, 56, 17, 57.4, 8, 16, 0.4, 0.4);
  box(g, 19, 56, 28, 57.4, 8, 16, 0.4, 0.4);

  const floors = [];
  for (let k = 0; k < N; k++) {
    const par = mk("g", {}, g), f = { k, s: solid(par), m: mk("path", { class: "nf lo" }, par), tw: tween(0), last: NaN, dots: [] };
    if (k === N - 1) { f.plant = solid(par); f.mast = solid(par); }
    for (let i = 0; i < 3; i++) f.dots.push(mk("circle", { class: "dot off", r: 1.7 }, par));
    floors.push(f);
  }
  function draw(f, o) {
    if (o === f.last) return;
    f.last = o;
    const z0 = f.k * FH + o, z1 = z0 + FH - 0.8;
    boxIn(f.s, 0, 0, W, W, z0, z1, 1.6, 1);
    const d = [];
    for (let u = 6; u < W; u += 6) { d.push(seg(P(u, W, z0 + 1), P(u, W, z1 - 1))); d.push(seg(P(W, u, z0 + 1), P(W, u, z1 - 1))); }
    f.m.setAttribute("d", d.join(""));
    const zm = (z0 + z1) / 2;
    place(f.dots[0], P(9, W, zm)); place(f.dots[1], P(27, W, zm)); place(f.dots[2], P(W, 18, zm));
    if (f.plant) { boxIn(f.plant, 8, 8, 22, 20, z1, z1 + 5, 1.4, 0.8); boxIn(f.mast, 26.5, 9, 28.5, 11, z1, z1 + 14, 0.5, 0.4); }
  }

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const f of floors) { draw(f, tval(f.tw, now)); if (!tdone(f.tw, now)) m = true; }
    return m;
  });
  bag.add(B.unregister);

  const xa = P(0, W, 0)[0] - 6, xb = P(W, 0, 0)[0] + 6;
  function hit([sx, sy]) {
    if (sx < xa || sx > xb) return -1;
    let best = -1, bd = 14;
    floors.forEach((f) => { const d = Math.abs(sy - P(W / 2, W, f.k * FH + FH / 2)[1]); if (d < bd) { bd = d; best = f.k; } });
    return best;
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = a >= 0 ? a : act, c = a < 0 ? FAV : a, gap = a < 0 ? 2.4 : GAP;
    act = a;
    floors.forEach((f) => {
      const o = f.k < c ? 0 : f.k === c ? gap / 2 : gap;
      tset(f.tw, o, now, from < 0 ? 0 : Math.abs(f.k - from) * stag);
      f.s.sil.classList.toggle("hi", f.k === c);
      const cls = a < 0 ? (f.k === c ? "dot m" : "dot off") : f.k === c ? "dot" : Math.abs(f.k - c) === 1 ? "dot m" : "dot off";
      f.dots.forEach((d) => d.setAttribute("class", cls));
    });
    read.textContent = a < 0 ? "rest" : COUNT[a] + " sensors";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = clamp(v, 0, 90); }, destroy: bag.dispose };
}

hairline({
  name: "smartbuilding",
  means: "A glass tower wired to a control desk: the tower opens at the floor under the pointer and that floor's sensors light.",
  rules: [1, 2, 5, 6],
  range: [0, 45, 90],
  tour: [[193, 116], [193, 157], [193, 208], null],
  mount,
});
