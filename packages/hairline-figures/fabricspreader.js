/**
 * Fabric spreader: a long cutting table on four legs, and a spreading
 * carriage riding along its top with a roll of cloth. The pointer is where
 * along the table the carriage should be: it runs there on a spring, and the
 * cloth it has laid stretches out behind it. The read-out is the length laid,
 * in metres. At rest the carriage stands past half way, its roll bright.
 * The slider is how quickly the carriage follows.
 *
 * The pattern: a continuous position (spring), hit on the table top's plane.
 */
const {
  Cam, clamp, fit, facing, hull, poly, prism, proj, rings, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const L = 170, W = 54, TOP = 22, REST = 104, M = 16;

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.72);
  fit(C, [[0, -6, 0], [L, -6, 0], [0, W + 6, 0], [L, W + 6, 0], [0, -6, TOP + 24], [L, W + 6, TOP + 24]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (s, x0, y0, x1, y1, z0, z1, r, b) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(s, prism(P, front, o, i, z0, z1)); return s; };
  for (const [x, y] of [[4, 4], [4, W - 10], [L - 10, 4], [L - 10, W - 10]]) box(solid(g), x, y, x + 6, y + 6, 0, TOP - 4, 2, 1);
  box(solid(g), 0, 0, L, W, TOP - 4, TOP, 3, 1.5);
  const cloth = solid(g), car = solid(g);
  const roll = mk("path", { class: "sil hi" }, g), end = mk("path", { class: "nf lo" }, g);
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  const disc = (cx, cy, cz, r) => Array.from({ length: 24 }, (_, i) => {
    const t = (i / 24) * Math.PI * 2;
    return P(cx + r * Math.cos(t), cy, cz + r * Math.sin(t));
  });
  let last = NaN;
  function draw() {
    const c = Math.round(sp.x * 100) / 100;
    if (c === last) return;
    last = c;
    const x1 = c - 9;
    if (x1 - 3 > 6) box(cloth, 3, 4, x1, W - 4, TOP, TOP + 1.6, 2, 0.8);
    else { cloth.sil.setAttribute("d", ""); cloth.cr.setAttribute("d", ""); }
    box(car, c - 9, -5, c + 9, W + 5, TOP, TOP + 8, 3, 1.5);
    const zc = TOP + 15, a = disc(c, -2, zc, 7), b = disc(c, W + 2, zc, 7);
    roll.setAttribute("d", poly(hull(a.concat(b))));
    end.setAttribute("d", poly(b));
  }
  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function aim(t) {
    sp.t = t ?? REST;
    read.textContent = t == null ? "rest" : ((t - 12) / M).toFixed(1) + " m";
    B.wake();
  }
  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], TOP);
      aim(x > -20 && x < L + 20 && y > -30 && y < W + 30 ? clamp(x, 24, L - 12) : null);
    },
    leave: () => aim(null),
  }));
  bag.add(() => svg.replaceChildren());
  aim(null);
  draw();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "fabricspreader",
  means: "A spreading carriage on a long cutting table: it runs to where the pointer is, laying cloth out behind it.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[109, 122], [255, 195], [297, 216], null],
  mount,
});
