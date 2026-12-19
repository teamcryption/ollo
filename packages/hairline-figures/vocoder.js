/**
 * Vocoder: a console of band faders, ten slots across its deck with a cap in
 * each, a raised back panel carrying three knobs and two jacks. The pointer
 * raises the bands: the faders near it slide back to the pointer's level,
 * each on its own spring, falling off with distance; the one under it is
 * bright. At rest the caps draw a two-formant curve. The slider is the reach.
 *
 * The pattern: a continuous field along one row (terrain), read on the deck's
 * plane, which never moves; caps repaint back to front as they slide.
 */
const {
  Cam, circ, clamp, facing, fit, lerp, poly, prism, proj, rings, ringAt, rrect, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const N = 10, ST = 11, X0 = 9, X1 = X0 * 2 + (N - 1) * ST, D = 62, DK = 10, Y0 = 8, Y1 = 54, FAV = 2;
const disc = (x, y, r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));
const rest = (i) => clamp(0.18 + 0.62 * Math.exp(-(((i - 2.2) / 1.5) ** 2)) + 0.45 * Math.exp(-(((i - 7) / 1.2) ** 2)), 0, 1);
const falloff = (u) => (u <= 0 ? 1 : u <= 0.45 ? 1 - (u / 0.45) * 0.62 : u <= 1 ? 0.38 - ((u - 0.45) / 0.55) * 0.29 : 0.09);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let reach = value * ST, over = null;
  const C = Cam(45, 0.5, 1.9);
  fit(C, [[0, -16, 0], [X1, D, 0], [X1, -16, 0], [0, D, 0], [0, -16, 26], [X1, -16, 26]], 200, 168);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, r, b, z0, z1, parent = g) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(parent); put(s, prism(P, front, o, i, z0, z1)); return s; };

  // the back panel with its knobs and jacks, then the deck and its slots
  const panel = block(0, -16, X1, 0, 3, 1.4, 0, 22);
  mk("path", { class: "nf lo", d: poly(Array.from({ length: 24 }, (_, k) => P(X1 - 22 + 3.2 * Math.cos(k * 0.2618), 0, 11 + 3.2 * Math.sin(k * 0.2618)))) + poly(Array.from({ length: 24 }, (_, k) => P(X1 - 10 + 3.2 * Math.cos(k * 0.2618), 0, 11 + 3.2 * Math.sin(k * 0.2618)))) }, panel.g);
  for (const kx of [14, 28, 42]) put(solid(g), prism(P, front, disc(kx, -8, 3.4), disc(kx, -8, 2.3), 22, 25.5));
  block(0, 0.5, X1, D, 4, 1.6, 0, DK);
  let slots = "";
  const bands = [];
  for (let i = 0; i < N; i++) {
    const x = X0 + i * ST;
    slots += poly(ringAt(P, rrect(x - 1, Y0 - 1, x + 1, Y1 + 1, 1, 3), DK));
    bands.push({ i, x, rest: rest(i), sp: spring(rest(i), { eps: 0.002 }), drawn: NaN });
  }
  mk("path", { class: "nf lo", d: slots }, g);
  const caps = mk("g", {}, g);
  for (const b of bands) b.el = solid(caps);

  const yOf = (lv) => Y1 - lv * (Y1 - Y0);
  let order = "";
  const B = register(stage, (dt) => {
    let m = false;
    for (const b of bands) {
      if (stepS(b.sp, dt)) m = true;
      const lv = clamp(b.sp.x, 0, 1);
      if (lv === b.drawn) continue;
      b.drawn = lv;
      const y = yOf(lv), [o, i] = rings(b.x - 3.6, y - 2.6, b.x + 3.6, y + 2.6, 1.4, 0.8);
      put(b.el, prism(P, front, o, i, DK, DK + 3.6));
    }
    const sorted = bands.slice().sort((a, c) => a.x + yOf(a.drawn) - (c.x + yOf(c.drawn)));
    const key = sorted.map((b) => b.i).join();
    if (key !== order) { order = key; for (const b of sorted) caps.appendChild(b.el.g); }
    return m;
  });
  bag.add(B.unregister);

  function retarget() {
    let hit = -1;
    if (over) hit = clamp(Math.round((over[0] - X0) / ST), 0, N - 1);
    const lv = over ? clamp((Y1 - over[1]) / (Y1 - Y0), 0, 1) : 0;
    for (const b of bands) {
      b.sp.t = over ? lerp(b.rest, lv, falloff(Math.abs(b.x - over[0]) / reach)) : b.rest;
      b.el.sil.classList.toggle("hi", b.i === (over ? hit : FAV));
    }
    read.textContent = over ? "b" + (hit + 1) + " " + Math.round(lv * 100) + "%" : "rest";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], DK);
      over = x > -4 && x < X1 + 4 && y > -10 && y < D + 6 ? [x, y] : null;
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return { set: (v) => { reach = v * ST; retarget(); }, destroy: bag.dispose };
}

hairline({
  name: "vocoder",
  means: "A vocoder's band faders: those near the pointer slide back to its level, falling off with distance.",
  rules: [1, 2, 3, 5],
  range: [1.5, 3, 5],
  tour: [[74, 160], [199, 195], [301, 198], null],
  mount,
});
