/**
 * Vertical farm: a rack tower two bays wide and four tiers tall, with a
 * control cabinet's back panel, a water tank on top, and a grow lamp over
 * every tray. Each tray carries a double row of leafy plants. The pointer
 * picks a tray on the rack's front: it slides out on its runners, and the
 * trays around it come out a little, staggered from it. At rest one tray
 * stands half out, bright, and the rest sit unevenly. The slider is the
 * stagger.
 *
 * The pattern: one of many on a face (depositboxes); the hit is read on the
 * rack's front plane, which never moves.
 */
const {
  Cam, circ, clamp, facing, fit, poly, prism, proj, rings, seg, tdone, tset, tval, tween,
  disposer, mk, pointer, put, register, solid,
} = HL;

const BW = 52, NB = 2, NT = 4, TH = 25, D = 34, Z0 = 8, W = NB * BW, TOP = Z0 + NT * TH, OUT = 34, FAV = [1, 2];
const REST = [[2, 10, 0, 4], [0, 4, 24, 8]];
const disc = (x, y, r, n = 36) => circ(r, n).map((q) => ({ ...q, u: q.u + x, v: q.v + y }));

function mount({ stage, svg, read }, value) {
  const bag = disposer();
  let stag = value;
  const C = Cam(45, 0.5, 1.66);
  fit(C, [[-4, -6, 0], [W + 4, D + 4, 0], [W + 4, -6, 0], [0, D + OUT, Z0], [W, D + OUT, Z0], [26, 14, TOP + 26], [0, D + OUT, TOP - TH]], 200, 166);
  const P = proj(C), front = facing(C), g = mk("g", {}, svg);
  const block = (x0, y0, x1, y1, z0, z1, r = 1.5, b = 0.9, par = g) => { const e = solid(par), [o, i] = rings(x0, y0, x1, y1, r, b); put(e, prism(P, front, o, i, z0, z1)); return e; };
  const path = (d, cls, p = g) => mk("path", { d, class: cls }, p);
  // a leafy head: five leaves fanned from one foot, the middle one in front
  const leafy = (p, h, par) => {
    let d = "";
    for (const a of [-1.15, 1.15, -0.6, 0.6, 0]) {
      const tx = p[0] + Math.sin(a) * h, ty = p[1] - Math.cos(a) * h * 0.95, nx = Math.cos(a) * h * 0.3, ny = Math.sin(a) * h * 0.3, mx = (p[0] + tx) / 2, my = (p[1] + ty) / 2;
      mk("path", { d: `M${p[0]} ${p[1]}Q${mx - nx * 1.5} ${my - ny * 1.5} ${tx} ${ty}Q${mx + nx * 1.5} ${my + ny * 1.5} ${p[0]} ${p[1]}Z` }, par);
    }
    return d;
  };

  block(-4, -6, W + 4, D + 4, 0, Z0 - 2, 3, 1.4);
  block(0, -4, W, 0, Z0 - 2, TOP, 1, 0.8);
  const post = (x) => block(x - 1.5, D - 3, x + 1.5, D, Z0 - 2, TOP, 0.8, 0.5);
  post(0);
  const a0 = P(0, 0, 0), a1 = P(0, 1, 0), step = [a1[0] - a0[0], a1[1] - a0[1]], trays = [];
  for (let c = 0; c < NB; c++) {
    const x0 = c * BW + 2.4, x1 = (c + 1) * BW - 2.4;
    for (let r = 0; r < NT; r++) {
      const z = Z0 + r * TH, grp = mk("g", {}, g), el = block(x0, 1, x1, D, z, z + 5.5, 1.5, 1.4, grp);
      path(seg(P(x0 + 15, D, z + 2.6), P(x1 - 15, D, z + 2.6)), "nf", grp);
      for (const y of [10, D - 8]) for (let i = 0; i < 4; i++) leafy(P(x0 + 6.4 + i * 11.4, y, z + 5.5), 11 + ((i + r + c) % 3) * 1.6, grp);
      // the lamp bar over the tray, hung from the runner above
      block(x0, D - 6, x1, D - 2, z + TH - 7.6, z + TH - 4.4, 1.2, 0.8);
      trays.push({ c, r, grp, el, s: tween(REST[c][r]), last: NaN });
    }
    post((c + 1) * BW);
  }
  // the cap and the water tank with its feed pipe
  block(-2, -5, W + 2, D + 1, TOP, TOP + 4, 2, 1.2);
  put(solid(g), prism(P, front, disc(26, 15, 12), disc(26, 15, 10), TOP + 4, TOP + 20));
  block(48, 8, 92, 22, TOP + 4, TOP + 10, 2, 1.4);
  path([0, 1, 2, 3, 4].map((i) => seg(P(54 + i * 8, 10, TOP + 10), P(54 + i * 8, 20, TOP + 10))).join(""), "nf lo");

  const B = register(stage, (_dt, now) => {
    let m = false;
    for (const t of trays) {
      const v = tval(t.s, now);
      if (v !== t.last) { t.last = v; t.grp.setAttribute("transform", `translate(${step[0] * v} ${step[1] * v})`); }
      if (!tdone(t.s, now)) m = true;
    }
    return m;
  });
  bag.add(B.unregister);

  /** The tray under the point, read on the rack's front plane (y = D). */
  function hit([sx, sy]) {
    const c = Math.cos(C.az), s = Math.sin(C.az), x = ((sx - C.ox) / C.S + D * s) / c, Y = x * s + D * c;
    const z = (Y * C.k - (sy - C.oy) / C.S) / Math.sqrt(1 - C.k * C.k);
    if (x < -4 || x > W + 4 || z < 0 || z > TOP + 4) return -1;
    return clamp(Math.floor(x / BW), 0, NB - 1) * NT + clamp(Math.floor((z - Z0) / TH), 0, NT - 1);
  }
  let act = -2;
  function setActive(a) {
    if (a === act) return;
    const now = performance.now(), from = trays[a >= 0 ? a : act], on = trays[a];
    act = a;
    trays.forEach((t, i) => {
      const gap = (o) => Math.abs(t.c - o.c) + Math.abs(t.r - o.r), d = on ? gap(on) : 0;
      tset(t.s, on ? [OUT, 12, 4, 0, 0][d] : REST[t.c][t.r], now, from ? gap(from) * stag : 0);
      t.el.sil.classList.toggle("hi", on ? i === a : t.c === FAV[0] && t.r === FAV[1]);
    });
    read.textContent = on ? `tray ${on.c + 1}·${on.r + 1}` : "rest";
    B.wake();
  }
  setActive(-1);
  bag.add(pointer(stage, { move: (p) => setActive(hit(p)), leave: () => setActive(-1) }));
  bag.add(() => svg.replaceChildren());
  return { set: (v) => { stag = v; }, destroy: bag.dispose };
}

hairline({
  name: "greenhousefarm",
  means: "A vertical farm's rack of grow trays under lamps: the tray under the pointer slides out, the ones around it a little.",
  rules: [1, 2, 5, 6],
  range: [0, 50, 100],
  tour: [[150, 130], [210, 215], [150, 210], null],
  mount,
});
