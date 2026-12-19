/**
 * Rocket stove: an L-shaped camp stove, a tall square chimney with pot tabs
 * on its rim and a low feed tube at its foot, its mouth split by the air
 * shelf, sticks resting on the shelf. The nearer the pointer comes to the
 * stove, the deeper the sticks slide in and the higher the flame stands out of
 * the chimney. At rest a short flame burns and the feed mouth is the bright
 * mark. The slider is how quickly the fire answers.
 *
 * The pattern: a continuous feed (a spring on one depth); the hit is on the
 * ground plane, which never moves.
 */
const {
  Cam, clamp, facing, fillet, fit, open, poly, prism, proj, rings, seg, unproj, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const TOP = 50, MX = 34, REST = 0.3;
const STICKS = [[-2.4, 10.3, 0], [2.4, 10.3, 5], [0, 12.6, -4]];
const flameAt = (P, h, w, z0) => {
  const pts = [[-w, 0], [-w * 1.15, 0.3], [-w * 0.75, 0.62], [-w * 0.2, 0.86], [0, 1], [w * 0.35, 0.78], [w * 0.95, 0.5], [w * 1.05, 0.22], [w, 0]];
  const rs = pts.map((_, i) => (i === 4 ? 0.3 : 3));
  return open(fillet(pts.map(([u, s]) => [u, s * h]), rs, 3).map(([u, z]) => P(u * 0.707, -u * 0.707, z0 + z)));
};

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 2.7);
  fit(C, [[-14, -14, 0], [14, 14, 0], [MX + 30, 8, 0], [MX + 30, -8, 16], [0, 0, TOP + 44], [-14, 14, 0], [14, -14, TOP + 4]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const [br, bi] = rings(-15, -15, 15, 15, 3, 1.2);
  put(solid(g), prism(P, front, br, bi, 0, 2.2));
  const [cr, ci] = rings(-10, -10, 10, 10, 3, 2);
  put(solid(g), prism(P, front, cr, ci, 2.2, TOP));
  // pot tabs on the rim, far to near, and the flame between them
  const tabs = [[-1.5, -10, 1.5, -8], [-10, -1.5, -8, 1.5], [8, -1.5, 10, 1.5], [-1.5, 8, 1.5, 10]];
  for (const [x0, y0, x1, y1] of tabs.slice(0, 3)) { const [r, i] = rings(x0, y0, x1, y1, 0.6, 0.3); put(solid(g), prism(P, front, r, i, TOP, TOP + 4)); }
  const fl = mk("path", { class: "nf" }, g), fin = mk("path", { class: "nf lo" }, g);
  { const [r, i] = rings(...tabs[3], 0.6, 0.3); put(solid(g), prism(P, front, r, i, TOP, TOP + 4)); }
  // the feed tube, its mouth and shelf
  const [fr, fi] = rings(10, -7, MX, 7, 2.5, 1);
  put(solid(g), prism(P, front, fr, fi, 3, 19));
  const mouth = [[-5, 5], [5, 5], [5, 17], [-5, 17]];
  const mouthEl = mk("path", { class: "nf hi", d: poly(fillet(mouth, [1.5, 1.5, 1.5, 1.5], 3).map(([y, z]) => P(MX, y, z))) + seg(P(MX, -5, 10), P(MX, 5, 10)) }, g);
  const sticks = STICKS.map(() => solid(g));
  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN, over = null;

  function draw() {
    const d = sp.x;
    if (Math.abs(d - drawn) < 1e-4) return;
    drawn = d;
    STICKS.forEach(([y, z, dl], k) => {
      const len = Math.max(3, 30 + dl - 24 * d);
      const [r, i] = rings(MX - 0.5, y - 1.2, MX + len, y + 1.2, 0.8, 0.35);
      put(sticks[k], prism(P, front, r, i, z, z + 2.3));
    });
    const h = 8 + 34 * d;
    fl.setAttribute("d", flameAt(P, h, 6.5, TOP + 0.5));
    fin.setAttribute("d", flameAt(P, h * 0.5, 3, TOP + 0.5));
  }

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  function retarget() {
    const t = over ? clamp((72 - over[0]) / 44, 0, 1) : REST;
    sp.t = t;
    fl.setAttribute("class", over ? "nf hi" : "nf");
    mouthEl.setAttribute("class", over ? "nf lo" : "nf hi");
    read.textContent = over ? Math.round(200 + 600 * t) + "°C" : "rest";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const [x, y] = unproj(C, p[0], p[1], 0);
      over = x < -40 || x > 90 || Math.abs(y) > 45 ? null : [x, y];
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "rocketstove",
  means: "A rocket stove: sticks slide into the feed tube as the pointer nears, and the flame rises out of the chimney; the read-out gives heat.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[285, 295], [250, 282], [215, 270], null],
  mount,
});
