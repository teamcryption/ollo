/**
 * Woulfe bottle: a squat glass bottle with three necks on its shoulder, an
 * inlet tube dipping through the middle neck to the floor and an outlet bent
 * out of the right one. The pointer is how much gas: held over the bottle,
 * the column of bubbles rising from the tube's foot stretches up to its
 * height, on a spring. At rest a short column of bubbles, bright. The slider
 * is how quickly it follows.
 *
 * The pattern: a continuous amount (spotlights' spring); the hit is a fixed
 * screen band over the bottle's rest pose.
 */
const {
  Cam, clamp, fit, hull, poly, proj, seg, spring, stepS,
  disposer, mk, pointer, register,
} = HL;

const S = 2.3, LV = 44, Z0 = 7, N = 9, REST = 0.3;

function lathe(P, c, d, prof, n = 28) {
  const a = Math.abs(d[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
  let u = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]];
  const m = Math.hypot(...u); u = u.map((x) => x / m);
  const v = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]];
  return prof.map(([o, r]) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, q = (j) => c[j] + d[j] * o + r * (Math.cos(t) * u[j] + Math.sin(t) * v[j]);
    return P(q(0), q(1), q(2));
  }));
}
const outline = (rs) => poly(hull(rs.flat()));
const disc = (c, r, n = 16) => poly(Array.from({ length: n }, (_, i) => [c[0] + r * Math.cos((i / n) * Math.PI * 2), c[1] + r * Math.sin((i / n) * Math.PI * 2)]));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, S);
  fit(C, [[-30, -30, 0], [30, 30, 0], [30, -30, 0], [-30, 30, 0], [-38, 0, 84], [38, 0, 78]], 200, 166);
  const P = proj(C), up = [0, 0, 1];
  const g = mk("g", {}, svg);
  const body = lathe(P, [0, 0, 0], up, [[0, 30], [44, 30], [50, 27], [53, 21]], 48);
  mk("path", { d: outline(body), class: "sil" }, g);
  mk("path", { d: poly(lathe(P, [0, 0, 0], up, [[53, 19.5]], 48)[0]), class: "nf lo" }, g);
  const level = mk("path", { class: "nf lo" }, g);
  for (const dx of [-1.6, 1.6]) mk("path", { d: seg(P(dx, 0, Z0 - 2), P(dx, 0, 53)), class: "nf lo" }, g);
  const bubbles = Array.from({ length: N }, () => mk("path", { class: "nf hi" }, g));
  const neck = (x) => {
    const c = [x, 0, 0];
    mk("path", { d: outline(lathe(P, c, up, [[52, 4.6], [62, 4.6]], 20)), class: "sil" }, g);
    const lip = lathe(P, c, up, [[62, 5.8], [65, 5.8]], 20);
    mk("path", { d: outline(lip), class: "sil" }, g);
    mk("path", { d: poly(lathe(P, c, up, [[65, 3.6]], 20)[0]), class: "nf lo" }, g);
  };
  const tube = (c, d, a, b) => mk("path", { d: outline(lathe(P, c, d, [[a, 1.8], [b, 1.8]], 14)), class: "sil" }, g);
  neck(-14); neck(0);
  tube([0, 0, 82], [1, 0, 0], -38, 0);
  tube([0, 0, 0], up, 64, 83.5);
  neck(14);
  tube([14, 0, 0], up, 64, 77.5);
  tube([0, 0, 76], [1, 0, 0], 12.5, 38);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;

  function draw() {
    const v = sp.x;
    if (Math.abs(v - last) < 0.002) return;
    last = v;
    const lev = Z0 + 8 + (LV - Z0 - 8) * v;
    level.setAttribute("d", poly(lathe(P, [0, 0, 0], up, [[lev, 29]], 48)[0]));
    bubbles.forEach((b, i) => {
      const f = (i + 0.6) / N, z = Z0 + (lev - 3 - Z0) * f;
      b.setAttribute("d", disc(P(Math.sin(i * 2.1) * 9 * f * v, Math.cos(i * 1.7) * 7 * f * v, z), (1.3 + 0.32 * i) * S));
    });
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);
  const base = P(0, 0, Z0 + 8), top = P(0, 0, LV), span = base[1] - top[1];

  function retarget(v) {
    sp.t = v ?? REST;
    read.textContent = v == null ? "rest" : Math.round(v * 500) + " ml";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const inBand = Math.abs(sx - base[0]) < 40 * S && sy > top[1] - 30 * S && sy < base[1] + 20 * S;
      retarget(inBand ? clamp((base[1] - sy) / span, 0, 1) : null);
    },
    leave: () => retarget(null),
  }));
  bag.add(() => svg.replaceChildren());
  retarget(null);
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "woulfebottle",
  means: "A three-necked Woulfe bottle: held over it, the column of gas bubbles rising from the inlet tube climbs to the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[200, 215], [200, 169], [200, 140], null],
  mount,
});
