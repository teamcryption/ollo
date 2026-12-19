/**
 * V-notch weir: a thin plate with a right-angled notch in its top, set
 * between the two walls of a channel, with the water held behind it. The
 * pointer is a height on the plate: the water rises or falls in the notch
 * toward it, and the wetted part of the notch is the bright mark. At rest a
 * little water runs through the notch. The slider is the spring.
 *
 * The pattern: a continuous level on a spring; the hit is the plate's own
 * plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, poly, prism, proj, rings, ringAt, rrect, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const W = 40, H = 46, AP = 18, T = 3, L = 44, REST = 26, ZMIN = 19.5, ZMAX = 42;
const PLATE = fillet([[-W, 0], [W, 0], [W, H], [H - AP, H], [0, AP], [AP - H, H], [-W, H]], [1.5, 1.5, 1.5, 1, 0.6, 1, 1.5], 4);

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.6);
  const ext = [];
  for (const x of [-W - 4, W + 4]) for (const y of [-L, T + 4]) ext.push([x, y, -4], [x, y, H + 2]);
  fit(C, ext, 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, r, b, z0, z1) => { const [o, i] = rings(x0, y0, x1, y1, r, b); put(solid(g), prism(P, front, o, i, z0, z1)); };

  // back to front: the channel floor, the far wall, the water, the plate, the near wall
  box(-W - 4, -L, W + 4, T + 4, 2, 0.8, -4, 0);
  box(-W - 4, -L, -W, T + 2, 1.2, 0.5, 0, H + 2);
  const water = mk("path", {}, g);
  mk("path", { class: "lo", d: poly(PLATE.map(([x, z]) => P(x, 0, z))) }, g);
  mk("path", { class: "sil", d: poly(PLATE.map(([x, z]) => P(x, T, z))) }, g);
  const wet = mk("path", { class: "nf hi" }, g);
  box(W, -L, W + 4, T + 2, 1.2, 0.5, 0, H + 2);
  const surf = rrect(-W, -L, W, 0, 0.5, 2);

  const lv = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let last = NaN;
  function draw(z) {
    if (Math.abs(z - last) < 1e-3) return;
    last = z;
    water.setAttribute("d", poly(ringAt(P, surf, z)));
    const h = Math.max(0, z - AP);
    wet.setAttribute("d", poly([P(-h, T, z), P(0, T, AP), P(h, T, z)]));
  }
  draw(REST);
  const B = register(stage, (dt) => { const m = stepS(lv, dt); draw(lv.x); return m; });
  bag.add(B.unregister);

  // the pointer on the plate's face: solve P(x, T, z) = point
  const o = P(0, T, 0), ex = P(1, T, 0), ez = P(0, T, 1);
  const a = ex[0] - o[0], b = ez[0] - o[0], c = ex[1] - o[1], d = ez[1] - o[1], det = a * d - b * c;
  function set(z, over) {
    lv.t = z;
    const q = 1380 * Math.pow((z - AP) / 100, 2.5);
    read.textContent = over ? q.toFixed(1) + " L/s" : "rest";
    B.wake();
  }
  set(REST, false);
  bag.add(pointer(stage, {
    move: ([sx, sy]) => {
      const rx = sx - o[0], ry = sy - o[1], z = (a * ry - c * rx) / det;
      set(clamp(z, ZMIN + 1, ZMAX), true);
    },
    leave: () => set(REST, false),
  }));
  bag.add(() => svg.replaceChildren());
  return {
    set: (s) => { lv.k = 100 * s; lv.c = 18 * Math.sqrt(s); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "vnotchweir",
  means: "A V-notch weir plate in a channel: the water rises or falls in the notch toward the height of the pointer.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[160, 159], [166, 60], [200, 230], null],
  mount,
});
