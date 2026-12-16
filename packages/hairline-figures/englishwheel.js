/**
 * English wheel: a deep C-frame on its foot, the big upper wheel in a yoke at
 * the end of the top arm, and the small anvil wheel on its jack post below,
 * with a sheet panel held between them. The pointer is how hard the wheels
 * pinch: the nearer it comes to the wheels, the higher the anvil rises
 * under the panel. At rest the anvil sits well open and the upper wheel is
 * bright. The slider is how quickly the anvil follows (a stiffer or softer
 * spring).
 *
 * The pattern: a continuous lift (terrain's spring); the hit is the distance
 * to the wheels' fixed screen point, which never moves.
 */
const {
  Cam, circ, clamp, fit, facing, hull, poly, prism, proj, rings, spring, stepS,
  disposer, mk, pointer, put, register, solid,
} = HL;

const WX = 16, WZ = 70, WR = 10, AR = 7, ZP = 59, REST = 0.3;

function tube(P, a, b, r, n = 24) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d), e = d.map((x) => x / L);
  const h = Math.abs(e[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
  let u = [e[1] * h[2] - e[2] * h[1], e[2] * h[0] - e[0] * h[2], e[0] * h[1] - e[1] * h[0]];
  const un = Math.hypot(...u); u = u.map((x) => x / un);
  const v = [u[1] * e[2] - u[2] * e[1], u[2] * e[0] - u[0] * e[2], u[0] * e[1] - u[1] * e[0]];
  const ring = (c, rr) => Array.from({ length: n }, (_, i) => {
    const t = (i / n) * Math.PI * 2, cs = Math.cos(t) * rr, sn = Math.sin(t) * rr;
    return P(c[0] + cs * u[0] + sn * v[0], c[1] + cs * u[1] + sn * v[1], c[2] + cs * u[2] + sn * v[2]);
  });
  return { sil: poly(hull(ring(a, r).concat(ring(b, r)))), face: poly(ring(b, r * 0.8)) };
}

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  const C = Cam(45, 0.5, 1.75);
  fit(C, [[-60, -16, 0], [10, 16, 0], [48, -44, ZP], [48, 6, ZP], [-16, -44, ZP], [-56, -5, 96], [24, 5, 96]], 200, 166);
  const P = proj(C), front = facing(C);
  const g = mk("g", {}, svg);
  const box = (x0, y0, x1, y1, z0, z1, r = 3, b = 1.2) => { const [o, i] = rings(x0, y0, x1, y1, r, b); const s = solid(g); put(s, prism(P, front, o, i, z0, z1)); return s; };
  const disc = (r, n = 24) => circ(r, n).map((q) => ({ ...q, u: q.u + WX }));

  box(-60, -16, 10, 16, 0, 4, 4, 1.4);
  box(-56, -5, -44, 5, 4, 96, 3, 1.2);
  box(-56, -5, 22, 5, 4, 20, 3, 1.2);
  put(solid(g), prism(P, front, disc(4.5), disc(3.6), 20, 24));
  const post = mk("path", { class: "sil" }, g);
  const anvil = solid(g);
  box(-16, -44, 48, 6, ZP, ZP + 1, 4, 1.6);
  const upper = solid(g), w = tube(P, [WX, -4, WZ], [WX, 4, WZ], WR, 32);
  upper.sil.setAttribute("d", w.sil);
  mk("path", { class: "nf lo", d: w.face }, upper.g);
  box(WX - 6, -6, WX + 6, 6, WZ + WR, WZ + WR + 4, 2, 0.8);
  box(-56, -5, 24, 5, 84, 96, 3, 1.2);

  const sp = spring(REST, { k: 100 * value, c: 18 * Math.sqrt(value) });
  let drawn = NaN;
  function draw() {
    const t = sp.x;
    if (Math.abs(t - drawn) < 1e-4) return;
    drawn = t;
    const zc = 38 + 14 * t;
    post.setAttribute("d", tube(P, [WX, 0, 24], [WX, 0, zc - 3], 2.2, 16).sil);
    const a = tube(P, [WX, -3, zc], [WX, 3, zc], AR, 24);
    anvil.sil.setAttribute("d", a.sil);
    anvil.cr.setAttribute("d", a.face);
  }
  anvil.cr.setAttribute("class", "nf lo");

  const B = register(stage, (dt) => { const m = stepS(sp, dt); draw(); return m; });
  bag.add(B.unregister);

  let over = null;
  const aim = P(WX, 0, 52);
  function retarget() {
    sp.t = over === null ? REST : over;
    anvil.sil.classList.toggle("hi", over !== null);
    upper.sil.classList.toggle("hi", over === null);
    read.textContent = over === null ? "rest" : (14 - 14 * over).toFixed(1) + " mm";
    B.wake();
  }

  bag.add(pointer(stage, {
    move: (p) => {
      const d = Math.hypot(p[0] - aim[0], p[1] - aim[1]);
      over = d > 150 ? null : clamp(1.25 - d / 100, 0, 1);
      retarget();
    },
    leave: () => { over = null; retarget(); },
  }));
  bag.add(() => svg.replaceChildren());
  draw();
  retarget();
  return {
    set: (v) => { sp.k = 100 * v; sp.c = 18 * Math.sqrt(v); },
    destroy: bag.dispose,
  };
}

hairline({
  name: "englishwheel",
  means: "An English wheel: the anvil wheel rises on its post to pinch the panel against the upper wheel as the pointer nears.",
  rules: [1, 3, 5, 8],
  range: [0.5, 1, 1.6],
  tour: [[100, 230], [160, 200], [194, 185], null],
  mount,
});
